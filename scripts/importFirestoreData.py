#!/usr/bin/env python3

"""
Script d'importation des données Firestore avec suppression préalable

USAGE:
    python scripts/importFirestoreData.py

Ce script:
    1. Supprime toutes les collections
    2. Crée les utilisateurs
    3. Crée les trajets
    4. Crée les réservations
    5. Crée les demandes de réservation
    6. Crée les conversations et messages
"""

import firebase_admin
from firebase_admin import credentials
from firebase_admin import firestore
from datetime import datetime, timedelta
import json
import sys
from pathlib import Path

# Couleurs pour le terminal
class Colors:
    RESET = '\033[0m'
    BLUE = '\033[94m'
    GREEN = '\033[92m'
    YELLOW = '\033[93m'
    RED = '\033[91m'
    CYAN = '\033[96m'

def log_info(msg):
    print(f"{Colors.BLUE}ℹ {msg}{Colors.RESET}")

def log_success(msg):
    print(f"{Colors.GREEN}✅ {msg}{Colors.RESET}")

def log_warning(msg):
    print(f"{Colors.YELLOW}⚠️  {msg}{Colors.RESET}")

def log_error(msg):
    print(f"{Colors.RED}❌ {msg}{Colors.RESET}")

def log_section(msg):
    print(f"\n{Colors.CYAN}═══════════════════════════════════{Colors.RESET}")
    print(f"{Colors.CYAN}{msg}{Colors.RESET}")
    print(f"{Colors.CYAN}═══════════════════════════════════{Colors.RESET}\n")

def initialize_firebase():
    """Initialiser Firebase Admin"""
    try:
        # Vérifier que serviceAccountKey.json existe
        key_path = Path(__file__).parent.parent / 'serviceAccountKey.json'

        if not key_path.exists():
            log_error(f"serviceAccountKey.json non trouvé à {key_path}")
            sys.exit(1)

        cred = credentials.Certificate(str(key_path))
        firebase_admin.initialize_app(cred)
        db = firestore.client()
        log_success("Firebase Admin connecté")
        return db
    except Exception as e:
        log_error(f"Erreur lors de l'initialisation Firebase: {e}")
        sys.exit(1)

def delete_collection(db, collection_name):
    """Supprimer tous les documents d'une collection"""
    log_warning(f"Suppression de la collection: {collection_name}")

    docs = db.collection(collection_name).stream()
    count = 0

    for doc in docs:
        doc.reference.delete()
        count += 1

    if count > 0:
        log_success(f"{count} documents supprimés de {collection_name}")
    else:
        log_info(f"Aucun document à supprimer dans {collection_name}")

def create_users(db):
    """Créer les utilisateurs"""
    log_section("CRÉATION DES UTILISATEURS")

    users_data = [
        {
            'id': 'user_driver_001',
            'data': {
                'name': 'Mamadou Diallo',
                'email': 'mamadou@yoon.com',
                'phone': '+221771234567',
                'rating': 4.8,
                'tripsCount': 12,
                'verified': True,
                'profileImageUrl': '',
                'createdAt': datetime.now(),
                'updatedAt': datetime.now()
            }
        },
        {
            'id': 'user_driver_002',
            'data': {
                'name': 'Aïssatou Ba',
                'email': 'aissatou@yoon.com',
                'phone': '+221775555555',
                'rating': 4.5,
                'tripsCount': 8,
                'verified': True,
                'profileImageUrl': '',
                'createdAt': datetime.now(),
                'updatedAt': datetime.now()
            }
        },
        {
            'id': 'user_passenger_001',
            'data': {
                'name': 'Fatou Sane',
                'email': 'fatou@yoon.com',
                'phone': '+221789876543',
                'rating': 4.9,
                'tripsCount': 25,
                'verified': True,
                'profileImageUrl': '',
                'createdAt': datetime.now(),
                'updatedAt': datetime.now()
            }
        },
        {
            'id': 'user_passenger_002',
            'data': {
                'name': 'Ousmane Kone',
                'email': 'ousmane@yoon.com',
                'phone': '+221765432109',
                'rating': 4.6,
                'tripsCount': 15,
                'verified': True,
                'profileImageUrl': '',
                'createdAt': datetime.now(),
                'updatedAt': datetime.now()
            }
        },
        {
            'id': 'user_passenger_003',
            'data': {
                'name': 'Awa Diop',
                'email': 'awa@yoon.com',
                'phone': '+221788888888',
                'rating': 5.0,
                'tripsCount': 20,
                'verified': True,
                'profileImageUrl': '',
                'createdAt': datetime.now(),
                'updatedAt': datetime.now()
            }
        }
    ]

    for user in users_data:
        db.collection('users').document(user['id']).set(user['data'])
        log_success(f"Utilisateur créé: {user['data']['name']}")

    return users_data

