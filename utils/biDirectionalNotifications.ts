/**
 * Système de notifications bidirectionnelles
 * Envoie des notifications aux deux parties (conducteur + passager)
 */

import {
  notifyNewBooking,
  notifyBookingConfirmed,
  notifyTripCancelled,
  notifyDriverMessage,
  getQueueStats,
} from './notificationHelpers';
import {
  BookingNotificationData,
  CancellationData,
  BiDirectionalNotificationResult,
} from '@/types/notifications';

/**
 * Notifier les deux parties d'une nouvelle réservation
 */
export async function notifyBothOnNewBooking(
  data: BookingNotificationData
): Promise<BiDirectionalNotificationResult> {
  try {
    console.log('📤 Envoi de notifications bidirectionnelles pour nouvelle réservation');

    // Notification au conducteur
    const driverNotification = notifyNewBooking(
      data.driverToken,
      data.driverId,
      data.passengerName,
      data.seats,
      data.departure,
      data.destination,
      data.tripId,
      data.bookingId
    );

    // Notification au passager
    const passengerNotification = notifyDriverMessage(
      data.passengerToken,
      data.passengerId,
      'Système Yoon',
      `✅ Votre réservation pour ${data.departure} → ${data.destination} est en attente de confirmation`,
      data.tripId
    );

    const results = await Promise.all([driverNotification, passengerNotification]);

    console.log(`✅ Notifications bidirectionnelles envoyées`);

    return {
      driverNotification: results[0],
      passengerNotification: results[1],
    };
  } catch (error) {
    console.error('❌ Erreur notifications bidirectionnelles:', error);
    throw error;
  }
}

/**
 * Notifier les deux parties d'une confirmation de réservation
 */
export async function notifyBothOnConfirmation(
  data: BookingNotificationData
): Promise<BiDirectionalNotificationResult> {
  try {
    console.log('📤 Envoi de notifications bidirectionnelles pour confirmation');

    // Notification au conducteur
    const driverNotification = notifyDriverMessage(
      data.driverToken,
      data.driverId,
      'Système Yoon',
      `✅ Vous avez confirmé la réservation de ${data.passengerName} (${data.seats} places)`,
      data.tripId
    );

    // Notification au passager
    const passengerNotification = notifyBookingConfirmed(
      data.passengerToken,
      data.passengerId,
      data.driverName,
      data.departure,
      data.destination,
      data.tripId,
      data.bookingId
    );

    const results = await Promise.all([driverNotification, passengerNotification]);

    console.log(`✅ Confirmations envoyées`);

    return {
      driverNotification: results[0],
      passengerNotification: results[1],
    };
  } catch (error) {
    console.error('❌ Erreur notifications de confirmation:', error);
    throw error;
  }
}

/**
 * Notifier les deux parties d'une annulation
 */
export async function notifyBothOnCancellation(
  driverToken: string,
  driverId: string,
  passengerToken: string,
  passengerId: string,
  data: CancellationData
): Promise<BiDirectionalNotificationResult> {
  try {
    console.log('📤 Envoi de notifications bidirectionnelles pour annulation');

    let driverNotification;
    let passengerNotification;

    if (data.initiatedBy === 'driver') {
      // Conducteur a annulé
      driverNotification = notifyDriverMessage(
        driverToken,
        driverId,
        'Système Yoon',
        `✅ Vous avez annulé le trajet. Raison: ${data.reason}`,
        data.tripId
      );

      passengerNotification = notifyTripCancelled(
        passengerToken,
        passengerId,
        `Le conducteur a annulé. ${data.refundAmount ? `Remboursement: ${data.refundAmount}€` : 'Remboursement complet'}`,
        data.tripId
      );
    } else {
      // Passager a annulé
      passengerNotification = notifyDriverMessage(
        passengerToken,
        passengerId,
        'Système Yoon',
        `✅ Votre réservation a été annulée. Raison: ${data.reason}`,
        data.tripId
      );

      driverNotification = notifyDriverMessage(
        driverToken,
        driverId,
        'Système Yoon',
        `⚠️ ${data.initiatorName} a annulé sa réservation. Raison: ${data.reason}`,
        data.tripId
      );
    }

    const results = await Promise.all([driverNotification, passengerNotification]);

    console.log(`✅ Notifications d'annulation envoyées`);

    return {
      driverNotification: results[0],
      passengerNotification: results[1],
    };
  } catch (error) {
    console.error('❌ Erreur notifications annulation:', error);
    throw error;
  }
}

/**
 * Notifier le passager que le trajet a commencé
 */
