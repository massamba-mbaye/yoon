#!/usr/bin/env node
/* eslint-env node */

/**
 * Firebase Firestore Data Import Script
 *
 * Usage:
 *   1. Get your service account key:
 *      - Go to Firebase Console → Project Settings → Service Accounts
 *      - Click "Generate New Private Key"
 *      - Save as serviceAccountKey.json in project root
 *
 *   2. Run this script:
 *      npm install firebase-admin
 *      node scripts/importFirestoreData.js
 */

const admin = require('firebase-admin');
const path = require('path');
const fs = require('fs');

// Load service account key
// eslint-disable-next-line no-undef
const keyPath = path.join(__dirname, '..', 'serviceAccountKey.json');

if (!fs.existsSync(keyPath)) {
  console.error('❌ Error: serviceAccountKey.json not found');
  console.error(`   Expected location: ${keyPath}`);
  console.error('\n   To get your service account key:');
  console.error('   1. Go to Firebase Console');
  console.error('   2. Project Settings → Service Accounts');
  console.error('   3. Click "Generate New Private Key"');
  console.error('   4. Save as serviceAccountKey.json in project root\n');
  process.exit(1);
}

const serviceAccount = require(keyPath);

// Initialize Firebase Admin
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  projectId: 'covoiturageapp-c3383',
});

const db = admin.firestore();

