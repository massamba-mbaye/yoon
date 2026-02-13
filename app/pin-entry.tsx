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
import { useRouter } from 'expo-router';
import { useEffect, useState, useCallback } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  Vibration,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function PinEntryScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const router = useRouter();
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [shakeAnimation, setShakeAnimation] = useState(false);

  const handleBiometricLogin = useCallback(async (): Promise<void> => {
    setLoading(true);
    const result = await AuthService.loginWithBiometric();
    setLoading(false);

    if (result.success) {
      router.replace('/(tabs)');
    } else if (result.error && result.error !== 'Authentification annulée') {
      Alert.alert('Erreur', result.error);
    }
  }, [router]);

  const checkBiometric = useCallback(async (): Promise<void> => {
    const available = await AuthService.isBiometricAvailable();
    const enabled = await AuthService.isBiometricEnabled();

    if (available && enabled) {
      setBiometricAvailable(true);

      // Proposer biométrie automatiquement
      void handleBiometricLogin();
    }
  }, [handleBiometricLogin]);

  useEffect(() => {
    void checkBiometric();
  }, [checkBiometric]);

  const handleNumberPress = (number: string): void => {
    if (pin.length < 4) {
      const newPin = pin + number;
      setPin(newPin);

      // Vérifier le PIN quand 4 chiffres sont saisis
      if (newPin.length === 4) {
        void verifyPin(newPin);
      }
    }
  };

  const handleDelete = (): void => {
    setPin(pin.slice(0, -1));
  };

  const verifyPin = async (pinToVerify: string): Promise<void> => {
    setLoading(true);

    const result = await AuthService.loginWithPin(pinToVerify);

    if (result.success) {
      setLoading(false);
      router.replace('/(tabs)');
    } else {
      setLoading(false);
      // Animation de secousse
      setShakeAnimation(true);
      Vibration.vibrate(400);
      setTimeout(() => {
        setShakeAnimation(false);
        setPin('');
      }, 500);

      Alert.alert('Erreur', 'PIN incorrect');
    }
  };

  const handleForgotPin = (): void => {
    router.push('/auth');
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
            <IconSymbol name="car.fill" size={IconSizes.xl * 2} color={Colors.primary.main} />
          </View>
          <Text style={styles.title}>Yoon</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Entrez votre code PIN
          </Text>
        </View>

        {/* PIN Dots */}
        <View style={[styles.dotsContainer, shakeAnimation && styles.shake]}>
          {[0, 1, 2, 3].map(index => (
            <View
              key={index}
              style={[
                styles.dot,
                { borderColor: colors.border },
                pin.length > index && styles.dotFilled,
              ]}
            />
          ))}
        </View>

        {loading && (
          <ActivityIndicator size="large" color={Colors.primary.main} style={styles.loader} />
        )}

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
            {/* Bouton biométrie */}
            {biometricAvailable ? (
              <TouchableOpacity
                style={[styles.key, { backgroundColor: colors.card }]}
                onPress={handleBiometricLogin}
                activeOpacity={0.7}
                accessibilityLabel="Connexion biométrique"
                accessibilityRole="button"
              >
                <IconSymbol name="faceid" size={IconSizes.lg} color={Colors.primary.main} />
              </TouchableOpacity>
            ) : (
              <View style={styles.key} />
            )}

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

        {/* Forgot PIN */}
        <TouchableOpacity
          style={styles.forgotButton}
          onPress={handleForgotPin}
          activeOpacity={0.7}
          accessibilityLabel="PIN oublié ?"
          accessibilityRole="button"
        >
          <Text style={styles.forgotText}>PIN oublié ?</Text>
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
    fontSize: Typography.sizes['4xl'],
    fontWeight: Typography.fontWeights.bold,
    color: Colors.primary.main,
    marginBottom: Spacing.xs,
  },

  subtitle: {
    fontSize: Typography.sizes.lg,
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

  loader: {
    marginVertical: Spacing.md,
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

  // Forgot Button
  forgotButton: {
    alignItems: 'center',
    paddingVertical: Spacing.md,
    minHeight: TouchTargets.minimum,
  },

  forgotText: {
    fontSize: Typography.sizes.base,
    color: Colors.primary.main,
    fontWeight: Typography.fontWeights.semibold,
  },
});
