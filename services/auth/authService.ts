// services/auth/authService.ts

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  User as FirebaseUser,
} from 'firebase/auth';
import { auth, db } from '@/config/firebase';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { DEFAULT_USER_STATS } from '@/types/models';
import { PinService } from './pinService';
import { BiometricService } from './biometricService';

// ===== TYPES =====

export interface SignUpData {
  name: string;
  email: string;
  phone: string;
  password: string;
}

export interface SignInData {
  email: string;
  password: string;
}

export interface AuthResult {
  success: boolean;
  error?: string;
}

export type BiometricType = 'Face ID' | 'Empreinte digitale' | 'Iris' | 'Biométrie';

export enum AuthErrorCode {
  INVALID_PIN = 'PIN incorrect',
  CREDENTIALS_NOT_FOUND = 'Credentials non trouvés',
  AUTH_CANCELLED = 'Authentification annulée',
  INVALID_CREDENTIALS = 'Email ou mot de passe incorrect',
  BIOMETRIC_ERROR = "Erreur d'authentification biométrique",
  USER_NOT_FOUND = "Ce compte n'existe pas. Veuillez créer un nouveau compte.",
  SESSION_EXPIRED = 'Session expirée. Veuillez vous reconnecter.',
  PROFILE_NOT_FOUND = 'Profil utilisateur introuvable. Veuillez vous réinscrire.',
  GENERAL_ERROR = 'Une erreur est survenue',
}

// ===== SERVICE =====

export class AuthService {
  /**
   * Inscription avec création du profil Firestore
   */
  static async signUp(data: SignUpData): Promise<FirebaseUser> {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, data.email, data.password);

      const now = new Date().toISOString();
      await setDoc(doc(db, 'users', userCredential.user.uid), {
        uid: userCredential.user.uid,
        name: data.name,
        email: data.email,
        phone: data.phone,
        rating: 5,
        verified: false,
        createdAt: now,
        updatedAt: now,
        ...DEFAULT_USER_STATS,
      });

