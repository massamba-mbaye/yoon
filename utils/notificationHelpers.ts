/**
 * Helpers pour manipuler le système de notifications
 * Fonctions utilitaires simplifiées pour les cas courants
 */

import { sendPushNotification, getNotificationQueueStatus } from '@/config/notifications';
import { NotificationType } from '@/types/notifications';
import { notificationService } from '@/services/notificationService';

/**
 * Notifier un conducteur d'une nouvelle réservation
 */
export async function notifyNewBooking(
  driverToken: string,
  driverId: string,
  passengerName: string,
  seats: number,
  departure: string,
  destination: string,
  tripId: string,
  bookingId: string
) {
  const title = '🎉 Nouvelle réservation !';
  const body = `${passengerName} a réservé ${seats} place(s) pour ${departure} → ${destination}`;
  const data = {
    type: NotificationType.BOOKING_REQUEST,
    screen: '/my-trips',
    tripId,
    bookingId,
    action: 'view_booking',
  };

  // Save to Firestore
  await notificationService.saveNotification(
    driverId,
    NotificationType.BOOKING_REQUEST,
    title,
    body,
    data
  );

  // Send push notification
  return sendPushNotification(driverToken, title, body, data);
}

/**
 * Notifier qu'une réservation a été confirmée
 */
export async function notifyBookingConfirmed(
  passengerToken: string,
  passengerId: string,
  driverName: string,
  departure: string,
  destination: string,
  tripId: string,
  bookingId: string
) {
  const title = '🎉 Réservation confirmée !';
  const body = `${driverName} a confirmé votre réservation pour ${departure} → ${destination}`;
  const data = {
    type: NotificationType.BOOKING_CONFIRMED,
    screen: '/my-bookings',
    tripId,
    bookingId,
    action: 'view_booking',
  };

  // Save to Firestore
  await notificationService.saveNotification(
    passengerId,
    NotificationType.BOOKING_CONFIRMED,
    title,
    body,
    data
  );

  // Send push notification
  return sendPushNotification(passengerToken, title, body, data);
}

/**
 * Notifier qu'un trajet a été annulé
 */
export async function notifyTripCancelled(
  recipientToken: string,
  recipientId: string,
  reason: string,
  tripId: string
) {
  const title = '⚠️ Trajet annulé';
  const body = `Le trajet a été annulé. Raison: ${reason}`;
  const data = {
    type: NotificationType.TRIP_CANCELLED,
    screen: '/explore',
    tripId,
    action: 'view_trips',
  };

  // Save to Firestore
  await notificationService.saveNotification(
    recipientId,
    NotificationType.TRIP_CANCELLED,
    title,
    body,
    data
  );

  // Send push notification
  return sendPushNotification(recipientToken, title, body, data);
}

/**
 * Notifier un message du conducteur/passager
 */
export async function notifyDriverMessage(
  recipientToken: string,
  recipientId: string,
  senderName: string,
  message: string,
  tripId: string
) {
  const title = `💬 ${senderName}`;
  const data = {
    type: NotificationType.DRIVER_MESSAGE,
    screen: '/trip-details',
    tripId,
    action: 'view_trip',
  };

  // Save to Firestore
  await notificationService.saveNotification(
    recipientId,
    NotificationType.DRIVER_MESSAGE,
    title,
    message,
    data
  );

  // Send push notification
  return sendPushNotification(recipientToken, title, message, data);
}

/**
 * Notifier une demande d'avis
 */
export async function notifyRatingRequest(
  recipientToken: string,
  recipientId: string,
  otherPersonName: string,
  tripId: string
) {
  const title = '⭐ Donnez votre avis';
  const body = `Donnez votre avis sur votre trajet avec ${otherPersonName}`;
  const data = {
    type: NotificationType.RATING_REQUEST,
    screen: '/trip-details',
    tripId,
    action: 'leave_rating',
  };

  // Save to Firestore
  await notificationService.saveNotification(
    recipientId,
    NotificationType.RATING_REQUEST,
    title,
    body,
    data
  );

  // Send push notification
  return sendPushNotification(recipientToken, title, body, data);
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
