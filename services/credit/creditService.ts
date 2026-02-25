// services/credit/creditService.ts

import {
  doc,
  collection,
  runTransaction,
  query,
  where,
  orderBy,
  getDocs,
  getDoc,
  increment,
  limit as firestoreLimit,
} from 'firebase/firestore';
import { db } from '@/config/firebase';
import { User, CreditTransaction, CreditTransactionType } from '@/types/models';
import { WaveService } from '@/services/payment/waveService';

const COMMISSION_RATE = 0.1; // 10%
const LATE_CANCELLATION_PENALTY = 500; // FCFA
const LATE_CANCELLATION_HOURS = 24;

export class CreditService {
  /**
   * Achète du crédit via Wave
   */
  static async purchaseCredit(
    userId: string,
    amount: number,
    phoneNumber: string
  ): Promise<CreditTransaction> {
    // 1. Initier le paiement Wave
    const waveResponse = await WaveService.initiatePayment({
      amount,
      currency: 'XOF',
      phoneNumber,
      description: `Achat crédit Yoon - ${amount} FCFA`,
    });

    if (waveResponse.status === 'failed') {
      throw new Error(waveResponse.errorMessage || 'Paiement Wave échoué');
    }

    // Guard against pending payments — do not credit until Wave confirms success.
    if (waveResponse.status === 'pending') {
      throw new Error(
        'Votre paiement Wave est en attente de confirmation. ' +
          'Votre crédit sera ajouté automatiquement une fois le paiement validé.'
      );
    }

    // 2. Transaction Firestore atomique : crédit + transaction
    const transaction = await runTransaction(db, async txn => {
      const userRef = doc(db, 'users', userId);
      const userDoc = await txn.get(userRef);

      if (!userDoc.exists()) {
        throw new Error('Utilisateur introuvable');
      }

      const userData = userDoc.data() as User;
      const currentBalance = userData.creditBalance || 0;
      const newBalance = currentBalance + amount;

      txn.update(userRef, {
        creditBalance: newBalance,
        totalCreditPurchased: increment(amount),
        updatedAt: new Date().toISOString(),
      });

      const transactionData: Omit<CreditTransaction, 'id'> = {
        userId,
        type: CreditTransactionType.PURCHASE,
        amount,
        balanceBefore: currentBalance,
        balanceAfter: newBalance,
        waveTransactionId: waveResponse.transactionId,
        waveStatus: waveResponse.status,
        metadata: {
          reason: 'Achat de crédit via Wave',
          phoneNumber,
        },
        createdAt: new Date().toISOString(),
      };

      const transactionRef = doc(collection(db, 'creditTransactions'));
      txn.set(transactionRef, transactionData);

      return { id: transactionRef.id, ...transactionData };
    });

    return transaction;
  }

  /**
   * Calcule le crédit requis pour publier un trajet
   * Commission = 10% × prix × places totales
   */
  static calculateRequiredCredit(pricePerSeat: number, totalSeats: number): number {
    return Math.ceil(pricePerSeat * totalSeats * COMMISSION_RATE);
  }

  /**
   * Vérifie si le conducteur a assez de crédit pour publier
   */
  static async canPublishTrip(
    userId: string,
    pricePerSeat: number,
    totalSeats: number
  ): Promise<{
    canPublish: boolean;
    currentBalance: number;
    requiredCredit: number;
    missingCredit: number;
  }> {
    const userDoc = await getDoc(doc(db, 'users', userId));

    if (!userDoc.exists()) {
      throw new Error('Utilisateur introuvable');
    }

    const userData = userDoc.data() as User;
    const currentBalance = userData.creditBalance || 0;
    const requiredCredit = this.calculateRequiredCredit(pricePerSeat, totalSeats);
    const missingCredit = Math.max(0, requiredCredit - currentBalance);

    return {
      canPublish: currentBalance >= requiredCredit,
      currentBalance,
      requiredCredit,
      missingCredit,
    };
  }

  /**
   * Déduit le crédit lors d'une réservation
   * Commission = 10% × prix × places réservées
   */
  static async deductCreditForBooking(
    driverId: string,
    bookingId: string,
    tripId: string,
    seatsBooked: number,
    pricePerSeat: number
  ): Promise<CreditTransaction> {
    const deduction = Math.ceil(seatsBooked * pricePerSeat * COMMISSION_RATE);

    const transaction = await runTransaction(db, async txn => {
      const userRef = doc(db, 'users', driverId);
      const userDoc = await txn.get(userRef);

      if (!userDoc.exists()) {
        throw new Error('Conducteur introuvable');
      }

      const userData = userDoc.data() as User;
      const currentBalance = userData.creditBalance || 0;

      if (currentBalance < deduction) {
        throw new Error(
          `Crédit insuffisant (${currentBalance} FCFA disponible, ${deduction} FCFA requis)`
        );
      }

      const newBalance = currentBalance - deduction;

      txn.update(userRef, {
        creditBalance: newBalance,
        totalCreditSpent: increment(deduction),
        updatedAt: new Date().toISOString(),
      });

      const transactionData: Omit<CreditTransaction, 'id'> = {
        userId: driverId,
        type: CreditTransactionType.DEDUCTION,
        amount: -deduction,
        balanceBefore: currentBalance,
        balanceAfter: newBalance,
        relatedBookingId: bookingId,
        relatedTripId: tripId,
        metadata: {
          reason: `Commission réservation (${seatsBooked} siège${seatsBooked > 1 ? 's' : ''})`,
          seatsBooked,
          pricePerSeat,
          commissionRate: COMMISSION_RATE,
        },
        createdAt: new Date().toISOString(),
      };

      const transactionRef = doc(collection(db, 'creditTransactions'));
      txn.set(transactionRef, transactionData);

      return { id: transactionRef.id, ...transactionData };
    });

    return transaction;
  }

