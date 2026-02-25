// services/auth/biometricService.ts

import * as LocalAuthentication from 'expo-local-authentication';

export type BiometricType = 'Face ID' | 'Empreinte digitale' | 'Iris' | 'Biométrie';

export class BiometricService {
  /**
   * Vérifie si la biométrie est disponible sur l'appareil
   */
  static async isAvailable(): Promise<boolean> {
    try {
      const compatible = await LocalAuthentication.hasHardwareAsync();
      if (!compatible) return false;
      return await LocalAuthentication.isEnrolledAsync();
    } catch {
      return false;
    }
  }

  /**
   * Obtient le type de biométrie disponible
   */
  static async getType(): Promise<BiometricType> {
    try {
      const types = await LocalAuthentication.supportedAuthenticationTypesAsync();

      if (types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
        return 'Face ID';
      }
      if (types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
        return 'Empreinte digitale';
      }
      if (types.includes(LocalAuthentication.AuthenticationType.IRIS)) {
        return 'Iris';
      }

      return 'Biométrie';
    } catch {
      return 'Biométrie';
    }
  }

  /**
   * Lance l'authentification biométrique
   */
  static async authenticate(): Promise<boolean> {
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Authentification pour Yoon',
        fallbackLabel: 'Utiliser le PIN',
        disableDeviceFallback: false,
        cancelLabel: 'Annuler',
      });

      return result.success;
    } catch {
      return false;
    }
  }
}
