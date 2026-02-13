import { IconSymbol } from '@/components/ui/icon-symbol';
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
import { AuthService } from '@/services/authService';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  Vibration,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type SetupStep = 'create' | 'confirm';

export default function PinSetupScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string; password?: string }>();
  const email = params.email;
  const password = params.password;

  const [step, setStep] = useState<SetupStep>('create');
  const [firstPin, setFirstPin] = useState('');
  const [currentPin, setCurrentPin] = useState('');
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [biometricType, setBiometricType] = useState('');
  const [shakeAnimation, setShakeAnimation] = useState(false);

  useEffect(() => {
    void checkBiometric();
  }, []);

  const checkBiometric = async (): Promise<void> => {
    const available = await AuthService.isBiometricAvailable();
    if (available) {
      setBiometricAvailable(true);
      const type = await AuthService.getBiometricType();
      setBiometricType(type);
    }
  };

  const handleNumberPress = (number: string): void => {
    if (currentPin.length < 4) {
      const newPin = currentPin + number;
      setCurrentPin(newPin);

      // Quand 4 chiffres sont saisis
      if (newPin.length === 4) {
        handlePinComplete(newPin);
      }
    }
  };

  const handleDelete = (): void => {
    setCurrentPin(currentPin.slice(0, -1));
  };

  const handlePinComplete = (pin: string): void => {
    if (step === 'create') {
      // Première saisie
      setFirstPin(pin);
      setStep('confirm');
      setCurrentPin('');
    } else {
      // Confirmation
      if (pin === firstPin) {
        // PIN confirmé, sauvegarder
        void savePin(pin);
      } else {
        // Erreur : les PIN ne correspondent pas
        setShakeAnimation(true);
        Vibration.vibrate(400);
        setTimeout(() => {
          setShakeAnimation(false);
          setCurrentPin('');
        }, 500);
        Alert.alert('Erreur', 'Les codes PIN ne correspondent pas. Réessayez.', [
          {
            text: 'OK',
            onPress: () => {
              setStep('create');
              setFirstPin('');
            },
          },
        ]);
      }
    }
  };

  const savePin = async (pin: string): Promise<void> => {
    try {
      if (!email || !password) {
        Alert.alert('Erreur', 'Informations de connexion manquantes');
        return;
      }

      await AuthService.savePin(pin, email, password);

      // Proposer d'activer la biométrie
      if (biometricAvailable) {
        Alert.alert(
          'Activer ' + biometricType + ' ?',
          `Voulez-vous utiliser ${biometricType} pour une connexion encore plus rapide ?`,
          [
            {
              text: 'Non merci',
              style: 'cancel',
              onPress: () => finishSetup(),
            },
            {
              text: 'Activer',
              onPress: async () => {
                await AuthService.setBiometricEnabled(true);
                finishSetup();
              },
            },
          ]
        );
      } else {
        finishSetup();
      }
    } catch (error) {
      console.error('Erreur sauvegarde PIN:', error);
      Alert.alert('Erreur', 'Impossible de sauvegarder le PIN');
    }
  };

  const finishSetup = (): void => {
    Alert.alert('Succès', 'Votre code PIN a été configuré avec succès !', [
      {
        text: 'OK',
        onPress: () => router.replace('/(tabs)'),
      },
    ]);
  };

  const handleSkip = (): void => {
    Alert.alert(
      'Passer cette étape ?',
      'Vous devrez utiliser votre email et mot de passe pour vous connecter.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Passer',
          style: 'destructive',
          onPress: () => router.replace('/(tabs)'),
        },
      ]
    );
  };

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={[styles.container, { backgroundColor: colors.backgroundSecondary }]}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View
            style={[
              styles.logoContainer,
              {
                backgroundColor:
                  colorScheme === 'dark' ? Colors.primary.dark + '30' : Colors.primary[50],
              },
            ]}
          >
            <IconSymbol name="lock.fill" size={IconSizes.xl * 2} color={Colors.primary.main} />
          </View>
          <Text style={[styles.title, { color: colors.text }]}>Configurez votre PIN</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {step === 'create' ? 'Créez un code PIN à 4 chiffres' : 'Confirmez votre code PIN'}
          </Text>
        </View>

        {/* Progress Indicator */}
        <View style={styles.progressContainer}>
          <View style={[styles.progressDot, styles.progressDotActive]} />
          <View
            style={[
              styles.progressDot,
              { backgroundColor: colors.border },
              step === 'confirm' && styles.progressDotActive,
            ]}
          />
        </View>

        {/* PIN Dots */}
        <View style={[styles.dotsContainer, shakeAnimation && styles.shake]}>
          {[0, 1, 2, 3].map(index => (
            <View
              key={index}
              style={[
                styles.dot,
                { borderColor: colors.border },
                currentPin.length > index && styles.dotFilled,
              ]}
            />
          ))}
        </View>

        {/* Numeric Keypad */}
        <View style={styles.keypad}>
          <View style={styles.row}>
            {['1', '2', '3'].map(num => (
              <TouchableOpacity
                key={num}
                style={[styles.key, { backgroundColor: colors.card }]}
                onPress={() => handleNumberPress(num)}
                activeOpacity={0.7}
                accessibilityLabel={`Chiffre ${num}`}
                accessibilityRole="button"
              >
                <Text style={[styles.keyText, { color: colors.text }]}>{num}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.row}>
            {['4', '5', '6'].map(num => (
              <TouchableOpacity
                key={num}
                style={[styles.key, { backgroundColor: colors.card }]}
                onPress={() => handleNumberPress(num)}
                activeOpacity={0.7}
                accessibilityLabel={`Chiffre ${num}`}
                accessibilityRole="button"
              >
                <Text style={[styles.keyText, { color: colors.text }]}>{num}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.row}>
            {['7', '8', '9'].map(num => (
              <TouchableOpacity
                key={num}
                style={[styles.key, { backgroundColor: colors.card }]}
                onPress={() => handleNumberPress(num)}
                activeOpacity={0.7}
                accessibilityLabel={`Chiffre ${num}`}
                accessibilityRole="button"
              >
                <Text style={[styles.keyText, { color: colors.text }]}>{num}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.row}>
            <View style={styles.key} />

            <TouchableOpacity
              style={[styles.key, { backgroundColor: colors.card }]}
              onPress={() => handleNumberPress('0')}
              activeOpacity={0.7}
              accessibilityLabel="Chiffre 0"
              accessibilityRole="button"
            >
              <Text style={[styles.keyText, { color: colors.text }]}>0</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.key, { backgroundColor: colors.card }]}
              onPress={handleDelete}
              activeOpacity={0.7}
              accessibilityLabel="Effacer"
              accessibilityRole="button"
            >
              <IconSymbol name="delete.left" size={IconSizes.lg} color={colors.icon} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Skip Button */}
        <TouchableOpacity
          style={styles.skipButton}
          onPress={handleSkip}
          activeOpacity={0.7}
          accessibilityLabel="Passer cette étape"
          accessibilityRole="button"
        >
          <Text style={[styles.skipText, { color: colors.textSecondary }]}>Passer cette étape</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  scrollContent: {
    flexGrow: 1,
    paddingVertical: Spacing.lg,
    paddingBottom: Spacing['2xl'],
  },

  // Header
  header: {
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },

  logoContainer: {
    width: 100,
    height: 100,
    borderRadius: BorderRadius['2xl'],
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.lg,
    ...Shadows.xl,
  },

  title: {
    fontSize: Typography.sizes['2xl'],
    fontWeight: Typography.fontWeights.bold,
    marginBottom: Spacing.xs,
  },

  subtitle: {
    fontSize: Typography.sizes.base,
    textAlign: 'center',
    paddingHorizontal: Spacing.xl,
  },

  // Progress
  progressContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.sm,
    marginVertical: Spacing.lg,
  },

  progressDot: {
    width: 8,
    height: 8,
    borderRadius: BorderRadius.full,
  },

  progressDotActive: {
    backgroundColor: Colors.primary.main,
    width: 24,
  },

  // PIN Dots
  dotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.md,
    marginVertical: Spacing['2xl'],
  },

  dot: {
    width: 20,
    height: 20,
    borderRadius: BorderRadius.full,
    borderWidth: BorderWidth.thin,
    backgroundColor: 'transparent',
  },

  dotFilled: {
    backgroundColor: Colors.primary.main,
    borderColor: Colors.primary.main,
  },

  shake: {
    // Animation définie via transform dans le code si nécessaire
  },

  // Keypad
  keypad: {
    paddingHorizontal: Spacing.xl,
    gap: Spacing.md,
  },

  row: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.md,
  },

  key: {
    width: 80,
    height: 80,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: TouchTargets.minimum,
    ...Shadows.md,
  },

  keyText: {
    fontSize: Typography.sizes['3xl'],
    fontWeight: Typography.fontWeights.semibold,
  },

  // Skip Button
  skipButton: {
    alignItems: 'center',
    paddingVertical: Spacing.md,
    minHeight: TouchTargets.minimum,
  },

  skipText: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.fontWeights.medium,
  },
});