// Sample test data
const sampleData = {
  users: [
    {
      id: 'driver_uid_placeholder', // Replace with actual driver UID
      data: {
        uid: 'driver_uid_placeholder',
        email: 'driver@yoon.com',
        name: 'Ahmed Diallo',
        phone: '+221 77 123 4567',
        rating: 4.8,
        tripsCount: 12,
        profileImage: 'https://api.example.com/avatar1.jpg',
        createdAt: admin.firestore.Timestamp.fromDate(new Date('2025-10-01T10:00:00Z')),
        about: 'Conducteur responsable et courtois',
      },
    },
    {
      id: 'passenger_uid_placeholder', // Replace with actual passenger UID
      data: {
        uid: 'passenger_uid_placeholder',
        email: 'passenger@yoon.com',
        name: 'Fatou Ba',
        phone: '+221 78 987 6543',
        rating: 4.5,
        tripsCount: 5,
        profileImage: 'https://api.example.com/avatar2.jpg',
        createdAt: admin.firestore.Timestamp.fromDate(new Date('2025-10-10T14:30:00Z')),
        about: 'Passagère sérieuse et ponctuelle',
      },
    },
    {
      id: 'passenger2_uid_placeholder', // Replace with actual passenger2 UID
      data: {
        uid: 'passenger2_uid_placeholder',
        email: 'passenger2@yoon.com',
        name: 'Mamadou Ndiaye',
        phone: '+221 76 555 2222',
        rating: 4.2,
        tripsCount: 3,
        profileImage: 'https://api.example.com/avatar3.jpg',
        createdAt: admin.firestore.Timestamp.fromDate(new Date('2025-11-01T09:15:00Z')),
        about: 'Voyageur occasionnel',
      },
    },
  ],
  trips: [
    {
      id: 'auto', // Let Firestore auto-generate
      data: {
        departure: 'Dakar',
        destination: 'Thiès',
        date: '2025-11-17',
        time: '08:30',
        price: 2500,
        availableSeats: 2,
        totalSeats: 4,
        driverId: 'driver_uid_placeholder', // Replace
        driverName: 'Ahmed Diallo',
        driverRating: 4.8,
        driverTripsCount: 12,
        carModel: 'Toyota Prius 2021',
        carColor: 'Silver',
        licensePlate: 'SN-123-ABC',
        status: 'active',
        createdAt: admin.firestore.Timestamp.fromDate(new Date('2025-11-16T14:00:00Z')),
        description: 'Trajet régulier Dakar-Thiès. Départ à 8h30 sharp.',
      },
    },
    {
      id: 'auto',
      data: {
        departure: 'Dakar',
        destination: 'Saint-Louis',
        date: '2025-11-18',
        time: '14:00',
        price: 4500,
        availableSeats: 1,
        totalSeats: 3,
        driverId: 'driver_uid_placeholder', // Replace
        driverName: 'Ahmed Diallo',
        driverRating: 4.8,
        driverTripsCount: 12,
        carModel: 'Toyota Prius 2021',
        carColor: 'Silver',
        licensePlate: 'SN-123-ABC',
        status: 'active',
        createdAt: admin.firestore.Timestamp.fromDate(new Date('2025-11-15T10:30:00Z')),
        description: 'Route nord. Pas de bagages volumineux',
      },
    },
    {
      id: 'auto',
      data: {
        departure: 'Dakar',
        destination: 'Kaolack',
        date: '2025-11-10',
        time: '07:00',
        price: 3500,
        availableSeats: 0,
        totalSeats: 4,
        driverId: 'driver_uid_placeholder', // Replace
        driverName: 'Ahmed Diallo',
        driverRating: 4.8,
        driverTripsCount: 12,
        carModel: 'Toyota Prius 2021',
        carColor: 'Silver',
        licensePlate: 'SN-123-ABC',
        status: 'completed',
        createdAt: admin.firestore.Timestamp.fromDate(new Date('2025-11-08T16:45:00Z')),
        description: 'Trajet complété',
      },
    },
  ],
  bookings: [
    {
      id: 'auto',
      data: {
        userId: 'passenger_uid_placeholder', // Replace
        tripId: 'REPLACE_WITH_TRIP_1_ID',
        driverId: 'driver_uid_placeholder', // Replace
        driverName: 'Ahmed Diallo',
        tripDeparture: 'Dakar',
        tripDestination: 'Thiès',
        tripDate: '2025-11-17',
        tripTime: '08:30',
        seatsBooked: 1,
        pricePerSeat: 2500,
        totalPrice: 2500,
        status: 'confirmed',
        createdAt: admin.firestore.Timestamp.fromDate(new Date('2025-11-16T15:30:00Z')),
        carModel: 'Toyota Prius 2021',
        availableSeats: 2,
      },
    },
    {
      id: 'auto',
      data: {
        userId: 'passenger2_uid_placeholder', // Replace
        tripId: 'REPLACE_WITH_TRIP_1_ID',
        driverId: 'driver_uid_placeholder', // Replace
        driverName: 'Ahmed Diallo',
        tripDeparture: 'Dakar',
        tripDestination: 'Thiès',
        tripDate: '2025-11-17',
        tripTime: '08:30',
        seatsBooked: 1,
        pricePerSeat: 2500,
        totalPrice: 2500,
        status: 'confirmed',
        createdAt: admin.firestore.Timestamp.fromDate(new Date('2025-11-16T16:00:00Z')),
        carModel: 'Toyota Prius 2021',
        availableSeats: 2,
      },
    },
  ],
  bookingRequests: [
    {
      id: 'auto',
      data: {
        senderId: 'passenger_uid_placeholder', // Replace
        senderName: 'Fatou Ba',
        driverId: 'driver_uid_placeholder', // Replace
        tripId: 'REPLACE_WITH_TRIP_2_ID',
        tripRoute: 'Dakar → Saint-Louis',
        requestedSeats: 1,
        message: 'Bonjour, je cherche une place pour Saint-Louis demain. Je suis très courtoise et respectueuse. Merci',
        status: 'pending',
        createdAt: admin.firestore.Timestamp.fromDate(new Date('2025-11-16T17:15:00Z')),
        price: 4500,
      },
    },
    {
      id: 'auto',
      data: {
        senderId: 'passenger2_uid_placeholder', // Replace
        senderName: 'Mamadou Ndiaye',
        driverId: 'driver_uid_placeholder', // Replace
        tripId: 'REPLACE_WITH_TRIP_1_ID',
        tripRoute: 'Dakar → Thiès',
        requestedSeats: 1,
        message: 'Je confirme ma participation pour demain. À quelle heure le départ exact?',
        status: 'accepted',
        createdAt: admin.firestore.Timestamp.fromDate(new Date('2025-11-16T16:45:00Z')),
        price: 2500,
      },
    },
  ],
  conversations: [
    {
      id: 'auto',
      data: {
        participantIds: ['driver_uid_placeholder', 'passenger_uid_placeholder'], // Replace
        tripId: 'REPLACE_WITH_TRIP_1_ID',
        tripRoute: 'Dakar → Thiès',
        driverId: 'driver_uid_placeholder', // Replace
        driverName: 'Ahmed Diallo',
        passengerId: 'passenger_uid_placeholder', // Replace
        passengerName: 'Fatou Ba',
        lastMessage: "D'accord, je serai à votre point de rendez-vous à 8h20",
        lastMessageSenderId: 'passenger_uid_placeholder', // Replace
        lastMessageTime: admin.firestore.Timestamp.fromDate(new Date('2025-11-16T18:30:00Z')),
        unreadCount: 1,
        createdAt: admin.firestore.Timestamp.fromDate(new Date('2025-11-16T15:40:00Z')),
      },
    },
    {
      id: 'auto',
      data: {
        participantIds: ['driver_uid_placeholder', 'passenger2_uid_placeholder'], // Replace
        tripId: 'REPLACE_WITH_TRIP_1_ID',
        tripRoute: 'Dakar → Thiès',
        driverId: 'driver_uid_placeholder', // Replace
        driverName: 'Ahmed Diallo',
        passengerId: 'passenger2_uid_placeholder', // Replace
        passengerName: 'Mamadou Ndiaye',
        lastMessage: 'Pas de problème. Je serais là sur place à 8h',
        lastMessageSenderId: 'driver_uid_placeholder', // Replace
        lastMessageTime: admin.firestore.Timestamp.fromDate(new Date('2025-11-16T16:50:00Z')),
        unreadCount: 0,
        createdAt: admin.firestore.Timestamp.fromDate(new Date('2025-11-16T16:05:00Z')),
      },
    },
  ],
};

