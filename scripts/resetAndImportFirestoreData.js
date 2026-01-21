#!/usr/bin/env node
/* eslint-env node */

/**
 * Script de réinitialisation et d'importation des données Firestore
 *
 * USAGE:
 *   node scripts/resetAndImportFirestoreData.js
 *
 * Ce script va:
 *   1. Supprimer tous les documents des collections
 *   2. Créer une nouvelle structure cohérente
 *   3. Importer des données d'exemple pour tester
 */
const admin = require('firebase-admin');
const path = require('path');

// Initialiser Firebase Admin
// eslint-disable-next-line no-undef
const serviceAccountPath = path.join(__dirname, '../serviceAccountKey.json');
const serviceAccount = require(serviceAccountPath);

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  projectId: 'covoiturageapp-c3383'
});

const db = admin.firestore();
const Timestamp = admin.firestore.Timestamp;

// Couleurs pour le terminal
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m'
};

const log = {
  info: (msg) => console.log(`${colors.blue}ℹ ${msg}${colors.reset}`),
  success: (msg) => console.log(`${colors.green}✅ ${msg}${colors.reset}`),
  warning: (msg) => console.log(`${colors.yellow}⚠️  ${msg}${colors.reset}`),
  error: (msg) => console.log(`${colors.red}❌ ${msg}${colors.reset}`),
  section: (msg) => console.log(`\n${colors.cyan}═══════════════════════════════════${colors.reset}\n${colors.cyan}${msg}${colors.reset}\n${colors.cyan}═══════════════════════════════════${colors.reset}\n`)
};

/**
 * Supprimer tous les documents d'une collection
 */
async function deleteCollection(collectionPath) {
  log.warning(`Suppression de la collection: ${collectionPath}`);

  const batch = db.batch();
  const docs = await db.collection(collectionPath).get();

  let count = 0;
  docs.forEach(doc => {
    batch.delete(doc.ref);
    count++;
  });

  if (count > 0) {
    await batch.commit();
    log.success(`${count} documents supprimés de ${collectionPath}`);
  } else {
    log.info(`Aucun document à supprimer dans ${collectionPath}`);
  }
}

/**
 * Créer les utilisateurs
 */
async function createUsers() {
  log.section('CRÉATION DES UTILISATEURS');

  const usersData = [
    {
      id: 'user_driver_001',
      data: {
        name: 'Mamadou Diallo',
        email: 'mamadou@yoon.com',
        phone: '+221771234567',
        rating: 4.8,
        tripsCount: 12,
        verified: true,
        profileImageUrl: '',
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now()
      }
    },
    {
      id: 'user_driver_002',
      data: {
        name: 'Aïssatou Ba',
        email: 'aissatou@yoon.com',
        phone: '+221775555555',
        rating: 4.5,
        tripsCount: 8,
        verified: true,
        profileImageUrl: '',
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now()
      }
    },
    {
      id: 'user_passenger_001',
      data: {
        name: 'Fatou Sane',
        email: 'fatou@yoon.com',
        phone: '+221789876543',
        rating: 4.9,
        tripsCount: 25,
        verified: true,
        profileImageUrl: '',
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now()
      }
    },
    {
      id: 'user_passenger_002',
      data: {
        name: 'Ousmane Kone',
        email: 'ousmane@yoon.com',
        phone: '+221765432109',
        rating: 4.6,
        tripsCount: 15,
        verified: true,
        profileImageUrl: '',
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now()
      }
    },
    {
      id: 'user_passenger_003',
      data: {
        name: 'Awa Diop',
        email: 'awa@yoon.com',
        phone: '+221788888888',
        rating: 5.0,
        tripsCount: 20,
        verified: true,
        profileImageUrl: '',
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now()
      }
    }
  ];

  for (const user of usersData) {
    await db.collection('users').doc(user.id).set(user.data);
    log.success(`Utilisateur créé: ${user.data.name}`);
  }
}

/**
 * Créer les trajets
 */
