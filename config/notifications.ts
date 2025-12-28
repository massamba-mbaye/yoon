import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { doc, updateDoc } from 'firebase/firestore';
import { Platform } from 'react-native';
import { db } from './firebase';
import { notificationQueueService } from '@/services/notificationQueue';
import { NotificationPayload, NotificationType } from '@/types/notifications';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function registerForPushNotificationsAsync(userId: string) {
  let token;

  // Skip push notifications on web platform
  if (Platform.OS === 'web') {
    console.log('ℹ️ Push notifications not available on web platform');
    return;
  }

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#007AFF',
    });
  }

  if (Device.isDevice) {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.log('❌ Permission refusée pour les notifications');
      return;
    }

    try {
      token = (
        await Notifications.getExpoPushTokenAsync({
          projectId: '3a587985-e20c-44d1-b91a-347ef78a8429',
        })
      ).data;

      console.log('✅ Push token généré:', token);
    } catch (error) {
      console.error('❌ Erreur génération token:', error);
      return;
    }

    if (userId) {
      try {
        await updateDoc(doc(db, 'users', userId), {
          pushToken: token,
          lastTokenUpdate: new Date().toISOString(),
        });
        console.log('✅ Token sauvegardé dans Firestore pour user:', userId);
      } catch (error) {
        console.error('❌ Erreur sauvegarde token:', error);
      }
    }
  } else {
    console.log('⚠️ Les notifications ne fonctionnent que sur un appareil physique');
  }

  return token;
}

/**
 * Initialize the notification queue on app startup
 */
export async function initializeNotificationQueue() {
  try {
    await notificationQueueService.initialize();
    console.log('✅ Queue de notifications initialisée');
  } catch (error) {
    console.error('❌ Erreur initialisation queue:', error);
  }
}

/**
 * Send push notification with optional queue support
 * @param expoPushToken - The Expo push token
 * @param title - Notification title
 * @param body - Notification body
 * @param data - Optional data payload
 * @param useQueue - Whether to use the queue system (default: true)
 */
export async function sendPushNotification(
  expoPushToken: string,
  title: string,
  body: string,
  data?: any,
  useQueue = true
) {
  const message = {
    to: expoPushToken,
    sound: 'default',
    title: title,
    body: body,
    data: data || {},
  };

  // If useQueue is true, add to queue instead of sending directly
  if (useQueue) {
    const payload: NotificationPayload = {
      type: data?.type || NotificationType.SYSTEM_ALERT,
      title: title,
      body: body,
      token: expoPushToken,
      data: data || {},
      timestamp: Date.now(),
    };

    try {
      const notificationId = await notificationQueueService.addToQueue(payload);
      console.log('📤 Notification ajoutée à la queue:', notificationId);
      return { id: notificationId, queued: true };
    } catch (error) {
      console.error('❌ Erreur ajout à queue:', error);
      // Fallback to direct send if queue fails
      return sendPushNotificationDirect(message);
    }
  }

  // Send directly without queue
  return sendPushNotificationDirect(message);
}

/**
 * Internal function to send notification directly to Expo
 */
async function sendPushNotificationDirect(message: any) {
  try {
    console.log('📤 Envoi notification vers:', message.to);
    console.log('📤 Titre:', message.title);
    console.log('📤 Message:', message.body);

    const response = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Accept-encoding': 'gzip, deflate',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(message),
    });

    const result = await response.json();
    console.log('✅ Réponse serveur Expo:', result);

    if (result.data && result.data.status === 'error') {
      console.error('❌ Erreur Expo Push:', result.data.message);
    }

    return result;
  } catch (error) {
    console.error('❌ Erreur envoi notification:', error);
    throw error;
  }
}

/**
 * Get current notification queue status
 */
export async function getNotificationQueueStatus() {
  try {
    const snapshot = await notificationQueueService.getQueueSnapshot();
    return snapshot;
  } catch (error) {
    console.error('❌ Erreur lecture status queue:', error);
    return null;
  }
}

/**
 * Cancel a pending notification
 */
export async function cancelNotification(notificationId: string) {
  try {
    const cancelled = await notificationQueueService.cancelNotification(notificationId);
    if (cancelled) {
      console.log('✅ Notification annulée:', notificationId);
    }
    return cancelled;
  } catch (error) {
    console.error('❌ Erreur annulation notification:', error);
    return false;
  }
}
