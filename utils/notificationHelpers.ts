/**
 * Helpers pour manipuler le système de notifications
 * Fonctions utilitaires simplifiées pour les cas courants
 */

import { sendPushNotification, getNotificationQueueStatus } from '@/config/notifications';
import { NotificationType } from '@/types/notifications';

/**
 * Notifier un conducteur d'une nouvelle réservation
 */
export async function notifyNewBooking(
  driverToken: string,
  passengerName: string,
  seats: number,
  departure: string,
  destination: string,
  tripId: string,
  bookingId: string
) {
  return sendPushNotification(
    driverToken,
    '🎉 Nouvelle réservation !',
    `${passengerName} a réservé ${seats} place(s) pour ${departure} → ${destination}`,
    {
      type: NotificationType.BOOKING_REQUEST,
      screen: '/my-trips',
      tripId,
      bookingId,
      action: 'view_booking',
    }
  );
}

/**
 * Notifier qu'une réservation a été confirmée
 */
export async function notifyBookingConfirmed(
  passengerToken: string,
  driverName: string,
  departure: string,
  destination: string,
  tripId: string,
  bookingId: string
) {
  return sendPushNotification(
    passengerToken,
    '🎉 Réservation confirmée !',
    `${driverName} a confirmé votre réservation pour ${departure} → ${destination}`,
    {
      type: NotificationType.BOOKING_CONFIRMED,
      screen: '/my-bookings',
      tripId,
      bookingId,
      action: 'view_booking',
    }
  );
}

/**
 * Notifier qu'un trajet a été annulé
 */
export async function notifyTripCancelled(recipientToken: string, reason: string, tripId: string) {
  return sendPushNotification(
    recipientToken,
    '⚠️ Trajet annulé',
    `Le trajet a été annulé. Raison: ${reason}`,
    {
      type: NotificationType.TRIP_CANCELLED,
      screen: '/explore',
      tripId,
      action: 'view_trips',
    }
  );
}

/**
 * Notifier un message du conducteur/passager
 */
export async function notifyDriverMessage(
  recipientToken: string,
  senderName: string,
  message: string,
  tripId: string
) {
  return sendPushNotification(recipientToken, `💬 ${senderName}`, message, {
    type: NotificationType.DRIVER_MESSAGE,
    screen: '/trip-details',
    tripId,
    action: 'view_trip',
  });
}

/**
 * Notifier une demande d'avis
 */
export async function notifyRatingRequest(
  recipientToken: string,
  otherPersonName: string,
  tripId: string
) {
  return sendPushNotification(
    recipientToken,
    '⭐ Donnez votre avis',
    `Donnez votre avis sur votre trajet avec ${otherPersonName}`,
    {
      type: NotificationType.RATING_REQUEST,
      screen: '/trip-details',
      tripId,
      action: 'leave_rating',
    }
  );
}

/**
 * Obtenir les statistiques de la queue
 */
export async function getQueueStats() {
  const snapshot = await getNotificationQueueStatus();
  if (!snapshot) return null;

  return {
    total: snapshot.total,
    pending: snapshot.pending,
    sent: snapshot.sent,
    failed: snapshot.failed,
    successRate: snapshot.total > 0 ? snapshot.sent / snapshot.total : 0,
    recentLogs: snapshot.recentLogs,
  };
}

/**
 * Obtenir les notifications en attente
 */
export async function getPendingNotifications() {
  const snapshot = await getNotificationQueueStatus();
  if (!snapshot || !snapshot.recentLogs) return [];

  return snapshot.recentLogs.filter(log => log.status === 'sent');
}

/**
 * Obtenir les notifications échouées
 */
export async function getFailedNotifications() {
  const snapshot = await getNotificationQueueStatus();
  if (!snapshot || !snapshot.recentLogs) return [];

  return snapshot.recentLogs.filter(log => log.status === 'failed');
}

/**
 * Afficher tous les logs de notifications
 */
export async function logAllNotifications() {
  const snapshot = await getNotificationQueueStatus();
  if (!snapshot) {
    console.log('❌ Impossible de lire la queue');
    return;
  }

  console.log(`📊 Queue Status:`, {
    total: snapshot.total,
    pending: snapshot.pending,
    sent: snapshot.sent,
    failed: snapshot.failed,
    successRate: `${((snapshot.sent / snapshot.total) * 100).toFixed(2)}%`,
  });

  if (snapshot.recentLogs) {
    console.log('📝 Recent Logs:');
    snapshot.recentLogs.forEach(log => {
      console.log(`  ${log.status === 'sent' ? '✅' : '❌'} ${log.payload.title}`);
    });
  }
}
