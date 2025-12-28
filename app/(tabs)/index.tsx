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
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useFocusEffect, useRouter } from 'expo-router';
import { collection, getDocs, query, where, orderBy, limit } from 'firebase/firestore';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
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
}

export default function SearchScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const router = useRouter();
  const [departure, setDeparture] = useState('');
  const [destination, setDestination] = useState('');
  const [allTrips, setAllTrips] = useState<Trip[]>([]);
  const [filteredTrips, setFilteredTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);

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
      setFilteredTrips(tripsData);
    } catch (error) {
      console.error('Erreur lors du chargement des trajets:', error);
      Alert.alert('Erreur', 'Impossible de charger les trajets. Veuillez réessayer.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadTrips();
    }, [loadTrips])
  );

  const handleSearch = (trips: Trip[] = allTrips): void => {
    let filtered = trips;

    if (departure.trim() !== '') {
      filtered = filtered.filter(trip =>
        trip.departure.toLowerCase().includes(departure.toLowerCase())
      );
    }

    if (destination.trim() !== '') {
      filtered = filtered.filter(trip =>
        trip.destination.toLowerCase().includes(destination.toLowerCase())
      );
    }

    setFilteredTrips(filtered);
  };

  const handleReset = (): void => {
    setDeparture('');
    setDestination('');
    setFilteredTrips(allTrips);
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
          <View style={styles.inputGroup}>
            <View style={styles.inputLabelContainer}>
              <IconSymbol name="location.fill" size={IconSizes.sm} color={colors.tint} />
              <Text style={[styles.label, { color: colors.text }]}>Départ</Text>
            </View>
            <TextInput
              style={[
                styles.input,
                {
                  borderColor: colors.border,
                  color: colors.text,
                  backgroundColor: colors.background,
                },
              ]}
              placeholder="Ex: Dakar"
              placeholderTextColor={colors.textSecondary}
              value={departure}
              onChangeText={setDeparture}
            />
          </View>

          <View style={styles.inputGroup}>
            <View style={styles.inputLabelContainer}>
              <IconSymbol name="location.fill" size={IconSizes.sm} color={Colors.secondary.main} />
              <Text style={[styles.label, { color: colors.text }]}>Destination</Text>
            </View>
            <TextInput
              style={[
                styles.input,
                {
                  borderColor: colors.border,
                  color: colors.text,
                  backgroundColor: colors.background,
                },
              ]}
              placeholder="Ex: Thiès"
              placeholderTextColor={colors.textSecondary}
              value={destination}
              onChangeText={setDestination}
            />
          </View>

          <View style={styles.buttonGroup}>
            <TouchableOpacity
              style={styles.searchButton}
              onPress={() => handleSearch()}
              activeOpacity={0.7}
              accessibilityLabel="Rechercher des trajets"
              accessibilityRole="button"
            >
              <Text style={styles.searchButtonText}>Rechercher</Text>
            </TouchableOpacity>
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
                Réinitialiser
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Liste des trajets */}
        {filteredTrips.length > 0 ? (
          <View style={styles.tripsSection}>
            <Text style={[styles.resultsCount, { color: colors.textSecondary }]}>
              {filteredTrips.length} trajet{filteredTrips.length > 1 ? 's' : ''} trouvé
              {filteredTrips.length > 1 ? 's' : ''}
            </Text>
            {filteredTrips.map(trip => (
              <TripCard key={trip.id} trip={trip} onPress={() => handleTripPress(trip.id)} />
            ))}
          </View>
        ) : (
          <View style={styles.emptyState}>
            <IconSymbol name="car" size={IconSizes['2xl']} color={colors.textSecondary} />
            <Text style={[styles.emptyStateText, { color: colors.textSecondary }]}>
              {allTrips.length === 0
                ? 'Aucun trajet disponible pour le moment'
                : 'Aucun trajet ne correspond à votre recherche'}
            </Text>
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
    ...Shadows.md,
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
});
