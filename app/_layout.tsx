import { auth, db } from '@/config/firebase';
import { registerForPushNotificationsAsync } from '@/config/notifications';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { AuthService } from '@/services/authService';
import { notificationService } from '@/services/notificationService';
import * as Notifications from 'expo-notifications';
import { Stack, useRouter, useSegments } from 'expo-router';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { useEffect, useRef, useState } from 'react';

// ===== TYPES POUR LES NOTIFICATIONS =====
interface NotificationData {
  screen?: string;
  [key: string]: unknown;
}

interface NotificationContent {
  data: NotificationData;
}

interface NotificationRequest {
  content: NotificationContent;
}

interface NotificationObject {
  request: NotificationRequest;
}

interface NotificationResponse {
  notification: NotificationObject;
}

// ===== LISTE DES ÉCRANS VALIDES =====
const VALID_SCREENS = [
  '/(tabs)',
  '/auth',
  '/trip-details',
  '/my-bookings',
  '/my-trips',
  '/trip-passengers',
  '/booking-request',
  '/pin-entry',
  '/pin-setup',
] as const;

type ValidScreen = (typeof VALID_SCREENS)[number];

// ===== FONCTION DE VALIDATION =====
function isValidScreen(screen: unknown): screen is ValidScreen {
  return typeof screen === 'string' && VALID_SCREENS.includes(screen as ValidScreen);
}

export default function RootLayout() {
  const [initializing, setInitializing] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const router = useRouter();
  const segments = useSegments();
  const notificationListener = useRef<Notifications.Subscription | null>(null);
  const responseListener = useRef<Notifications.Subscription | null>(null);

  // ===== GESTION DE L'AUTHENTIFICATION =====
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async currentUser => {
      // CRITIQUE: Vérifier que l'utilisateur existe dans Firestore
      if (currentUser) {
        try {
          const userDoc = await getDoc(doc(db, 'users', currentUser.uid));

          if (!userDoc.exists()) {
            // Utilisateur existe dans Auth mais pas dans Firestore
            console.warn('Utilisateur trouvé dans Auth mais absent de Firestore. Déconnexion...');
            await auth.signOut();
            setUser(null);
            setInitializing(false);
            return;
          }

          // Utilisateur valide
          setUser(currentUser);

          // Enregistrer pour les notifications (non-bloquant)
          registerForPushNotificationsAsync(currentUser.uid).catch(error => {
            console.error("Erreur lors de l'enregistrement des notifications:", error);
          });

          // Nettoyer les anciennes notifications (non-bloquant)
          notificationService.deleteOldNotifications(currentUser.uid, 30).catch(error => {
            console.error('Erreur nettoyage notifications:', error);
          });
        } catch (error) {
          console.error('Erreur lors de la vérification utilisateur:', error);
          // En cas d'erreur réseau, on laisse passer mais on log
          setUser(currentUser);
        }
      } else {
        setUser(null);
      }

      setInitializing(false);
    });

    return unsubscribe;
  }, []);

  // ===== GESTION DES NOTIFICATIONS =====
  useEffect(() => {
    // Écoute des notifications reçues
    notificationListener.current = Notifications.addNotificationReceivedListener(notification => {
      console.log('Notification reçue:', notification);
    });

    // Écoute des réponses aux notifications (clic)
    responseListener.current = Notifications.addNotificationResponseReceivedListener(
      (response: NotificationResponse) => {
        console.log('Notification cliquée:', response);

        const data = response.notification.request.content.data;

        // ✅ Vérification stricte de l'existence et du type de 'screen'
        if (data && typeof data === 'object' && 'screen' in data) {
          const screenName = data.screen;

          // ✅ Validation que l'écran est valide
          if (isValidScreen(screenName)) {
            router.push(screenName);
          } else {
            console.warn('Écran invalide dans la notification:', screenName);
            router.push('/(tabs)'); // Fallback sécurisé
          }
        }
      }
    );

    // ✅ NETTOYAGE DES LISTENERS - MÉTHODE CORRIGÉE
    return () => {
      if (notificationListener.current) {
        notificationListener.current.remove();
      }
      if (responseListener.current) {
        responseListener.current.remove();
      }
    };
  }, [router]);

  // ===== GESTION DE LA NAVIGATION =====
  useEffect(() => {
    if (initializing) return;

    const checkPinAndRedirect = async (): Promise<void> => {
      try {
        const hasPin = await AuthService.hasPin();

        if (hasPin) {
          router.replace('/pin-entry');
        } else {
          router.replace('/auth');
        }
      } catch (error) {
        console.error('Erreur lors de la vérification du PIN:', error);
        router.replace('/auth'); // Fallback sécurisé
      }
    };

    const inAuthGroup = segments[0] === '(tabs)';
    const currentScreen = segments[0];

    // Liste des écrans qui ne nécessitent pas de redirection
    const noRedirectScreens = [
      'trip-details',
      'my-trips',
      'my-bookings',
      'trip-passengers',
      'booking-request',
      'pin-setup',
      'pin-entry',
    ];

    if (!user && inAuthGroup) {
      // Utilisateur non connecté essaie d'accéder aux tabs
      void checkPinAndRedirect();
    } else if (
      user &&
      !inAuthGroup &&
      currentScreen &&
      !noRedirectScreens.includes(currentScreen)
    ) {
      // Utilisateur connecté sur un écran non autorisé
      router.replace('/(tabs)');
    }
  }, [user, segments, initializing, router]);

  return (
    <ThemeProvider>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="auth" options={{ headerShown: false }} />

        <Stack.Screen
          name="pin-entry"
          options={{
            headerShown: false,
            gestureEnabled: false,
          }}
        />
        <Stack.Screen
          name="pin-setup"
          options={{
            headerShown: false,
            gestureEnabled: false,
          }}
        />

        <Stack.Screen
          name="trip-details"
          options={{
            headerShown: false,
            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="my-bookings"
          options={{
            headerShown: false,
            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="my-trips"
          options={{
            headerShown: false,
            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="trip-passengers"
          options={{
            headerShown: false,
            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="booking-request"
          options={{
            headerShown: false,
            presentation: 'card',
          }}
        />
      </Stack>
    </ThemeProvider>
  );
}
