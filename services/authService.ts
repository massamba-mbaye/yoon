import { auth, db } from '@/config/firebase';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';

// ===== CONSTANTES =====
const PIN_KEY = 'user_pin';
const EMAIL_KEY = 'user_email';
const PASSWORD_KEY = 'user_password';
const BIOMETRIC_ENABLED_KEY = 'biometric_enabled';

// ===== TYPES =====
interface AuthResult {
  success: boolean;
  error?: string;
}

type BiometricType = 'Face ID' | 'Empreinte digitale' | 'Iris' | 'Biométrie';

// ===== ENUM POUR LES ERREURS =====
enum AuthErrorCode {
  INVALID_PIN = 'PIN incorrect',
  CREDENTIALS_NOT_FOUND = 'Credentials non trouvés',
  AUTH_CANCELLED = 'Authentification annulée',
  INVALID_CREDENTIALS = 'Email ou mot de passe incorrect',
  BIOMETRIC_ERROR = "Erreur d'authentification biométrique",
  USER_NOT_FOUND = "Ce compte n'existe pas. Veuillez créer un nouveau compte.",
  GENERAL_ERROR = 'Une erreur est survenue',
}

/**
 * Service d'authentification avec PIN et biométrie
 */
export const AuthService = {
  /**
   * Vérifie si la biométrie est disponible sur l'appareil
   */
  async isBiometricAvailable(): Promise<boolean> {
    try {
      const compatible = await LocalAuthentication.hasHardwareAsync();
      if (!compatible) return false;

      const enrolled = await LocalAuthentication.isEnrolledAsync();
      return enrolled;
    } catch (error) {
      console.error('Erreur vérification biométrie:', error);
      return false;
    }
  },

  /**
   * Obtient le type de biométrie disponible
   */
  async getBiometricType(): Promise<BiometricType> {
    try {
      const types = await LocalAuthentication.supportedAuthenticationTypesAsync();

      if (types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
        return 'Face ID';
      } else if (types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
        return 'Empreinte digitale';
      } else if (types.includes(LocalAuthentication.AuthenticationType.IRIS)) {
        return 'Iris';
      }

      return 'Biométrie';
    } catch (error) {
      console.error('Erreur récupération type biométrie:', error);
      return 'Biométrie';
    }
  },

  /**
   * Authentification avec biométrie
   */
  async authenticateWithBiometric(): Promise<boolean> {
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Authentification pour Yoon',
        fallbackLabel: 'Utiliser le PIN',
        disableDeviceFallback: false,
        cancelLabel: 'Annuler',
      });

      return result.success;
    } catch (error) {
      console.error('Erreur authentification biométrique:', error);
      return false;
    }
  },

  /**
   * Sauvegarde le PIN de manière sécurisée
   */
  async savePin(pin: string, email: string, password: string): Promise<void> {
    try {
      // Validation des paramètres
      if (!pin || pin.length !== 4) {
        throw new Error('Le PIN doit contenir 4 chiffres');
      }
      if (!email || !password) {
        throw new Error('Email et mot de passe requis');
      }

      await SecureStore.setItemAsync(PIN_KEY, pin);
      await SecureStore.setItemAsync(EMAIL_KEY, email);
      await SecureStore.setItemAsync(PASSWORD_KEY, password);
    } catch (error) {
      console.error('Erreur sauvegarde PIN:', error);
      throw error;
    }
  },

  /**
   * Vérifie si un PIN existe
   */
  async hasPin(): Promise<boolean> {
    try {
      const pin = await SecureStore.getItemAsync(PIN_KEY);
      return pin !== null && pin.length > 0;
    } catch (error) {
      console.error('Erreur vérification PIN:', error);
      return false;
    }
  },

  /**
   * Vérifie si le PIN est correct
   */
  async verifyPin(pin: string): Promise<boolean> {
    try {
      if (!pin || pin.length !== 4) {
        return false;
      }

      const savedPin = await SecureStore.getItemAsync(PIN_KEY);
      return savedPin === pin;
    } catch (error) {
      console.error('Erreur vérification PIN:', error);
      return false;
    }
  },

  /**
   * Connexion avec le PIN
   */
  async loginWithPin(pin: string): Promise<AuthResult> {
    try {
      // Validation du PIN
      if (!pin || pin.length !== 4) {
        return { success: false, error: AuthErrorCode.INVALID_PIN };
      }

      const isValid = await this.verifyPin(pin);

      if (!isValid) {
        return { success: false, error: AuthErrorCode.INVALID_PIN };
      }

      // Récupérer les credentials sauvegardés
      const email = await SecureStore.getItemAsync(EMAIL_KEY);
      const password = await SecureStore.getItemAsync(PASSWORD_KEY);

      if (!email || !password) {
        return { success: false, error: AuthErrorCode.CREDENTIALS_NOT_FOUND };
      }

      // Connexion Firebase Auth
      const userCredential = await signInWithEmailAndPassword(auth, email, password);

      // CRITIQUE: Vérifier que l'utilisateur existe dans Firestore
      const userDoc = await getDoc(doc(db, 'users', userCredential.user.uid));

      if (!userDoc.exists()) {
        // L'utilisateur existe dans Auth mais pas dans Firestore
        await auth.signOut();
        await this.clearAuthData();
        return { success: false, error: AuthErrorCode.USER_NOT_FOUND };
      }

      return { success: true };
    } catch (error) {
      console.error('Erreur login PIN:', error);
      const errorMessage = error instanceof Error ? error.message : AuthErrorCode.GENERAL_ERROR;
      return { success: false, error: errorMessage };
    }
  },

  /**
   * Connexion avec biométrie
   */
  async loginWithBiometric(): Promise<AuthResult> {
    try {
      const authenticated = await this.authenticateWithBiometric();

      if (!authenticated) {
        return { success: false, error: AuthErrorCode.AUTH_CANCELLED };
      }

      // Récupérer les credentials sauvegardés
      const email = await SecureStore.getItemAsync(EMAIL_KEY);
      const password = await SecureStore.getItemAsync(PASSWORD_KEY);

      if (!email || !password) {
        return { success: false, error: AuthErrorCode.CREDENTIALS_NOT_FOUND };
      }

      // Connexion Firebase Auth
      const userCredential = await signInWithEmailAndPassword(auth, email, password);

      // CRITIQUE: Vérifier que l'utilisateur existe dans Firestore
      const userDoc = await getDoc(doc(db, 'users', userCredential.user.uid));

      if (!userDoc.exists()) {
        // L'utilisateur existe dans Auth mais pas dans Firestore
        await auth.signOut();
        await this.clearAuthData();
        return { success: false, error: AuthErrorCode.USER_NOT_FOUND };
      }

      return { success: true };
    } catch (error) {
      console.error('Erreur login biométrique:', error);
      const errorMessage = error instanceof Error ? error.message : AuthErrorCode.BIOMETRIC_ERROR;
      return { success: false, error: errorMessage };
    }
  },

  /**
   * Active/Désactive la biométrie
   */
  async setBiometricEnabled(enabled: boolean): Promise<void> {
    try {
      await SecureStore.setItemAsync(BIOMETRIC_ENABLED_KEY, enabled.toString());
    } catch (error) {
      console.error('Erreur sauvegarde préférence biométrie:', error);
      throw error;
    }
  },

  /**
   * Vérifie si la biométrie est activée
   */
  async isBiometricEnabled(): Promise<boolean> {
    try {
      const enabled = await SecureStore.getItemAsync(BIOMETRIC_ENABLED_KEY);
      return enabled === 'true';
    } catch (error) {
      console.error('Erreur récupération préférence biométrie:', error);
      return false;
    }
  },

  /**
   * Supprime toutes les données d'authentification
   */
  async clearAuthData(): Promise<void> {
    try {
      await Promise.all([
        SecureStore.deleteItemAsync(PIN_KEY),
        SecureStore.deleteItemAsync(EMAIL_KEY),
        SecureStore.deleteItemAsync(PASSWORD_KEY),
        SecureStore.deleteItemAsync(BIOMETRIC_ENABLED_KEY),
      ]);
    } catch (error) {
      console.error('Erreur suppression données auth:', error);
      throw error;
    }
  },

  /**
   * Réinitialise le PIN (nécessite email/mot de passe)
   */
  async resetPin(email: string, password: string, newPin: string): Promise<AuthResult> {
    try {
      // Validation des paramètres
      if (!email || !password || !newPin) {
        return { success: false, error: 'Tous les champs sont requis' };
      }

      if (newPin.length !== 4 || !/^\d{4}$/.test(newPin)) {
        return { success: false, error: 'Le PIN doit contenir 4 chiffres' };
      }

      // Vérifier les credentials avec Firebase
      await signInWithEmailAndPassword(auth, email, password);

      // Sauvegarder le nouveau PIN
      await this.savePin(newPin, email, password);

      return { success: true };
    } catch (error) {
      console.error('Erreur reset PIN:', error);
      return { success: false, error: AuthErrorCode.INVALID_CREDENTIALS };
    }
  },

  /**
   * Récupère l'email sauvegardé (pour affichage uniquement)
   */
  async getSavedEmail(): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(EMAIL_KEY);
    } catch (error) {
      console.error('Erreur récupération email:', error);
      return null;
    }
  },

  /**
   * Vérifie si les credentials sont sauvegardés
   */
  async hasCredentials(): Promise<boolean> {
    try {
      const email = await SecureStore.getItemAsync(EMAIL_KEY);
      const password = await SecureStore.getItemAsync(PASSWORD_KEY);
      return email !== null && password !== null;
    } catch (error) {
      console.error('Erreur vérification credentials:', error);
      return false;
    }
  },

  /**
   * Change le PIN (nécessite l'ancien PIN)
   */
  async changePin(oldPin: string, newPin: string): Promise<AuthResult> {
    try {
      // Vérifier l'ancien PIN
      const isValid = await this.verifyPin(oldPin);
      if (!isValid) {
        return { success: false, error: 'Ancien PIN incorrect' };
      }

      // Valider le nouveau PIN
      if (newPin.length !== 4 || !/^\d{4}$/.test(newPin)) {
        return { success: false, error: 'Le nouveau PIN doit contenir 4 chiffres' };
      }

      // Récupérer les credentials
      const email = await SecureStore.getItemAsync(EMAIL_KEY);
      const password = await SecureStore.getItemAsync(PASSWORD_KEY);

      if (!email || !password) {
        return { success: false, error: AuthErrorCode.CREDENTIALS_NOT_FOUND };
      }

      // Sauvegarder le nouveau PIN
      await this.savePin(newPin, email, password);

      return { success: true };
    } catch (error) {
      console.error('Erreur changement PIN:', error);
      const errorMessage = error instanceof Error ? error.message : AuthErrorCode.GENERAL_ERROR;
      return { success: false, error: errorMessage };
    }
  },
};

// Export des types pour utilisation dans d'autres fichiers
export { AuthErrorCode };
export type { AuthResult, BiometricType };
