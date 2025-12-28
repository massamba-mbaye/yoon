/**
 * Types globaux pour l'application Yoon
 * Gestion des données Firebase et Firestore
 */

// ===== TYPES FIRESTORE (avec propriétés optionnelles) =====

/**
 * Données utilisateur dans Firestore
 * Toutes les propriétés sont optionnelles car Firestore ne garantit pas leur présence
 */
export interface FirestoreUserData {
  name?: string;
  email?: string;
  phone?: string;
  rating?: number;
  tripsCount?: number;
  verified?: boolean;
  pushToken?: string;
  createdAt?: string;
  [key: string]: unknown;
}

/**
 * Location data with coordinates
 */
export interface LocationData {
  address: string;
  latitude: number;
  longitude: number;
  placeId?: string;
  shortName?: string;
}

/**
 * Données de trajet dans Firestore
 */
export interface FirestoreTripData {
  driverId?: string;
  driverName?: string;
  driverRating?: number;
  driverTripsCount?: number;
  departure?: string;
  destination?: string;
  departureLocation?: LocationData; // Geocoded departure with coordinates
  destinationLocation?: LocationData; // Geocoded destination with coordinates
  date?: string;
  time?: string;
  price?: number;
  availableSeats?: number;
  totalSeats?: number;
  description?: string;
  createdAt?: string;
  [key: string]: unknown;
}

/**
 * Données de réservation dans Firestore
 */
export interface FirestoreBookingData {
  tripId?: string;
  passengerId?: string;
  passengerName?: string;
  passengerPhone?: string;
  seatsBooked?: number;
  totalPrice?: number;
  status?: 'pending' | 'confirmed' | 'cancelled';
  createdAt?: string;
  [key: string]: unknown;
}

// ===== TYPES APPLICATIFS (avec propriétés requises) =====

/**
 * Données utilisateur validées dans l'application
 */
export interface UserData {
  name: string;
  email: string;
  phone: string;
  rating: number;
  tripsCount: number;
  verified: boolean;
  pushToken?: string;
  createdAt: string;
}

/**
 * Données de trajet validées dans l'application
 */
export interface TripData {
  id: string;
  driverId: string;
  driverName: string;
  driverRating: number;
  driverTripsCount: number;
  departure: string;
  destination: string;
  departureLocation?: LocationData; // Geocoded departure with coordinates
  destinationLocation?: LocationData; // Geocoded destination with coordinates
  date: string;
  time: string;
  price: number;
  availableSeats: number;
  totalSeats: number;
  description?: string;
  createdAt: string;
}

/**
 * Données de réservation validées dans l'application
 */
export interface BookingData {
  id: string;
  tripId: string;
  passengerId: string;
  passengerName: string;
  passengerPhone: string;
  seatsBooked: number;
  totalPrice: number;
  status: 'pending' | 'confirmed' | 'cancelled';
  createdAt: string;
  trip?: {
    departure: string;
    destination: string;
    date: string;
    time: string;
    driverName: string;
  };
}

// ===== FONCTIONS UTILITAIRES DE TYPE =====

/**
 * Vérifie si les données Firestore sont valides
 */
export function isValidUserData(data: FirestoreUserData): data is Required<FirestoreUserData> {
  return !!(
    data.name &&
    data.email &&
    data.phone &&
    typeof data.rating === 'number' &&
    typeof data.tripsCount === 'number' &&
    typeof data.verified === 'boolean' &&
    data.createdAt
  );
}

/**
 * Convertit les données Firestore en UserData avec valeurs par défaut
 */
export function toUserData(data: FirestoreUserData | null): UserData | null {
  if (!data) return null;

  return {
    name: data.name || 'Utilisateur',
    email: data.email || '',
    phone: data.phone || '',
    rating: data.rating || 0,
    tripsCount: data.tripsCount || 0,
    verified: data.verified || false,
    pushToken: data.pushToken,
    createdAt: data.createdAt || new Date().toISOString(),
  };
}

/**
 * Convertit les données Firestore de trajet avec valeurs par défaut
 */
export function toTripData(id: string, data: FirestoreTripData | null): TripData | null {
  if (!data) return null;

  return {
    id,
    driverId: data.driverId || '',
    driverName: data.driverName || 'Conducteur',
    driverRating: data.driverRating || 0,
    driverTripsCount: data.driverTripsCount || 0,
    departure: data.departure || '',
    destination: data.destination || '',
    departureLocation: data.departureLocation,
    destinationLocation: data.destinationLocation,
    date: data.date || '',
    time: data.time || '',
    price: data.price || 0,
    availableSeats: data.availableSeats || 0,
    totalSeats: data.totalSeats || 0,
    description: data.description,
    createdAt: data.createdAt || new Date().toISOString(),
  };
}

// ===== EXPORTS =====
export type { FirestoreUserData, FirestoreTripData, FirestoreBookingData };
export type { UserData, TripData, BookingData, LocationData };