export async function notifyPassengerTripStarted(
  passengerToken: string,
  passengerId: string,
  driverName: string,
  driverPhone: string,
  tripId: string,
  estimatedDuration: string
): Promise<any> {
  try {
    console.log('📤 Envoi notification démarrage du trajet');

    const notification = notifyDriverMessage(
      passengerToken,
      passengerId,
      driverName,
      `🚗 Le trajet a commencé! Durée estimée: ${estimatedDuration}. Contact: ${driverPhone}`,
      tripId
    );

    return notification;
  } catch (error) {
    console.error('❌ Erreur notification démarrage:', error);
    throw error;
  }
}

/**
 * Notifier le conducteur que le passager est arrivé à la destination
 */
export async function notifyDriverPassengerArrived(
  driverToken: string,
  driverId: string,
  passengerName: string,
  tripId: string
): Promise<any> {
  try {
    console.log('📤 Envoi notification arrivée du passager');

    const notification = notifyDriverMessage(
      driverToken,
      driverId,
      'Système Yoon',
      `✅ ${passengerName} est arrivé à destination. Merci!`,
      tripId
    );

    return notification;
  } catch (error) {
    console.error('❌ Erreur notification arrivée:', error);
    throw error;
  }
}

/**
 * Notifier les deux parties de demander une note/avis
 */
export async function notifyBothForRating(
  driverToken: string,
  driverId: string,
  passengerToken: string,
  passengerId: string,
  driverName: string,
  passengerName: string,
  tripId: string
): Promise<BiDirectionalNotificationResult> {
  try {
    console.log("📤 Envoi notifications de demande d'avis");

    const driverNotification = notifyDriverMessage(
      driverToken,
      driverId,
      'Système Yoon',
      `⭐ Donnez votre avis sur ${passengerName}`,
      tripId
    );

    const passengerNotification = notifyDriverMessage(
      passengerToken,
      passengerId,
      'Système Yoon',
      `⭐ Donnez votre avis sur ${driverName}`,
      tripId
    );

    const results = await Promise.all([driverNotification, passengerNotification]);

    console.log(`✅ Demandes d'avis envoyées`);

    return {
      driverNotification: results[0],
      passengerNotification: results[1],
    };
  } catch (error) {
    console.error('❌ Erreur notifications avis:', error);
    throw error;
  }
}

/**
 * Notifier le passager avec les détails du conducteur
 */
export async function notifyPassengerWithDriverDetails(
  passengerToken: string,
  passengerId: string,
  driverName: string,
  driverPhone: string,
  driverRating: number,
  vehicleInfo: string,
  eta: string,
  tripId: string
): Promise<any> {
  try {
    console.log('📤 Envoi notification détails du conducteur');

    const notification = notifyDriverMessage(
      passengerToken,
      passengerId,
      driverName,
      `📍 Votre conducteur arrive dans ${eta}. ${vehicleInfo} ⭐${driverRating}/5. Contact: ${driverPhone}`,
      tripId
    );

    return notification;
  } catch (error) {
    console.error('❌ Erreur notification détails:', error);
    throw error;
  }
}

/**
 * Notifier le conducteur avec les détails du passager
 */
export async function notifyDriverWithPassengerDetails(
  driverToken: string,
  driverId: string,
  passengerName: string,
  passengerPhone: string,
  passengerRating: number,
  pickupLocation: string,
  seats: number,
  tripId: string
): Promise<any> {
  try {
    console.log('📤 Envoi notification détails du passager');

    const notification = notifyDriverMessage(
      driverToken,
      driverId,
      passengerName,
      `📍 ${passengerName} (${seats} places, ⭐${passengerRating}/5) attend à ${pickupLocation}. Contact: ${passengerPhone}`,
      tripId
    );

    return notification;
  } catch (error) {
    console.error('❌ Erreur notification passager:', error);
    throw error;
  }
}

/**
 * Notifier les deux parties d'un message en chat
 */
export async function notifyBothOnMessage(
  recipientToken: string,
  recipientId: string,
  senderName: string,
  message: string,
  tripId: string
): Promise<any> {
  try {
    console.log('📤 Envoi notification message');

    const notification = notifyDriverMessage(
      recipientToken,
      recipientId,
      senderName,
      `💬 ${message}`,
      tripId
    );

    return notification;
  } catch (error) {
    console.error('❌ Erreur notification message:', error);
    throw error;
  }
}

/**
 * Obtenir le statut de la queue avec détails sur les notifications bidirectionnelles
 */
export async function getBiDirectionalNotificationStats(): Promise<any> {
  try {
    const stats = await getQueueStats();

    return {
      ...stats,
      biDirectionalStatus: {
        totalNotificationsForBothParties: (stats?.pending || 0) + (stats?.sent || 0),
        driverNotifications: Math.ceil(((stats?.pending || 0) + (stats?.sent || 0)) / 2),
        passengerNotifications: Math.floor(((stats?.pending || 0) + (stats?.sent || 0)) / 2),
      },
    };
  } catch (error) {
    console.error('❌ Erreur stats bidirectionnelles:', error);
    return null;
  }
}