      return userCredential.user;
    } catch (error: any) {
      if (error.code === 'auth/email-already-in-use') {
        throw new Error('Cet email est déjà utilisé');
      } else if (error.code === 'auth/weak-password') {
        throw new Error('Le mot de passe doit contenir au moins 6 caractères');
      } else if (error.code === 'auth/invalid-email') {
        throw new Error('Email invalide');
      }
      throw error;
    }
  }

  /**
   * Connexion email/password
   */
  static async signIn(data: SignInData): Promise<FirebaseUser> {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, data.email, data.password);

      const profileDoc = await getDoc(doc(db, 'users', userCredential.user.uid));

      if (!profileDoc.exists()) {
        await signOut(auth);
        throw new Error(AuthErrorCode.PROFILE_NOT_FOUND);
      }

      return userCredential.user;
    } catch (error: any) {
      if (error.code === 'auth/user-not-found') {
        throw new Error('Aucun compte trouvé avec cet email');
      } else if (error.code === 'auth/wrong-password') {
        throw new Error('Mot de passe incorrect');
      } else if (error.code === 'auth/invalid-email') {
        throw new Error('Email invalide');
      }
      throw error;
    }
  }

  /**
   * Connexion rapide par PIN (re-auth Firebase via credentials stockés)
   */
  static async signInWithPin(pin: string): Promise<AuthResult> {
    try {
      const isValid = await PinService.verifyPin(pin);
      if (!isValid) {
        return { success: false, error: AuthErrorCode.INVALID_PIN };
      }

      // Récupérer les credentials pour re-auth Firebase
      const credentials = await PinService.getStoredCredentials();
      if (!credentials) {
        return { success: false, error: AuthErrorCode.CREDENTIALS_NOT_FOUND };
      }

      const userCredential = await signInWithEmailAndPassword(
        auth,
        credentials.email,
        credentials.password
      );

      // Vérifier que le profil Firestore existe
      const profileDoc = await getDoc(doc(db, 'users', userCredential.user.uid));

      if (!profileDoc.exists()) {
        await signOut(auth);
        await PinService.clearAll();
        return { success: false, error: AuthErrorCode.USER_NOT_FOUND };
      }

      return { success: true };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : AuthErrorCode.GENERAL_ERROR;
      return { success: false, error: errorMessage };
    }
  }

  /**
   * Connexion par biométrie
   */
  static async signInWithBiometric(): Promise<AuthResult> {
    try {
      const isEnabled = await PinService.isBiometricEnabled();
      if (!isEnabled) {
        return { success: false, error: 'Biométrie non activée' };
      }

      const authenticated = await BiometricService.authenticate();
      if (!authenticated) {
        return { success: false, error: AuthErrorCode.AUTH_CANCELLED };
      }

      // Même logique que PIN : re-auth Firebase via credentials stockés
      const credentials = await PinService.getStoredCredentials();
      if (!credentials) {
        return { success: false, error: AuthErrorCode.CREDENTIALS_NOT_FOUND };
      }

      const userCredential = await signInWithEmailAndPassword(
        auth,
        credentials.email,
        credentials.password
      );

      const profileDoc = await getDoc(doc(db, 'users', userCredential.user.uid));

      if (!profileDoc.exists()) {
        await signOut(auth);
        await PinService.clearAll();
        return { success: false, error: AuthErrorCode.USER_NOT_FOUND };
      }

      return { success: true };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : AuthErrorCode.BIOMETRIC_ERROR;
      return { success: false, error: errorMessage };
    }
  }

  /**
   * Déconnexion complète
   */
  static async signOut(): Promise<void> {
    await PinService.clearAll();
    await signOut(auth);
  }

  /**
   * Sauvegarde le PIN après authentification réussie
   */
  static async savePin(pin: string, email: string, password: string): Promise<void> {
    await PinService.setupPin({ pin, email, password });
  }

  /**
   * Vérifie si un PIN existe
   */
  static async hasPin(): Promise<boolean> {
    return await PinService.hasPin();
  }

  /**
   * Vérifie si le PIN est correct (sans re-auth)
   */
  static async verifyPin(pin: string): Promise<boolean> {
    return await PinService.verifyPin(pin);
  }

  /**
   * Réinitialise le PIN (nécessite email/password)
   */
  static async resetPin(email: string, password: string, newPin: string): Promise<AuthResult> {
    try {
      await signInWithEmailAndPassword(auth, email, password);
      await PinService.setupPin({ pin: newPin, email, password });
      return { success: true };
    } catch {
      return { success: false, error: AuthErrorCode.INVALID_CREDENTIALS };
    }
  }

  /**
   * Change le PIN (nécessite l'ancien PIN)
   */
  static async changePin(oldPin: string, newPin: string): Promise<AuthResult> {
    const isValid = await PinService.verifyPin(oldPin);
    if (!isValid) {
      return { success: false, error: 'Ancien PIN incorrect' };
    }

    const credentials = await PinService.getStoredCredentials();
    if (!credentials) {
      return { success: false, error: AuthErrorCode.CREDENTIALS_NOT_FOUND };
    }

    await PinService.setupPin({
      pin: newPin,
      email: credentials.email,
      password: credentials.password,
    });

    return { success: true };
  }

  // ===== BIOMÉTRIE (délégation) =====

  static async isBiometricAvailable(): Promise<boolean> {
    return await BiometricService.isAvailable();
  }

  static async getBiometricType(): Promise<BiometricType> {
    return await BiometricService.getType();
  }

  static async setBiometricEnabled(enabled: boolean): Promise<void> {
    await PinService.setBiometricEnabled(enabled);
  }

  static async isBiometricEnabled(): Promise<boolean> {
    return await PinService.isBiometricEnabled();
  }

  static async getSavedEmail(): Promise<string | null> {
    return await PinService.getStoredEmail();
  }

  static async hasCredentials(): Promise<boolean> {
    const creds = await PinService.getStoredCredentials();
    return creds !== null;
  }

  static async clearAuthData(): Promise<void> {
    await PinService.clearAll();
  }

  static async authenticateWithBiometric(): Promise<boolean> {
    return await BiometricService.authenticate();
  }

  /**
   * Connexion avec le PIN (format AuthResult pour compatibilité)
   */
  static async loginWithPin(pin: string): Promise<AuthResult> {
    return await this.signInWithPin(pin);
  }

  /**
   * Connexion avec biométrie (format AuthResult pour compatibilité)
   */
  static async loginWithBiometric(): Promise<AuthResult> {
    return await this.signInWithBiometric();
  }
}
