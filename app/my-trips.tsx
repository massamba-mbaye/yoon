import { TripCard } from '@/components/TripCard';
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
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useRouter } from 'expo-router';
import { collection, deleteDoc, doc, getDocs, query, where } from 'firebase/firestore';
import { useEffect, useState, useCallback } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

interface Trip {
  id: string;
  departure: string;
  destination: string;
  date: string;
  time: string;
  price: number;
  availableSeats: number;
  driverName: string;
  driverRating: number;
  driverTripsCount: number;
  driverId?: string;
}

export default function MyTripsScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const router = useRouter();
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);

  const loadMyTrips = useCallback(async (): Promise<void> => {
    try {
      setLoading(true);
      const user = auth.currentUser;

      if (!user) {
        router.replace('/auth');
        return;
      }

      const q = query(collection(db, 'trips'), where('driverId', '==', user.uid));

      const querySnapshot = await getDocs(q);
      const tripsData: Trip[] = [];

      querySnapshot.forEach(docSnapshot => {
        const data = docSnapshot.data();
        tripsData.push({
          id: docSnapshot.id,
          ...data,
        } as Trip);
      });

      tripsData.sort((a, b) => {
        return new Date(b.date).getTime() - new Date(a.date).getTime();
      });

      setTrips(tripsData);
    } catch (error) {
      console.error('Erreur chargement trajets:', error);
      Alert.alert('Erreur', 'Impossible de charger vos trajets. Veuillez réessayer.');
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadMyTrips();
  }, [loadMyTrips]);

  const handleDeleteTrip = (tripId: string): void => {
    Alert.alert('Supprimer le trajet', 'Êtes-vous sûr de vouloir supprimer ce trajet ?', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteDoc(doc(db, 'trips', tripId));
            setTrips(trips.filter(t => t.id !== tripId));
            Alert.alert('Succès', 'Trajet supprimé');
          } catch (error) {
            console.error('Erreur suppression:', error);
            Alert.alert('Erreur', 'Impossible de supprimer le trajet');
          }
        },
      },
    ]);
  };

  const handleViewPassengers = (tripId: string, departure: string, destination: string): void => {
    router.push({
      pathname: '/trip-passengers',
      params: { id: tripId, departure, destination },
    });
  };

  const handleTripPress = (tripId: string): void => {
    router.push({
      pathname: '/trip-details',
      params: { id: tripId },
    });
  };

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
        <Text style={[styles.headerTitle, { color: colors.text }]}>Mes trajets publiés</Text>
      </View>

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {trips.length === 0 ? (
          <View style={styles.emptyState}>
            <View
              style={[
                styles.emptyIconContainer,
                { backgroundColor: colorScheme === 'dark' ? Colors.gray[800] : Colors.gray[100] },
              ]}
            >
              <IconSymbol name="car.fill" size={IconSizes.xl * 2} color={colors.textSecondary} />
            </View>
            <Text style={[styles.emptyText, { color: colors.text }]}>Aucun trajet publié</Text>
            <Text style={[styles.emptySubtext, { color: colors.textSecondary }]}>
              Publiez votre premier trajet pour commencer à partager vos voyages
            </Text>
            <TouchableOpacity
              style={styles.publishButton}
              onPress={() => router.push('/(tabs)/explore')}
              activeOpacity={0.7}
              accessibilityLabel="Publier un nouveau trajet"
              accessibilityRole="button"
            >
              <IconSymbol
                name="plus.circle.fill"
                size={IconSizes.md}
                color={Colors.light.background}
              />
              <Text style={styles.publishButtonText}>Publier un trajet</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.tripsContainer}>
            <View style={[styles.statsCard, { backgroundColor: colors.card }]}>
              <View style={styles.statItem}>
                <IconSymbol name="car.fill" size={IconSizes.lg} color={colors.tint} />
                <View style={styles.statContent}>
                  <Text style={[styles.statNumber, { color: colors.text }]}>{trips.length}</Text>
                  <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                    Trajet{trips.length > 1 ? 's' : ''} publié{trips.length > 1 ? 's' : ''}
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.tripsList}>
              {trips.map(trip => (
                <View key={trip.id} style={styles.tripCardWrapper}>
                  <TripCard
                    trip={{
                      ...trip,
                      driver: {
                        name: trip.driverName,
                        rating: trip.driverRating,
                        tripsCount: trip.driverTripsCount,
                      },
                    }}
                    onPress={() => handleTripPress(trip.id)}
                  />

                  {/* Actions */}
                  <View style={styles.actionsRow}>
                    <TouchableOpacity
                      style={[
                        styles.actionButton,
                        styles.viewButton,
                        { backgroundColor: colors.tint + '20', borderColor: colors.tint },
                      ]}
                      onPress={() =>
                        handleViewPassengers(trip.id, trip.departure, trip.destination)
                      }
                      activeOpacity={0.7}
                      accessibilityLabel="Voir les passagers de ce trajet"
                      accessibilityRole="button"
                    >
                      <IconSymbol name="person.fill" size={IconSizes.sm} color={colors.tint} />
                      <Text style={[styles.viewButtonText, { color: colors.tint }]}>Passagers</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.actionButton,
                        styles.deleteButton,
                        {
                          backgroundColor: Colors.error + (colorScheme === 'dark' ? '20' : '10'),
                          borderColor: Colors.error,
                        },
                      ]}
                      onPress={() => handleDeleteTrip(trip.id)}
                      activeOpacity={0.7}
                      accessibilityLabel="Supprimer ce trajet"
                      accessibilityRole="button"
                    >
                      <IconSymbol name="trash.fill" size={IconSizes.sm} color={Colors.error} />
                      <Text style={styles.deleteButtonText}>Supprimer</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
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
    lineHeight: Typography.lineHeights.tight * Typography.sizes.xl,
  },

  emptySubtext: {
    fontSize: Typography.sizes.base,
    textAlign: 'center',
    marginBottom: Spacing.xl,
    lineHeight: Typography.lineHeights.relaxed * Typography.sizes.base,
    paddingHorizontal: Spacing.lg,
  },

  publishButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.primary.main,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.lg,
    minHeight: TouchTargets.minimum,
    ...Shadows.md,
  },

  publishButtonText: {
    color: Colors.light.background,
    fontSize: Typography.sizes.base,
    fontWeight: Typography.fontWeights.bold,
  },

  // Trips Container
  tripsContainer: {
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
    lineHeight: Typography.lineHeights.tight * Typography.sizes['3xl'],
  },

  statLabel: {
    fontSize: Typography.sizes.sm,
    marginTop: -4,
    lineHeight: Typography.lineHeights.normal * Typography.sizes.sm,
  },

  // Trips List
  tripsList: {
    gap: Spacing.lg,
  },

  tripCardWrapper: {
    marginBottom: Spacing.sm,
  },

  // Actions Row
  actionsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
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

  viewButton: {
    // Dynamic colors applied inline
  },

  viewButtonText: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.fontWeights.bold,
  },

  deleteButton: {
    // Dynamic colors applied inline
  },

  deleteButtonText: {
    color: Colors.error,
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.fontWeights.bold,
  },
});