async function createTrips() {
  log.section('CRÉATION DES TRAJETS');

  const tripsData = [
    {
      data: {
        driverId: 'user_driver_001',
        driverName: 'Mamadou Diallo',
        driverRating: 4.8,
        driverTripsCount: 12,
        departure: 'Dakar',
        destination: 'Thiès',
        date: '2024-11-20',
        time: '14:30',
        price: 2500,
        totalSeats: 4,
        availableSeats: 2,
        bookedSeats: 2,
        status: 'active',
        carModel: 'Toyota Prius 2021',
        carColor: 'Silver',
        licensePlate: 'SN-123-ABC',
        description: 'Trajet régulier, pas de bagages volumineux',
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now()
      }
    },
    {
      data: {
        driverId: 'user_driver_001',
        driverName: 'Mamadou Diallo',
        driverRating: 4.8,
        driverTripsCount: 12,
        departure: 'Thiès',
        destination: 'Saint-Louis',
        date: '2024-11-21',
        time: '08:00',
        price: 5000,
        totalSeats: 5,
        availableSeats: 5,
        bookedSeats: 0,
        status: 'active',
        carModel: 'Toyota Prius 2021',
        carColor: 'Silver',
        licensePlate: 'SN-123-ABC',
        description: 'Départ matinal, trajet long',
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now()
      }
    },
    {
      data: {
        driverId: 'user_driver_002',
        driverName: 'Aïssatou Ba',
        driverRating: 4.5,
        driverTripsCount: 8,
        departure: 'Dakar',
        destination: 'Kaolack',
        date: '2024-11-20',
        time: '10:00',
        price: 7500,
        totalSeats: 3,
        availableSeats: 1,
        bookedSeats: 2,
        status: 'active',
        carModel: 'Hyundai i30 2022',
        carColor: 'Black',
        licensePlate: 'SN-456-DEF',
        description: 'Trajet confortable, climatisation',
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now()
      }
    },
    {
      data: {
        driverId: 'user_driver_002',
        driverName: 'Aïssatou Ba',
        driverRating: 4.5,
        driverTripsCount: 8,
        departure: 'Kaolack',
        destination: 'Dakar',
        date: '2024-11-22',
        time: '16:00',
        price: 7500,
        totalSeats: 3,
        availableSeats: 3,
        bookedSeats: 0,
        status: 'active',
        carModel: 'Hyundai i30 2022',
        carColor: 'Black',
        licensePlate: 'SN-456-DEF',
        description: 'Retour de Kaolack',
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now()
      }
    }
  ];

  for (const trip of tripsData) {
    const docRef = await db.collection('trips').add(trip.data);
    log.success(`Trajet créé: ${trip.data.departure} → ${trip.data.destination} (${docRef.id})`);
  }
}

/**
 * Créer les réservations
 */
async function createBookings() {
  log.section('CRÉATION DES RÉSERVATIONS');

  // Récupérer les trajets pour obtenir leurs IDs
  const tripsSnapshot = await db.collection('trips').get();
  const trips = [];
  tripsSnapshot.forEach(doc => {
    trips.push({ id: doc.id, ...doc.data() });
  });

  if (trips.length === 0) {
    log.warning('Aucun trajet trouvé. Impossible de créer les réservations.');
    return;
  }

  const trip1 = trips[0]; // Dakar → Thiès
  const trip2 = trips[2]; // Dakar → Kaolack

  const bookingsData = [
    {
      tripId: trip1.id,
      passengerId: 'user_passenger_001',
      driverId: trip1.driverId,
      seatsBooked: 1,
      pricePerSeat: trip1.price,
      totalPrice: trip1.price * 1,
      status: 'confirmed',
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now()
    },
    {
      tripId: trip1.id,
      passengerId: 'user_passenger_002',
      driverId: trip1.driverId,
      seatsBooked: 1,
      pricePerSeat: trip1.price,
      totalPrice: trip1.price * 1,
      status: 'confirmed',
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now()
    },
    {
      tripId: trip2.id,
      passengerId: 'user_passenger_003',
      driverId: trip2.driverId,
      seatsBooked: 2,
      pricePerSeat: trip2.price,
      totalPrice: trip2.price * 2,
      status: 'confirmed',
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now()
    }
  ];

  for (const booking of bookingsData) {
    const docRef = await db.collection('bookings').add(booking);
    log.success(`Réservation créée: Passager ${booking.passengerId} (${docRef.id})`);
  }
}

/**
 * Créer les demandes de réservation
 */
