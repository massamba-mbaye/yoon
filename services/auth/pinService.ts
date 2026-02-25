// services/auth/pinService.ts
// Option B : On GARDE le stockage du mot de passe dans SecureStore
// pour pouvoir re-authentifier Firebase même si la session expire.

import * as SecureStore from 'expo-secure-store';

const KEYS = {
  PIN: 'user_pin',
  EMAIL: 'user_email',
  PASSWORD: 'user_password',
  BIOMETRIC_ENABLED: 'biometric_enabled',
};

// Common weak PINs that are trivially guessable
const WEAK_PINS = new Set([
  '0000', '1111', '2222', '3333', '4444', '5555', '6666', '7777', '8888', '9999',
  '1234', '4321', '1230', '0123', '1010', '2020', '1122', '1212', '0101', '2580',
]);

interface PinSetupData {
  pin: string;
  email: string;
  password: string;
}

export class PinService {
  /**
   * Configure le PIN après une authentification réussie.
   * Stocke PIN + email + password dans SecureStore (chiffré par le système).
   */
  static async setupPin(data: PinSetupData): Promise<void> {
    if (!data.pin || data.pin.length !== 4 || !/^\d{4}$/.test(data.pin)) {
      throw new Error('Le PIN doit contenir exactement 4 chiffres');
    }
    if (WEAK_PINS.has(data.pin)) {
      throw new Error(
        'Ce PIN est trop facile à deviner. Choisissez une combinaison moins prévisible.'
      );
    }
    if (!data.email || !data.password) {
      throw new Error('Email et mot de passe requis');
    }

    await SecureStore.setItemAsync(KEYS.PIN, data.pin);
    await SecureStore.setItemAsync(KEYS.EMAIL, data.email);
    await SecureStore.setItemAsync(KEYS.PASSWORD, data.password);
  }

  /**
   * Vérifie le PIN entré par l'utilisateur
   */
  static async verifyPin(enteredPin: string): Promise<boolean> {
    if (!enteredPin || enteredPin.length !== 4) {
      return false;
    }

    const storedPin = await SecureStore.getItemAsync(KEYS.PIN);
    return storedPin === enteredPin;
  }

  /**
   * Vérifie si un PIN est configuré
   */
  static async hasPin(): Promise<boolean> {
    const pin = await SecureStore.getItemAsync(KEYS.PIN);
    return pin !== null && pin.length > 0;
  }

  /**
   * Récupère les credentials stockés pour la reconnexion Firebase
   */
  static async getStoredCredentials(): Promise<{
    email: string;
    password: string;
  } | null> {
    const email = await SecureStore.getItemAsync(KEYS.EMAIL);
    const password = await SecureStore.getItemAsync(KEYS.PASSWORD);

    if (!email || !password) return null;
    return { email, password };
  }

  /**
   * Récupère l'email stocké
   */
  static async getStoredEmail(): Promise<string | null> {
    return await SecureStore.getItemAsync(KEYS.EMAIL);
  }

  /**
   * Supprime toutes les données d'auth locale (déconnexion)
   */
  static async clearAll(): Promise<void> {
    await Promise.all([
      SecureStore.deleteItemAsync(KEYS.PIN),
      SecureStore.deleteItemAsync(KEYS.EMAIL),
      SecureStore.deleteItemAsync(KEYS.PASSWORD),
      SecureStore.deleteItemAsync(KEYS.BIOMETRIC_ENABLED),
    ]);
  }

  /**
   * Active/désactive la biométrie
   */
  static async setBiometricEnabled(enabled: boolean): Promise<void> {
    await SecureStore.setItemAsync(KEYS.BIOMETRIC_ENABLED, enabled.toString());
  }

  static async isBiometricEnabled(): Promise<boolean> {
    const value = await SecureStore.getItemAsync(KEYS.BIOMETRIC_ENABLED);
    return value === 'true';
  }
}
