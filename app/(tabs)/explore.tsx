import { LocationAutocompleteInput } from '@/components/LocationAutocompleteInput';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { auth, db } from '@/config/firebase';
import { BorderRadius, Colors, IconSizes, Shadows, Spacing, Typography } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { calculateRoadDistance, LocationData } from '@/services/locationService';
import { CreditService } from '@/services/credit/creditService';
import { FirestoreUserData } from '@/types/global';
import { User, TripStatus } from '@/types/models';
import { calculateCarpoolingPrice } from '@/data/carpoolingPricing';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useRouter } from 'expo-router';
import { addDoc, collection, doc, getDoc } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function PublishScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const router = useRouter();
  const [departure, setDeparture] = useState('');
  const [destination, setDestination] = useState('');
  const [departureLocation, setDepartureLocation] = useState<LocationData | null>(null);
  const [destinationLocation, setDestinationLocation] = useState<LocationData | null>(null);
  const [date, setDate] = useState(new Date());
  const [time, setTime] = useState(new Date());
  const [calculatedDistance, setCalculatedDistance] = useState<number | null>(null);
  const [calculatedPrice, setCalculatedPrice] = useState<number | null>(null);
  const [calculating, setCalculating] = useState(false);
  const [seats, setSeats] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [loading, setLoading] = useState(false);

  const formatDate = (date: Date): string => {
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  };

  const formatTime = (time: Date): string => {
    return time.toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const onDateChange = (_event: DateTimePickerEvent, selectedDate?: Date): void => {
    setShowDatePicker(false);
    if (selectedDate) {
      setDate(selectedDate);
    }
  };

  const onTimeChange = (_event: DateTimePickerEvent, selectedTime?: Date): void => {
    setShowTimePicker(false);
    if (selectedTime) {
      setTime(selectedTime);
    }
  };

  const handleDepartureSelect = (location: LocationData): void => {
    setDeparture(location.shortName);
    setDepartureLocation(location);
  };

  const handleDestinationSelect = (location: LocationData): void => {
    setDestination(location.shortName);
    setDestinationLocation(location);
  };

  // Auto-calculate price when both locations are selected
  useEffect(() => {
    const calculatePrice = async (): Promise<void> => {
      if (departureLocation && destinationLocation) {
        setCalculating(true);
        try {
          const distance = await calculateRoadDistance(
            departureLocation.latitude,
            departureLocation.longitude,
            destinationLocation.latitude,
            destinationLocation.longitude
          );

          if (distance) {
            const price = calculateCarpoolingPrice(distance);
            setCalculatedDistance(distance);
            setCalculatedPrice(price);
          } else {
            setCalculatedDistance(null);
            setCalculatedPrice(null);
          }
        } catch (error) {
          console.error('Error calculating price:', error);
          setCalculatedDistance(null);
          setCalculatedPrice(null);
        } finally {
          setCalculating(false);
        }
      } else {
        setCalculatedDistance(null);
        setCalculatedPrice(null);
      }
    };

    void calculatePrice();
  }, [departureLocation, destinationLocation]);

  const handlePublish = async (): Promise<void> => {
    if (!departure || !destination || !seats) {
      Alert.alert('Erreur', 'Veuillez remplir tous les champs');
      return;
    }

    if (!departureLocation || !destinationLocation) {
      Alert.alert(
        'Erreur',
        "Veuillez sélectionner les villes de départ et d'arrivée dans la liste"
      );
      return;
    }

    if (!calculatedPrice) {
      Alert.alert('Erreur', "Le prix n'a pas pu être calculé. Veuillez vérifier vos destinations.");
      return;
    }

    // Departure and destination must be different
    if (departureLocation.placeId && destinationLocation.placeId &&
        departureLocation.placeId === destinationLocation.placeId) {
      Alert.alert('Erreur', 'Le départ et la destination doivent être différents');
      return;
    }

    const seatsNum = parseInt(seats, 10);

    if (isNaN(seatsNum) || seatsNum <= 0 || seatsNum > 8) {
      Alert.alert('Erreur', 'Le nombre de places doit être entre 1 et 8');
      return;
    }

    try {
      setLoading(true);

      const user = auth.currentUser;
      if (!user) {
        Alert.alert('Erreur', 'Vous devez être connecté pour publier un trajet');
        return;
      }

      // CRITIQUE: Vérifier que l'utilisateur existe dans Firestore
      const userDoc = await getDoc(doc(db, 'users', user.uid));

      if (!userDoc.exists()) {
        Alert.alert(
          'Compte introuvable',
          "Votre compte n'existe pas dans notre base de données. Veuillez vous reconnecter."
        );
        await auth.signOut();
        router.replace('/auth');
        return;
      }

      const userData = userDoc.data() as FirestoreUserData & Partial<User>;

      // Check if driver is suspended
      if (userData.suspendedUntil) {
        const suspendedUntil = new Date(userData.suspendedUntil);
        if (suspendedUntil > new Date()) {
          Alert.alert(
            'Compte suspendu',
            `Votre compte est suspendu jusqu'au ${suspendedUntil.toLocaleDateString('fr-FR')} ` +
              'en raison d\'annulations répétées.'
          );
          return;
        }
      }

      // Check driver has enough credit to cover at least one booking's commission
      const requiredCredit = CreditService.calculateRequiredCredit(calculatedPrice, seatsNum);
      const creditCheck = await CreditService.canPublishTrip(user.uid, calculatedPrice, seatsNum);

      if (!creditCheck.canPublish) {
        Alert.alert(
          'Crédit insuffisant',
          `Vous avez besoin de ${requiredCredit.toLocaleString('fr-FR')} FCFA de crédit pour ` +
            `publier ce trajet.\nSolde actuel : ${creditCheck.currentBalance.toLocaleString('fr-FR')} FCFA.\n` +
            `Manque : ${creditCheck.missingCredit.toLocaleString('fr-FR')} FCFA.`
        );
        return;
      }

      const now = new Date().toISOString();

      await addDoc(collection(db, 'trips'), {
        departure: departure.trim(),
        destination: destination.trim(),
        departureLocation: {
          address: departureLocation.address,
          latitude: departureLocation.latitude,
          longitude: departureLocation.longitude,
          placeId: departureLocation.placeId,
          shortName: departureLocation.shortName,
        },
        destinationLocation: {
          address: destinationLocation.address,
          latitude: destinationLocation.latitude,
          longitude: destinationLocation.longitude,
          placeId: destinationLocation.placeId,
          shortName: destinationLocation.shortName,
        },
        date: formatDate(date),
        time: formatTime(time),
        price: calculatedPrice,
        distance: calculatedDistance,
        availableSeats: seatsNum,
        totalSeats: seatsNum,
        driverId: user.uid,
        driverName: userData?.name || 'Utilisateur',
        driverPhone: userData?.phone || '',
        driverRating: userData?.rating || 0,
        driverTripsCount: userData?.tripsCount || 0,
        status: TripStatus.UPCOMING,
        requiredCredit,
        creditReserved: 0,
        creditStatus: 'sufficient',
        createdAt: now,
        updatedAt: now,
      });

      setDeparture('');
      setDestination('');
      setDepartureLocation(null);
      setDestinationLocation(null);
      setDate(new Date());
      setTime(new Date());
      setCalculatedDistance(null);
      setCalculatedPrice(null);
      setSeats('');

      Alert.alert('Succès', 'Votre trajet a été publié avec succès !', [
        {
          text: 'OK',
          onPress: () => router.replace('/my-trips'),
        },
      ]);
    } catch (error) {
      console.error('Erreur lors de la publication:', error);
      Alert.alert('Erreur', 'Impossible de publier le trajet. Veuillez réessayer.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.container, { backgroundColor: colors.backgroundSecondary }]}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView showsVerticalScrollIndicator={false}>
          {/* Header */}
          <View style={styles.header}>
            <IconSymbol name="plus.circle.fill" size={IconSizes.xl} color={colors.tint} />
            <Text style={[styles.title, { color: colors.text }]}>Publier un trajet</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              Partagez votre véhicule et économisez sur vos frais
            </Text>
          </View>

          {/* Formulaire */}
          <View style={[styles.form, { backgroundColor: colors.card }]}>
            {/* Départ */}
            <View style={[styles.inputGroup, styles.autocompleteWrapper1]}>
              <LocationAutocompleteInput
                label="Ville de départ *"
                placeholder="Ex: Dakar"
                value={departure}
                onLocationSelect={handleDepartureSelect}
                iconName="location.fill"
                iconColor={colors.tint}
                showCurrentLocation={true}
              />
            </View>

            {/* Destination */}
            <View style={[styles.inputGroup, styles.autocompleteWrapper2]}>
              <LocationAutocompleteInput
                label="Ville d'arrivée *"
                placeholder="Ex: Thiès"
                value={destination}
                onLocationSelect={handleDestinationSelect}
                iconName="location.fill"
                iconColor={Colors.secondary.main}
                showCurrentLocation={false}
              />
            </View>

            {/* Date */}
            <View style={styles.inputGroup}>
              <View style={styles.labelContainer}>
                <IconSymbol name="calendar" size={IconSizes.sm} color={colors.icon} />
                <Text style={[styles.label, { color: colors.text }]}>Date du voyage</Text>
                <Text style={styles.required}>*</Text>
              </View>
              <TouchableOpacity
                style={[
                  styles.dateButton,
                  { borderColor: colors.border, backgroundColor: colors.background },
                ]}
                onPress={() => setShowDatePicker(true)}
                disabled={loading}
              >
                <Text style={[styles.dateButtonText, { color: colors.text }]}>
                  {formatDate(date)}
                </Text>
                <IconSymbol name="chevron.right" size={IconSizes.sm} color={colors.textSecondary} />
              </TouchableOpacity>

              {showDatePicker && (
                <DateTimePicker
                  value={date}
                  mode="date"
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  onChange={onDateChange}
                  minimumDate={new Date()}
                />
              )}
            </View>

            {/* Heure */}
            <View style={styles.inputGroup}>
              <View style={styles.labelContainer}>
                <IconSymbol name="clock.fill" size={IconSizes.sm} color={colors.icon} />
                <Text style={[styles.label, { color: colors.text }]}>Heure de départ</Text>
                <Text style={styles.required}>*</Text>
              </View>
              <TouchableOpacity
                style={[
                  styles.dateButton,
                  { borderColor: colors.border, backgroundColor: colors.background },
                ]}
                onPress={() => setShowTimePicker(true)}
                disabled={loading}
              >
                <Text style={[styles.dateButtonText, { color: colors.text }]}>
                  {formatTime(time)}
                </Text>
                <IconSymbol name="chevron.right" size={IconSizes.sm} color={colors.textSecondary} />
              </TouchableOpacity>

              {showTimePicker && (
                <DateTimePicker
                  value={time}
                  mode="time"
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  onChange={onTimeChange}
                  is24Hour={true}
                />
              )}
            </View>

            {/* Prix calculé automatiquement */}
            <View style={styles.inputGroup}>
              <View style={styles.labelContainer}>
                <Text
                  style={[
                    styles.priceIcon,
                    {
                      color: colors.text,
                      backgroundColor: colorScheme === 'dark' ? Colors.gray[700] : Colors.gray[100],
                    },
                  ]}
                >
                  CFA
                </Text>
                <Text style={[styles.label, { color: colors.text }]}>Prix par passager</Text>
              </View>

              {calculating ? (
                <View style={[styles.calculatingCard, { backgroundColor: colors.background }]}>
                  <ActivityIndicator size="small" color={colors.tint} />
                  <Text style={[styles.calculatingText, { color: colors.textSecondary }]}>
                    Calcul du prix en cours...
                  </Text>
                </View>
              ) : calculatedPrice ? (
                <View
                  style={[
                    styles.priceCard,
                    {
                      backgroundColor: Colors.primary.main + (colorScheme === 'dark' ? '20' : '10'),
                      borderColor: Colors.primary.main + (colorScheme === 'dark' ? '40' : '30'),
                    },
                  ]}
                >
                  <View style={styles.priceCardContent}>
                    <IconSymbol name="star.fill" size={IconSizes.md} color={Colors.primary.main} />
                    <View style={styles.priceInfo}>
                      <Text style={[styles.priceAmount, { color: colors.text }]}>
                        {calculatedPrice.toLocaleString('fr-FR')} FCFA
                      </Text>
                      {calculatedDistance && (
                        <Text style={[styles.priceDistance, { color: colors.textSecondary }]}>
                          Basé sur {Math.round(calculatedDistance)} km
                        </Text>
                      )}
                    </View>
                    <View style={[styles.autoBadge, { backgroundColor: Colors.primary.main }]}>
                      <Text style={styles.autoBadgeText}>AUTO</Text>
                    </View>
                  </View>
                </View>
              ) : (
                <View
                  style={[
                    styles.nopriceCard,
                    {
                      backgroundColor: colors.background,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text style={[styles.noPriceText, { color: colors.textSecondary }]}>
                    Sélectionnez les villes de départ et d&apos;arrivée pour calculer le prix
                  </Text>
                </View>
              )}

              <Text style={[styles.hint, { color: colors.textSecondary }]}>
                Le prix est calculé automatiquement selon la distance réelle
              </Text>
            </View>

            {/* Places */}
            <View style={styles.inputGroup}>
              <View style={styles.labelContainer}>
                <IconSymbol name="chair.fill" size={IconSizes.sm} color={colors.icon} />
                <Text style={[styles.label, { color: colors.text }]}>
                  Nombre de places disponibles
                </Text>
                <Text style={styles.required}>*</Text>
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
                placeholder="Ex: 3"
                placeholderTextColor={colors.textSecondary}
                keyboardType="numeric"
                value={seats}
                onChangeText={setSeats}
                editable={!loading}
                maxLength={1}
              />
              <Text style={[styles.hint, { color: colors.textSecondary }]}>Maximum 8 places</Text>
            </View>

            {/* Bouton de publication */}
            <TouchableOpacity
              style={[styles.publishButton, loading && styles.publishButtonDisabled]}
              onPress={handlePublish}
              disabled={loading}
              activeOpacity={0.7}
            >
              {loading ? (
                <ActivityIndicator color={Colors.light.background} />
              ) : (
                <View style={styles.publishButtonContent}>
                  <IconSymbol
                    name="checkmark.circle.fill"
                    size={IconSizes.md}
                    color={Colors.light.background}
                  />
                  <Text style={styles.publishButtonText}>Publier le trajet</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>

          {/* Information card */}
          <View
            style={[
              styles.infoCard,
              {
                backgroundColor: Colors.info + (colorScheme === 'dark' ? '20' : '10'),
                borderColor: Colors.info + (colorScheme === 'dark' ? '40' : '30'),
              },
            ]}
          >
            <View style={styles.infoHeader}>
              <IconSymbol name="info.circle.fill" size={IconSizes.md} color={Colors.info} />
              <Text style={styles.infoTitle}>Conseils pour publier</Text>
            </View>
            <Text style={[styles.infoText, { color: colors.text }]} numberOfLines={6}>
              • Soyez précis sur les horaires{'\n'}• Indiquez le point de rendez-vous{'\n'}•
              Répondez rapidement aux demandes{'\n'}• Soyez ponctuel et courtois
            </Text>
          </View>

          <View style={styles.bottomSpacer} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  // Header
  header: {
    padding: Spacing.xl,
    paddingTop: Spacing['2xl'],
    paddingBottom: Spacing.lg,
    alignItems: 'center',
  },

  title: {
    fontSize: Typography.sizes['3xl'],
    fontWeight: Typography.fontWeights.bold,
    marginTop: Spacing.md,
    marginBottom: Spacing.xs,
  },

  subtitle: {
    fontSize: Typography.sizes.base,
    textAlign: 'center',
  },

  // Form
  form: {
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
    padding: Spacing.lg,
    borderRadius: BorderRadius.xl,
    ...Shadows.md,
  },

  inputGroup: {
    marginBottom: Spacing.lg,
  },

  autocompleteWrapper1: {
    zIndex: 20, // Higher z-index for first input (appears on top)
  },

  autocompleteWrapper2: {
    zIndex: 10, // Lower z-index for second input
  },

  labelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginBottom: Spacing.sm,
  },

  label: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.fontWeights.semibold,
    flex: 1,
  },

  required: {
    fontSize: Typography.sizes.sm,
    color: Colors.error,
    fontWeight: Typography.fontWeights.bold,
  },

  priceIcon: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.fontWeights.bold,
    paddingHorizontal: Spacing.xs,
    paddingVertical: 2,
    borderRadius: BorderRadius.sm,
  },

  input: {
    borderWidth: 1,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    fontSize: Typography.sizes.base,
  },

  hint: {
    fontSize: Typography.sizes.xs,
    marginTop: Spacing.xs,
    fontStyle: 'italic',
  },

  dateButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
  },

  dateButtonText: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.fontWeights.medium,
  },

  publishButton: {
    backgroundColor: Colors.primary.main,
    padding: Spacing.md + 2,
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.sm,
    ...Shadows.lg,
  },

  publishButtonDisabled: {
    backgroundColor: Colors.gray[400],
  },

  publishButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },

  publishButtonText: {
    color: Colors.light.background,
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.fontWeights.bold,
  },

  // Info Card
  infoCard: {
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
    padding: Spacing.lg,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
  },

  infoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },

  infoTitle: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.info,
  },

  infoText: {
    fontSize: Typography.sizes.sm,
    lineHeight: Typography.lineHeights.relaxed * Typography.sizes.sm,
  },

  bottomSpacer: {
    height: Spacing['2xl'],
  },

  // Calculated Price Display
  calculatingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.gray[300],
    borderStyle: 'dashed',
  },

  calculatingText: {
    fontSize: Typography.sizes.sm,
    fontStyle: 'italic',
  },

  priceCard: {
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    padding: Spacing.md,
  },

  priceCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },

  priceInfo: {
    flex: 1,
  },

  priceAmount: {
    fontSize: Typography.sizes.xl,
    fontWeight: Typography.fontWeights.bold,
  },

  priceDistance: {
    fontSize: Typography.sizes.xs,
    marginTop: 2,
  },

  autoBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.sm,
  },

  autoBadgeText: {
    color: Colors.light.background,
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.fontWeights.bold,
  },

  nopriceCard: {
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    padding: Spacing.md,
    borderStyle: 'dashed',
  },

  noPriceText: {
    fontSize: Typography.sizes.sm,
    fontStyle: 'italic',
    textAlign: 'center',
  },
});
