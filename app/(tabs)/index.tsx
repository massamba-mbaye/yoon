import { LocationAutocompleteInput } from '@/components/LocationAutocompleteInput';
import { TripCard } from '@/components/TripCard';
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
import { calculateCarpoolingPrice } from '@/data/carpoolingPricing';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { calculateRoadDistance, LocationData } from '@/services/locationService';
import { haversineDistance, getCurrentLocation } from '@/services/hereMapsService';
import { useFocusEffect, useRouter } from 'expo-router';
import { collection, getDocs, query, where, orderBy, limit } from 'firebase/firestore';
import { useCallback, useEffect, useState } from 'react';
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
  departureLocation?: LocationData; // NEW: Required for route matching
  destinationLocation?: LocationData; // NEW: Required for route matching
  date: string;
  time: string;
  price: number;
  availableSeats: number;
  driverName: string;
  driverRating: number;
  driverTripsCount: number;
}

interface SearchSummary {
  distance: number | null;
  price: number | null;
  tripsCount: number;
}

export default function SearchScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const router = useRouter();
  const [departure, setDeparture] = useState('');
  const [destination, setDestination] = useState('');
  // Store full location data with coordinates for route-based matching
  const [departureLocation, setDepartureLocation] = useState<LocationData | null>(null);
  const [destinationLocation, setDestinationLocation] = useState<LocationData | null>(null);
  const [allTrips, setAllTrips] = useState<Trip[]>([]);
  const [filteredTrips, setFilteredTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);

  // NEW: Search state management
  const [searchPerformed, setSearchPerformed] = useState(false);
  const [searchSummary, setSearchSummary] = useState<SearchSummary | null>(null);
  const [compatibilityMap, setCompatibilityMap] = useState<Map<string, number>>(new Map());
  const [searching, setSearching] = useState(false);

  const loadTrips = useCallback(async (): Promise<void> => {
    try {
      setLoading(true);

      // Query only active trips with a limit for performance
      const tripsQuery = query(
        collection(db, 'trips'),
        where('status', '==', 'active'),
        orderBy('createdAt', 'desc'),
        limit(50)
      );

      const querySnapshot = await getDocs(tripsQuery);
      const tripsData: Trip[] = [];

      querySnapshot.forEach(docSnapshot => {
        const data = docSnapshot.data();
        // Only add trips with required fields
        if (data.departure && data.destination && data.driverName) {
          tripsData.push({
            id: docSnapshot.id,
            ...data,
          } as Trip);
        }
      });

      setAllTrips(tripsData);

      // Load nearby trips based on GPS location
      void loadNearbyTrips(tripsData);
    } catch (error) {
      console.error('Erreur lors du chargement des trajets:', error);
      Alert.alert('Erreur', 'Impossible de charger les trajets. Veuillez réessayer.');
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load trips near user's current location
  const loadNearbyTrips = useCallback(async (trips: Trip[]): Promise<void> => {
    try {
      const location = await getCurrentLocation();

      if (!location) {
        // Si pas de permission, afficher tous les trajets triés par date
        setFilteredTrips(trips);
        setSearchPerformed(true);
        return;
      }

      // Calculate distance for trips with location data
      const tripsWithDistance: { trip: Trip; distance: number }[] = [];

      for (const trip of trips) {
        // Check both departure and destination proximity
        let minDistance = Infinity;

        if (trip.departureLocation) {
          const distToDeparture = haversineDistance(
            { lat: location.latitude, lng: location.longitude },
            { lat: trip.departureLocation.latitude, lng: trip.departureLocation.longitude }
          );
          minDistance = Math.min(minDistance, distToDeparture);
        }

        if (trip.destinationLocation) {
          const distToDestination = haversineDistance(
            { lat: location.latitude, lng: location.longitude },
            { lat: trip.destinationLocation.latitude, lng: trip.destinationLocation.longitude }
          );
          minDistance = Math.min(minDistance, distToDestination);
        }

        if (minDistance !== Infinity) {
          tripsWithDistance.push({ trip, distance: minDistance });
        }
      }

      // Sort by proximity
      tripsWithDistance.sort((a, b) => a.distance - b.distance);

      // Create distance map for display
      const distanceMap = new Map<string, number>();
      tripsWithDistance.forEach(item => {
        distanceMap.set(item.trip.id, item.distance);
      });

      setFilteredTrips(tripsWithDistance.map(item => item.trip));
      setCompatibilityMap(distanceMap);
      setSearchPerformed(true);
    } catch (error) {
      console.error('Erreur lors du chargement des trajets proches:', error);
      // Fallback: show all trips
      setFilteredTrips(trips);
      setSearchPerformed(true);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadTrips();
    }, [loadTrips])
  );

  // NEW: Route-based search with auto-trigger
  const performSearch = useCallback(async (): Promise<void> => {
    if (!departureLocation || !destinationLocation) {
      return;
    }

    setSearching(true);

    try {
      // 1. Calculate distance between departure and destination
      const distance = await calculateRoadDistance(
        departureLocation.latitude,
        departureLocation.longitude,
        destinationLocation.latitude,
        destinationLocation.longitude
      );

      // 2. Calculate estimated price
      const price = distance ? calculateCarpoolingPrice(distance) : null;

      // 3. Calculate distance to destination for each trip and sort by proximity
      const tripsWithDistance: { trip: Trip; distance: number }[] = [];

      for (const trip of allTrips) {
        // Skip trips without destination location data
        if (!trip.destinationLocation) {
          continue;
        }

        // Calculate direct distance between searched destination and trip destination
        const distanceToDestination = haversineDistance(
          {
            lat: destinationLocation.latitude,
            lng: destinationLocation.longitude,
          },
          {
            lat: trip.destinationLocation.latitude,
            lng: trip.destinationLocation.longitude,
          }
        );

        tripsWithDistance.push({
          trip,
          distance: distanceToDestination,
        });
      }

      // Sort by distance (closest first)
      tripsWithDistance.sort((a, b) => a.distance - b.distance);

      // Extract sorted trips and create distance map
      const sortedTrips = tripsWithDistance.map(item => item.trip);
      const distanceMap = new Map<string, number>();
      tripsWithDistance.forEach(item => {
        distanceMap.set(item.trip.id, item.distance);
      });

      // 4. Update state
      setFilteredTrips(sortedTrips);
      setCompatibilityMap(distanceMap);
      setSearchSummary({
        distance,
        price,
        tripsCount: sortedTrips.length,
      });
      setSearchPerformed(true);
    } catch (error) {
      console.error('Erreur lors de la recherche:', error);
      Alert.alert('Erreur', 'Impossible de rechercher les trajets. Veuillez réessayer.');
    } finally {
      setSearching(false);
    }
  }, [departureLocation, destinationLocation, allTrips]);

  // Auto-search when both locations are selected
  useEffect(() => {
    if (departureLocation && destinationLocation) {
      void performSearch();
    }
  }, [departureLocation, destinationLocation, performSearch]);

  const handleReset = (): void => {
    setDeparture('');
    setDestination('');
    setDepartureLocation(null);
    setDestinationLocation(null);
    setFilteredTrips([]);
    setSearchPerformed(false);
    setSearchSummary(null);
    setCompatibilityMap(new Map());
  };

  const handleDepartureSelect = (location: LocationData): void => {
    setDeparture(location.shortName);
    setDepartureLocation(location);
    console.log('Départ sélectionné:', location);
  };

  const handleDestinationSelect = (location: LocationData): void => {
    setDestination(location.shortName);
    setDestinationLocation(location);
    console.log('Destination sélectionnée:', location);
  };

  const handleTripPress = (tripId: string): void => {
    router.push({
      pathname: '/trip-details',
      params: { id: tripId },
    });
  };

  if (loading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.tint} />
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
          Chargement des trajets...
        </Text>
      </View>
    );
  }

  return (
    <SafeAreaView edges={['top']} style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <IconSymbol name="magnifyingglass" size={IconSizes.xl} color={colors.tint} />
          <Text style={[styles.title, { color: colors.text }]}>Rechercher un trajet</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Trouvez le covoiturage parfait pour votre voyage
          </Text>
        </View>

        {/* Formulaire de recherche */}
        <View style={[styles.searchCard, { backgroundColor: colors.card }]}>
          <View style={styles.autocompleteWrapper1}>
            <LocationAutocompleteInput
              label="Départ"
              placeholder="D'où partez-vous ? (Ex: Dakar)"
              value={departure}
              onLocationSelect={handleDepartureSelect}
              iconName="location.fill"
              iconColor={colors.tint}
              autoFocus={false}
              showCurrentLocation={true}
            />
          </View>

          <View style={styles.autocompleteWrapper2}>
            <LocationAutocompleteInput
              label="Destination"
              placeholder="Où allez-vous ? (Ex: Thiès)"
              value={destination}
              onLocationSelect={handleDestinationSelect}
              iconName="location.fill"
              iconColor={Colors.secondary.main}
              showCurrentLocation={false}
            />
          </View>

          {searchPerformed && (
            <TouchableOpacity
              style={[
                styles.resetButton,
                { backgroundColor: colorScheme === 'dark' ? Colors.gray[700] : Colors.gray[200] },
              ]}
              onPress={handleReset}
              activeOpacity={0.7}
              accessibilityLabel="Réinitialiser la recherche"
              accessibilityRole="button"
            >
              <Text
                style={[
                  styles.resetButtonText,
                  { color: colorScheme === 'dark' ? Colors.gray[300] : Colors.gray[700] },
                ]}
              >
                Nouvelle recherche
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Search Summary */}
        {searchPerformed && searchSummary && (
          <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
            <View style={styles.summaryHeader}>
              <IconSymbol name="paperplane.fill" size={IconSizes.md} color={colors.tint} />
              <Text style={[styles.summaryTitle, { color: colors.text }]}>
                Résumé de votre recherche
              </Text>
            </View>

            <View style={styles.summaryContent}>
              <View style={styles.summaryRow}>
                <IconSymbol name="location.fill" size={IconSizes.sm} color={Colors.primary.main} />
                <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>De:</Text>
                <Text
                  style={[styles.summaryValue, { color: colors.text }]}
                  numberOfLines={1}
                  ellipsizeMode="tail"
                >
                  {departure}
                </Text>
              </View>

              <View style={styles.summaryRow}>
                <IconSymbol
                  name="location.fill"
                  size={IconSizes.sm}
                  color={Colors.secondary.main}
                />
                <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>À:</Text>
                <Text
                  style={[styles.summaryValue, { color: colors.text }]}
                  numberOfLines={1}
                  ellipsizeMode="tail"
                >
                  {destination}
                </Text>
              </View>

              {searchSummary.distance && (
                <View style={styles.summaryRow}>
                  <IconSymbol name="arrow.right" size={IconSizes.sm} color={colors.icon} />
                  <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>
                    Distance:
                  </Text>
                  <Text style={[styles.summaryValue, { color: colors.text }]}>
                    {searchSummary.distance} km
                  </Text>
                </View>
              )}

              {searchSummary.price && (
                <View style={styles.summaryRow}>
                  <IconSymbol name="ticket.fill" size={IconSizes.sm} color={colors.icon} />
                  <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>
                    Prix estimé:
                  </Text>
                  <Text style={[styles.summaryValue, { color: Colors.primary.main }]}>
                    {searchSummary.price} FCFA
                  </Text>
                </View>
              )}

              <View style={[styles.summaryDivider, { backgroundColor: colors.border }]} />

              <View style={styles.summaryFooter}>
                <IconSymbol name="car.fill" size={IconSizes.sm} color={colors.tint} />
                <Text style={[styles.summaryTripsCount, { color: colors.text }]}>
                  {searchSummary.tripsCount} trajet{searchSummary.tripsCount > 1 ? 's' : ''}{' '}
                  disponible{searchSummary.tripsCount > 1 ? 's' : ''}
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* Loading state during search */}
        {searching && (
          <View style={styles.searchingContainer}>
            <ActivityIndicator size="large" color={colors.tint} />
            <Text style={[styles.searchingText, { color: colors.textSecondary }]}>
              Recherche de trajets proches...
            </Text>
          </View>
        )}

        {/* Liste des trajets - only shown after search */}
        {searchPerformed && !searching && filteredTrips.length > 0 && (
          <View style={styles.tripsSection}>
            <Text style={[styles.resultsCount, { color: colors.textSecondary }]}>
              {filteredTrips.length} trajet{filteredTrips.length > 1 ? 's' : ''} trouvé
              {filteredTrips.length > 1 ? 's' : ''} • Triés par proximité
            </Text>
            {filteredTrips.map(trip => (
              <TripCard
                key={trip.id}
                trip={trip}
                onPress={() => handleTripPress(trip.id)}
                dropOffDistance={compatibilityMap.get(trip.id)}
              />
            ))}
          </View>
        )}

        {/* No trips found message */}
        {searchPerformed && !searching && filteredTrips.length === 0 && (
          <View style={styles.noTripsContainer}>
            <View
              style={[
                styles.noTripsIconContainer,
                {
                  backgroundColor: colorScheme === 'dark' ? Colors.gray[800] : Colors.gray[100],
                },
              ]}
            >
              <IconSymbol
                name="exclamationmark.triangle"
                size={IconSizes['2xl']}
                color={Colors.accent.orange}
              />
            </View>
            <Text style={[styles.noTripsTitle, { color: colors.text }]}>Aucun trajet trouvé</Text>
            <Text style={[styles.noTripsMessage, { color: colors.textSecondary }]}>
              Nous n&apos;avons pas trouvé de trajet correspondant à votre recherche.
            </Text>
            <View style={styles.noTripsSuggestions}>
              <Text style={[styles.noTripsSuggestionsTitle, { color: colors.text }]}>
                Essayez de:
              </Text>
              <Text style={[styles.noTripsSuggestion, { color: colors.textSecondary }]}>
                • Rechercher à une autre date
              </Text>
              <Text style={[styles.noTripsSuggestion, { color: colors.textSecondary }]}>
                • Élargir votre zone de recherche
              </Text>
              <Text style={[styles.noTripsSuggestion, { color: colors.textSecondary }]}>
                • Vérifier vos destinations
              </Text>
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },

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

  header: {
    alignItems: 'center',
    paddingVertical: Spacing['2xl'],
    paddingHorizontal: Spacing.lg,
  },

  title: {
    fontSize: Typography.sizes['2xl'],
    fontWeight: Typography.fontWeights.bold,
    marginTop: Spacing.md,
    marginBottom: Spacing.sm,
  },

  subtitle: {
    fontSize: Typography.sizes.base,
    textAlign: 'center',
  },

  searchCard: {
    marginHorizontal: Spacing.lg,
    padding: Spacing.lg,
    borderRadius: BorderRadius.xl,
    marginBottom: Spacing.xl, // Extra space for dropdown
    zIndex: 100, // Ensure search card is above other content
    ...Shadows.md,
  },

  autocompleteWrapper1: {
    zIndex: 20, // Higher z-index for first input (appears on top)
  },

  autocompleteWrapper2: {
    zIndex: 10, // Lower z-index for second input
  },

  inputGroup: {
    marginBottom: Spacing.md,
  },

  inputLabelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },

  label: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.fontWeights.semibold,
    marginLeft: Spacing.sm,
  },

  input: {
    borderWidth: BorderWidth.thin,
    borderRadius: BorderRadius.lg,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    fontSize: Typography.sizes.base,
    lineHeight: Typography.lineHeights.normal * Typography.sizes.base,
    minHeight: TouchTargets.minimum,
  },

  buttonGroup: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: Spacing.lg,
  },

  searchButton: {
    flex: 1,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.primary.main,
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
    minHeight: TouchTargets.minimum,
  },

  searchButtonText: {
    color: Colors.light.background,
    fontSize: Typography.sizes.base,
    fontWeight: Typography.fontWeights.bold,
  },

  resetButton: {
    flex: 1,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
    minHeight: TouchTargets.minimum,
  },

  resetButtonText: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.fontWeights.bold,
  },

  tripsSection: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.lg,
    zIndex: 1, // Lower z-index so dropdown appears above
  },

  resultsCount: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.fontWeights.semibold,
    marginBottom: Spacing.md,
  },

  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing['2xl'],
  },

  emptyStateText: {
    fontSize: Typography.sizes.base,
    textAlign: 'center',
    marginTop: Spacing.md,
  },

  // Search Summary Card
  summaryCard: {
    marginHorizontal: Spacing.lg,
    padding: Spacing.lg,
    borderRadius: BorderRadius.xl,
    marginBottom: Spacing.lg,
    ...Shadows.md,
  },

  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
    gap: Spacing.sm,
  },

  summaryTitle: {
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.fontWeights.bold,
  },

  summaryContent: {
    gap: Spacing.sm,
  },

  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },

  summaryLabel: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.fontWeights.medium,
  },

  summaryValue: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.fontWeights.semibold,
  },

  summaryDivider: {
    height: 1,
    marginVertical: Spacing.sm,
  },

  summaryFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },

  summaryTripsCount: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.fontWeights.bold,
  },

  // Searching state
  searchingContainer: {
    paddingVertical: Spacing['2xl'],
    alignItems: 'center',
    justifyContent: 'center',
  },

  searchingText: {
    marginTop: Spacing.md,
    fontSize: Typography.sizes.base,
  },

  // No trips found
  noTripsContainer: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing['2xl'],
    alignItems: 'center',
  },

  noTripsIconContainer: {
    width: 80,
    height: 80,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.lg,
  },

  noTripsTitle: {
    fontSize: Typography.sizes.xl,
    fontWeight: Typography.fontWeights.bold,
    marginBottom: Spacing.sm,
    textAlign: 'center',
  },

  noTripsMessage: {
    fontSize: Typography.sizes.base,
    textAlign: 'center',
    marginBottom: Spacing.lg,
  },

  noTripsSuggestions: {
    alignSelf: 'stretch',
    marginTop: Spacing.md,
  },

  noTripsSuggestionsTitle: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.fontWeights.semibold,
    marginBottom: Spacing.sm,
  },

  noTripsSuggestion: {
    fontSize: Typography.sizes.sm,
    marginBottom: Spacing.xs,
  },
});