  /**
   * Rembourse le crédit lors d'une annulation passager (100%)
   */
  static async refundCreditForCancellation(
    driverId: string,
    bookingId: string,
    tripId: string,
    originalDeduction: number
  ): Promise<CreditTransaction> {
    const transaction = await runTransaction(db, async txn => {
      const userRef = doc(db, 'users', driverId);
      const userDoc = await txn.get(userRef);

      if (!userDoc.exists()) {
        throw new Error('Conducteur introuvable');
      }

      const userData = userDoc.data() as User;
      const currentBalance = userData.creditBalance || 0;
      const newBalance = currentBalance + originalDeduction;

      txn.update(userRef, {
        creditBalance: newBalance,
        totalCreditRefunded: increment(originalDeduction),
        updatedAt: new Date().toISOString(),
      });

      const transactionData: Omit<CreditTransaction, 'id'> = {
        userId: driverId,
        type: CreditTransactionType.REFUND,
        amount: originalDeduction,
        balanceBefore: currentBalance,
        balanceAfter: newBalance,
        relatedBookingId: bookingId,
        relatedTripId: tripId,
        metadata: {
          reason: 'Remboursement annulation passager',
        },
        createdAt: new Date().toISOString(),
      };

      const transactionRef = doc(collection(db, 'creditTransactions'));
      txn.set(transactionRef, transactionData);

      return { id: transactionRef.id, ...transactionData };
    });

    return transaction;
  }

  /**
   * Applique une pénalité pour annulation conducteur
   * > 24h : crédit NON remboursé, -0.2 étoiles
   * < 24h : crédit NON remboursé + 500 FCFA, -0.5 étoiles
   */
  static async applyDriverCancellationPenalty(
    driverId: string,
    tripId: string,
    tripDate: string,
    totalCreditDeducted: number
  ): Promise<CreditTransaction | null> {
    const now = new Date();
    const departureDate = new Date(tripDate);
    const hoursUntilDeparture = (departureDate.getTime() - now.getTime()) / (1000 * 60 * 60);

    const isLateCancellation = hoursUntilDeparture <= LATE_CANCELLATION_HOURS;
    const penalty = isLateCancellation ? LATE_CANCELLATION_PENALTY : 0;
    const ratingDeduction = isLateCancellation ? 0.5 : 0.2;

    const transaction = await runTransaction(db, async txn => {
      const userRef = doc(db, 'users', driverId);
      const userDoc = await txn.get(userRef);

      if (!userDoc.exists()) {
        throw new Error('Conducteur introuvable');
      }

      const userData = userDoc.data() as User;
      const currentBalance = userData.creditBalance || 0;
      const newBalance = Math.max(0, currentBalance - penalty);

      const updateData: Record<string, any> = {
        creditBalance: newBalance,
        cancellationCountAsDriver: increment(1),
        lastCancellationDateAsDriver: now.toISOString(),
        rating: Math.max(0, (userData.rating || 5) - ratingDeduction),
        updatedAt: now.toISOString(),
      };

      // 3 annulations en 30 jours = suspension 7 jours
      const currentCancellations = userData.cancellationCountAsDriver || 0;
      if (currentCancellations + 1 >= 3) {
        const suspendedUntil = new Date();
        suspendedUntil.setDate(suspendedUntil.getDate() + 7);
        updateData.suspendedUntil = suspendedUntil.toISOString();
      }

      txn.update(userRef, updateData);

      const transactionData: Omit<CreditTransaction, 'id'> = {
        userId: driverId,
        type: CreditTransactionType.PENALTY,
        amount: -(totalCreditDeducted + penalty),
        balanceBefore: currentBalance,
        balanceAfter: newBalance,
        relatedTripId: tripId,
        metadata: {
          reason: isLateCancellation
            ? 'Pénalité annulation tardive (< 24h)'
            : 'Annulation trajet (> 24h)',
          creditNotRefunded: totalCreditDeducted,
          latePenalty: penalty,
          ratingDeduction,
          hoursBeforeDeparture: Math.round(hoursUntilDeparture),
        },
        createdAt: now.toISOString(),
      };

      const transactionRef = doc(collection(db, 'creditTransactions'));
      txn.set(transactionRef, transactionData);

      return { id: transactionRef.id, ...transactionData };
    });

    return transaction;
  }

  /**
   * Récupère l'historique des transactions
   */
  static async getTransactionHistory(
    userId: string,
    maxResults: number = 50
  ): Promise<CreditTransaction[]> {
    const q = query(
      collection(db, 'creditTransactions'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc'),
      firestoreLimit(maxResults)
    );

    const snapshot = await getDocs(q);

    return snapshot.docs.map(
      d =>
        ({
          id: d.id,
          ...d.data(),
        }) as CreditTransaction
    );
  }

  /**
   * Récupère le solde actuel du conducteur
   */
  static async getCurrentBalance(userId: string): Promise<number> {
    const userDoc = await getDoc(doc(db, 'users', userId));
    if (!userDoc.exists()) throw new Error('Utilisateur introuvable');
    return (userDoc.data() as User).creditBalance || 0;
  }
}
