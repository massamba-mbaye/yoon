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
import { AuthService } from '@/services/authService';
import { DEFAULT_USER_STATS } from '@/types/models';
import { router } from 'expo-router';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { useState } from 'react';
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

export default function AuthScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSignup = async () => {
    if (!email || !password || !name || !phone) {
      Alert.alert('Erreur', 'Veuillez remplir tous les champs');
      return;
    }

    // Validation du mot de passe
    if (password.length < 6) {
      Alert.alert('Erreur', 'Le mot de passe doit contenir au moins 6 caractères');
      return;
    }

    try {
      setLoading(true);
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);

      // Créer le profil utilisateur dans Firestore avec tous les champs requis
      const now = new Date().toISOString();
      await setDoc(doc(db, 'users', userCredential.user.uid), {
        uid: userCredential.user.uid,
        name,
        email,
        phone,
        rating: 5,
        verified: false,
        createdAt: now,
        updatedAt: now,
        ...DEFAULT_USER_STATS,
      });

      // Rediriger vers la configuration du PIN
      router.replace({
        pathname: '/pin-setup' as any,
        params: { email, password },
      });
    } catch (error: any) {
      console.error('Erreur inscription:', error);

      // Gestion des erreurs Firebase avec messages en français
      if (error.code === 'auth/email-already-in-use') {
        Alert.alert(
          'Email déjà utilisé',
          'Un compte existe déjà avec cet email. Utilisez "Connexion" pour vous connecter.',
          [
            { text: 'OK', style: 'cancel' },
            {
              text: 'Se connecter',
              style: 'default',
              onPress: () => setIsLogin(true),
            },
          ]
        );
      } else if (error.code === 'auth/invalid-email') {
        Alert.alert('Email invalide', "L'adresse email n'est pas valide.");
      } else if (error.code === 'auth/weak-password') {
        Alert.alert('Mot de passe faible', 'Le mot de passe doit contenir au moins 6 caractères.');
      } else if (error.code === 'auth/operation-not-allowed') {
        Alert.alert('Erreur', "L'inscription par email est désactivée. Contactez le support.");
      } else if (error.code === 'auth/network-request-failed') {
        Alert.alert(
          'Erreur réseau',
          'Impossible de se connecter au serveur. Vérifiez votre connexion internet.'
        );
      } else {
        Alert.alert(
          'Erreur',
          'Une erreur est survenue lors de la création du compte. Veuillez réessayer.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Erreur', 'Veuillez remplir tous les champs');
      return;
    }

    try {
      setLoading(true);

      // Connexion Firebase Auth
      const userCredential = await signInWithEmailAndPassword(auth, email, password);

      // CRITIQUE: Vérifier que l'utilisateur existe dans Firestore
      const userDoc = await getDoc(doc(db, 'users', userCredential.user.uid));

      if (!userDoc.exists()) {
        // L'utilisateur existe dans Auth mais pas dans Firestore
        await auth.signOut();
        Alert.alert(
          'Compte introuvable',
          "Votre compte n'existe pas dans notre base de données. Veuillez créer un nouveau compte."
        );
        return;
      }

      // Vérifier si un PIN existe
      const hasPin = await AuthService.hasPin();

      if (hasPin) {
        // PIN configuré → aller directement à l'application
        router.replace('/(tabs)');
      } else {
        // Pas de PIN → proposer la configuration
        router.replace({
          pathname: '/pin-setup' as any,
          params: { email, password },
        });
      }
    } catch (error: any) {
      if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password') {
        Alert.alert('Erreur', 'Email ou mot de passe incorrect');
      } else if (error.code === 'auth/invalid-email') {
        Alert.alert('Erreur', 'Email invalide');
      } else if (error.code === 'auth/user-disabled') {
        Alert.alert('Compte désactivé', 'Votre compte a été désactivé. Contactez le support.');
      } else {
        Alert.alert('Erreur', 'Une erreur est survenue. Veuillez réessayer.');
      }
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
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Header avec illustration */}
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
              <IconSymbol name="car.fill" size={60} color={Colors.primary.main} />
            </View>

            <Text style={[styles.title, { color: Colors.primary.main }]}>Yoon</Text>
            <Text style={[styles.subtitle, { color: colors.text }]}>
              {isLogin ? 'Bon retour !' : 'Bienvenue !'}
            </Text>
            <Text style={[styles.description, { color: colors.textSecondary }]}>
              {isLogin
                ? 'Connectez-vous pour voyager ensemble'
                : 'Créez votre compte et commencez à partager vos trajets'}
            </Text>
          </View>

          {/* Sélecteur Login/Signup */}
          <View style={[styles.tabContainer, { backgroundColor: colors.card }]}>
            <TouchableOpacity
              style={[styles.tab, isLogin && styles.activeTab]}
              onPress={() => setIsLogin(true)}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.tabText,
                  { color: isLogin ? Colors.light.background : colors.textSecondary },
                ]}
              >
                Connexion
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.tab, !isLogin && styles.activeTab]}
              onPress={() => setIsLogin(false)}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.tabText,
                  { color: !isLogin ? Colors.light.background : colors.textSecondary },
                ]}
              >
                Inscription
              </Text>
            </TouchableOpacity>
          </View>

          {/* Formulaire */}
          <View style={[styles.form, { backgroundColor: colors.card }]}>
            {!isLogin && (
              <View style={styles.inputGroup}>
                <View style={styles.inputLabelContainer}>
                  <IconSymbol name="person.fill" size={IconSizes.sm} color={colors.icon} />
                  <Text style={[styles.label, { color: colors.text }]}>Nom complet</Text>
                </View>
                <View style={styles.inputContainer}>
                  <TextInput
                    style={[
                      styles.input,
                      {
                        borderColor: colors.border,
                        color: colors.text,
                        backgroundColor: colors.background,
                      },
                    ]}
                    placeholder="Ex: Mamadou Diallo"
                    value={name}
                    onChangeText={setName}
                    editable={!loading}
                    placeholderTextColor={colors.textSecondary}
                  />
                </View>
              </View>
            )}

            {!isLogin && (
              <View style={styles.inputGroup}>
                <View style={styles.inputLabelContainer}>
                  <IconSymbol name="phone.fill" size={IconSizes.sm} color={colors.icon} />
                  <Text style={[styles.label, { color: colors.text }]}>Téléphone</Text>
                </View>
                <View style={styles.inputContainer}>
                  <TextInput
                    style={[
                      styles.input,
                      {
                        borderColor: colors.border,
                        color: colors.text,
                        backgroundColor: colors.background,
                      },
                    ]}
                    placeholder="Ex: +221 77 123 45 67"
                    value={phone}
                    onChangeText={setPhone}
                    keyboardType="phone-pad"
                    editable={!loading}
                    placeholderTextColor={colors.textSecondary}
                  />
                </View>
              </View>
            )}

            <View style={styles.inputGroup}>
              <View style={styles.inputLabelContainer}>
                <IconSymbol name="envelope.fill" size={IconSizes.sm} color={colors.icon} />
                <Text style={[styles.label, { color: colors.text }]}>Email</Text>
              </View>
              <View style={styles.inputContainer}>
                <TextInput
                  style={[
                    styles.input,
                    {
                      borderColor: colors.border,
                      color: colors.text,
                      backgroundColor: colors.background,
                    },
                  ]}
                  placeholder="votre.email@exemple.com"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  editable={!loading}
                  placeholderTextColor={colors.textSecondary}
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <View style={styles.inputLabelContainer}>
                <IconSymbol name="lock.fill" size={IconSizes.sm} color={colors.icon} />
                <Text style={[styles.label, { color: colors.text }]}>Mot de passe</Text>
              </View>
              <View style={styles.inputContainer}>
                <TextInput
                  style={[
                    styles.input,
                    styles.passwordInput,
                    {
                      borderColor: colors.border,
                      color: colors.text,
                      backgroundColor: colors.background,
                    },
                  ]}
                  placeholder="••••••••"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  editable={!loading}
                  placeholderTextColor={colors.textSecondary}
                />
                <TouchableOpacity
                  style={styles.eyeButton}
                  onPress={() => setShowPassword(!showPassword)}
                  activeOpacity={0.7}
                >
                  <IconSymbol
                    name={showPassword ? 'eye.slash.fill' : 'eye.fill'}
                    size={IconSizes.sm}
                    color={colors.icon}
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* Bouton principal */}
            <TouchableOpacity
              style={[styles.button, loading && styles.buttonDisabled]}
              onPress={isLogin ? handleLogin : handleSignup}
              disabled={loading}
              activeOpacity={0.8}
              accessibilityLabel={isLogin ? 'Se connecter' : "S'inscrire"}
              accessibilityRole="button"
            >
              {loading ? (
                <ActivityIndicator color={Colors.light.background} />
              ) : (
                <View style={styles.buttonContent}>
                  <Text style={styles.buttonText}>{isLogin ? 'Se connecter' : "S'inscrire"}</Text>
                  <IconSymbol
                    name="arrow.right"
                    size={IconSizes.sm}
                    color={Colors.light.background}
                  />
                </View>
              )}
            </TouchableOpacity>

            {/* Lien mot de passe oublié */}
            {isLogin && (
              <TouchableOpacity
                style={styles.forgotPassword}
                activeOpacity={0.7}
                accessibilityLabel="Mot de passe oublié"
                accessibilityRole="button"
              >
                <Text style={[styles.forgotPasswordText, { color: Colors.primary.main }]}>
                  Mot de passe oublié ?
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Features */}
          <View style={[styles.features, { backgroundColor: colors.card }]}>
            <View style={styles.feature}>
              <View style={styles.featureIcon}>
                <IconSymbol
                  name="checkmark.circle.fill"
                  size={IconSizes.md}
                  color={Colors.secondary.main}
                />
              </View>
              <Text style={[styles.featureText, { color: colors.text }]}>Voyages sécurisés</Text>
            </View>

            <View style={styles.feature}>
              <View style={styles.featureIcon}>
                <IconSymbol
                  name="checkmark.circle.fill"
                  size={IconSizes.md}
                  color={Colors.secondary.main}
                />
              </View>
              <Text style={[styles.featureText, { color: colors.text }]}>Prix économiques</Text>
            </View>

            <View style={styles.feature}>
              <View style={styles.featureIcon}>
                <IconSymbol
                  name="checkmark.circle.fill"
                  size={IconSizes.md}
                  color={Colors.secondary.main}
                />
              </View>
              <Text style={[styles.featureText, { color: colors.text }]}>Communauté vérifiée</Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  keyboardView: {
    flex: 1,
  },

  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl,
  },

  // Header
  header: {
    alignItems: 'center',
    paddingTop: Spacing['3xl'],
    paddingBottom: Spacing.xl,
  },

  logoContainer: {
    width: 100,
    height: 100,
    borderRadius: BorderRadius['2xl'],
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
    ...Shadows.lg,
  },

  title: {
    fontSize: Typography.sizes['4xl'],
    fontWeight: Typography.fontWeights.bold,
    marginBottom: Spacing.xs,
  },

  subtitle: {
    fontSize: Typography.sizes.xl,
    fontWeight: Typography.fontWeights.semibold,
    marginBottom: Spacing.xs,
  },

  description: {
    fontSize: Typography.sizes.base,
    textAlign: 'center',
    lineHeight: Typography.lineHeights.relaxed * Typography.sizes.base,
    paddingHorizontal: Spacing.lg,
  },

  // Tabs
  tabContainer: {
    flexDirection: 'row',
    borderRadius: BorderRadius.xl,
    padding: Spacing.xs,
    marginBottom: Spacing.xl,
    ...Shadows.sm,
  },

  tab: {
    flex: 1,
    paddingVertical: Spacing.sm,
    alignItems: 'center',
    borderRadius: BorderRadius.lg,
  },

  activeTab: {
    backgroundColor: Colors.primary.main,
  },

  tabText: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.fontWeights.semibold,
  },

  // Formulaire
  form: {
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
    ...Shadows.md,
  },

  inputGroup: {
    marginBottom: Spacing.md,
  },

  inputLabelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginBottom: Spacing.sm,
  },

  label: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.fontWeights.semibold,
  },

  inputContainer: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
  },

  input: {
    flex: 1,
    borderWidth: BorderWidth.thin,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    fontSize: Typography.sizes.base,
    lineHeight: Typography.lineHeights.normal * Typography.sizes.base,
  },

  passwordInput: {
    paddingRight: 50,
  },

  eyeButton: {
    position: 'absolute',
    right: Spacing.md,
    padding: Spacing.xs,
  },

  // Bouton
  button: {
    backgroundColor: Colors.primary.main,
    paddingVertical: Spacing.md + 2,
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.sm,
    minHeight: TouchTargets.minimum,
    ...Shadows.md,
  },

  buttonDisabled: {
    backgroundColor: Colors.gray[400],
  },

  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },

  buttonText: {
    color: Colors.light.background,
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.fontWeights.bold,
  },

  forgotPassword: {
    alignItems: 'center',
    marginTop: Spacing.md,
  },

  forgotPasswordText: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.fontWeights.semibold,
  },

  // Features
  features: {
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    ...Shadows.sm,
  },

  feature: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
  },

  featureIcon: {
    marginRight: Spacing.sm,
  },

  featureText: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.fontWeights.medium,
  },
});
