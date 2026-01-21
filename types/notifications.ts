/**
 * Type definitions for the notification system
 * Covers Queue, Retry, and Bidirectional notifications
 */

/**
 * Possible notification types
 */
export enum NotificationType {
  BOOKING_REQUEST = 'BOOKING_REQUEST',
  BOOKING_CONFIRMED = 'BOOKING_CONFIRMED',
  BOOKING_CANCELLED = 'BOOKING_CANCELLED',
  TRIP_CANCELLED = 'TRIP_CANCELLED',
  DRIVER_MESSAGE = 'DRIVER_MESSAGE',
  RATING_REQUEST = 'RATING_REQUEST',
  PAYMENT_PENDING = 'PAYMENT_PENDING',
  SYSTEM_ALERT = 'SYSTEM_ALERT',
}

/**
 * Notification payload structure
 */
export interface NotificationPayload {
  type: NotificationType;
  title: string;
  body: string;
  token?: string;
  to?: string;
  data?: {
    tripId?: string;
    bookingId?: string;
    userId?: string;
    screen?: string;
    [key: string]: any;
  };
  timestamp?: number;
}

/**
 * Queued notification with metadata
 */
export interface QueuedNotification {
  id: string;
  payload: NotificationPayload;
  createdAt: number;
  attempts?: number;
  retryCount?: number;
  maxRetries?: number;
  lastAttemptAt?: number;
  lastError?: string;
  sentAt?: number;
  failedAt?: number;
  nextRetryAt?: number;
  nextRetryTime?: number;
  status: 'pending' | 'sent' | 'failed' | 'cancelled';
  error?: string;
}

/**
 * Retry configuration
 */
export interface RetryConfig {
  maxRetries: number;
  initialDelayMs: number;
  maxDelayMs: number;
  backoffMultiplier: number;
}

/**
 * Notification log entry
 */
export interface NotificationLog {
  id: string;
  payload: NotificationPayload;
  status: 'sent' | 'failed';
  sentAt: number;
  error?: string;
}

/**
 * Queue snapshot for monitoring
 */
export interface NotificationQueueSnapshot {
  total: number;
  pending: number;
  sent: number;
  failed: number;
  successRate?: number;
  oldestPendingAge?: number; // in milliseconds
  nextRetryTime?: number;
  recentLogs?: NotificationLog[];
  notifications?: QueuedNotification[];
}

/**
 * Notification status for tracking
 */
export interface NotificationStatus {
  id: string;
  status: 'pending' | 'sent' | 'failed';
  attempts: number;
  lastAttemptAt?: number;
  error?: string;
}

/**
 * Data for bidirectional booking notifications
 */
export interface BookingNotificationData {
  passengerId: string;
  passengerToken: string;
  passengerName: string;
  passengerPhone: string;
  driverId: string;
  driverToken: string;
  driverName: string;
  driverPhone: string;
  seats: number;
  departure: string;
  destination: string;
  tripId: string;
  bookingId: string;
  price: number;
  departureTime?: string;
}

/**
 * Data for cancellation notifications
 */
export interface CancellationData {
  initiatedBy: 'driver' | 'passenger';
  initiatorId: string;
  initiatorName: string;
  recipientId: string;
  reason: string;
  refundAmount?: number;
  tripId: string;
  bookingId: string;
}

/**
 * Bidirectional notification result
 */
export interface BiDirectionalNotificationResult {
  driverNotification: any;
  passengerNotification: any;
}
