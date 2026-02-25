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
    const result = await this.authenticateWithDetail();
    return result.success;
  }

  /**
   * Lance l'authentification biométrique avec détail du résultat.
   * Distinguishes user-cancelled from hardware/software errors.
   */
  static async authenticateWithDetail(): Promise<{
    success: boolean;
    cancelled: boolean;
    error?: string;
  }> {
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Authentification pour Yoon',
        fallbackLabel: 'Utiliser le PIN',
        disableDeviceFallback: false,
        cancelLabel: 'Annuler',
      });

      if (result.success) {
        return { success: true, cancelled: false };
      }

      const cancelled =
        result.error === 'user_cancel' ||
        result.error === 'system_cancel' ||
        result.error === 'app_cancel';

      return { success: false, cancelled, error: result.error };
    } catch (err) {
      return {
        success: false,
        cancelled: false,
        error: err instanceof Error ? err.message : 'Erreur matérielle biométrique',
      };
    }
  }
}
