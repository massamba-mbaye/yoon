// types/models.ts - Modèles de données Yoon v3.0

// ===== ENUMS =====

export enum TripStatus {
  UPCOMING = 'upcoming',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

export enum BookingStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  CANCELLED_BY_PASSENGER = 'cancelled_by_passenger',
  CANCELLED_BY_DRIVER = 'cancelled_by_driver',
  COMPLETED = 'completed',
}

export enum CreditTransactionType {
  PURCHASE = 'purchase',
  DEDUCTION = 'deduction',
  REFUND = 'refund',
  PENALTY = 'penalty',
  ADJUSTMENT = 'adjustment',
}

// ===== INTERFACES =====

export interface Location {
  address: string;
  latitude: number;
  longitude: number;
  placeId: string;
  shortName: string;
  city?: string;
  region?: string;
}

export interface User {
  uid: string;
  name: string;
  email: string;
  phone: string;
  rating: number;
  verified: boolean;
  pushToken?: string;
  photoURL?: string;
  createdAt: string;
  updatedAt: string;

  // Stats passager
  totalTripsAsPassenger: number;
  totalCancellationsAsPassenger: number;
  recentCancellationsCount: number;
  lastCancellationDateAsPassenger?: string;
  reliabilityScore: number;

  // Stats conducteur
  totalTripsAsDriver: number;
  creditBalance: number;
  totalCreditPurchased: number;
  totalCreditSpent: number;
  totalCreditRefunded: number;
  cancellationCountAsDriver: number;
  lastCancellationDateAsDriver?: string;
  suspendedUntil?: string;
}

export interface Trip {
  id: string;
  driverId: string;
  driverName: string;
  driverRating: number;
  driverTripsCount: number;
  driverPhone: string;
  departure: string;
  destination: string;
  departureLocation: Location;
  destinationLocation: Location;
  date: string;
  time: string;
  price: number;
  distance: number;
  availableSeats: number;
  totalSeats: number;
  status: TripStatus;
  requiredCredit: number;
  creditReserved: number;
  creditStatus: 'sufficient' | 'insufficient';
  route?: {
    polyline: string;
    duration: number;
  };
  createdAt: string;
  updatedAt: string;
  departureDateTime?: Date;
}

export interface Booking {
  id: string;
  tripId: string;
  passengerId: string;
  passengerName: string;
  passengerPhone: string;
  passengerRating: number;
  passengerReliabilityScore: number;
  passengerCancellationRate: number;
  passengerTripsCount: number;
  driverId: string;
  seatsBooked: number;
  totalPrice: number;
  message?: string;
  status: BookingStatus;
  tripSnapshot: {
    departure: string;
    destination: string;
    date: string;
    time: string;
    distance: number;
    driverName: string;
  };
  createdAt: string;
  updatedAt: string;
  cancelledAt?: string;
  cancellationReason?: string;
}

export interface CreditTransaction {
  id: string;
  userId: string;
  type: CreditTransactionType;
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  relatedBookingId?: string;
  relatedTripId?: string;
  waveTransactionId?: string;
  waveStatus?: 'pending' | 'success' | 'failed';
  metadata: {
    reason: string;
    [key: string]: any;
  };
  createdAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  type: 'booking_created' | 'booking_cancelled' | 'trip_cancelled' | 'trip_reminder';
  title: string;
  message: string;
  data: Record<string, any>;
  read: boolean;
  createdAt: string;
}

// ===== DEFAULTS =====

export const DEFAULT_USER_STATS = {
  totalTripsAsPassenger: 0,
  totalCancellationsAsPassenger: 0,
  recentCancellationsCount: 0,
  reliabilityScore: 100,
  totalTripsAsDriver: 0,
  creditBalance: 0,
  totalCreditPurchased: 0,
  totalCreditSpent: 0,
  totalCreditRefunded: 0,
  cancellationCountAsDriver: 0,
} as const;
