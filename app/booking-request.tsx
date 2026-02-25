import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  Alert,
  Linking,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import {
  BorderRadius,
  BorderWidth,
  Colors,
  IconSizes,
  Spacing,
  TouchTargets,
  Typography,
} from '@/constants/theme';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { auth, db } from '@/config/firebase';
import { doc, getDoc, updateDoc, increment, Timestamp } from 'firebase/firestore';
import { NotificationType } from '@/types/notifications';
import { sendPushNotification } from '@/config/notifications';
import { CreditService } from '@/services/credit/creditService';
import { FirestoreUserData } from '@/types/global';
import { SafeAreaView } from 'react-native-safe-area-context';

interface BookingRequest {
  id: string;
  senderId: string;
  senderName: string;
  senderPhone?: string;
  tripId: string;
  tripRoute: string;
  departureDate: Date;
  requestedSeats: number;
  message: string;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: Date;
  price: number;
}

export default function BookingRequestScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const { id, senderId } = useLocalSearchParams();

  const [request, setRequest] = useState<BookingRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [responding, setResponding] = useState(false);

  const loadBookingRequest = useCallback(async () => {
    try {
      setLoading(true);

      if (!id) {
        Alert.alert('Erreur', 'Paramètres manquants');
        return;
      }

      // Read from the 'bookings' collection (not the legacy 'bookingRequests' collection)
      const bookingRef = doc(db, 'bookings', id as string);
      const bookingSnapshot = await getDoc(bookingRef);

      if (!bookingSnapshot.exists()) {
        Alert.alert('Erreur', 'Demande non trouvée');
        return;
      }

      const data = bookingSnapshot.data();
      const snapshot = data.tripSnapshot || {};

      const bookingRequest: BookingRequest = {
        id: bookingSnapshot.id,
        senderId: data.passengerId || (senderId as string) || '',
        senderName: data.passengerName || 'Utilisateur inconnu',
        senderPhone: data.passengerPhone,
        tripId: data.tripId || '',
        tripRoute: `${snapshot.departure || ''} → ${snapshot.destination || ''}`,
        departureDate: snapshot.date
          ? new Date(`${snapshot.date}T${snapshot.time || '00:00'}`)
          : new Date(),
        requestedSeats: data.seatsBooked || 1,
        message: data.message || '',
        status: data.status === 'pending' ? 'pending' : data.status === 'confirmed' ? 'accepted' : 'rejected',
        createdAt: data.createdAt ? new Date(data.createdAt) : new Date(),
        price: data.totalPrice ? data.totalPrice / (data.seatsBooked || 1) : 0,
      };

      setRequest(bookingRequest);
    } catch (error) {
      console.error('Error loading booking request:', error);
      Alert.alert('Erreur', 'Impossible de charger la demande');
    } finally {
      setLoading(false);
    }
  }, [id, senderId]);

  useEffect(() => {
    void loadBookingRequest();
  }, [loadBookingRequest]);

  const handleAccept = async () => {
    if (!request) return;

    try {
      setResponding(true);
      const currentUser = auth.currentUser;
      if (!currentUser) {
        Alert.alert('Erreur', 'Utilisateur non authentifié');
        return;
      }

      const now = new Date().toISOString();

      // Update booking status to 'confirmed' in the bookings collection
      await updateDoc(doc(db, 'bookings', request.id), {
        status: 'confirmed',
        acceptedAt: now,
        updatedAt: now,
      });

      // Send notification to passenger
      try {
        const passengerDoc = await getDoc(doc(db, 'users', request.senderId));
        const passengerData = passengerDoc.exists()
          ? (passengerDoc.data() as FirestoreUserData)
          : null;

        if (passengerData?.pushToken) {
          await sendPushNotification(
            passengerData.pushToken,
            '✅ Réservation confirmée !',
            `Votre demande pour ${request.tripRoute} a été acceptée par le conducteur.`,
            {
              type: NotificationType.BOOKING_CONFIRMED,
              screen: '/my-bookings',
              tripId: request.tripId,
              bookingId: request.id,
            }
          );
        }
      } catch (notifError) {
        console.error('❌ Error sending notification:', notifError);
      }

      Alert.alert(
        'Réservation confirmée',
        'Le passager a été notifié. Vous pouvez le contacter via WhatsApp.',
        [
          { text: 'Plus tard', style: 'cancel' },
          {
            text: 'Ouvrir WhatsApp',
            onPress: async () => {
              if (request.senderPhone) {
                const cleanPhone = request.senderPhone.replace(/[^\d+]/g, '');
                const message = `Bonjour ${request.senderName}, j'ai confirmé votre réservation pour le trajet ${request.tripRoute}.`;
                const whatsappUrl = `whatsapp://send?phone=${cleanPhone}&text=${encodeURIComponent(message)}`;

                const canOpen = await Linking.canOpenURL(whatsappUrl);
                if (canOpen) {
                  await Linking.openURL(whatsappUrl);
                } else {
                  Alert.alert('WhatsApp non disponible', 'Veuillez installer WhatsApp');
                }
              }
            },
          },
        ]
      );
    } catch (error) {
      console.error('Error accepting request:', error);
      Alert.alert('Erreur', "Impossible d'accepter la demande");
    } finally {
      setResponding(false);
    }
  };

  const handleReject = async () => {
    if (!request) return;

    Alert.alert('Confirmer', 'Êtes-vous sûr de vouloir rejeter cette demande ?', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Rejeter',
        style: 'destructive',
        onPress: async () => {
          try {
            setResponding(true);

            const now = new Date().toISOString();

            // Update booking status to 'cancelled_by_driver'
            await updateDoc(doc(db, 'bookings', request.id), {
              status: 'cancelled_by_driver',
              rejectedAt: now,
              updatedAt: now,
            });

            // Restore seats on the trip
            await updateDoc(doc(db, 'trips', request.tripId), {
              availableSeats: increment(request.requestedSeats),
              updatedAt: now,
            });

            // Refund commission to driver (they paid when booking was created)
            try {
              const commission = Math.ceil(
                request.price * request.requestedSeats * 0.1
              );
              await CreditService.refundCreditForCancellation(
                currentUser.uid,
                request.id,
                request.tripId,
                commission
              );
            } catch (refundError) {
              console.error('Error refunding credit:', refundError);
            }

            // Send notification to passenger
            try {
              const passengerDoc = await getDoc(doc(db, 'users', request.senderId));
              const passengerData = passengerDoc.exists()
                ? (passengerDoc.data() as FirestoreUserData)
                : null;

              if (passengerData?.pushToken) {
                await sendPushNotification(
                  passengerData.pushToken,
                  '❌ Réservation refusée',
                  `Votre demande pour ${request.tripRoute} a été refusée par le conducteur.`,
                  {
                    type: NotificationType.BOOKING_CANCELLED,
                    screen: '/(tabs)',
                    tripId: request.tripId,
                  }
                );
              }
            } catch (notifError) {
              console.error('❌ Error sending notification:', notifError);
            }

            Alert.alert('Demande refusée', 'Le passager a été notifié.');
            router.back();
          } catch (error) {
            console.error('Error rejecting request:', error);
            Alert.alert('Erreur', 'Impossible de rejeter la demande');
          } finally {
            setResponding(false);
          }
        },
      },
    ]);
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('fr-FR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatRelativeTime = (date: Date) => {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);

    if (diffMins < 1) return "À l'instant";
    if (diffMins < 60) return `Il y a ${diffMins}m`;
    if (diffHours < 24) return `Il y a ${diffHours}h`;
    return date.toLocaleDateString('fr-FR');
  };

  if (loading) {
    return (
      <SafeAreaView
        edges={['top']}
        style={[styles.container, { backgroundColor: colors.background }]}
      >
        <ActivityIndicator size="large" color={colors.tint} />
      </SafeAreaView>
    );
  }

  if (!request) {
    return (
      <SafeAreaView
        edges={['top']}
        style={[styles.container, { backgroundColor: colors.background }]}
      >
        <Text style={[styles.errorText, { color: colors.text }]}>Demande non trouvée</Text>
        <TouchableOpacity
          onPress={() => router.back()}
          accessibilityLabel="Retourner"
          accessibilityRole="button"
        >
          <Text style={[styles.link, { color: colors.tint }]}>Retourner</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const totalPrice = request.price * request.requestedSeats;

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButtonContainer}
          accessibilityLabel="Retourner à la page précédente"
          accessibilityRole="button"
        >
          <IconSymbol name="chevron.left" size={IconSizes.md} color={colors.tint} />
          <Text style={[styles.backButton, { color: colors.tint }]}>Retourner</Text>
        </TouchableOpacity>

        {/* Title */}
        <Text style={[styles.title, { color: colors.text }]}>Demande de Réservation</Text>

        {/* Status Badge */}
        <View
          style={[
            styles.statusContainer,
            {
              backgroundColor:
                request.status === 'pending'
                  ? Colors.warning
                  : request.status === 'accepted'
                    ? Colors.success
                    : Colors.error,
            },
          ]}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }}>
            <IconSymbol
              name={
                request.status === 'pending'
                  ? 'clock.fill'
                  : request.status === 'accepted'
                    ? 'checkmark.circle.fill'
                    : 'xmark.circle.fill'
              }
              size={IconSizes.sm}
              color={Colors.light.background}
            />
            <Text style={styles.statusText}>
              {request.status === 'pending'
                ? 'En attente de réponse'
                : request.status === 'accepted'
                  ? 'Acceptée'
                  : 'Rejetée'}
            </Text>
          </View>
        </View>

        {/* Passenger Info Card */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.backgroundSecondary, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Passager</Text>

          <View style={styles.infoRow}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Nom</Text>
            <Text
              style={[styles.value, { color: colors.text }]}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {request.senderName}
            </Text>
          </View>

          {request.senderPhone && (
            <View style={styles.infoRow}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Téléphone</Text>
              <TouchableOpacity>
                <Text style={[styles.value, { color: colors.tint }]}>{request.senderPhone}</Text>
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.infoRow}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Places demandées</Text>
            <Text style={[styles.value, { color: colors.text }]}>{request.requestedSeats}</Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Demande reçue</Text>
            <Text style={[styles.value, { color: colors.text }]}>
              {formatRelativeTime(request.createdAt)}
            </Text>
          </View>
        </View>

        {/* Trip Info Card */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.backgroundSecondary, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Trajet</Text>

          <View style={styles.infoRow}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Route</Text>
            <Text
              style={[styles.value, { color: colors.text }]}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {request.tripRoute}
            </Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Départ</Text>
            <Text style={[styles.value, { color: colors.text }]}>
              {formatDate(request.departureDate)}
            </Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Prix par place</Text>
            <Text style={[styles.value, { color: colors.tint }]}>
              {request.price.toFixed(0)} CFA
            </Text>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.infoRow}>
            <Text
              style={[
                styles.label,
                { color: colors.textSecondary, fontWeight: Typography.fontWeights.bold },
              ]}
            >
              Total pour {request.requestedSeats} place{request.requestedSeats > 1 ? 's' : ''}
            </Text>
            <Text
              style={[
                styles.value,
                { color: colors.tint, fontSize: 18, fontWeight: Typography.fontWeights.bold },
              ]}
            >
              {totalPrice.toFixed(0)} CFA
            </Text>
          </View>
        </View>

        {/* Message Card */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.backgroundSecondary, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Message du Passager</Text>

          <Text
            style={[styles.message, { color: colors.text }]}
            numberOfLines={3}
            ellipsizeMode="tail"
          >
            {request.message}
          </Text>
        </View>

        {/* Action Buttons */}
        {request.status === 'pending' && (
          <View style={styles.actionContainer}>
            <TouchableOpacity
              style={[styles.rejectButton, { borderColor: Colors.error }]}
              onPress={handleReject}
              disabled={responding}
              accessibilityLabel="Rejeter la demande de réservation"
              accessibilityRole="button"
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.xs }}>
                <IconSymbol
                  name={responding ? 'clock.fill' : 'xmark.circle'}
                  size={IconSizes.sm}
                  color={Colors.error}
                />
                <Text style={[styles.rejectButtonText, { color: Colors.error }]}>
                  {responding ? 'Traitement...' : 'Rejeter'}
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.acceptButton, { backgroundColor: Colors.success }]}
              onPress={handleAccept}
              disabled={responding}
              accessibilityLabel="Accepter la demande de réservation"
              accessibilityRole="button"
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.xs }}>
                <IconSymbol
                  name={responding ? 'clock.fill' : 'checkmark.circle'}
                  size={IconSizes.sm}
                  color={Colors.light.background}
                />
                <Text style={styles.acceptButtonText}>
                  {responding ? 'Traitement...' : 'Accepter'}
                </Text>
              </View>
            </TouchableOpacity>
          </View>
        )}

        {request.status !== 'pending' && request.senderPhone && (
          <TouchableOpacity
            style={[styles.acceptButton, { backgroundColor: '#25D366' }]}
            onPress={() => {
              if (request.senderPhone) {
                const phone = request.senderPhone.replace(/\D/g, '');
                const message = `Bonjour, concernant votre réservation pour le trajet ${request.tripRoute}`;
                Linking.openURL(
                  `whatsapp://send?phone=${phone}&text=${encodeURIComponent(message)}`
                );
              }
            }}
            accessibilityLabel={`Contacter ${request.senderName} sur WhatsApp`}
            accessibilityRole="button"
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.xs }}>
              <IconSymbol name="message.fill" size={IconSizes.sm} color={Colors.light.background} />
              <Text style={styles.acceptButtonText}>Contacter sur WhatsApp</Text>
            </View>
          </TouchableOpacity>
        )}

        <View style={{ height: 30 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    padding: Spacing.lg,
  },
  backButtonContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginBottom: Spacing.lg,
    minHeight: TouchTargets.minimum,
  },
  backButton: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.fontWeights.semibold,
  },
  title: {
    fontSize: Typography.sizes['2xl'],
    fontWeight: Typography.fontWeights.bold,
    marginBottom: Spacing.lg,
    lineHeight: Typography.lineHeights.tight * Typography.sizes['2xl'],
  },
  statusContainer: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.lg,
  },
  statusText: {
    color: Colors.light.background,
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.fontWeights.semibold,
    textAlign: 'center',
    lineHeight: Typography.lineHeights.normal * Typography.sizes.sm,
  },
  card: {
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
    borderWidth: BorderWidth.thin,
  },
  sectionTitle: {
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.fontWeights.bold,
    marginBottom: Spacing.md,
    lineHeight: Typography.lineHeights.tight * Typography.sizes.lg,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
    paddingBottom: Spacing.md,
    borderBottomWidth: BorderWidth.thin,
  },
  label: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.fontWeights.medium,
    lineHeight: Typography.lineHeights.normal * Typography.sizes.sm,
  },
  value: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.fontWeights.semibold,
    textAlign: 'right',
    flex: 1,
    marginLeft: Spacing.md,
    lineHeight: Typography.lineHeights.normal * Typography.sizes.sm,
  },
  divider: {
    height: BorderWidth.thin,
    marginVertical: Spacing.md,
  },
  message: {
    fontSize: Typography.sizes.sm,
    lineHeight: Typography.lineHeights.relaxed * Typography.sizes.sm,
    fontStyle: 'italic',
  },
  actionContainer: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: Spacing.lg,
  },
  rejectButton: {
    flex: 1,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: BorderWidth.thin,
    alignItems: 'center',
    minHeight: TouchTargets.minimum,
  },
  rejectButtonText: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.fontWeights.semibold,
  },
  acceptButton: {
    flex: 1,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    minHeight: TouchTargets.minimum,
  },
  acceptButtonText: {
    color: Colors.light.background,
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.fontWeights.semibold,
  },
  errorText: {
    fontSize: Typography.sizes.lg,
    marginBottom: Spacing.lg,
    lineHeight: Typography.lineHeights.normal * Typography.sizes.lg,
  },
  link: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.fontWeights.semibold,
  },
});