async function importData() {
  try {
    console.log('\n🔥 Starting Firestore Data Import...\n');

    // Track document IDs for references
    const tripIds = [];

    // Import each collection
    for (const [collectionName, documents] of Object.entries(sampleData)) {
      console.log(`\n📂 Importing ${collectionName}...`);

      for (const doc of documents) {
        try {
          let docRef;
          if (doc.id === 'auto') {
            docRef = await db.collection(collectionName).add(doc.data);
            console.log(`   ✅ Added ${collectionName} (ID: ${docRef.id})`);
            if (collectionName === 'trips') {
              tripIds.push(docRef.id);
            }
          } else {
            await db.collection(collectionName).doc(doc.id).set(doc.data);
            console.log(`   ✅ Added ${collectionName}/${doc.id}`);
          }
        } catch (error) {
          console.error(`   ❌ Error adding document:`, error.message);
        }
      }
    }

    console.log('\n📋 Import Summary:');
    console.log(`   - Users: 3`);
    console.log(`   - Trips: 3 (IDs: ${tripIds.join(', ')})`);
    console.log(`   - Bookings: 2`);
    console.log(`   - Booking Requests: 2`);
    console.log(`   - Conversations: 2`);

    console.log('\n⚠️  Important: Update references in Firestore');
    console.log('   Replace these placeholders:');
    console.log('   - driver_uid_placeholder → Your driver Firebase Auth UID');
    console.log('   - passenger_uid_placeholder → Your passenger Firebase Auth UID');
    console.log('   - passenger2_uid_placeholder → Your passenger2 Firebase Auth UID');
    console.log(`   - REPLACE_WITH_TRIP_1_ID → ${tripIds[0] || 'first-trip-id'}`);
    console.log(`   - REPLACE_WITH_TRIP_2_ID → ${tripIds[1] || 'second-trip-id'}`);

    console.log('\n✅ Data import complete!\n');
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Error during import:', error.message);
    process.exit(1);
  }
}

// Run import
importData();
