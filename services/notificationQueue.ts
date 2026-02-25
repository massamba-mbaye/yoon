/**
 * Service de Queue pour les notifications push
 * Stocke les notifications localement et les envoie avec retry automatique
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  QueuedNotification,
  NotificationPayload,
  NotificationQueueSnapshot,
  RetryConfig,
} from '@/types/notifications';

const QUEUE_STORAGE_KEY = '@yoon_notification_queue';

class NotificationQueueService {
  private retryConfig: RetryConfig = {
    maxRetries: 3,
    initialDelayMs: 5000,
    maxDelayMs: 600000,
    backoffMultiplier: 2,
  };

  async initialize() {
    console.log('✅ Service de queue des notifications initialisé');
    await this.startRetryLoop();
  }

  async addToQueue(payload: NotificationPayload): Promise<string> {
    const queue = await this.getQueue();
    const id = `notif_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
    const notification: QueuedNotification = {
      id,
      payload,
      status: 'pending',
      retryCount: 0,
      maxRetries: this.retryConfig.maxRetries,
      nextRetryTime: Date.now(),
      nextRetryAt: Date.now(),
      attempts: 0,
      createdAt: Date.now(),
    };

    queue.push(notification);
    await this.saveQueue(queue);
    console.log(`✅ Notification ajoutée à la queue (ID: ${id})`);
    this.processQueue();
    return id;
  }

  async processQueue(): Promise<void> {
    const queue = await this.getQueue();
    const pending = queue.filter(
      n => n.status === 'pending' && (n.nextRetryTime ?? Date.now()) <= Date.now()
    );

    if (pending.length === 0) return;

    for (const notification of pending) {
      try {
        const response = await this.sendNotification(notification);
        if (response?.data?.status !== 'error') {
          notification.status = 'sent';
          notification.sentAt = Date.now();
          console.log(`✅ Notification envoyée (ID: ${notification.id})`);
        } else {
          await this.scheduleRetry(notification);
        }
      } catch (error) {
        await this.scheduleRetry(notification, error);
      }
    }

    await this.saveQueue(queue);
  }

  private async sendNotification(notification: QueuedNotification): Promise<any> {
    const response = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        to: notification.payload.to || notification.payload.token,
        sound: 'default',
        title: notification.payload.title,
        body: notification.payload.body,
        data: notification.payload.data || {},
      }),
    });
    return response.json();
  }

  private async scheduleRetry(notification: QueuedNotification, error?: any): Promise<void> {
    notification.retryCount = (notification.retryCount ?? 0) + 1;
    notification.lastError = error?.message || String(error);

    if (notification.retryCount >= (notification.maxRetries ?? this.retryConfig.maxRetries)) {
      notification.status = 'failed';
      notification.failedAt = Date.now();
      console.error(`❌ Notification échouée (ID: ${notification.id})`);
    } else {
      const delay =
        this.retryConfig.initialDelayMs *
        Math.pow(this.retryConfig.backoffMultiplier, notification.retryCount - 1);
      notification.nextRetryTime = Date.now() + Math.min(delay, this.retryConfig.maxDelayMs);
      notification.nextRetryAt = notification.nextRetryTime;
      console.log(`⏳ Retry planifié pour ${notification.id}`);
    }
  }

  private async startRetryLoop(): Promise<void> {
    await this.processQueue();
    setInterval(() => this.processQueue(), 30000);
  }

  async getQueueSnapshot(): Promise<NotificationQueueSnapshot> {
    const queue = await this.getQueue();
    const pending = queue.filter(n => n.status === 'pending');
    const sent = queue.filter(n => n.status === 'sent');
    const failed = queue.filter(n => n.status === 'failed');

    const nextRetryTimes = pending
      .map(n => n.nextRetryTime ?? n.nextRetryAt)
      .filter(t => t !== undefined) as number[];

    return {
      total: queue.length,
      pending: pending.length,
      sent: sent.length,
      failed: failed.length,
      nextRetryTime: nextRetryTimes.length > 0 ? Math.min(...nextRetryTimes) : undefined,
      notifications: queue,
    };
  }

  async clearQueue(): Promise<void> {
    await AsyncStorage.removeItem(QUEUE_STORAGE_KEY);
    console.log('🧹 Queue vidée');
  }

  async cancelNotification(notificationId: string): Promise<boolean> {
    const queue = await this.getQueue();
    const notification = queue.find(n => n.id === notificationId);

    if (!notification || notification.status !== 'pending') {
      return false;
    }

    notification.status = 'cancelled';
    await this.saveQueue(queue);
    console.log(`✅ Notification annulée (ID: ${notificationId})`);
    return true;
  }

  private async getQueue(): Promise<QueuedNotification[]> {
    try {
      const data = await AsyncStorage.getItem(QUEUE_STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }

  private async saveQueue(queue: QueuedNotification[]): Promise<void> {
    try {
      await AsyncStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(queue));
    } catch (error) {
      console.error('❌ Erreur sauvegarde queue:', error);
    }
  }

  updateConfig(partial: Partial<RetryConfig>): void {
    this.retryConfig = { ...this.retryConfig, ...partial };
  }
}

export const notificationQueueService = new NotificationQueueService();