def create_trips(db):
    """Créer les trajets"""
    log_section("CRÉATION DES TRAJETS")

    trips_data = [
        {
            'driverId': 'user_driver_001',
            'driverName': 'Mamadou Diallo',
            'driverRating': 4.8,
            'driverTripsCount': 12,
            'departure': 'Dakar',
            'destination': 'Thiès',
            'date': '2024-11-20',
            'time': '14:30',
            'price': 2500,
            'totalSeats': 4,
            'availableSeats': 2,
            'bookedSeats': 2,
            'status': 'active',
            'carModel': 'Toyota Prius 2021',
            'carColor': 'Silver',
            'licensePlate': 'SN-123-ABC',
            'description': 'Trajet régulier, pas de bagages volumineux',
            'createdAt': datetime.now(),
            'updatedAt': datetime.now()
        },
        {
            'driverId': 'user_driver_001',
            'driverName': 'Mamadou Diallo',
            'driverRating': 4.8,
            'driverTripsCount': 12,
            'departure': 'Thiès',
            'destination': 'Saint-Louis',
            'date': '2024-11-21',
            'time': '08:00',
            'price': 5000,
            'totalSeats': 5,
            'availableSeats': 5,
            'bookedSeats': 0,
            'status': 'active',
            'carModel': 'Toyota Prius 2021',
            'carColor': 'Silver',
            'licensePlate': 'SN-123-ABC',
            'description': 'Départ matinal, trajet long',
            'createdAt': datetime.now(),
            'updatedAt': datetime.now()
        },
        {
            'driverId': 'user_driver_002',
            'driverName': 'Aïssatou Ba',
            'driverRating': 4.5,
            'driverTripsCount': 8,
            'departure': 'Dakar',
            'destination': 'Kaolack',
            'date': '2024-11-20',
            'time': '10:00',
            'price': 7500,
            'totalSeats': 3,
            'availableSeats': 1,
            'bookedSeats': 2,
            'status': 'active',
            'carModel': 'Hyundai i30 2022',
            'carColor': 'Black',
            'licensePlate': 'SN-456-DEF',
            'description': 'Trajet confortable, climatisation',
            'createdAt': datetime.now(),
            'updatedAt': datetime.now()
        },
        {
            'driverId': 'user_driver_002',
            'driverName': 'Aïssatou Ba',
            'driverRating': 4.5,
            'driverTripsCount': 8,
            'departure': 'Kaolack',
            'destination': 'Dakar',
            'date': '2024-11-22',
            'time': '16:00',
            'price': 7500,
            'totalSeats': 3,
            'availableSeats': 3,
            'bookedSeats': 0,
            'status': 'active',
            'carModel': 'Hyundai i30 2022',
            'carColor': 'Black',
            'licensePlate': 'SN-456-DEF',
            'description': 'Retour de Kaolack',
            'createdAt': datetime.now(),
            'updatedAt': datetime.now()
        }
    ]

    trip_ids = []
    for trip in trips_data:
        doc_ref = db.collection('trips').add(trip)
        trip_ids.append(doc_ref[1].id)
        log_success(f"Trajet créé: {trip['departure']} → {trip['destination']} ({doc_ref[1].id})")

    return trip_ids, trips_data

def create_bookings(db, trip_ids):
    """Créer les réservations"""
    log_section("CRÉATION DES RÉSERVATIONS")

    if not trip_ids or len(trip_ids) < 3:
        log_warning("Pas assez de trajets pour créer les réservations")
        return

    bookings_data = [
        {
            'tripId': trip_ids[0],
            'passengerId': 'user_passenger_001',
            'driverId': 'user_driver_001',
            'seatsBooked': 1,
            'pricePerSeat': 2500,
            'totalPrice': 2500,
            'status': 'confirmed',
            'createdAt': datetime.now(),
            'updatedAt': datetime.now()
        },
        {
            'tripId': trip_ids[0],
            'passengerId': 'user_passenger_002',
            'driverId': 'user_driver_001',
            'seatsBooked': 1,
            'pricePerSeat': 2500,
            'totalPrice': 2500,
            'status': 'confirmed',
            'createdAt': datetime.now(),
            'updatedAt': datetime.now()
        },
        {
            'tripId': trip_ids[2],
            'passengerId': 'user_passenger_003',
            'driverId': 'user_driver_002',
            'seatsBooked': 2,
            'pricePerSeat': 7500,
            'totalPrice': 15000,
            'status': 'confirmed',
            'createdAt': datetime.now(),
            'updatedAt': datetime.now()
        }
    ]

    for booking in bookings_data:
        db.collection('bookings').add(booking)
        log_success(f"Réservation créée: Passager {booking['passengerId']}")

