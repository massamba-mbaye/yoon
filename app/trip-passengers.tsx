import { IconSymbol } from '@/components/ui/icon-symbol';
import { db } from '@/config/firebase';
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
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { collection, doc, getDoc, getDocs, query, where } from 'firebase/firestore';
import { useEffect, useState, useCallback } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

interface Passenger {
  id: string;
  passengerName: string;
  passengerPhone: string;
  seatsBooked: number;
  totalPrice: number;
  status: string;
  createdAt: string;
}

interface Trip {
  departure: string;
  destination: string;
  date: string;
  time: string;
  availableSeats: number;
  price: number;
}

export default function TripPassengersScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const params = useLocalSearchParams<{ id?: string; departure?: string; destination?: string }>();
  const { id, departure, destination } = params;
  const router = useRouter();
  const [passengers, setPassengers] = useState<Passenger[]>([]);
  const [trip, setTrip] = useState<Trip | null>(null);
  const [loading, setLoading] = useState(true);

  const loadTripAndPassengers = useCallback(async (): Promise<void> => {
    if (!id) return;

    try {
      setLoading(true);

      const tripDoc = await getDoc(doc(db, 'trips', id));
      if (tripDoc.exists()) {
        setTrip(tripDoc.data() as Trip);
      }

      const q = query(
        collection(db, 'bookings'),
        where('tripId', '==', id),
        where('status', '==', 'confirmed')
      );

      const querySnapshot = await getDocs(q);
      const passengersData: Passenger[] = [];

      querySnapshot.forEach(docSnapshot => {
        passengersData.push({
          id: docSnapshot.id,
          ...docSnapshot.data(),
        } as Passenger);
      });

      passengersData.sort((a, b) => {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      });

      setPassengers(passengersData);
    } catch (error) {
      console.error('Erreur chargement passagers:', error);
      Alert.alert('Erreur', 'Impossible de charger les passagers');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadTripAndPassengers();
  }, [loadTripAndPassengers]);

  const handleCallPassenger = (phone: string): void => {
    void Linking.openURL(`tel:${phone}`);
  };

  const handleSMSPassenger = (phone: string): void => {
    void Linking.openURL(`sms:${phone}`);
  };

  const totalSeatsBooked = passengers.reduce((sum, p) => sum + p.seatsBooked, 0);
  const totalRevenue = passengers.reduce((sum, p) => sum + p.totalPrice, 0);

  if (loading) {
    return (
      <SafeAreaView
        edges={['top']}
        style={[styles.loadingContainer, { backgroundColor: colors.backgroundSecondary }]}
      >
        <ActivityIndicator size="large" color={colors.tint} />
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Chargement...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.container, { backgroundColor: colors.backgroundSecondary }]}
    >
      {/* Header */}
      <View
        style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border }]}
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
        <Text style={[styles.headerTitle, { color: colors.text }]}>Passagers</Text>
        <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
          {departure} → {destination}
        </Text>
      </View>

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Trip Info Card */}
        {trip && (
          <View style={[styles.tripInfoCard, { backgroundColor: colors.card }]}>
            <View style={styles.tripInfoRow}>
              <View style={styles.tripInfoItem}>
                <IconSymbol name="calendar" size={IconSizes.sm} color={colors.icon} />
                <Text style={[styles.tripInfoText, { color: colors.text }]}>{trip.date}</Text>
              </View>

              <View style={styles.tripInfoItem}>
                <IconSymbol name="clock.fill" size={IconSizes.sm} color={colors.icon} />
                <Text style={[styles.tripInfoText, { color: colors.text }]}>{trip.time}</Text>
              </View>
            </View>
          </View>
        )}

        {/* Stats Cards */}
        <View style={styles.statsGrid}>
          <View style={[styles.statCard, { backgroundColor: colors.card }]}>
            <View
              style={[
                styles.statIconContainer,
                { backgroundColor: colorScheme === 'dark' ? Colors.gray[800] : Colors.gray[100] },
              ]}
            >
              <IconSymbol name="person.fill" size={IconSizes.lg} color={colors.tint} />
            </View>
            <Text style={[styles.statNumber, { color: colors.text }]}>{passengers.length}</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              Passager{passengers.length > 1 ? 's' : ''}
            </Text>
          </View>

          <View style={[styles.statCard, { backgroundColor: colors.card }]}>
            <View
              style={[
                styles.statIconContainer,
                { backgroundColor: colorScheme === 'dark' ? Colors.gray[800] : Colors.gray[100] },
              ]}
            >
              <IconSymbol name="chair.fill" size={IconSizes.lg} color={Colors.secondary.main} />
            </View>
            <Text style={[styles.statNumber, { color: colors.text }]}>{totalSeatsBooked}</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              Place{totalSeatsBooked > 1 ? 's' : ''} réservée{totalSeatsBooked > 1 ? 's' : ''}
            </Text>
          </View>

          {trip && (
            <View style={[styles.statCard, { backgroundColor: colors.card }]}>
              <View
                style={[
                  styles.statIconContainer,
                  { backgroundColor: colorScheme === 'dark' ? Colors.gray[800] : Colors.gray[100] },
                ]}
              >
                <IconSymbol name="chair.fill" size={IconSizes.lg} color={Colors.accent.orange} />
              </View>
              <Text style={[styles.statNumber, { color: colors.text }]}>{trip.availableSeats}</Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                Restante{trip.availableSeats > 1 ? 's' : ''}
              </Text>
            </View>
          )}
        </View>

        {/* Revenue Card */}
        <View
          style={[
            styles.revenueCard,
            {
              backgroundColor: Colors.secondary.main + (colorScheme === 'dark' ? '20' : '10'),
              borderColor: Colors.secondary.main + (colorScheme === 'dark' ? '40' : '30'),
            },
          ]}
        >
          <View style={styles.revenueHeader}>
            <IconSymbol
              name="checkmark.circle.fill"
              size={IconSizes.md}
              color={Colors.secondary.main}
            />
            <Text style={[styles.revenueLabel, { color: colors.text }]}>Revenu total</Text>
          </View>
          <Text style={styles.revenueValue}>{totalRevenue} CFA</Text>
        </View>

        {/* Passengers List */}
        {passengers.length === 0 ? (
          <View style={styles.emptyState}>
            <View
              style={[
                styles.emptyIconContainer,
                { backgroundColor: colorScheme === 'dark' ? Colors.gray[800] : Colors.gray[100] },
              ]}
            >
              <IconSymbol name="person.fill" size={IconSizes.xl * 2} color={colors.textSecondary} />
            </View>
            <Text style={[styles.emptyText, { color: colors.text }]}>Aucune réservation</Text>
            <Text style={[styles.emptySubtext, { color: colors.textSecondary }]}>
              Les passagers qui réserveront ce trajet apparaîtront ici
            </Text>
          </View>
        ) : (
          <View style={styles.passengersSection}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Liste des passagers ({passengers.length})
            </Text>

            {passengers.map((passenger, index) => (
              <View
                key={passenger.id}
                style={[styles.passengerCard, { backgroundColor: colors.card }]}
              >
                {/* Header */}
                <View style={styles.passengerHeader}>
                  <View style={styles.passengerLeft}>
                    <View style={styles.avatar}>
                      <Text style={styles.avatarText}>
                        {passenger.passengerName.charAt(0).toUpperCase()}
                      </Text>
                    </View>

                    <View style={styles.passengerInfo}>
                      <Text style={[styles.passengerName, { color: colors.text }]}>
                        {passenger.passengerName}
                      </Text>
                      <Text style={[styles.passengerPhone, { color: colors.textSecondary }]}>
                        {passenger.passengerPhone}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>#{index + 1}</Text>
                  </View>
                </View>

                {/* Details */}
                <View style={styles.passengerDetails}>
                  <View style={styles.detailItem}>
                    <IconSymbol name="chair.fill" size={IconSizes.sm} color={colors.icon} />
                    <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>
                      Places réservées
                    </Text>
                    <Text style={[styles.detailValue, { color: colors.text }]}>
                      {passenger.seatsBooked}
                    </Text>
                  </View>

                  <View style={styles.detailItem}>
                    <Text
                      style={[
                        styles.priceIcon,
                        {
                          color: colors.text,
                          backgroundColor:
                            colorScheme === 'dark' ? Colors.gray[800] : Colors.gray[100],
                        },
                      ]}
                    >
                      CFA
                    </Text>
                    <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>
                      Montant payé
                    </Text>
                    <Text style={styles.priceValue}>{passenger.totalPrice}</Text>
                  </View>
                </View>

                {/* Actions */}
                <View style={styles.actionsRow}>
                  <TouchableOpacity
                    style={[
                      styles.actionButton,
                      styles.callButton,
                      {
                        backgroundColor: Colors.secondary.main + '20',
                        borderColor: Colors.secondary.main,
                      },
                    ]}
                    onPress={() => handleCallPassenger(passenger.passengerPhone)}
                    activeOpacity={0.7}
                    accessibilityLabel={`Appeler ${passenger.passengerName}`}
                    accessibilityRole="button"
                  >
                    <IconSymbol
                      name="phone.fill"
                      size={IconSizes.sm}
                      color={Colors.secondary.main}
                    />
                    <Text style={styles.callButtonText}>Appeler</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.actionButton,
                      styles.smsButton,
                      { backgroundColor: colors.tint + '20', borderColor: colors.tint },
                    ]}
                    onPress={() => handleSMSPassenger(passenger.passengerPhone)}
                    activeOpacity={0.7}
                    accessibilityLabel={`Envoyer un message à ${passenger.passengerName}`}
                    accessibilityRole="button"
                  >
                    <IconSymbol name="message.fill" size={IconSizes.sm} color={colors.tint} />
                    <Text style={[styles.smsButtonText, { color: colors.tint }]}>Message</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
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
    justifyContent: 'flex-start',
  },

  backBtnText: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.fontWeights.semibold,
  },

  headerTitle: {
    fontSize: Typography.sizes['2xl'],
    fontWeight: Typography.fontWeights.bold,
    marginBottom: Spacing.xs / 2,
    lineHeight: Typography.lineHeights.tight * Typography.sizes['2xl'],
  },

  headerSubtitle: {
    fontSize: Typography.sizes.base,
    lineHeight: Typography.lineHeights.normal * Typography.sizes.base,
  },

  // Content
  content: {
    flex: 1,
  },

  scrollContent: {
    paddingBottom: Spacing['2xl'],
  },

  // Trip Info Card
  tripInfoCard: {
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.lg,
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    ...Shadows.sm,
  },

  tripInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },

  tripInfoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },

  tripInfoText: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.fontWeights.medium,
    lineHeight: Typography.lineHeights.normal * Typography.sizes.sm,
  },

  // Stats Grid
  statsGrid: {
    flexDirection: 'row',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    marginTop: Spacing.lg,
  },

  statCard: {
    flex: 1,
    padding: Spacing.md,
    borderRadius: BorderRadius.xl,
    alignItems: 'center',
    ...Shadows.sm,
  },

  statIconContainer: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },

  statNumber: {
    fontSize: Typography.sizes['2xl'],
    fontWeight: Typography.fontWeights.bold,
    marginBottom: 2,
    lineHeight: Typography.lineHeights.tight * Typography.sizes['2xl'],
  },

  statLabel: {
    fontSize: Typography.sizes.xs,
    textAlign: 'center',
    lineHeight: Typography.lineHeights.normal * Typography.sizes.xs,
  },

  // Revenue Card
  revenueCard: {
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.lg,
    padding: Spacing.lg,
    borderRadius: BorderRadius.xl,
    borderWidth: BorderWidth.thin,
    alignItems: 'center',
  },

  revenueHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginBottom: Spacing.sm,
  },

  revenueLabel: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.fontWeights.semibold,
    lineHeight: Typography.lineHeights.normal * Typography.sizes.base,
  },

  revenueValue: {
    fontSize: Typography.sizes['3xl'],
    fontWeight: Typography.fontWeights.bold,
    color: Colors.secondary.main,
    lineHeight: Typography.lineHeights.tight * Typography.sizes['3xl'],
  },

  // Empty State
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
    marginTop: Spacing['2xl'],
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
    lineHeight: Typography.lineHeights.tight * Typography.sizes.xl,
  },

  emptySubtext: {
    fontSize: Typography.sizes.base,
    textAlign: 'center',
    lineHeight: Typography.lineHeights.relaxed * Typography.sizes.base,
  },

  // Passengers Section
  passengersSection: {
    paddingHorizontal: Spacing.lg,
    marginTop: Spacing.lg,
  },

  sectionTitle: {
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.fontWeights.bold,
    marginBottom: Spacing.md,
    lineHeight: Typography.lineHeights.tight * Typography.sizes.lg,
  },

  // Passenger Card
  passengerCard: {
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    ...Shadows.md,
  },

  passengerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },

  passengerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },

  avatar: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.primary.light,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },

  avatarText: {
    color: Colors.primary.dark,
    fontSize: Typography.sizes.xl,
    fontWeight: Typography.fontWeights.bold,
  },

  passengerInfo: {
    flex: 1,
  },

  passengerName: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.fontWeights.bold,
    marginBottom: 2,
    lineHeight: Typography.lineHeights.normal * Typography.sizes.base,
  },

  passengerPhone: {
    fontSize: Typography.sizes.sm,
    lineHeight: Typography.lineHeights.normal * Typography.sizes.sm,
  },

  badge: {
    backgroundColor: Colors.primary[50],
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs / 2,
    borderRadius: BorderRadius.md,
  },

  badgeText: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.primary.main,
  },

  // Passenger Details
  passengerDetails: {
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },

  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },

  detailLabel: {
    flex: 1,
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.fontWeights.medium,
  },

  detailValue: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.fontWeights.bold,
  },

  priceIcon: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.fontWeights.bold,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: BorderRadius.sm,
  },

  priceValue: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.secondary.main,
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

  callButton: {
    // Dynamic colors applied inline
  },

  callButtonText: {
    color: Colors.secondary.main,
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.fontWeights.bold,
  },

  smsButton: {
    // Dynamic colors applied inline
  },

  smsButtonText: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.fontWeights.bold,
  },
});
