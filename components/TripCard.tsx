import { IconSymbol } from '@/components/ui/icon-symbol';
import { BorderRadius, Colors, IconSizes, Shadows, Spacing, Typography } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface Driver {
  name: string;
  rating: number;
  tripsCount: number;
}

interface Trip {
  id: string;
  departure: string;
  destination: string;
  date: string;
  time: string;
  price: number;
  availableSeats: number;
  driver?: Driver;
  // Support for flat structure from Firestore
  driverName?: string;
  driverRating?: number;
  driverTripsCount?: number;
}

interface TripCardProps {
  trip: Trip;
  onPress: () => void;
  dropOffDistance?: number; // NEW: Distance from passenger destination to route (in km)
}

export function TripCard({ trip, onPress, dropOffDistance }: TripCardProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];

  // Normalize driver data - support both nested and flat structures
  const driver: Driver = trip.driver || {
    name: trip.driverName || 'Conducteur',
    rating: trip.driverRating || 0,
    tripsCount: trip.driverTripsCount || 0,
  };
  return (
    <TouchableOpacity
      style={[
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
        },
      ]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      {/* En-tête avec itinéraire et prix */}
      <View style={styles.header}>
        <View style={styles.routeContainer}>
          <View
            style={[
              styles.locationBadge,
              { backgroundColor: colorScheme === 'dark' ? Colors.gray[800] : Colors.gray[100] },
            ]}
          >
            <IconSymbol name="location.fill" size={IconSizes.xs} color={Colors.primary.main} />
            <Text
              style={[styles.cityText, { color: colors.text }]}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {trip.departure}
            </Text>
          </View>

          <View style={styles.arrowContainer}>
            <IconSymbol name="arrow.right" size={IconSizes.sm} color={colors.icon} />
          </View>

          <View
            style={[
              styles.locationBadge,
              { backgroundColor: colorScheme === 'dark' ? Colors.gray[800] : Colors.gray[100] },
            ]}
          >
            <IconSymbol name="location.fill" size={IconSizes.xs} color={Colors.secondary.main} />
            <Text
              style={[styles.cityText, { color: colors.text }]}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {trip.destination}
            </Text>
          </View>
        </View>

        <View style={styles.priceContainer}>
          <Text style={styles.priceAmount}>{trip.price}</Text>
          <Text style={[styles.priceCurrency, { color: colors.textSecondary }]}>CFA</Text>
        </View>
      </View>

      {/* Séparateur */}
      <View style={[styles.divider, { backgroundColor: colors.border }]} />

      {/* Détails du trajet */}
      <View style={styles.details}>
        <View style={styles.detailItem}>
          <IconSymbol name="calendar" size={IconSizes.sm} color={colors.icon} />
          <Text style={[styles.detailText, { color: colors.text }]}>{trip.date}</Text>
        </View>

        <View style={styles.detailItem}>
          <IconSymbol name="clock.fill" size={IconSizes.sm} color={colors.icon} />
          <Text style={[styles.detailText, { color: colors.text }]}>{trip.time}</Text>
        </View>

        <View style={styles.detailItem}>
          <IconSymbol
            name="chair.fill"
            size={IconSizes.sm}
            color={trip.availableSeats > 0 ? Colors.secondary.main : Colors.error}
          />
          <Text
            style={[
              styles.detailText,
              { color: colors.text },
              trip.availableSeats === 0 && styles.noSeatsText,
            ]}
          >
            {trip.availableSeats} {trip.availableSeats > 1 ? 'places' : 'place'}
          </Text>
        </View>
      </View>

      {/* Séparateur */}
      <View style={[styles.divider, { backgroundColor: colors.border }]} />

      {/* Drop-off distance warning (if applicable) */}
      {dropOffDistance !== undefined && dropOffDistance > 0 && (
        <>
          <View
            style={[
              styles.dropOffWarning,
              {
                backgroundColor:
                  colorScheme === 'dark'
                    ? Colors.accent.orange + '20'
                    : Colors.accent.orange + '15',
              },
            ]}
          >
            <IconSymbol name="info.circle.fill" size={IconSizes.sm} color={Colors.accent.orange} />
            <Text style={[styles.dropOffText, { color: Colors.accent.orange }]}>
              Dépôt possible à environ {dropOffDistance.toFixed(1)} km de votre destination
            </Text>
          </View>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
        </>
      )}

      {/* Informations conducteur */}
      <View style={styles.footer}>
        <View style={styles.driverInfo}>
          <View
            style={[
              styles.avatar,
              {
                backgroundColor:
                  colorScheme === 'dark' ? Colors.primary.dark + '40' : Colors.primary.light,
              },
            ]}
          >
            <Text
              style={[
                styles.avatarText,
                { color: colorScheme === 'dark' ? Colors.primary.light : Colors.primary.dark },
              ]}
            >
              {driver.name.charAt(0).toUpperCase()}
            </Text>
          </View>

          <View style={styles.driverDetails}>
            <Text style={[styles.driverName, { color: colors.text }]} numberOfLines={1}>
              {driver.name}
            </Text>

            <View style={styles.driverStats}>
              <View style={styles.statItem}>
                <IconSymbol name="star.fill" size={IconSizes.xs} color={Colors.accent.orange} />
                <Text style={[styles.statText, { color: colors.textSecondary }]}>
                  {driver.rating.toFixed(1)}
                </Text>
              </View>

              <Text style={[styles.statSeparator, { color: colors.icon }]}>•</Text>

              <Text style={[styles.statText, { color: colors.textSecondary }]}>
                {driver.tripsCount} trajet{driver.tripsCount > 1 ? 's' : ''}
              </Text>
            </View>
          </View>
        </View>

        {/* Badge de disponibilité */}
        {trip.availableSeats === 0 ? (
          <View
            style={[
              styles.fullBadge,
              { backgroundColor: colorScheme === 'dark' ? Colors.gray[800] : Colors.gray[100] },
            ]}
          >
            <Text style={[styles.fullBadgeText, { color: colors.textSecondary }]}>Complet</Text>
          </View>
        ) : (
          <View
            style={[
              styles.availableBadge,
              {
                backgroundColor:
                  colorScheme === 'dark' ? Colors.primary.dark + '40' : Colors.primary[50],
              },
            ]}
          >
            <IconSymbol name="chevron.right" size={IconSizes.sm} color={Colors.primary.main} />
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: BorderRadius.xl,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    ...Shadows.md,
  },

  // En-tête
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.md,
  },

  routeContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginRight: Spacing.sm,
  },

  locationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.md,
    gap: Spacing.xs,
  },

  cityText: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.fontWeights.semibold,
  },

  arrowContainer: {
    marginHorizontal: Spacing.xs,
  },

  priceContainer: {
    alignItems: 'flex-end',
  },

  priceAmount: {
    fontSize: Typography.sizes['2xl'],
    fontWeight: Typography.fontWeights.bold,
    color: Colors.primary.main,
  },

  priceCurrency: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.fontWeights.medium,
    marginTop: -Spacing.xs,
  },

  // Séparateur
  divider: {
    height: 1,
    marginVertical: Spacing.sm,
  },

  // Détails
  details: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },

  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },

  detailText: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.fontWeights.medium,
  },

  noSeatsText: {
    color: Colors.error,
  },

  // Drop-off distance warning
  dropOffWarning: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.sm,
    borderRadius: BorderRadius.md,
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },

  dropOffText: {
    flex: 1,
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.fontWeights.medium,
  },

  // Footer conducteur
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  driverInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },

  avatar: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.sm,
  },

  avatarText: {
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.fontWeights.bold,
  },

  driverDetails: {
    flex: 1,
  },

  driverName: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.fontWeights.semibold,
    marginBottom: 2,
  },

  driverStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },

  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },

  statText: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.fontWeights.medium,
  },

  statSeparator: {
    fontSize: Typography.sizes.xs,
  },

  // Badges de disponibilité
  fullBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.md,
  },

  fullBadgeText: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.fontWeights.semibold,
  },

  availableBadge: {
    width: 32,
    height: 32,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
