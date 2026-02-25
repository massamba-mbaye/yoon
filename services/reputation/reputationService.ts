// services/reputation/reputationService.ts

import { doc, runTransaction, increment } from 'firebase/firestore';
import { db } from '@/config/firebase';
import { User } from '@/types/models';

export class ReputationService {
  /**
   * Calcule le score de fiabilité (0-100)
   * - Nouveau passager = 100 (score parfait)
   * - Basé sur le ratio annulations/trajets + pénalité récente
   */
  static calculateReliabilityScore(
    totalTrips: number,
    totalCancellations: number,
    recentCancellations: number
  ): number {
    if (totalTrips === 0) {
      return 100;
    }

    const cancellationRate = totalCancellations / totalTrips;
    const recentPenalty = recentCancellations * 5;

    const baseScore = Math.max(0, 100 - cancellationRate * 100);
    const finalScore = Math.max(0, baseScore - recentPenalty);

    return Math.round(finalScore);
  }

  /**
   * Calcule la pénalité de note selon le timing de l'annulation
   * > 24h  → -0.1 étoile
   * 12-24h → -0.3 étoile
   * < 12h  → -0.5 étoile
   */
  static calculateRatingPenalty(tripDate: string, tripTime: string): number {
    const now = new Date();
    const departure = new Date(`${tripDate}T${tripTime}`);
    const hoursUntilDeparture = (departure.getTime() - now.getTime()) / (1000 * 60 * 60);

    if (hoursUntilDeparture > 24) {
      return 0.1;
    } else if (hoursUntilDeparture > 12) {
      return 0.3;
    } else {
      return 0.5;
    }
  }

  /**
   * Applique la pénalité pour annulation passager
   * - Déduit la note selon le timing
   * - Incrémente les compteurs d'annulation
   * - Recalcule le score de fiabilité
   */
  static async applyPassengerCancellationPenalty(
    passengerId: string,
    tripDate: string,
    tripTime: string
  ): Promise<void> {
    const ratingPenalty = this.calculateRatingPenalty(tripDate, tripTime);

    await runTransaction(db, async transaction => {
      const userRef = doc(db, 'users', passengerId);
      const userDoc = await transaction.get(userRef);

      if (!userDoc.exists()) {
        throw new Error('Passager introuvable');
      }

      const userData = userDoc.data() as User;

      const newReliabilityScore = this.calculateReliabilityScore(
        userData.totalTripsAsPassenger || 0,
        (userData.totalCancellationsAsPassenger || 0) + 1,
        (userData.recentCancellationsCount || 0) + 1
      );

      transaction.update(userRef, {
        rating: Math.max(0, (userData.rating || 5) - ratingPenalty),
        totalCancellationsAsPassenger: increment(1),
        recentCancellationsCount: increment(1),
        lastCancellationDateAsPassenger: new Date().toISOString(),
        reliabilityScore: newReliabilityScore,
        updatedAt: new Date().toISOString(),
      });
    });
  }

  /**
   * Incrémente le compteur de trajets complétés (améliore le score)
   */
  static async recordCompletedTrip(passengerId: string): Promise<void> {
    await runTransaction(db, async transaction => {
      const userRef = doc(db, 'users', passengerId);
      const userDoc = await transaction.get(userRef);

      if (!userDoc.exists()) return;

      const userData = userDoc.data() as User;

      const newReliabilityScore = this.calculateReliabilityScore(
        (userData.totalTripsAsPassenger || 0) + 1,
        userData.totalCancellationsAsPassenger || 0,
        userData.recentCancellationsCount || 0
      );

      transaction.update(userRef, {
        totalTripsAsPassenger: increment(1),
        reliabilityScore: newReliabilityScore,
        updatedAt: new Date().toISOString(),
      });
    });
  }
}
