/**
 * Firestore-based Notification Service
 * Provides persistent notification storage with read/unread status
 */

import {
  collection,
  addDoc,
  query,
  where,
  orderBy,
  getDocs,
  updateDoc,
  doc,
  onSnapshot,
  Timestamp,
  getDoc,
  writeBatch,
} from 'firebase/firestore';
import { db } from '@/config/firebase';
import { NotificationType } from '@/types/notifications';

/**
 * Firestore notification document structure
 */
export interface FirestoreNotification {
  id?: string;
  userId: string; // Recipient user ID
  type: NotificationType;
  title: string;
  body: string;
  data?: {
    tripId?: string;
    bookingId?: string;
    screen?: string;
    [key: string]: any;
  };
  read: boolean;
  createdAt: Timestamp | string;
  readAt?: Timestamp | string;
}

class NotificationService {
  private readonly COLLECTION_NAME = 'notifications';

  /**
   * Save a notification to Firestore
   */
  async saveNotification(
    userId: string,
    type: NotificationType,
    title: string,
    body: string,
    data?: Record<string, any>
  ): Promise<string> {
    try {
      const notificationData: Omit<FirestoreNotification, 'id'> = {
        userId,
        type,
        title,
        body,
        data: data || {},
        read: false,
        createdAt: Timestamp.now(),
      };

      const docRef = await addDoc(collection(db, this.COLLECTION_NAME), notificationData);

      console.log(`✅ Notification saved to Firestore (ID: ${docRef.id})`);
      return docRef.id;
    } catch (error) {
      console.error('❌ Error saving notification to Firestore:', error);
      throw error;
    }
  }

  /**
   * Get all notifications for a user
   */
  async getUserNotifications(userId: string): Promise<FirestoreNotification[]> {
    try {
      const q = query(
        collection(db, this.COLLECTION_NAME),
        where('userId', '==', userId),
        orderBy('createdAt', 'desc')
      );

      const snapshot = await getDocs(q);
      const notifications: FirestoreNotification[] = [];

      snapshot.forEach(doc => {
        notifications.push({
          id: doc.id,
          ...doc.data(),
        } as FirestoreNotification);
      });

      return notifications;
    } catch (error) {
      console.error('❌ Error fetching notifications:', error);
      return [];
    }
  }

  /**
   * Get unread notification count for a user
   */
  async getUnreadCount(userId: string): Promise<number> {
    try {
      const q = query(
        collection(db, this.COLLECTION_NAME),
        where('userId', '==', userId),
        where('read', '==', false)
      );

      const snapshot = await getDocs(q);
      return snapshot.size;
    } catch (error) {
      console.error('❌ Error getting unread count:', error);
      return 0;
    }
  }

  /**
   * Mark a notification as read
   */
  async markAsRead(notificationId: string): Promise<void> {
    try {
      const notificationRef = doc(db, this.COLLECTION_NAME, notificationId);
      await updateDoc(notificationRef, {
        read: true,
        readAt: Timestamp.now(),
      });

      console.log(`✅ Notification marked as read (ID: ${notificationId})`);
    } catch (error) {
      console.error('❌ Error marking notification as read:', error);
      throw error;
    }
  }

  /**
   * Mark all notifications as read for a user
   */
  async markAllAsRead(userId: string): Promise<void> {
    try {
      const q = query(
        collection(db, this.COLLECTION_NAME),
        where('userId', '==', userId),
        where('read', '==', false)
      );

      const snapshot = await getDocs(q);
      const batch = writeBatch(db);

      snapshot.forEach(document => {
        batch.update(document.ref, {
          read: true,
          readAt: Timestamp.now(),
        });
      });

      await batch.commit();
      console.log(`✅ All notifications marked as read for user ${userId}`);
    } catch (error) {
      console.error('❌ Error marking all as read:', error);
      throw error;
    }
  }

  /**
   * Subscribe to real-time notification updates for a user
   * Returns unsubscribe function
   */
  subscribeToNotifications(
    userId: string,
    onUpdate: (notifications: FirestoreNotification[]) => void,
    onError?: (error: Error) => void
  ): () => void {
    const q = query(
      collection(db, this.COLLECTION_NAME),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(
      q,
      snapshot => {
        const notifications: FirestoreNotification[] = [];
        snapshot.forEach(doc => {
          notifications.push({
            id: doc.id,
            ...doc.data(),
          } as FirestoreNotification);
        });
        onUpdate(notifications);
      },
      error => {
        console.error('❌ Error in notification subscription:', error);
        if (onError) {
          onError(error);
        }
      }
    );

    return unsubscribe;
  }

  /**
   * Subscribe to unread count changes
   * Returns unsubscribe function
   */
  subscribeToUnreadCount(
    userId: string,
    onUpdate: (count: number) => void,
    onError?: (error: Error) => void
  ): () => void {
    const q = query(
      collection(db, this.COLLECTION_NAME),
      where('userId', '==', userId),
      where('read', '==', false)
    );

    const unsubscribe = onSnapshot(
      q,
      snapshot => {
        onUpdate(snapshot.size);
      },
      error => {
        console.error('❌ Error in unread count subscription:', error);
        if (onError) {
          onError(error);
        }
      }
    );

    return unsubscribe;
  }

  /**
   * Get a specific notification by ID
   */
  async getNotificationById(notificationId: string): Promise<FirestoreNotification | null> {
    try {
      const notificationRef = doc(db, this.COLLECTION_NAME, notificationId);
      const notificationDoc = await getDoc(notificationRef);

      if (!notificationDoc.exists()) {
        return null;
      }

      return {
        id: notificationDoc.id,
        ...notificationDoc.data(),
      } as FirestoreNotification;
    } catch (error) {
      console.error('❌ Error fetching notification by ID:', error);
      return null;
    }
  }

  /**
   * Delete old notifications (older than X days)
   */
  async deleteOldNotifications(userId: string, daysOld: number = 30): Promise<number> {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysOld);

      const q = query(
        collection(db, this.COLLECTION_NAME),
        where('userId', '==', userId),
        where('createdAt', '<', Timestamp.fromDate(cutoffDate))
      );

      const snapshot = await getDocs(q);
      const batch = writeBatch(db);

      snapshot.forEach(document => {
        batch.delete(document.ref);
      });

      await batch.commit();
      console.log(`✅ Deleted ${snapshot.size} old notifications`);
      return snapshot.size;
    } catch (error) {
      console.error('❌ Error deleting old notifications:', error);
      return 0;
    }
  }

  /**
   * Get notifications by type
   */
  async getNotificationsByType(
    userId: string,
    type: NotificationType
  ): Promise<FirestoreNotification[]> {
    try {
      const q = query(
        collection(db, this.COLLECTION_NAME),
        where('userId', '==', userId),
        where('type', '==', type),
        orderBy('createdAt', 'desc')
      );

      const snapshot = await getDocs(q);
      const notifications: FirestoreNotification[] = [];

      snapshot.forEach(doc => {
        notifications.push({
          id: doc.id,
          ...doc.data(),
        } as FirestoreNotification);
      });

      return notifications;
    } catch (error) {
      console.error('❌ Error fetching notifications by type:', error);
      return [];
    }
  }
}

export const notificationService = new NotificationService();
