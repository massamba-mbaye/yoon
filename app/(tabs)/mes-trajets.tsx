import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  FlatList,
  Linking,
  Alert,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { auth, db } from '@/config/firebase';
import { collection, query, where, getDocs, orderBy, doc, getDoc } from 'firebase/firestore';

interface Trip {
  id: string;
  departure: string;
  destination: string;
  departureTime: Date;
  status: 'upcoming' | 'ongoing' | 'completed' | 'cancelled';
  driverName: string;
  driverId: string;
  driverPhone?: string;
  availableSeats: number;
  passengerCount: number;
  carModel: string;
  price: number;
  imageUrl?: string;
}

export default function MesTrajetsScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];

  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'upcoming' | 'completed'>('upcoming');

  const loadTrips = useCallback(async (): Promise<void> => {
    try {
      setLoading(true);
      const user = auth.currentUser;
      if (!user) {
        setTrips([]);
        return;
      }

      // Query 1: Trips created by user (as driver)
      const driverTripsQuery = query(
        collection(db, 'trips'),
        where('driverId', '==', user.uid),
        orderBy('createdAt', 'desc')
      );

      // Query 2: Trips booked by user (as passenger)
      const passengerBookingsQuery = query(
        collection(db, 'bookings'),
        where('passengerId', '==', user.uid),
        orderBy('createdAt', 'desc')
      );

      const [driverSnapshot, bookingsSnapshot] = await Promise.all([
        getDocs(driverTripsQuery),
        getDocs(passengerBookingsQuery),
      ]);

      const trips: Trip[] = [];
      const tripIds = new Set<string>();

      // Process driver trips
      driverSnapshot.docs.forEach(doc => {
        const data = doc.data();
        const departureDate = new Date(data.date || Date.now());
        const departureTime = new Date(departureDate.getTime());
        if (data.time) {
          const [hours, minutes] = (data.time as string).split(':');
          departureTime.setHours(parseInt(hours, 10), parseInt(minutes, 10));
        }

        let status: 'upcoming' | 'ongoing' | 'completed' | 'cancelled' = 'upcoming';
        if (departureTime < new Date()) {
          status = 'completed';
        }

        trips.push({
          id: doc.id,
          departure: data.departure || '',
          destination: data.destination || '',
          departureTime,
          status,
          driverName: data.driverName || 'Chauffeur inconnu',
          driverId: user.uid,
          availableSeats: data.availableSeats || 0,
          passengerCount: (data.totalSeats || 0) - (data.availableSeats || 0),
          carModel: data.carModel || 'Véhicule',
          price: data.price || 0,
        });

        tripIds.add(doc.id);
      });

      // Process passenger bookings
      bookingsSnapshot.docs.forEach(doc => {
        const data = doc.data();
        const tripId = data.tripId;

        // Avoid duplicates if user is both driver and passenger on same trip
        if (tripIds.has(tripId)) {
          return;
        }

        const departureDate = new Date(data.tripDate || Date.now());
        const departureTime = new Date(departureDate.getTime());
        if (data.tripTime) {
          const [hours, minutes] = (data.tripTime as string).split(':');
          departureTime.setHours(parseInt(hours, 10), parseInt(minutes, 10));
        }

        let status: 'upcoming' | 'ongoing' | 'completed' | 'cancelled' = 'upcoming';
        if (departureTime < new Date()) {
          status = 'completed';
        }

        trips.push({
          id: tripId,
          departure: data.tripDeparture || '',
          destination: data.tripDestination || '',
          departureTime,
          status,
          driverName: data.driverName || 'Chauffeur inconnu',
          driverId: data.driverId || '',
          availableSeats: data.availableSeats || 0,
          passengerCount: data.seatsBooked || 1,
          carModel: data.carModel || 'Véhicule',
          price: data.pricePerSeat || 0,
        });

        tripIds.add(tripId);
      });

      // Sort by departure time (upcoming first)
      trips.sort((a, b) => {
        if (a.status === 'upcoming' && b.status !== 'upcoming') return -1;
        if (a.status !== 'upcoming' && b.status === 'upcoming') return 1;
        return b.departureTime.getTime() - a.departureTime.getTime();
      });

      setTrips(trips);
    } catch (error) {
      console.error('Error loading trips:', error);
      setTrips([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadTrips();
    }, [loadTrips])
  );

  const filteredTrips = trips.filter(trip => {
    if (activeTab === 'upcoming') {
      return trip.status === 'upcoming' || trip.status === 'ongoing';
    }
    return trip.status === 'completed' || trip.status === 'cancelled';
  });

  const formatDate = (date: Date) => {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    if (date.toDateString() === today.toDateString()) {
      return `Aujourd'hui à ${date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;
    } else if (date.toDateString() === tomorrow.toDateString()) {
      return `Demain à ${date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;
    }
    return date.toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const openWhatsApp = async (driverId: string, driverName: string) => {
    try {
      // Récupérer les informations du conducteur
      const driverDoc = await getDoc(doc(db, 'users', driverId));
      const driverData = driverDoc.data();
      const phone = driverData?.phone;

      if (!phone) {
        Alert.alert('Erreur', 'Numéro de téléphone du conducteur non disponible');
        return;
      }

      // Nettoyer le numéro de téléphone (enlever espaces, tirets, etc.)
      const cleanPhone = phone.replace(/[^\d+]/g, '');

      // Message par défaut
      const message = `Bonjour ${driverName}, je suis intéressé(e) par votre trajet sur Yoon.`;

      // Créer le lien WhatsApp
      const whatsappUrl = `whatsapp://send?phone=${cleanPhone}&text=${encodeURIComponent(message)}`;

      // Vérifier si WhatsApp est installé
      const canOpen = await Linking.canOpenURL(whatsappUrl);

      if (canOpen) {
        await Linking.openURL(whatsappUrl);
      } else {
        Alert.alert(
          'WhatsApp non disponible',
          'Veuillez installer WhatsApp pour contacter le conducteur',
          [{ text: 'OK' }]
        );
      }
    } catch (error) {
      console.error('Error opening WhatsApp:', error);
      Alert.alert('Erreur', "Impossible d'ouvrir WhatsApp");
    }
  };

  const getStatusColor = (status: Trip['status']) => {
    switch (status) {
      case 'upcoming':
        return Colors.success;
      case 'ongoing':
        return Colors.warning;
      case 'completed':
        return Colors.info;
      case 'cancelled':
        return Colors.error;
      default:
        return colors.text;
    }
  };

  const getStatusLabel = (status: Trip['status']) => {
    switch (status) {
      case 'upcoming':
        return 'À venir';
      case 'ongoing':
        return 'En cours';
      case 'completed':
        return 'Complété';
      case 'cancelled':
        return 'Annulé';
      default:
        return status;
    }
  };

  const renderTripCard = (trip: Trip) => (
    <TouchableOpacity
      key={trip.id}
      style={[styles.tripCard, { backgroundColor: colors.background, borderColor: colors.border }]}
      onPress={() => router.push(`/trip-details?id=${trip.id}`)}
    >
      <View style={styles.tripHeader}>
        <View style={styles.routeInfo}>
          <Text style={[styles.city, { color: colors.text }]}>{trip.departure}</Text>
          <View style={[styles.arrow, { backgroundColor: colors.border }]} />
          <Text style={[styles.city, { color: colors.text }]}>{trip.destination}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(trip.status) + '20' }]}>
          <Text style={[styles.statusText, { color: getStatusColor(trip.status) }]}>
            {getStatusLabel(trip.status)}
          </Text>
        </View>
      </View>

      <Text style={[styles.dateTime, { color: colors.textSecondary }]}>
        {formatDate(trip.departureTime)}
      </Text>

      <View style={[styles.divider, { backgroundColor: colors.border }]} />

      <View style={styles.driverInfo}>
        <View>
          <Text style={[styles.driverName, { color: colors.text }]}>{trip.driverName}</Text>
          <Text style={[styles.carModel, { color: colors.textSecondary }]}>{trip.carModel}</Text>
        </View>
        <Text style={[styles.price, { color: colors.tint }]}>{trip.price.toFixed(0)} CFA</Text>
      </View>

      <View style={styles.bottomInfo}>
        <Text style={[styles.seatsInfo, { color: colors.textSecondary }]}>
          {trip.availableSeats > 0
            ? `${trip.availableSeats} place${trip.availableSeats > 1 ? 's' : ''} disponible${trip.availableSeats > 1 ? 's' : ''}`
            : 'Complet'}
        </Text>
        <TouchableOpacity
          style={[styles.messageBtn, { backgroundColor: '#25D366' }]}
          onPress={() => openWhatsApp(trip.driverId, trip.driverName)}
        >
          <Text style={styles.messageBtnText}>WhatsApp</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.tint} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View
        style={[
          styles.header,
          { backgroundColor: colors.background, borderBottomColor: colors.border },
        ]}
      >
        <Text style={[styles.title, { color: colors.text }]}>Mes Trajets</Text>
      </View>

      {/* Tabs */}
      <View
        style={[
          styles.tabsContainer,
          { backgroundColor: colors.background, borderBottomColor: colors.border },
        ]}
      >
        <TouchableOpacity
          style={[
            styles.tab,
            activeTab === 'upcoming' && { borderBottomColor: colors.tint, borderBottomWidth: 2 },
          ]}
          onPress={() => setActiveTab('upcoming')}
        >
          <Text
            style={[
              styles.tabText,
              {
                color: activeTab === 'upcoming' ? colors.tint : colors.textSecondary,
                fontWeight: activeTab === 'upcoming' ? '600' : '400',
              },
            ]}
          >
            À venir
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.tab,
            activeTab === 'completed' && { borderBottomColor: colors.tint, borderBottomWidth: 2 },
          ]}
          onPress={() => setActiveTab('completed')}
        >
          <Text
            style={[
              styles.tabText,
              {
                color: activeTab === 'completed' ? colors.tint : colors.textSecondary,
                fontWeight: activeTab === 'completed' ? '600' : '400',
              },
            ]}
          >
            Historique
          </Text>
        </TouchableOpacity>
      </View>

      {/* Trips List */}
      {filteredTrips.length > 0 ? (
        <FlatList
          data={filteredTrips}
          renderItem={({ item }) => renderTripCard(item)}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listContainer}
          scrollEnabled={true}
        />
      ) : (
        <View style={styles.emptyState}>
          <Text style={[styles.emptyStateText, { color: colors.textSecondary }]}>
            {activeTab === 'upcoming' ? 'Aucun trajet à venir' : 'Aucun historique de trajet'}
          </Text>
          <TouchableOpacity
            style={[styles.createTripBtn, { backgroundColor: colors.tint }]}
            onPress={() => router.push('/explore')}
          >
            <Text style={styles.createTripBtnText}>Créer un trajet</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  tabsContainer: {
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
  tabText: {
    fontSize: 14,
  },
  listContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  tripCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
  },
  tripHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  routeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  city: {
    fontSize: 14,
    fontWeight: '600',
  },
  arrow: {
    width: 20,
    height: 1,
    marginHorizontal: 8,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginLeft: 8,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  dateTime: {
    fontSize: 12,
    marginBottom: 12,
  },
  divider: {
    height: 1,
    marginVertical: 12,
  },
  driverInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  driverName: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  carModel: {
    fontSize: 12,
  },
  price: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  bottomInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  seatsInfo: {
    fontSize: 12,
    flex: 1,
  },
  messageBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
  },
  messageBtnText: {
    color: Colors.light.background,
    fontSize: 12,
    fontWeight: '600',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  emptyStateText: {
    fontSize: 16,
    marginBottom: 24,
    textAlign: 'center',
  },
  createTripBtn: {
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 8,
  },
  createTripBtnText: {
    color: Colors.light.background,
    fontSize: 14,
    fontWeight: '600',
  },
});
