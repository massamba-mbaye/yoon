// services/payment/waveService.ts
// Service Wave SN avec mode MOCK pour le développement

import axios from 'axios';
import Constants from 'expo-constants';

const WAVE_API_BASE = 'https://api.wave.com/v1';
const WAVE_API_KEY = Constants.expoConfig?.extra?.waveApiKey || '';
const WAVE_USE_MOCK = Constants.expoConfig?.extra?.waveUseMock !== false; // true par défaut

export interface WavePaymentRequest {
  amount: number;
  currency: 'XOF';
  phoneNumber: string;
  description: string;
}

export interface WavePaymentResponse {
  id: string;
  status: 'pending' | 'success' | 'failed';
  amount: number;
  transactionId?: string;
  errorCode?: string;
  errorMessage?: string;
}

export class WaveService {
  /**
   * Initie un paiement Wave (ou simule en mode MOCK)
   */
  static async initiatePayment(request: WavePaymentRequest): Promise<WavePaymentResponse> {
    if (WAVE_USE_MOCK) {
      return this.mockPayment(request);
    }

    return this.realPayment(request);
  }

  /**
   * Vérifie le statut d'un paiement
   */
  static async checkPaymentStatus(paymentId: string): Promise<WavePaymentResponse> {
    if (WAVE_USE_MOCK) {
      return {
        id: paymentId,
        status: 'success',
        amount: 0,
        transactionId: `mock_txn_${paymentId}`,
      };
    }

    try {
      const response = await axios.get(`${WAVE_API_BASE}/payments/${paymentId}`, {
        headers: {
          Authorization: `Bearer ${WAVE_API_KEY}`,
        },
      });

      return {
        id: response.data.id,
        status: response.data.status,
        amount: response.data.amount,
        transactionId: response.data.transaction_id,
      };
    } catch (error: any) {
      console.error('Wave check status failed:', error);
      throw error;
    }
  }

  // ===== MOCK =====

  private static async mockPayment(request: WavePaymentRequest): Promise<WavePaymentResponse> {
    // Simuler un délai réseau
    await new Promise(resolve => setTimeout(resolve, 1500));

    // Validation basique
    if (request.amount < 100) {
      return {
        id: '',
        status: 'failed',
        amount: request.amount,
        errorCode: 'AMOUNT_TOO_LOW',
        errorMessage: 'Le montant minimum est de 100 FCFA',
      };
    }

    if (!request.phoneNumber || request.phoneNumber.length < 9) {
      return {
        id: '',
        status: 'failed',
        amount: request.amount,
        errorCode: 'INVALID_PHONE',
        errorMessage: 'Numéro de téléphone invalide',
      };
    }

    // Succès simulé
    const mockId = `mock_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
    return {
      id: mockId,
      status: 'success',
      amount: request.amount,
      transactionId: `mock_txn_${mockId}`,
    };
  }

  // ===== REAL API =====

  private static async realPayment(request: WavePaymentRequest): Promise<WavePaymentResponse> {
    try {
      const response = await axios.post(
        `${WAVE_API_BASE}/payments`,
        {
          amount: request.amount,
          currency: request.currency,
          phone: request.phoneNumber,
          description: request.description,
        },
        {
          headers: {
            Authorization: `Bearer ${WAVE_API_KEY}`,
            'Content-Type': 'application/json',
          },
        }
      );

      return {
        id: response.data.id,
        status: response.data.status,
        amount: response.data.amount,
        transactionId: response.data.transaction_id,
      };
    } catch (error: any) {
      return {
        id: '',
        status: 'failed',
        amount: request.amount,
        errorCode: error.response?.data?.code,
        errorMessage: error.response?.data?.message || 'Erreur de paiement Wave',
      };
    }
  }
}