def create_booking_requests(db, trip_ids):
    """Créer les demandes de réservation"""
    log_section("CRÉATION DES DEMANDES DE RÉSERVATION")

    if not trip_ids or len(trip_ids) < 2:
        log_warning("Pas assez de trajets pour créer les demandes")
        return

    requests_data = [
        {
            'tripId': trip_ids[1],
            'driverId': 'user_driver_001',
            'senderId': 'user_passenger_001',
            'senderName': 'Fatou Sane',
            'senderPhone': '+221789876543',
            'tripRoute': 'Thiès → Saint-Louis',
            'requestedSeats': 2,
            'message': 'Bonjour, je suis intéressée par votre trajet. Je suis très courtoise et respectueuse.',
            'price': 5000,
            'status': 'pending',
            'createdAt': datetime.now(),
            'updatedAt': datetime.now()
        },
        {
            'tripId': trip_ids[1],
            'driverId': 'user_driver_001',
            'senderId': 'user_passenger_003',
            'senderName': 'Awa Diop',
            'senderPhone': '+221788888888',
            'tripRoute': 'Thiès → Saint-Louis',
            'requestedSeats': 1,
            'message': 'Salut, je peux venir avec vous?',
            'price': 5000,
            'status': 'pending',
            'createdAt': datetime.now(),
            'updatedAt': datetime.now()
        }
    ]

    for request in requests_data:
        db.collection('bookingRequests').add(request)
        log_success(f"Demande créée: {request['senderName']}")

def create_conversations(db, trip_ids):
    """Créer les conversations et messages"""
    log_section("CRÉATION DES CONVERSATIONS")

    if not trip_ids:
        log_warning("Pas de trajets disponibles")
        return

    conversations_data = [
        {
            'participantIds': ['user_driver_001', 'user_passenger_001'],
            'tripId': trip_ids[0],
            'driverId': 'user_driver_001',
            'driverName': 'Mamadou Diallo',
            'passengerId': 'user_passenger_001',
            'passengerName': 'Fatou Sane',
            'lastMessage': 'À demain matin!',
            'lastMessageSenderId': 'user_passenger_001',
            'lastMessageTime': datetime.now(),
            'unreadCount': 0,
            'createdAt': datetime.now()
        },
        {
            'participantIds': ['user_driver_001', 'user_passenger_002'],
            'tripId': trip_ids[0],
            'driverId': 'user_driver_001',
            'driverName': 'Mamadou Diallo',
            'passengerId': 'user_passenger_002',
            'passengerName': 'Ousmane Kone',
            'lastMessage': 'Ça marche, à bientôt',
            'lastMessageSenderId': 'user_driver_001',
            'lastMessageTime': datetime.now(),
            'unreadCount': 1,
            'createdAt': datetime.now()
        }
    ]

    for conversation in conversations_data:
        doc_ref = db.collection('conversations').add(conversation)
        conv_id = doc_ref[1].id
        log_success(f"Conversation créée: {conversation['driverName']} ↔️ {conversation['passengerName']} ({conv_id})")

        # Ajouter les messages
        messages_data = [
            {
                'senderId': 'user_driver_001',
                'senderName': 'Mamadou Diallo',
                'content': 'Bonjour, je suis d\'accord avec votre demande',
                'timestamp': datetime.now() - timedelta(hours=1)
            },
            {
                'senderId': conversation['passengerId'],
                'senderName': conversation['passengerName'],
                'content': 'Merci beaucoup!',
                'timestamp': datetime.now() - timedelta(minutes=30)
            },
            {
                'senderId': 'user_driver_001',
                'senderName': 'Mamadou Diallo',
                'content': 'Pas de problème, à demain à 14h30',
                'timestamp': datetime.now() - timedelta(minutes=15)
            }
        ]

        for message in messages_data:
            db.collection('conversations').document(conv_id).collection('messages').add(message)

        log_success(f"  → {len(messages_data)} messages ajoutés")

def main():
    """Fonction principale"""
    try:
        log_section("🔄 RÉINITIALISATION ET IMPORTATION DES DONNÉES FIRESTORE")

        # Initialiser Firebase
        db = initialize_firebase()

        # Supprimer les anciennes données
        log_section("SUPPRESSION DES ANCIENNES DONNÉES")
        delete_collection(db, 'conversations')
        delete_collection(db, 'bookingRequests')
        delete_collection(db, 'bookings')
        delete_collection(db, 'trips')
        delete_collection(db, 'users')

        # Créer les nouvelles données
        create_users(db)
        trip_ids, trips_data = create_trips(db)
        create_bookings(db, trip_ids)
        create_booking_requests(db, trip_ids)
        create_conversations(db, trip_ids)

        log_section("✅ IMPORTATION COMPLÈTE!")
        log_success("Toutes les données ont été créées avec succès.")
        log_info("Votre base de données est maintenant prête à être testée!")

    except Exception as e:
        log_error(f"Une erreur s'est produite: {e}")
        sys.exit(1)

if __name__ == '__main__':
    main()
