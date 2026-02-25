// components/PassengerStatsCard.tsx

import { IconSymbol } from '@/components/ui/icon-symbol';
import { BorderRadius, Colors, Shadows, Spacing, Typography } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Booking } from '@/types/models';
import { StyleSheet, Text, View } from 'react-native';

interface Props {
  booking: Booking;
}

const getReliabilityColor = (score: number): string => {
  if (score >= 80) return Colors.success;
  if (score >= 60) return Colors.warning;
  return Colors.error;
};

const getReliabilityLabel = (score: number): string => {
  if (score >= 90) return 'Excellent';
  if (score >= 80) return 'Fiable';
  if (score >= 60) return 'Moyen';
  return 'Risqué';
};

export function PassengerStatsCard({ booking }: Props) {
  const colorScheme = useColorScheme();
  const theme = Colors[colorScheme ?? 'light'];
  const reliabilityColor = getReliabilityColor(booking.passengerReliabilityScore);

  return (
    <View style={[styles.card, { backgroundColor: theme.card }]}>
      {/* Header : nom + badge fiabilité */}
      <View style={styles.header}>
        <View style={styles.nameRow}>
          <View style={[styles.avatar, { backgroundColor: Colors.primary[100] }]}>
            <Text style={[styles.avatarText, { color: Colors.primary.main }]}>
              {booking.passengerName.charAt(0).toUpperCase()}
            </Text>
          </View>
          <View>
            <Text style={[styles.name, { color: theme.text }]}>{booking.passengerName}</Text>
            <Text style={[styles.phone, { color: theme.textSecondary }]}>
              {booking.passengerPhone}
            </Text>
          </View>
        </View>

        <View style={[styles.reliabilityBadge, { backgroundColor: reliabilityColor }]}>
          <Text style={styles.reliabilityText}>
            {booking.passengerReliabilityScore}%{' '}
            {getReliabilityLabel(booking.passengerReliabilityScore)}
          </Text>
        </View>
      </View>

      {/* Stats */}
      <View style={styles.stats}>
        <View style={styles.statItem}>
          <IconSymbol name="star.fill" size={14} color={Colors.accent.orange} />
          <Text style={[styles.statText, { color: theme.text }]}>
            {booking.passengerRating.toFixed(1)}/5
          </Text>
        </View>

        <View style={styles.statItem}>
          <IconSymbol name="ticket.fill" size={14} color={Colors.primary.main} />
          <Text style={[styles.statText, { color: theme.text }]}>
            {booking.passengerTripsCount || 0} trajets
          </Text>
        </View>

        <View style={styles.statItem}>
          <IconSymbol name="chair.fill" size={14} color={Colors.secondary.main} />
          <Text style={[styles.statText, { color: theme.text }]}>
            {booking.seatsBooked} place{booking.seatsBooked > 1 ? 's' : ''}
          </Text>
        </View>
      </View>

      {/* Alerte annulations si > 20% */}
      {booking.passengerCancellationRate > 20 && (
        <View style={styles.warning}>
          <IconSymbol name="exclamationmark.triangle.fill" size={14} color={Colors.warning} />
          <Text style={styles.warningText}>
            {booking.passengerCancellationRate}% d&apos;annulations
          </Text>
        </View>
      )}

      {/* Montant */}
      <View style={[styles.priceRow, { borderTopColor: theme.border }]}>
        <Text style={[styles.priceLabel, { color: theme.textSecondary }]}>Total</Text>
        <Text style={[styles.priceValue, { color: theme.text }]}>
          {booking.totalPrice.toLocaleString('fr-FR')} FCFA
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.md,
    ...Shadows.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.fontWeights.bold,
  },
  name: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.fontWeights.semibold,
  },
  phone: {
    fontSize: Typography.sizes.xs,
    marginTop: 2,
  },
  reliabilityBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
  },
  reliabilityText: {
    color: '#fff',
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.fontWeights.bold,
  },
  stats: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.sm,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statText: {
    fontSize: Typography.sizes.sm,
  },
  warning: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: '#FFF3CD',
    padding: Spacing.sm,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
  },
  warningText: {
    fontSize: Typography.sizes.xs,
    color: '#856404',
    fontWeight: Typography.fontWeights.medium,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    marginTop: Spacing.xs,
  },
  priceLabel: {
    fontSize: Typography.sizes.sm,
  },
  priceValue: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.fontWeights.bold,
  },
});