async function createBookingRequests() {
  log.section('CRÉATION DES DEMANDES DE RÉSERVATION');

  // Récupérer les trajets
  const tripsSnapshot = await db.collection('trips').get();
  const trips = [];
  tripsSnapshot.forEach(doc => {
    trips.push({ id: doc.id, ...doc.data() });
  });

  if (trips.length === 0) {
    log.warning('Aucun trajet trouvé. Impossible de créer les demandes de réservation.');
    return;
  }

  const trip2 = trips[1]; // Thiès → Saint-Louis (5 places disponibles)

  const requestsData = [
    {
      tripId: trip2.id,
      driverId: trip2.driverId,
      senderId: 'user_passenger_001',
      senderName: 'Fatou Sane',
      senderPhone: '+221789876543',
      tripRoute: `${trip2.departure} → ${trip2.destination}`,
      requestedSeats: 2,
      message: 'Bonjour, je suis intéressée par votre trajet. Je suis très courtoise et respectueuse.',
      price: trip2.price,
      status: 'pending',
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now()
    },
    {
      tripId: trip2.id,
      driverId: trip2.driverId,
      senderId: 'user_passenger_003',
      senderName: 'Awa Diop',
      senderPhone: '+221788888888',
      tripRoute: `${trip2.departure} → ${trip2.destination}`,
      requestedSeats: 1,
      message: 'Salut, je peux venir avec vous?',
      price: trip2.price,
      status: 'pending',
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now()
    }
  ];

  for (const request of requestsData) {
    const docRef = await db.collection('bookingRequests').add(request);
    log.success(`Demande créée: ${request.senderName} (${docRef.id})`);
  }
}

/**
 * Créer les conversations et messages
 */
async function createConversations() {
  log.section('CRÉATION DES CONVERSATIONS');

  // Récupérer les trajets et réservations
  const tripsSnapshot = await db.collection('trips').get();
  const trips = [];
  tripsSnapshot.forEach(doc => {
    trips.push({ id: doc.id, ...doc.data() });
  });

  if (trips.length === 0) {
    log.warning('Aucun trajet trouvé. Impossible de créer les conversations.');
    return;
  }

  const trip1 = trips[0]; // Dakar → Thiès

  const conversationsData = [
    {
      participantIds: ['user_driver_001', 'user_passenger_001'],
      tripId: trip1.id,
      driverId: 'user_driver_001',
      driverName: 'Mamadou Diallo',
      passengerId: 'user_passenger_001',
      passengerName: 'Fatou Sane',
      lastMessage: 'À demain matin!',
      lastMessageSenderId: 'user_passenger_001',
      lastMessageTime: Timestamp.now(),
      unreadCount: 0,
      createdAt: Timestamp.now()
    },
    {
      participantIds: ['user_driver_001', 'user_passenger_002'],
      tripId: trip1.id,
      driverId: 'user_driver_001',
      driverName: 'Mamadou Diallo',
      passengerId: 'user_passenger_002',
      passengerName: 'Ousmane Kone',
      lastMessage: 'Ça marche, à bientôt',
      lastMessageSenderId: 'user_driver_001',
      lastMessageTime: Timestamp.now(),
      unreadCount: 1,
      createdAt: Timestamp.now()
    }
  ];

  for (const conversation of conversationsData) {
    const docRef = await db.collection('conversations').add(conversation);
    log.success(`Conversation créée: ${conversation.driverName} ↔️ ${conversation.passengerName} (${docRef.id})`);

    // Ajouter quelques messages à la conversation
    const messagesData = [
      {
        senderId: 'user_driver_001',
        senderName: 'Mamadou Diallo',
        content: 'Bonjour, je suis d\'accord avec votre demande',
        timestamp: Timestamp.fromDate(new Date(Date.now() - 3600000))
      },
      {
        senderId: conversation.passengerId,
        senderName: conversation.passengerName,
        content: 'Merci beaucoup!',
        timestamp: Timestamp.fromDate(new Date(Date.now() - 1800000))
      },
      {
        senderId: 'user_driver_001',
        senderName: 'Mamadou Diallo',
        content: 'Pas de problème, à demain à 14h30',
        timestamp: Timestamp.fromDate(new Date(Date.now() - 900000))
      }
    ];

    for (const message of messagesData) {
      await db.collection('conversations').doc(docRef.id).collection('messages').add(message);
    }

    log.success(`  → ${messagesData.length} messages ajoutés à la conversation`);
  }
}

/**
 * Fonction principale
 */
async function main() {
  try {
    log.section('🔄 RÉINITIALISATION ET IMPORTATION DES DONNÉES FIRESTORE');

    // Supprimer les anciennes données
    log.section('SUPPRESSION DES ANCIENNES DONNÉES');
    await deleteCollection('conversations');
    await deleteCollection('bookingRequests');
    await deleteCollection('bookings');
    await deleteCollection('trips');
    await deleteCollection('users');

    // Créer les nouvelles données
    await createUsers();
    await createTrips();
    await createBookings();
    await createBookingRequests();
    await createConversations();

    log.section('✅ IMPORTATION COMPLÈTE!');
    log.success('Toutes les données ont été créées avec succès.');
    log.info('Votre base de données est maintenant prête à être testée!');

  } catch (error) {
    log.error(`Une erreur s'est produite: ${error.message}`);
    console.error(error);
    process.exit(1);
  } finally {
    await admin.app().delete();
    process.exit(0);
  }
}

main();
