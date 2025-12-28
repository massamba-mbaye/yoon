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
import { Colors, IconSizes } from '@/constants/theme';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { auth, db } from '@/config/firebase';
import { doc, getDoc, updateDoc, Timestamp } from 'firebase/firestore';
import { NotificationType } from '@/types/notifications';
import { sendPushNotification } from '@/config/notifications';
import { FirestoreUserData } from '@/types/global';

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

      if (!id || !senderId) {
        Alert.alert('Erreur', 'Paramètres manquants');
        return;
      }

      // Fetch booking request from Firebase
      const bookingRef = doc(db, 'bookingRequests', id as string);
      const bookingSnapshot = await getDoc(bookingRef);

      if (!bookingSnapshot.exists()) {
        Alert.alert('Erreur', 'Demande non trouvée');
        return;
      }

      const data = bookingSnapshot.data();

      // Convert Firestore timestamps to Date objects
      const createdAt = data.createdAt?.toDate?.() || new Date();

      const bookingRequest: BookingRequest = {
        id: bookingSnapshot.id,
        senderId: data.senderId || '',
        senderName: data.senderName || 'Utilisateur inconnu',
        senderPhone: data.senderPhone,
        tripId: data.tripId || '',
        tripRoute: data.tripRoute || '',
        departureDate: new Date(data.createdAt?.toDate?.() || Date.now()),
        requestedSeats: data.requestedSeats || 1,
        message: data.message || '',
        status: data.status || 'pending',
        createdAt,
        price: data.price || 0,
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

      // Update booking request status to 'accepted' in Firebase
      const bookingRef = doc(db, 'bookingRequests', request.id);
      await updateDoc(bookingRef, {
        status: 'accepted',
        updatedAt: Timestamp.now(),
      });

      // Send notification to passenger
      try {
        console.log('📤 Sending acceptance notification to passenger...');
        const passengerDoc = await getDoc(doc(db, 'users', request.senderId));
        const passengerData = passengerDoc.exists()
          ? (passengerDoc.data() as FirestoreUserData)
          : null;

        if (passengerData?.pushToken) {
          await sendPushNotification(
            passengerData.pushToken,
            '✅ Réservation acceptée !',
            `Votre demande pour ${request.tripRoute} a été acceptée par le conducteur.`,
            {
              type: NotificationType.BOOKING_CONFIRMED,
              screen: '/my-bookings',
              tripId: request.tripId,
              bookingId: request.id,
            }
          );
          console.log('✅ Notification sent to passenger');
        } else {
          console.log('⚠️ Passenger has no pushToken');
        }
      } catch (notifError) {
        console.error('❌ Error sending notification:', notifError);
      }

      Alert.alert(
        'Succès',
        'Demande acceptée. Vous pouvez maintenant contacter le passager via WhatsApp.',
        [
          { text: 'Plus tard', style: 'cancel' },
          {
            text: 'Ouvrir WhatsApp',
            onPress: async () => {
              if (request.senderPhone) {
                const cleanPhone = request.senderPhone.replace(/[^\d+]/g, '');
                const message = `Bonjour ${request.senderName}, j'ai accepté votre demande de réservation pour le trajet ${request.tripRoute}.`;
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

            // Update booking request status to 'rejected' in Firebase
            const bookingRef = doc(db, 'bookingRequests', request.id);
            await updateDoc(bookingRef, {
              status: 'rejected',
              updatedAt: Timestamp.now(),
            });

            // Send notification to passenger
            try {
              console.log('📤 Sending rejection notification to passenger...');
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
                    screen: '/explore',
                    tripId: request.tripId,
                  }
                );
                console.log('✅ Notification sent to passenger');
              } else {
                console.log('⚠️ Passenger has no pushToken');
              }
            } catch (notifError) {
              console.error('❌ Error sending notification:', notifError);
            }

            Alert.alert('Succès', 'Demande rejetée.');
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
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.tint} />
      </View>
    );
  }

  if (!request) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Text style={[styles.errorText, { color: colors.text }]}>Demande non trouvée</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={[styles.link, { color: colors.tint }]}>Retourner</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const totalPrice = request.price * request.requestedSeats;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.contentContainer}
      bounces={false}
    >
      {/* Header */}
      <TouchableOpacity onPress={() => router.back()} style={styles.backButtonContainer}>
        <Text style={[styles.backButton, { color: colors.tint }]}>← Retourner</Text>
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
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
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
          <Text style={[styles.value, { color: colors.text }]}>{request.senderName}</Text>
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
          <Text style={[styles.value, { color: colors.text }]}>{request.tripRoute}</Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Départ</Text>
          <Text style={[styles.value, { color: colors.text }]}>
            {formatDate(request.departureDate)}
          </Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Prix par place</Text>
          <Text style={[styles.value, { color: colors.tint }]}>{request.price.toFixed(0)} CFA</Text>
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <View style={styles.infoRow}>
          <Text style={[styles.label, { color: colors.textSecondary, fontWeight: 'bold' }]}>
            Total pour {request.requestedSeats} place{request.requestedSeats > 1 ? 's' : ''}
          </Text>
          <Text style={[styles.value, { color: colors.tint, fontSize: 18, fontWeight: 'bold' }]}>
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

        <Text style={[styles.message, { color: colors.text }]}>{request.message}</Text>
      </View>

      {/* Action Buttons */}
      {request.status === 'pending' && (
        <View style={styles.actionContainer}>
          <TouchableOpacity
            style={[styles.rejectButton, { borderColor: Colors.error }]}
            onPress={handleReject}
            disabled={responding}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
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
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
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
              Linking.openURL(`whatsapp://send?phone=${phone}&text=${encodeURIComponent(message)}`);
            }
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <IconSymbol name="message.fill" size={IconSizes.sm} color={Colors.light.background} />
            <Text style={styles.acceptButtonText}>Contacter sur WhatsApp</Text>
          </View>
        </TouchableOpacity>
      )}

      <View style={{ height: 30 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
  },
  backButtonContainer: {
    marginBottom: 16,
  },
  backButton: {
    fontSize: 14,
    fontWeight: '600',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  statusContainer: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginBottom: 16,
  },
  statusText: {
    color: Colors.light.background,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  card: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  label: {
    fontSize: 13,
    fontWeight: '500',
  },
  value: {
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'right',
    flex: 1,
    marginLeft: 12,
  },
  divider: {
    height: 1,
    marginVertical: 12,
  },
  message: {
    fontSize: 14,
    lineHeight: 20,
    fontStyle: 'italic',
  },
  actionContainer: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  rejectButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  rejectButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  acceptButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  acceptButtonText: {
    color: Colors.light.background,
    fontSize: 14,
    fontWeight: '600',
  },
  errorText: {
    fontSize: 16,
    marginBottom: 16,
  },
  link: {
    fontSize: 14,
    fontWeight: '600',
  },
});
