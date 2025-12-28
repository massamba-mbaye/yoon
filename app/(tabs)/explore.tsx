import { IconSymbol } from '@/components/ui/icon-symbol';
import { auth, db } from '@/config/firebase';
import { BorderRadius, Colors, IconSizes, Shadows, Spacing, Typography } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { FirestoreUserData } from '@/types/global';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useRouter } from 'expo-router';
import { addDoc, collection, doc, getDoc } from 'firebase/firestore';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

export default function PublishScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const router = useRouter();
  const [departure, setDeparture] = useState('');
  const [destination, setDestination] = useState('');
  const [date, setDate] = useState(new Date());
  const [time, setTime] = useState(new Date());
  const [price, setPrice] = useState('');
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

  const handlePublish = async (): Promise<void> => {
    if (!departure || !destination || !price || !seats) {
      Alert.alert('Erreur', 'Veuillez remplir tous les champs');
      return;
    }

    const priceNum = parseFloat(price);
    const seatsNum = parseInt(seats, 10);

    if (isNaN(priceNum) || priceNum <= 0) {
      Alert.alert('Erreur', 'Le prix doit être un nombre valide');
      return;
    }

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

      const userDoc = await getDoc(doc(db, 'users', user.uid));
      const userData = userDoc.exists() ? (userDoc.data() as FirestoreUserData) : null;

      await addDoc(collection(db, 'trips'), {
        departure: departure.trim(),
        destination: destination.trim(),
        date: formatDate(date),
        time: formatTime(time),
        price: priceNum,
        availableSeats: seatsNum,
        totalSeats: seatsNum,
        driverId: user.uid,
        driverName: userData?.name || 'Utilisateur',
        driverRating: userData?.rating || 0,
        driverTripsCount: userData?.tripsCount || 0,
        status: 'active',
        createdAt: new Date().toISOString(),
      });

      setDeparture('');
      setDestination('');
      setDate(new Date());
      setTime(new Date());
      setPrice('');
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
    <ScrollView
      style={[styles.container, { backgroundColor: colors.backgroundSecondary }]}
      showsVerticalScrollIndicator={false}
    >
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
        <View style={styles.inputGroup}>
          <View style={styles.labelContainer}>
            <IconSymbol name="location.fill" size={IconSizes.sm} color={colors.tint} />
            <Text style={[styles.label, { color: colors.text }]}>Ville de départ</Text>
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
            placeholder="Ex: Dakar"
            placeholderTextColor={colors.textSecondary}
            value={departure}
            onChangeText={setDeparture}
            editable={!loading}
          />
        </View>

        {/* Destination */}
        <View style={styles.inputGroup}>
          <View style={styles.labelContainer}>
            <IconSymbol name="location.fill" size={IconSizes.sm} color={Colors.secondary.main} />
            <Text style={[styles.label, { color: colors.text }]}>Ville d&apos;arrivée</Text>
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
            placeholder="Ex: Thiès"
            placeholderTextColor={colors.textSecondary}
            value={destination}
            onChangeText={setDestination}
            editable={!loading}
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
            <Text style={[styles.dateButtonText, { color: colors.text }]}>{formatDate(date)}</Text>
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
            <Text style={[styles.dateButtonText, { color: colors.text }]}>{formatTime(time)}</Text>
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

        {/* Prix */}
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
            placeholder="Ex: 2500"
            placeholderTextColor={colors.textSecondary}
            keyboardType="numeric"
            value={price}
            onChangeText={setPrice}
            editable={!loading}
          />
          <Text style={[styles.hint, { color: colors.textSecondary }]}>
            Prix recommandé basé sur le carburant et les péages
          </Text>
        </View>

        {/* Places */}
        <View style={styles.inputGroup}>
          <View style={styles.labelContainer}>
            <IconSymbol name="chair.fill" size={IconSizes.sm} color={colors.icon} />
            <Text style={[styles.label, { color: colors.text }]}>Nombre de places disponibles</Text>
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
        <Text style={[styles.infoText, { color: colors.text }]}>
          • Soyez précis sur les horaires{'\n'}• Indiquez le point de rendez-vous{'\n'}• Répondez
          rapidement aux demandes{'\n'}• Soyez ponctuel et courtois
        </Text>
      </View>

      <View style={styles.bottomSpacer} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  // Header
  header: {
    padding: Spacing.xl,
    paddingTop: Spacing['2xl'] + 20,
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
});
