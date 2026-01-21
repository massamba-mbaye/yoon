import { IconSymbol } from '@/components/ui/icon-symbol';
import { auth, db } from '@/config/firebase';
import {
  BorderRadius,
  BorderWidth,
  Colors,
  IconSizes,
  Shadows,
  Spacing,
  TouchTargets,
  Typography,
} from '@/constants/theme';
import { useColorScheme, useTheme } from '@/hooks/use-color-scheme';
import { AuthService } from '@/services/authService';
import { useRouter } from 'expo-router';
import { onAuthStateChanged, signOut, updateProfile } from 'firebase/auth';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

interface UserData {
  name: string;
  email: string;
  phone: string;
  rating: number;
  tripsCount: number;
  verified: boolean;
}

interface NotificationSettings {
  bookingRequests: boolean;
  tripUpdates: boolean;
  promotions: boolean;
}

interface PrivacySettings {
  profileVisibility: 'public' | 'private' | 'friends';
  showRating: boolean;
  showTripsCount: boolean;
}

export default function ProfileScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const { themeMode, setThemeMode } = useTheme();
  const router = useRouter();
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);

  // Modal states
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [notificationsModalVisible, setNotificationsModalVisible] = useState(false);
  const [privacyModalVisible, setPrivacyModalVisible] = useState(false);
  const [themeModalVisible, setThemeModalVisible] = useState(false);

  // Edit Profile state
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editLoading, setEditLoading] = useState(false);

  // Notification settings
  const [notificationSettings, setNotificationSettings] = useState<NotificationSettings>({
    bookingRequests: true,
    tripUpdates: true,
    promotions: false,
  });

  // Privacy settings
  const [privacySettings, setPrivacySettings] = useState<PrivacySettings>({
    profileVisibility: 'public',
    showRating: true,
    showTripsCount: true,
  });

  // Listen to auth state changes
  useEffect(() => {
    let isMounted = true;

    const unsubscribe = onAuthStateChanged(auth, user => {
      if (!isMounted) return;

      if (user) {
        setUserId(user.uid);
      } else {
        // Reset all state when user logs out
        setUserId(null);
        setUserData(null);
        setLoading(false);
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  // Load user data when userId is available
  useEffect(() => {
    if (!userId) return;

    let isMounted = true;

    const fetchUserData = async (): Promise<void> => {
      try {
        setLoading(true);
        const userDoc = await getDoc(doc(db, 'users', userId));

        if (!isMounted) return;

        if (userDoc.exists()) {
          const data = userDoc.data() as UserData;
          setUserData(data);
          setEditName(data.name);
          setEditPhone(data.phone);
        } else {
          console.warn('User document not found in Firestore');
          Alert.alert('Avertissement', 'Les données de profil ne sont pas disponibles');
        }
      } catch (error) {
        if (!isMounted) return;

        console.error('Erreur chargement profil:', error);
        Alert.alert('Erreur', 'Impossible de charger le profil');
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    void fetchUserData();

    return () => {
      isMounted = false;
    };
  }, [userId]);

  const loadUserData = async (uid: string): Promise<void> => {
    try {
      setLoading(true);
      const userDoc = await getDoc(doc(db, 'users', uid));
      if (userDoc.exists()) {
        setUserData(userDoc.data() as UserData);
      } else {
        console.warn('User document not found in Firestore');
        Alert.alert('Avertissement', 'Les données de profil ne sont pas disponibles');
      }
    } catch (error) {
      console.error('Erreur chargement profil:', error);
      Alert.alert('Erreur', 'Impossible de charger le profil');
    } finally {
      setLoading(false);
    }
  };

  const handleEditProfile = (): void => {
    setEditModalVisible(true);
  };

  const handleSaveProfile = async (): Promise<void> => {
    try {
      setEditLoading(true);
      const currentUser = auth.currentUser;

      if (!currentUser || !userId) {
        Alert.alert('Erreur', 'Utilisateur non authentifié');
        return;
      }

      // Validation
      if (!editName.trim()) {
        Alert.alert('Erreur', 'Le nom ne peut pas être vide');
        return;
      }

      if (!editPhone.trim()) {
        Alert.alert('Erreur', 'Le téléphone ne peut pas être vide');
        return;
      }

      // Update Firebase Auth profile
      await updateProfile(currentUser, {
        displayName: editName.trim(),
      });

      // Update Firestore user document
      const userRef = doc(db, 'users', userId);
      await updateDoc(userRef, {
        name: editName.trim(),
        phone: editPhone.trim(),
        updatedAt: new Date(),
      });

      // Update local state
      setUserData({
        ...userData!,
        name: editName.trim(),
        phone: editPhone.trim(),
      });

      Alert.alert('Succès', 'Profil mis à jour avec succès');
      setEditModalVisible(false);
    } catch (error) {
      console.error('Error updating profile:', error);
      Alert.alert('Erreur', 'Impossible de mettre à jour le profil');
    } finally {
      setEditLoading(false);
    }
  };

  const handleSaveNotifications = async (): Promise<void> => {
    try {
      if (!userId) return;

      const userRef = doc(db, 'users', userId);
      await updateDoc(userRef, {
        notificationSettings,
        updatedAt: new Date(),
      });

      Alert.alert('Succès', 'Paramètres de notifications sauvegardés');
      setNotificationsModalVisible(false);
    } catch (error) {
      console.error('Error saving notifications:', error);
      Alert.alert('Erreur', 'Impossible de sauvegarder les paramètres');
    }
  };

  const handleSavePrivacy = async (): Promise<void> => {
    try {
      if (!userId) return;

      const userRef = doc(db, 'users', userId);
      await updateDoc(userRef, {
        privacySettings,
        updatedAt: new Date(),
      });

      Alert.alert('Succès', 'Paramètres de confidentialité sauvegardés');
      setPrivacyModalVisible(false);
    } catch (error) {
      console.error('Error saving privacy:', error);
      Alert.alert('Erreur', 'Impossible de sauvegarder les paramètres');
    }
  };

  const handleLogout = async (): Promise<void> => {
    Alert.alert('Déconnexion', 'Êtes-vous sûr de vouloir vous déconnecter ?', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Déconnecter',
        style: 'destructive',
        onPress: async () => {
          try {
            // Supprimer les données d'authentification PIN
            await AuthService.clearAuthData();

            // Déconnexion Firebase
            await signOut(auth);

            // Rediriger après la déconnexion
            setTimeout(() => {
              router.replace('/auth');
            }, 300);
          } catch (error) {
            console.error('Erreur déconnexion:', error);
            Alert.alert('Erreur', 'Impossible de se déconnecter');
          }
        },
      },
    ]);
  };

  if (loading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.backgroundSecondary }]}>
        <ActivityIndicator size="large" color={Colors.primary.main} />
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Chargement...</Text>
      </View>
    );
  }

  if (!userData) {
    return (
      <View style={[styles.errorContainer, { backgroundColor: colors.backgroundSecondary }]}>
        <IconSymbol name="exclamationmark.triangle" size={IconSizes.xl} color={Colors.error} />
        <Text style={[styles.errorText, { color: colors.textSecondary }]}>
          Impossible de charger le profil
        </Text>
        <TouchableOpacity
          style={styles.retryButton}
          onPress={() => {
            if (userId) {
              void loadUserData(userId);
            }
          }}
          activeOpacity={0.7}
          accessibilityLabel="Réessayer de charger le profil"
          accessibilityRole="button"
        >
          <Text style={styles.retryButtonText}>Réessayer</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <>
      <SafeAreaView
        edges={['top']}
        style={[styles.safeArea, { backgroundColor: colors.backgroundSecondary }]}
      >
        <ScrollView
          style={[styles.container, { backgroundColor: colors.backgroundSecondary }]}
          showsVerticalScrollIndicator={false}
        >
          {/* Header avec gradient */}
          <View style={[styles.headerGradient, { backgroundColor: colors.tint }]}>
            <View style={styles.headerContent}>
              <View style={styles.avatarContainer}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {userData.name?.charAt(0).toUpperCase() || 'U'}
                  </Text>
                </View>
                {userData.verified && (
                  <View style={styles.verifiedBadge}>
                    <IconSymbol
                      name="checkmark.seal.fill"
                      size={IconSizes.md}
                      color={Colors.secondary.main}
                    />
                  </View>
                )}
              </View>

              <Text
                style={[styles.name, { color: colors.background }]}
                numberOfLines={1}
                ellipsizeMode="tail"
              >
                {userData.name}
              </Text>
              <Text
                style={[styles.email, { color: colors.background }]}
                numberOfLines={1}
                ellipsizeMode="tail"
              >
                {userData.email}
              </Text>
            </View>
          </View>

          {/* Statistiques */}
          <View style={styles.statsSection}>
            <View style={[styles.statsCard, { backgroundColor: colors.card }]}>
              <View style={styles.statItem}>
                <View style={styles.statIconContainer}>
                  <IconSymbol name="star.fill" size={IconSizes.lg} color={Colors.accent.orange} />
                </View>
                <Text style={[styles.statNumber, { color: colors.text }]}>
                  {userData.rating > 0 ? userData.rating.toFixed(1) : '—'}
                </Text>
                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                  Note moyenne
                </Text>
              </View>

              <View style={[styles.statDivider, { backgroundColor: colors.border }]} />

              <View style={styles.statItem}>
                <View style={styles.statIconContainer}>
                  <IconSymbol name="car.fill" size={IconSizes.lg} color={Colors.primary.main} />
                </View>
                <Text style={[styles.statNumber, { color: colors.text }]}>
                  {userData.tripsCount}
                </Text>
                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                  Trajet{userData.tripsCount > 1 ? 's' : ''} réalisé
                  {userData.tripsCount > 1 ? 's' : ''}
                </Text>
              </View>
            </View>
          </View>

          {/* Informations personnelles */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Informations personnelles
            </Text>

            <View style={[styles.infoCard, { backgroundColor: colors.card }]}>
              <View style={styles.infoRow}>
                <View style={styles.infoIconContainer}>
                  <IconSymbol
                    name="envelope.fill"
                    size={IconSizes.sm}
                    color={Colors.primary.main}
                  />
                </View>
                <View style={styles.infoContent}>
                  <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>Email</Text>
                  <Text style={[styles.infoValue, { color: colors.text }]}>{userData.email}</Text>
                </View>
              </View>

              <View style={[styles.infoDivider, { backgroundColor: colors.border }]} />

              <View style={styles.infoRow}>
                <View style={styles.infoIconContainer}>
                  <IconSymbol name="phone.fill" size={IconSizes.sm} color={Colors.secondary.main} />
                </View>
                <View style={styles.infoContent}>
                  <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>Téléphone</Text>
                  <Text style={[styles.infoValue, { color: colors.text }]}>{userData.phone}</Text>
                </View>
              </View>
            </View>
          </View>

          {/* Actions rapides */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Mes activités</Text>

            <View style={[styles.actionsCard, { backgroundColor: colors.card }]}>
              <TouchableOpacity
                style={styles.actionButton}
                onPress={() => router.push('/my-trips')}
                activeOpacity={0.7}
                accessibilityLabel="Mes trajets publiés"
                accessibilityRole="button"
              >
                <View style={styles.actionIconContainer}>
                  <IconSymbol name="car.fill" size={IconSizes.md} color={Colors.primary.main} />
                </View>
                <View style={styles.actionContent}>
                  <Text style={[styles.actionTitle, { color: colors.text }]}>
                    Mes trajets publiés
                  </Text>
                  <Text style={[styles.actionSubtitle, { color: colors.textSecondary }]}>
                    Gérer mes offres de covoiturage
                  </Text>
                </View>
                <IconSymbol name="chevron.right" size={IconSizes.sm} color={colors.icon} />
              </TouchableOpacity>

              <View style={[styles.actionDivider, { backgroundColor: colors.border }]} />

              <TouchableOpacity
                style={styles.actionButton}
                onPress={() => router.push('/my-bookings')}
                activeOpacity={0.7}
                accessibilityLabel="Mes réservations"
                accessibilityRole="button"
              >
                <View style={styles.actionIconContainer}>
                  <IconSymbol
                    name="ticket.fill"
                    size={IconSizes.md}
                    color={Colors.secondary.main}
                  />
                </View>
                <View style={styles.actionContent}>
                  <Text style={[styles.actionTitle, { color: colors.text }]}>Mes réservations</Text>
                  <Text style={[styles.actionSubtitle, { color: colors.textSecondary }]}>
                    Consulter mes voyages réservés
                  </Text>
                </View>
                <IconSymbol name="chevron.right" size={IconSizes.sm} color={colors.icon} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Paramètres */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Paramètres</Text>

            <View style={[styles.settingsCard, { backgroundColor: colors.card }]}>
              <TouchableOpacity
                style={styles.settingButton}
                onPress={handleEditProfile}
                activeOpacity={0.7}
                accessibilityLabel="Modifier le profil"
                accessibilityRole="button"
              >
                <View style={styles.settingIconContainer}>
                  <IconSymbol name="pencil" size={IconSizes.sm} color={colors.icon} />
                </View>
                <Text style={[styles.settingText, { color: colors.text }]}>Modifier le profil</Text>
                <IconSymbol name="chevron.right" size={IconSizes.sm} color={colors.icon} />
              </TouchableOpacity>

              <View style={[styles.settingDivider, { backgroundColor: colors.border }]} />

              <TouchableOpacity
                style={styles.settingButton}
                onPress={() => setNotificationsModalVisible(true)}
                activeOpacity={0.7}
                accessibilityLabel="Paramètres de notifications"
                accessibilityRole="button"
              >
                <View style={styles.settingIconContainer}>
                  <IconSymbol name="bell.fill" size={IconSizes.sm} color={colors.icon} />
                </View>
                <Text style={[styles.settingText, { color: colors.text }]}>Notifications</Text>
                <IconSymbol name="chevron.right" size={IconSizes.sm} color={colors.icon} />
              </TouchableOpacity>

              <View style={[styles.settingDivider, { backgroundColor: colors.border }]} />

              <TouchableOpacity
                style={styles.settingButton}
                onPress={() => setPrivacyModalVisible(true)}
                activeOpacity={0.7}
                accessibilityLabel="Paramètres de confidentialité"
                accessibilityRole="button"
              >
                <View style={styles.settingIconContainer}>
                  <IconSymbol name="shield.fill" size={IconSizes.sm} color={colors.icon} />
                </View>
                <Text style={[styles.settingText, { color: colors.text }]}>Confidentialité</Text>
                <IconSymbol name="chevron.right" size={IconSizes.sm} color={colors.icon} />
              </TouchableOpacity>

              <View style={[styles.settingDivider, { backgroundColor: colors.border }]} />

              <TouchableOpacity
                style={styles.settingButton}
                onPress={() => setThemeModalVisible(true)}
                activeOpacity={0.7}
                accessibilityLabel="Paramètres d'apparence"
                accessibilityRole="button"
              >
                <View style={styles.settingIconContainer}>
                  <IconSymbol
                    name={colorScheme === 'dark' ? 'moon.fill' : 'sun.max.fill'}
                    size={IconSizes.sm}
                    color={colors.icon}
                  />
                </View>
                <Text style={[styles.settingText, { color: colors.text }]}>Apparence</Text>
                <IconSymbol name="chevron.right" size={IconSizes.sm} color={colors.icon} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Bouton de déconnexion */}
          <View style={styles.section}>
            <TouchableOpacity
              style={styles.logoutButton}
              onPress={handleLogout}
              activeOpacity={0.7}
              accessibilityLabel="Se déconnecter"
              accessibilityRole="button"
            >
              <IconSymbol name="arrow.right.square.fill" size={IconSizes.md} color={Colors.error} />
              <Text style={styles.logoutText}>Se déconnecter</Text>
            </TouchableOpacity>
          </View>

          {/* Espace en bas */}
          <View style={styles.bottomSpacer} />
        </ScrollView>
      </SafeAreaView>

      {/* Edit Profile Modal */}
      <Modal
        visible={editModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setEditModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.background }]}>
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Modifier le profil</Text>
              <TouchableOpacity onPress={() => setEditModalVisible(false)}>
                <Text style={[styles.modalCloseText, { color: colors.textSecondary }]}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              <View style={styles.modalFormGroup}>
                <Text style={[styles.modalLabel, { color: colors.text }]}>Nom complet</Text>
                <TextInput
                  style={[
                    styles.modalInput,
                    {
                      borderColor: colors.border,
                      color: colors.text,
                      backgroundColor: colors.card,
                    },
                  ]}
                  placeholder="Votre nom"
                  placeholderTextColor={colors.textSecondary}
                  value={editName}
                  onChangeText={setEditName}
                  editable={!editLoading}
                />
              </View>

              <View style={styles.modalFormGroup}>
                <Text style={[styles.modalLabel, { color: colors.text }]}>Téléphone</Text>
                <TextInput
                  style={[
                    styles.modalInput,
                    {
                      borderColor: colors.border,
                      color: colors.text,
                      backgroundColor: colors.card,
                    },
                  ]}
                  placeholder="Votre téléphone"
                  placeholderTextColor={colors.textSecondary}
                  value={editPhone}
                  onChangeText={setEditPhone}
                  keyboardType="phone-pad"
                  editable={!editLoading}
                />
              </View>
            </ScrollView>

            <View style={[styles.modalFooter, { borderTopColor: colors.border }]}>
              <TouchableOpacity
                style={[
                  styles.modalCancelButton,
                  { borderColor: colors.border, backgroundColor: colors.card },
                ]}
                onPress={() => setEditModalVisible(false)}
                disabled={editLoading}
              >
                <Text style={[styles.modalCancelButtonText, { color: colors.text }]}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalSaveButton, editLoading && { opacity: 0.5 }]}
                onPress={handleSaveProfile}
                disabled={editLoading}
              >
                <Text style={styles.modalSaveButtonText}>
                  {editLoading ? '...' : 'Sauvegarder'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Notifications Settings Modal */}
      <Modal
        visible={notificationsModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setNotificationsModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.background }]}>
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Notifications</Text>
              <TouchableOpacity onPress={() => setNotificationsModalVisible(false)}>
                <Text style={[styles.modalCloseText, { color: colors.textSecondary }]}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              <View style={[styles.notificationItem, { borderBottomColor: colors.border }]}>
                <View>
                  <Text style={[styles.notificationLabel, { color: colors.text }]}>
                    Demandes de réservation
                  </Text>
                  <Text style={[styles.notificationDescription, { color: colors.textSecondary }]}>
                    Recevoir les demandes de passagers
                  </Text>
                </View>
                <Switch
                  value={notificationSettings.bookingRequests}
                  onValueChange={value =>
                    setNotificationSettings({ ...notificationSettings, bookingRequests: value })
                  }
                />
              </View>

              <View style={[styles.notificationItem, { borderBottomColor: colors.border }]}>
                <View>
                  <Text style={[styles.notificationLabel, { color: colors.text }]}>
                    Mises à jour des trajets
                  </Text>
                  <Text style={[styles.notificationDescription, { color: colors.textSecondary }]}>
                    Être informé des changements dans vos trajets
                  </Text>
                </View>
                <Switch
                  value={notificationSettings.tripUpdates}
                  onValueChange={value =>
                    setNotificationSettings({ ...notificationSettings, tripUpdates: value })
                  }
                />
              </View>

              <View style={[styles.notificationItem, { borderBottomColor: colors.border }]}>
                <View>
                  <Text style={[styles.notificationLabel, { color: colors.text }]}>Promotions</Text>
                  <Text style={[styles.notificationDescription, { color: colors.textSecondary }]}>
                    Recevoir les offres spéciales et promotions
                  </Text>
                </View>
                <Switch
                  value={notificationSettings.promotions}
                  onValueChange={value =>
                    setNotificationSettings({ ...notificationSettings, promotions: value })
                  }
                />
              </View>
            </ScrollView>

            <View style={[styles.modalFooter, { borderTopColor: colors.border }]}>
              <TouchableOpacity
                style={[
                  styles.modalCancelButton,
                  { borderColor: colors.border, backgroundColor: colors.card },
                ]}
                onPress={() => setNotificationsModalVisible(false)}
              >
                <Text style={[styles.modalCancelButtonText, { color: colors.text }]}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalSaveButton} onPress={handleSaveNotifications}>
                <Text style={styles.modalSaveButtonText}>Sauvegarder</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Privacy Settings Modal */}
      <Modal
        visible={privacyModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setPrivacyModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.background }]}>
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Confidentialité</Text>
              <TouchableOpacity onPress={() => setPrivacyModalVisible(false)}>
                <Text style={[styles.modalCloseText, { color: colors.textSecondary }]}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              <View style={styles.privacySection}>
                <Text style={[styles.privacyLabel, { color: colors.text }]}>
                  Visibilité du profil
                </Text>
                <View style={styles.privacyOptions}>
                  {(['public', 'private', 'friends'] as const).map(option => (
                    <TouchableOpacity
                      key={option}
                      style={[
                        styles.privacyOption,
                        { borderColor: colors.border, backgroundColor: colors.card },
                        privacySettings.profileVisibility === option && styles.privacyOptionActive,
                      ]}
                      onPress={() =>
                        setPrivacySettings({ ...privacySettings, profileVisibility: option })
                      }
                    >
                      <Text
                        style={[
                          styles.privacyOptionText,
                          { color: colors.text },
                          privacySettings.profileVisibility === option &&
                            styles.privacyOptionTextActive,
                        ]}
                      >
                        {option === 'public'
                          ? 'Public'
                          : option === 'private'
                            ? 'Privé'
                            : 'Amis seulement'}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={[styles.privacyItem, { borderBottomColor: colors.border }]}>
                <View>
                  <Text style={[styles.notificationLabel, { color: colors.text }]}>
                    Afficher la note
                  </Text>
                  <Text style={[styles.notificationDescription, { color: colors.textSecondary }]}>
                    Autoriser les autres à voir votre note
                  </Text>
                </View>
                <Switch
                  value={privacySettings.showRating}
                  onValueChange={value =>
                    setPrivacySettings({ ...privacySettings, showRating: value })
                  }
                />
              </View>

              <View style={[styles.privacyItem, { borderBottomColor: colors.border }]}>
                <View>
                  <Text style={[styles.notificationLabel, { color: colors.text }]}>
                    Afficher le nombre de trajets
                  </Text>
                  <Text style={[styles.notificationDescription, { color: colors.textSecondary }]}>
                    Autoriser les autres à voir combien de trajets vous avez effectué
                  </Text>
                </View>
                <Switch
                  value={privacySettings.showTripsCount}
                  onValueChange={value =>
                    setPrivacySettings({ ...privacySettings, showTripsCount: value })
                  }
                />
              </View>
            </ScrollView>

            <View style={[styles.modalFooter, { borderTopColor: colors.border }]}>
              <TouchableOpacity
                style={[
                  styles.modalCancelButton,
                  { borderColor: colors.border, backgroundColor: colors.card },
                ]}
                onPress={() => setPrivacyModalVisible(false)}
              >
                <Text style={[styles.modalCancelButtonText, { color: colors.text }]}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalSaveButton} onPress={handleSavePrivacy}>
                <Text style={styles.modalSaveButtonText}>Sauvegarder</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Theme Settings Modal */}
      <Modal
        visible={themeModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setThemeModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.background }]}>
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Apparence</Text>
              <TouchableOpacity onPress={() => setThemeModalVisible(false)}>
                <Text style={[styles.modalCloseText, { color: colors.textSecondary }]}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              <View style={styles.themeSection}>
                <Text style={[styles.themeDescription, { color: colors.textSecondary }]}>
                  Choisissez comment l&apos;application doit s&apos;afficher
                </Text>

                <TouchableOpacity
                  style={[
                    styles.themeOption,
                    { backgroundColor: colors.card, borderColor: colors.border },
                    themeMode === 'light' && styles.themeOptionActive,
                  ]}
                  onPress={() => {
                    void setThemeMode('light');
                    setThemeModalVisible(false);
                  }}
                  activeOpacity={0.7}
                >
                  <View style={styles.themeOptionLeft}>
                    <View
                      style={[
                        styles.themeIconContainer,
                        { backgroundColor: Colors.accent.orange + '20' },
                      ]}
                    >
                      <IconSymbol
                        name="sun.max.fill"
                        size={IconSizes.lg}
                        color={Colors.accent.orange}
                      />
                    </View>
                    <View style={styles.themeOptionContent}>
                      <Text style={[styles.themeOptionTitle, { color: colors.text }]}>Clair</Text>
                      <Text style={[styles.themeOptionSubtitle, { color: colors.textSecondary }]}>
                        Mode jour activé
                      </Text>
                    </View>
                  </View>
                  {themeMode === 'light' && (
                    <IconSymbol
                      name="checkmark.circle.fill"
                      size={IconSizes.md}
                      color={Colors.primary.main}
                    />
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.themeOption,
                    { backgroundColor: colors.card, borderColor: colors.border },
                    themeMode === 'dark' && styles.themeOptionActive,
                  ]}
                  onPress={() => {
                    void setThemeMode('dark');
                    setThemeModalVisible(false);
                  }}
                  activeOpacity={0.7}
                >
                  <View style={styles.themeOptionLeft}>
                    <View
                      style={[
                        styles.themeIconContainer,
                        { backgroundColor: Colors.primary.main + '20' },
                      ]}
                    >
                      <IconSymbol
                        name="moon.fill"
                        size={IconSizes.lg}
                        color={Colors.primary.main}
                      />
                    </View>
                    <View style={styles.themeOptionContent}>
                      <Text style={[styles.themeOptionTitle, { color: colors.text }]}>Sombre</Text>
                      <Text style={[styles.themeOptionSubtitle, { color: colors.textSecondary }]}>
                        Mode nuit activé
                      </Text>
                    </View>
                  </View>
                  {themeMode === 'dark' && (
                    <IconSymbol
                      name="checkmark.circle.fill"
                      size={IconSizes.md}
                      color={Colors.primary.main}
                    />
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.themeOption,
                    { backgroundColor: colors.card, borderColor: colors.border },
                    themeMode === 'system' && styles.themeOptionActive,
                  ]}
                  onPress={() => {
                    void setThemeMode('system');
                    setThemeModalVisible(false);
                  }}
                  activeOpacity={0.7}
                >
                  <View style={styles.themeOptionLeft}>
                    <View
                      style={[
                        styles.themeIconContainer,
                        { backgroundColor: Colors.secondary.main + '20' },
                      ]}
                    >
                      <IconSymbol name="gear" size={IconSizes.lg} color={Colors.secondary.main} />
                    </View>
                    <View style={styles.themeOptionContent}>
                      <Text style={[styles.themeOptionTitle, { color: colors.text }]}>Système</Text>
                      <Text style={[styles.themeOptionSubtitle, { color: colors.textSecondary }]}>
                        Suit les paramètres de l&apos;appareil
                      </Text>
                    </View>
                  </View>
                  {themeMode === 'system' && (
                    <IconSymbol
                      name="checkmark.circle.fill"
                      size={IconSizes.md}
                      color={Colors.primary.main}
                    />
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },

  container: {
    flex: 1,
  },

  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  loadingText: {
    marginTop: Spacing.md,
    fontSize: Typography.sizes.base,
  },

  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },

  errorText: {
    fontSize: Typography.sizes.lg,
    marginTop: Spacing.md,
    marginBottom: Spacing.lg,
    textAlign: 'center',
  },

  retryButton: {
    backgroundColor: Colors.primary.main,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.lg,
    ...Shadows.md,
  },

  retryButtonText: {
    color: '#FFFFFF',
    fontSize: Typography.sizes.base,
    fontWeight: Typography.fontWeights.bold,
  },

  // Header
  headerGradient: {
    backgroundColor: Colors.primary.main,
    paddingTop: Spacing['2xl'] + 20,
    paddingBottom: Spacing.xl,
    borderBottomLeftRadius: BorderRadius['2xl'],
    borderBottomRightRadius: BorderRadius['2xl'],
  },

  headerContent: {
    alignItems: 'center',
  },

  avatarContainer: {
    position: 'relative',
    marginBottom: Spacing.md,
  },

  avatar: {
    width: 100,
    height: 100,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.primary.light,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: BorderWidth.thick,
    borderColor: '#FFFFFF',
    ...Shadows.xl,
  },

  avatarText: {
    fontSize: Typography.sizes['3xl'],
    fontWeight: Typography.fontWeights.bold,
    color: Colors.primary.dark,
  },

  verifiedBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    borderRadius: BorderRadius.full,
    padding: 2,
  },

  name: {
    fontSize: Typography.sizes['2xl'],
    fontWeight: Typography.fontWeights.bold,
    color: '#FFFFFF',
    marginBottom: Spacing.xs,
  },

  email: {
    fontSize: Typography.sizes.base,
    color: Colors.primary[100],
  },

  // Stats
  statsSection: {
    paddingHorizontal: Spacing.lg,
    marginTop: -Spacing.xl,
    marginBottom: Spacing.lg,
  },

  statsCard: {
    flexDirection: 'row',
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    ...Shadows.lg,
  },

  statItem: {
    flex: 1,
    alignItems: 'center',
  },

  statIconContainer: {
    width: 56,
    height: 56,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },

  statNumber: {
    fontSize: Typography.sizes['3xl'],
    fontWeight: Typography.fontWeights.bold,
    marginBottom: Spacing.xs,
  },

  statLabel: {
    fontSize: Typography.sizes.sm,
    textAlign: 'center',
  },

  statDivider: {
    width: 1,
    marginHorizontal: Spacing.md,
  },

  // Sections
  section: {
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
  },

  sectionTitle: {
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.fontWeights.bold,
    marginBottom: Spacing.md,
  },

  // Info Card
  infoCard: {
    borderRadius: BorderRadius.xl,
    padding: Spacing.md,
    ...Shadows.sm,
  },

  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
  },

  infoIconContainer: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },

  infoContent: {
    flex: 1,
  },

  infoLabel: {
    fontSize: Typography.sizes.xs,
    marginBottom: 2,
    fontWeight: Typography.fontWeights.medium,
  },

  infoValue: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.fontWeights.semibold,
  },

  infoDivider: {
    height: 1,
    marginVertical: Spacing.xs,
  },

  // Actions Card
  actionsCard: {
    borderRadius: BorderRadius.xl,
    padding: Spacing.md,
    ...Shadows.sm,
  },

  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    minHeight: TouchTargets.minimum,
  },

  actionIconContainer: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },

  actionContent: {
    flex: 1,
  },

  actionTitle: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.fontWeights.semibold,
    marginBottom: 2,
  },

  actionSubtitle: {
    fontSize: Typography.sizes.sm,
  },

  actionDivider: {
    height: 1,
    marginVertical: Spacing.xs,
  },

  // Settings Card
  settingsCard: {
    borderRadius: BorderRadius.xl,
    padding: Spacing.md,
    ...Shadows.sm,
  },

  settingButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    minHeight: TouchTargets.minimum,
  },

  settingIconContainer: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },

  settingText: {
    flex: 1,
    fontSize: Typography.sizes.base,
    fontWeight: Typography.fontWeights.medium,
  },

  settingDivider: {
    height: 1,
    marginVertical: Spacing.xs,
  },

  // Logout
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.md + 2,
    borderRadius: BorderRadius.xl,
    borderWidth: BorderWidth.thin,
    borderColor: Colors.error,
    gap: Spacing.sm,
    minHeight: TouchTargets.minimum,
  },

  logoutText: {
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.error,
  },

  bottomSpacer: {
    height: Spacing.xl,
  },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },

  modalContent: {
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    maxHeight: '90%',
    minHeight: '50%',
  },

  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: BorderWidth.thin,
  },

  modalTitle: {
    fontSize: Typography.sizes.xl,
    fontWeight: Typography.fontWeights.bold,
  },

  modalCloseText: {
    fontSize: 24,
  },

  modalBody: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },

  modalFormGroup: {
    marginBottom: Spacing.lg,
  },

  modalLabel: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.fontWeights.semibold,
    marginBottom: Spacing.sm,
  },

  modalInput: {
    borderWidth: BorderWidth.thin,
    borderRadius: BorderRadius.lg,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    fontSize: Typography.sizes.base,
    lineHeight: Typography.lineHeights.normal * Typography.sizes.base,
    minHeight: TouchTargets.minimum,
  },

  modalFooter: {
    flexDirection: 'row',
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderTopWidth: BorderWidth.thin,
  },

  modalCancelButton: {
    flex: 1,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.lg,
    borderWidth: BorderWidth.thin,
    alignItems: 'center',
    minHeight: TouchTargets.minimum,
  },

  modalCancelButtonText: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.fontWeights.semibold,
  },

  modalSaveButton: {
    flex: 1,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.primary.main,
    alignItems: 'center',
    minHeight: TouchTargets.minimum,
  },

  modalSaveButtonText: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.fontWeights.semibold,
    color: Colors.light.background,
  },

  notificationItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    borderBottomWidth: BorderWidth.thin,
    minHeight: TouchTargets.minimum,
  },

  notificationLabel: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.fontWeights.semibold,
    marginBottom: Spacing.xs,
  },

  notificationDescription: {
    fontSize: Typography.sizes.sm,
  },

  privacySection: {
    marginBottom: Spacing.lg,
  },

  privacyLabel: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.fontWeights.semibold,
    marginBottom: Spacing.md,
  },

  privacyOptions: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },

  privacyOption: {
    flex: 1,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.sm,
    borderWidth: BorderWidth.thin,
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
    minHeight: TouchTargets.minimum,
  },

  privacyOptionActive: {
    backgroundColor: Colors.primary.main,
    borderColor: Colors.primary.main,
  },

  privacyOptionText: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.fontWeights.medium,
  },

  privacyOptionTextActive: {
    color: '#FFFFFF',
  },

  privacyItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    borderBottomWidth: BorderWidth.thin,
    minHeight: TouchTargets.minimum,
  },

  // Theme Modal Styles
  themeSection: {
    gap: Spacing.md,
  },

  themeDescription: {
    fontSize: Typography.sizes.sm,
    marginBottom: Spacing.sm,
    lineHeight: Typography.lineHeights.relaxed * Typography.sizes.sm,
  },

  themeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.md,
    borderRadius: BorderRadius.xl,
    borderWidth: BorderWidth.medium,
    minHeight: TouchTargets.minimum,
  },

  themeOptionActive: {
    borderColor: Colors.primary.main,
    backgroundColor: Colors.primary[50],
  },

  themeOptionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    flex: 1,
  },

  themeIconContainer: {
    width: 56,
    height: 56,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },

  themeOptionContent: {
    flex: 1,
  },

  themeOptionTitle: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.fontWeights.bold,
    marginBottom: 2,
  },

  themeOptionSubtitle: {
    fontSize: Typography.sizes.sm,
  },
});
