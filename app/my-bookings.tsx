import { IconSymbol } from '@/components/ui/icon-symbol';
import { auth, db } from '@/config/firebase';
import {
  BorderRadius,
  BorderWidth,
  Colors,
  IconSizes,
  Shadows,
  Spacing,
  TouchTargets,
  Typography,
} from '@/constants/theme';
import { FirestoreBookingData, FirestoreTripData } from '@/types/global';
import { CreditService } from '@/services/credit/creditService';
import { ReputationService } from '@/services/reputation/reputationService';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useRouter } from 'expo-router';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  query,
  updateDoc,
  where,
} from 'firebase/firestore';
import { useEffect, useState, useCallback } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

interface Booking {
  id: string;
  tripId: string;
  driverId: string;
  seatsBooked: number;
  totalPrice: number;
  status: string;
  createdAt: string;
  trip?: {
    departure: string;
    destination: string;
    date: string;
    time: string;
    driverName: string;
  };
}

export default function MyBookingsScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const router = useRouter();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  const loadMyBookings = useCallback(async (): Promise<void> => {
    try {
      setLoading(true);
      const user = auth.currentUser;

      if (!user) {
        router.replace('/auth');
        return;
      }

      const q = query(collection(db, 'bookings'), where('passengerId', '==', user.uid));

      const querySnapshot = await getDocs(q);
      const bookingsData: Booking[] = [];

      for (const docSnapshot of querySnapshot.docs) {
        const bookingData = docSnapshot.data() as FirestoreBookingData;

        if (bookingData.tripId) {
          const tripDoc = await getDoc(doc(db, 'trips', bookingData.tripId));
          const tripData = tripDoc.exists() ? (tripDoc.data() as FirestoreTripData) : null;

          bookingsData.push({
            id: docSnapshot.id,
            tripId: bookingData.tripId,
            driverId: (bookingData as any).driverId || '',
            seatsBooked: bookingData.seatsBooked || 0,
            totalPrice: bookingData.totalPrice || 0,
            status: bookingData.status || 'pending',
            createdAt: bookingData.createdAt || new Date().toISOString(),
            trip: tripData
              ? {
                  departure: tripData.departure || '',
                  destination: tripData.destination || '',
                  date: tripData.date || '',
                  time: tripData.time || '',
                  driverName: tripData.driverName || '',
                }
              : undefined,
          });
        }
      }

      bookingsData.sort((a, b) => {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });

      setBookings(bookingsData);
    } catch (error) {
      console.error('Error loading bookings:', error);
      Alert.alert('Erreur', 'Impossible de charger vos réservations');
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadMyBookings();
  }, [loadMyBookings]);

  const handleShareBooking = async (booking: Booking): Promise<void> => {
    if (!booking.trip) return;

    const message = `Ma réservation de covoiturage

${booking.trip.departure} → ${booking.trip.destination}
${booking.trip.date} à ${booking.trip.time}
${booking.seatsBooked} place(s) réservée(s)
Conducteur: ${booking.trip.driverName}
Prix: ${booking.totalPrice} CFA

Réservé via Yoon`;

    try {
      await Share.share({
        message: message,
      });
    } catch (error) {
      console.error('Erreur partage:', error);
    }
  };

  const handleCancelBooking = (booking: Booking): void => {
    Alert.alert('Annuler la réservation', 'Êtes-vous sûr de vouloir annuler cette réservation ?', [
      { text: 'Non', style: 'cancel' },
      {
        text: 'Oui, annuler',
        style: 'destructive',
        onPress: async () => {
          try {
            const now = new Date().toISOString();

            // Update booking status instead of deleting
            await updateDoc(doc(db, 'bookings', booking.id), {
              status: 'cancelled_by_passenger',
              cancelledAt: now,
              updatedAt: now,
            });

            // Restore seats on the trip
            await updateDoc(doc(db, 'trips', booking.tripId), {
              availableSeats: increment(booking.seatsBooked),
              updatedAt: now,
            });

            // Apply reputation penalty to passenger
            if (booking.trip?.date && booking.trip?.time) {
              try {
                const user = auth.currentUser;
                if (user) {
                  await ReputationService.applyPassengerCancellationPenalty(
                    user.uid,
                    booking.trip.date,
                    booking.trip.time
                  );
                }
              } catch (penaltyError) {
                console.error('Error applying cancellation penalty:', penaltyError);
              }
            }

            // Refund commission to driver (commission = 10% of total price)
            if (booking.driverId) {
              try {
                const commission = Math.ceil(booking.totalPrice * 0.1);
                await CreditService.refundCreditForCancellation(
                  booking.driverId,
                  booking.id,
                  booking.tripId,
                  commission
                );
              } catch (refundError) {
                console.error('Error refunding driver credit:', refundError);
              }
            }

            setBookings(bookings.filter(b => b.id !== booking.id));
            Alert.alert('Succès', 'Réservation annulée');
          } catch (error) {
            console.error('Error canceling booking:', error);
            Alert.alert('Erreur', "Impossible d'annuler la réservation");
          }
        },
      },
    ]);
  };

  const handleViewTripDetails = (tripId: string): void => {
    router.push({
      pathname: '/trip-details',
      params: { id: tripId },
    });
  };

  if (loading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.backgroundSecondary }]}>
        <ActivityIndicator size="large" color={colors.tint} />
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Chargement...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView edges={['top']} style={[styles.container, { backgroundColor: colors.card }]}>
      <View style={[styles.content, { backgroundColor: colors.backgroundSecondary }]}>
        {/* Header */}
        <View
          style={[
            styles.header,
            { backgroundColor: colors.card, borderBottomColor: colors.border },
          ]}
        >
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backBtn}
            accessibilityLabel="Retourner à la page précédente"
            accessibilityRole="button"
          >
            <IconSymbol name="chevron.left" size={IconSizes.md} color={colors.tint} />
            <Text style={[styles.backBtnText, { color: colors.tint }]}>Retour</Text>
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Mes réservations</Text>
        </View>

        <ScrollView
          style={styles.content}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {bookings.length === 0 ? (
            <View style={styles.emptyState}>
              <View
                style={[
                  styles.emptyIconContainer,
                  { backgroundColor: colorScheme === 'dark' ? Colors.gray[800] : Colors.gray[100] },
                ]}
              >
                <IconSymbol
                  name="ticket.fill"
                  size={IconSizes.xl * 2}
                  color={colors.textSecondary}
                />
              </View>
              <Text style={[styles.emptyText, { color: colors.text }]}>Aucune réservation</Text>
              <Text style={[styles.emptySubtext, { color: colors.textSecondary }]}>
                Recherchez un trajet et réservez votre place pour commencer
              </Text>
              <TouchableOpacity
                style={styles.searchButton}
                onPress={() => router.push('/(tabs)')}
                activeOpacity={0.7}
              >
                <IconSymbol
                  name="magnifyingglass"
                  size={IconSizes.md}
                  color={Colors.light.background}
                />
                <Text style={styles.searchButtonText}>Rechercher un trajet</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.bookingsContainer}>
              <View style={[styles.statsCard, { backgroundColor: colors.card }]}>
                <View style={styles.statItem}>
                  <IconSymbol
                    name="ticket.fill"
                    size={IconSizes.lg}
                    color={Colors.secondary.main}
                  />
                  <View style={styles.statContent}>
                    <Text style={[styles.statNumber, { color: colors.text }]}>
                      {bookings.length}
                    </Text>
                    <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                      Réservation{bookings.length > 1 ? 's' : ''} active
                      {bookings.length > 1 ? 's' : ''}
                    </Text>
                  </View>
                </View>
              </View>

              {bookings.map(booking =>
                booking.trip ? (
                  <View
                    key={booking.id}
                    style={[styles.bookingCard, { backgroundColor: colors.card }]}
                  >
                    {/* Route */}
                    <View style={styles.routeSection}>
                      <View style={styles.routeRow}>
                        <View style={styles.routeDot}>
                          <IconSymbol
                            name="location.fill"
                            size={IconSizes.sm}
                            color={Colors.primary.main}
                          />
                        </View>
                        <Text style={[styles.cityText, { color: colors.text }]}>
                          {booking.trip.departure}
                        </Text>
                      </View>

                      <View style={[styles.routeLine, { backgroundColor: colors.border }]} />

                      <View style={styles.routeRow}>
                        <View style={[styles.routeDot, styles.destinationDot]}>
                          <IconSymbol
                            name="location.fill"
                            size={IconSizes.sm}
                            color={Colors.secondary.main}
                          />
                        </View>
                        <Text style={[styles.cityText, { color: colors.text }]}>
                          {booking.trip.destination}
                        </Text>
                      </View>
                    </View>

                    <View style={[styles.divider, { backgroundColor: colors.border }]} />

                    {/* Info */}
                    <View style={styles.infoSection}>
                      <View style={styles.infoRow}>
                        <IconSymbol name="calendar" size={IconSizes.sm} color={colors.icon} />
                        <Text style={[styles.infoText, { color: colors.text }]}>
                          {booking.trip.date}
                        </Text>
                      </View>

                      <View style={styles.infoRow}>
                        <IconSymbol name="clock.fill" size={IconSizes.sm} color={colors.icon} />
                        <Text style={[styles.infoText, { color: colors.text }]}>
                          {booking.trip.time}
                        </Text>
                      </View>

                      <View style={styles.infoRow}>
                        <IconSymbol name="chair.fill" size={IconSizes.sm} color={colors.icon} />
                        <Text style={[styles.infoText, { color: colors.text }]}>
                          {booking.seatsBooked} place{booking.seatsBooked > 1 ? 's' : ''}
                        </Text>
                      </View>
                    </View>

                    <View style={[styles.divider, { backgroundColor: colors.border }]} />

                    {/* Driver & Price */}
                    <View style={styles.footer}>
                      <View style={styles.driverSection}>
                        <IconSymbol name="person.fill" size={IconSizes.sm} color={colors.icon} />
                        <Text style={[styles.driverText, { color: colors.text }]}>
                          {booking.trip.driverName}
                        </Text>
                      </View>

                      <Text style={[styles.priceText, { color: colors.tint }]}>
                        {booking.totalPrice} CFA
                      </Text>
                    </View>

                    {/* Actions */}
                    <View style={styles.actionsRow}>
                      <TouchableOpacity
                        style={[
                          styles.actionButton,
                          styles.detailsButton,
                          { backgroundColor: colors.tint + '20', borderColor: colors.tint },
                        ]}
                        onPress={() => handleViewTripDetails(booking.tripId)}
                        activeOpacity={0.7}
                      >
                        <IconSymbol
                          name="info.circle.fill"
                          size={IconSizes.sm}
                          color={colors.tint}
                        />
                        <Text style={[styles.detailsButtonText, { color: colors.tint }]}>
                          Détails
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[
                          styles.actionButton,
                          styles.shareButton,
                          {
                            backgroundColor: Colors.secondary.main + '20',
                            borderColor: Colors.secondary.main,
                          },
                        ]}
                        onPress={() => void handleShareBooking(booking)}
                        activeOpacity={0.7}
                      >
                        <IconSymbol
                          name="square.and.arrow.up"
                          size={IconSizes.sm}
                          color={Colors.secondary.main}
                        />
                        <Text style={styles.shareButtonText}>Partager</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[
                          styles.actionButton,
                          styles.cancelButton,
                          {
                            backgroundColor: Colors.error + (colorScheme === 'dark' ? '20' : '10'),
                            borderColor: Colors.error,
                          },
                        ]}
                        onPress={() => handleCancelBooking(booking)}
                        activeOpacity={0.7}
                      >
                        <IconSymbol
                          name="xmark.circle.fill"
                          size={IconSizes.sm}
                          color={Colors.error}
                        />
                        <Text style={styles.cancelButtonText}>Annuler</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ) : null
              )}
            </View>
          )}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  loadingText: {
    marginTop: Spacing.md,
    fontSize: Typography.sizes.base,
  },

  // Header
  header: {
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.lg,
    paddingHorizontal: Spacing.lg,
    borderBottomWidth: BorderWidth.thin,
  },

  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginBottom: Spacing.sm,
    minHeight: TouchTargets.minimum,
  },

  backBtnText: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.fontWeights.semibold,
  },

  headerTitle: {
    fontSize: Typography.sizes['2xl'],
    fontWeight: Typography.fontWeights.bold,
    lineHeight: Typography.lineHeights.tight * Typography.sizes['2xl'],
  },

  // Content
  content: {
    flex: 1,
  },

  scrollContent: {
    paddingBottom: Spacing['2xl'],
  },

  // Empty State
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
    marginTop: Spacing['3xl'],
  },

  emptyIconContainer: {
    width: 120,
    height: 120,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.lg,
  },

  emptyText: {
    fontSize: Typography.sizes.xl,
    fontWeight: Typography.fontWeights.bold,
    marginBottom: Spacing.xs,
  },

  emptySubtext: {
    fontSize: Typography.sizes.base,
    textAlign: 'center',
    marginBottom: Spacing.xl,
    lineHeight: Typography.lineHeights.relaxed * Typography.sizes.base,
    paddingHorizontal: Spacing.lg,
  },

  searchButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.primary.main,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.lg,
    ...Shadows.md,
  },

  searchButtonText: {
    color: Colors.light.background,
    fontSize: Typography.sizes.base,
    fontWeight: Typography.fontWeights.bold,
  },

  // Bookings Container
  bookingsContainer: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
  },

  // Stats Card
  statsCard: {
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
    ...Shadows.sm,
  },

  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },

  statContent: {
    flex: 1,
  },

  statNumber: {
    fontSize: Typography.sizes['3xl'],
    fontWeight: Typography.fontWeights.bold,
  },

  statLabel: {
    fontSize: Typography.sizes.sm,
    marginTop: -4,
  },

  // Booking Card
  bookingCard: {
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    ...Shadows.md,
  },

  // Route Section
  routeSection: {
    marginBottom: Spacing.md,
  },

  routeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },

  routeDot: {
    width: 32,
    height: 32,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
  },

  destinationDot: {
    backgroundColor: Colors.secondary.light + '30',
  },

  routeLine: {
    width: 2,
    height: 20,
    marginLeft: 15,
    marginVertical: Spacing.xs / 2,
  },

  cityText: {
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.fontWeights.bold,
  },

  divider: {
    height: 1,
    marginVertical: Spacing.md,
  },

  // Info Section
  infoSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },

  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  infoText: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.fontWeights.medium,
  },

  // Footer
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },

  driverSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },

  driverText: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.fontWeights.medium,
  },

  priceText: {
    fontSize: Typography.sizes.xl,
    fontWeight: Typography.fontWeights.bold,
  },

  // Actions Row
  actionsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },

  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.lg,
    borderWidth: BorderWidth.thin,
    minHeight: TouchTargets.minimum,
  },

  detailsButton: {
    // Dynamic colors applied inline
  },

  detailsButtonText: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.fontWeights.bold,
  },

  shareButton: {
    // Dynamic colors applied inline
  },

  shareButtonText: {
    color: Colors.secondary.main,
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.fontWeights.bold,
  },

  cancelButton: {
    // Dynamic colors applied inline
  },

  cancelButtonText: {
    color: Colors.error,
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.fontWeights.bold,
  },
});
