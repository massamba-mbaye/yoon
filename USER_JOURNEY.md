# 🚗 Yoon App - Complete User Journey

## 📱 Visual User Journey Map

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                          🏁 APP LAUNCH                                      │
└─────────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
                     ┌──────────────────────────┐
                     │   Authentication Check   │
                     │   (Auto-login if saved)  │
                     └──────────────────────────┘
                                    │
                        ┌───────────┴───────────┐
                        │                       │
                  [New User]              [Existing User]
                        │                       │
                        ▼                       ▼
              ┌─────────────────┐     ┌─────────────────┐
              │  📱 AUTH SCREEN │     │  🔐 PIN ENTRY   │
              │   (app/auth.tsx)│     │(app/pin-entry) │
              └─────────────────┘     └─────────────────┘
                        │                       │
                        │                       │
                        ▼                       ▼
              ┌─────────────────┐     ┌─────────────────┐
              │ Phone Number    │     │ Enter 4-digit   │
              │ +221 XX XXX XX  │     │ PIN or use      │
              │                 │     │ Biometric 👆    │
              └─────────────────┘     └─────────────────┘
                        │                       │
                        ▼                       │
              ┌─────────────────┐              │
              │ SMS Verification│              │
              │ Enter 6-digit   │              │
              │ OTP code        │              │
              └─────────────────┘              │
                        │                       │
                        ▼                       │
              ┌─────────────────┐              │
              │  🔐 PIN SETUP   │              │
              │(app/pin-setup)  │              │
              │ Create 4-digit  │              │
              │ PIN + Biometric │              │
              └─────────────────┘              │
                        │                       │
                        └───────────┬───────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                        🏠 HOME SCREEN (TABS LAYOUT)                         │
│                      app/(tabs)/_layout.tsx                                 │
└─────────────────────────────────────────────────────────────────────────────┘
                                    │
                    ┌───────────────┼───────────────┬──────────────┐
                    │               │               │              │
                    ▼               ▼               ▼              ▼
          ┌─────────────┐ ┌──────────────┐ ┌─────────────┐ ┌──────────┐
          │ 🔍 SEARCH   │ │ ➕ PUBLISH   │ │ 🚗 MY TRIPS │ │ 👤 PROFILE│
          │ (index.tsx) │ │(explore.tsx) │ │(mes-trajets)│ │(profile) │
          └─────────────┘ └──────────────┘ └─────────────┘ └──────────┘
                    │               │               │              │
                    │               │               │              │
        [DETAILS BELOW]   [DETAILS BELOW] [DETAILS BELOW] [DETAILS BELOW]
```

---

## 🔍 SEARCH TAB - Passenger Journey

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                    🔍 SEARCH SCREEN (app/(tabs)/index.tsx)                  │
└─────────────────────────────────────────────────────────────────────────────┘

    Initial State: Empty search form, no trips visible
    ─────────────────────────────────────────────────────

    Step 1: Select Departure
    ┌─────────────────────────────────────────────────┐
    │ 📍 Ville de départ                              │
    │ ┌─────────────────────────────────────────┐     │
    │ │ Ex: Dakar                    📍 GPS     │◄────┐
    │ └─────────────────────────────────────────┘     │ │
    │                                                  │ │
    │   [Autocomplete Dropdown]                       │ │
    │   • Dakar                                       │ │
    │   • Dakar Plateau                               │ │
    │   • Dakar Almadies                              │ │
    └─────────────────────────────────────────────────┘ │
              │                                          │
              │ User clicks "Ma position actuelle" ──────┘
              │ (GPS on physical device)
              ▼
    ✅ Departure selected: "Dakar"

              │
              ▼

    Step 2: Select Destination
    ┌─────────────────────────────────────────────────┐
    │ 📍 Ville d'arrivée                              │
    │ ┌─────────────────────────────────────────┐     │
    │ │ Ex: Saint-Louis                         │     │
    │ └─────────────────────────────────────────┘     │
    │                                                  │
    │   [Autocomplete Dropdown]                       │
    │   • Saint-Louis                                 │
    │   • Saint-Louis Centre                          │
    └─────────────────────────────────────────────────┘
              │
              ▼
    ✅ Destination selected: "Saint-Louis"

              │
              ▼ (AUTO-SEARCH TRIGGERS IMMEDIATELY)

    Step 3: Search Processing
    ┌─────────────────────────────────────────────────┐
    │          ⏳ Loading Spinner                     │
    │   "Recherche de trajets compatibles..."         │
    └─────────────────────────────────────────────────┘
              │
              │ (HERE Maps API: Calculate distance)
              │ (Firestore: Load trips)
              │ (Route matching: Check compatibility)
              │
              ▼

    Step 4: Search Summary Card
    ┌─────────────────────────────────────────────────┐
    │ ✈️ Résumé de votre recherche                    │
    │ ──────────────────────────────────────────────  │
    │ 📍 De: Dakar                                    │
    │ 📍 À: Saint-Louis                               │
    │ ➡️ Distance: 264 km                             │
    │ 🎫 Prix estimé: 10,000 FCFA                     │
    │ ──────────────────────────────────────────────  │
    │ 🚗 3 trajets disponibles                        │
    └─────────────────────────────────────────────────┘
              │
              ▼

    Step 5: Trip Results List
    ┌─────────────────────────────────────────────────┐
    │ 3 trajets trouvés                               │
    │                                                  │
    │ ┌─────────────────────────────────────────┐    │
    │ │ 🚗 Dakar → Saint-Louis                  │    │
    │ │ 📅 Aujourd'hui, 14:00                   │    │
    │ │ 💰 10,000 FCFA                          │    │
    │ │ 🪑 3 places disponibles                 │    │
    │ │ ─────────────────────────────────────   │    │
    │ │ ℹ️ Dépôt possible à environ 2.1 km de  │◄───┐
    │ │    votre destination                    │    │ Drop-off
    │ │ ─────────────────────────────────────   │    │ warning
    │ │ 👤 Mamadou ⭐ 4.8 · 45 trajets          │    │
    │ │                                    ✅   │    │
    │ └─────────────────────────────────────────┘    │
    │                                                  │
    │ [Additional trip cards...]                      │
    └─────────────────────────────────────────────────┘
              │
              │ User clicks on a trip
              ▼

    Step 6: Trip Details
    ┌─────────────────────────────────────────────────┐
    │     TRIP DETAILS (app/trip-details.tsx)         │
    │ ──────────────────────────────────────────────  │
    │                                                  │
    │ 🚗 Dakar → Saint-Louis                          │
    │ 📅 Aujourd'hui, 14:00                           │
    │ 💰 10,000 FCFA par personne                     │
    │                                                  │
    │ 📍 Départ: Dakar Plateau                        │
    │ 📍 Arrivée: Saint-Louis Centre                  │
    │                                                  │
    │ 👤 Conducteur: Mamadou Diallo                   │
    │    ⭐ 4.8/5 · 45 trajets                        │
    │                                                  │
    │ 🪑 3 places disponibles                         │
    │                                                  │
    │ ┌─────────────────────────────────────┐         │
    │ │   ✅ RÉSERVER CE TRAJET              │         │
    │ └─────────────────────────────────────┘         │
    └─────────────────────────────────────────────────┘
              │
              │ User clicks "RÉSERVER"
              ▼

    Step 7: Booking Request
    ┌─────────────────────────────────────────────────┐
    │   BOOKING REQUEST (app/booking-request.tsx)     │
    │ ──────────────────────────────────────────────  │
    │                                                  │
    │ 🎫 Nombre de places: [1] [2] [3]               │
    │                                                  │
    │ 📝 Message au conducteur (optionnel):           │
    │ ┌─────────────────────────────────────┐         │
    │ │ Bonjour, je souhaiterais réserver... │         │
    │ └─────────────────────────────────────┘         │
    │                                                  │
    │ 💳 Mode de paiement:                            │
    │ ○ Espèces                                       │
    │ ○ Wave/Orange Money                             │
    │                                                  │
    │ 💰 Total: 10,000 FCFA × 1 = 10,000 FCFA        │
    │                                                  │
    │ ┌─────────────────────────────────────┐         │
    │ │   📨 ENVOYER LA DEMANDE              │         │
    │ └─────────────────────────────────────┘         │
    └─────────────────────────────────────────────────┘
              │
              ▼
    ✅ Booking request sent!
    📱 Notification sent to driver
    User redirected to "My Bookings" tab

              │
              ▼

    Scenario A: No Trips Found
    ┌─────────────────────────────────────────────────┐
    │        ⚠️ Aucun trajet trouvé                   │
    │                                                  │
    │ Nous n'avons pas trouvé de trajet               │
    │ correspondant à votre recherche.                │
    │                                                  │
    │ Essayez de:                                     │
    │ • Rechercher à une autre date                   │
    │ • Élargir votre zone de recherche               │
    │ • Vérifier vos destinations                     │
    │                                                  │
    │ ┌─────────────────────────────────────┐         │
    │ │   🔄 Nouvelle recherche               │         │
    │ └─────────────────────────────────────┘         │
    └─────────────────────────────────────────────────┘
```

---

## ➕ PUBLISH TAB - Driver Journey

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                  ➕ PUBLISH SCREEN (app/(tabs)/explore.tsx)                 │
└─────────────────────────────────────────────────────────────────────────────┘

    Step 1: Fill Trip Details Form
    ┌─────────────────────────────────────────────────┐
    │ 📍 Ville de départ *                            │
    │ ┌─────────────────────────────────────────┐     │
    │ │ Ex: Dakar              📍 GPS           │     │
    │ └─────────────────────────────────────────┘     │
    └─────────────────────────────────────────────────┘
              ▼
    ✅ Selected: "Dakar"

    ┌─────────────────────────────────────────────────┐
    │ 📍 Ville d'arrivée *                            │
    │ ┌─────────────────────────────────────────┐     │
    │ │ Ex: Thiès                               │     │
    │ └─────────────────────────────────────────┘     │
    └─────────────────────────────────────────────────┘
              ▼
    ✅ Selected: "Saint-Louis"

              │
              ▼ (AUTO-CALCULATION TRIGGERS)

    Step 2: Automatic Price Calculation
    ┌─────────────────────────────────────────────────┐
    │ 💰 Prix par passager                            │
    │                                                  │
    │   ⏳ Calcul du prix en cours...                 │
    └─────────────────────────────────────────────────┘
              │
              ▼ (1-2 seconds)

    ┌─────────────────────────────────────────────────┐
    │ 💰 Prix par passager                            │
    │ ┌───────────────────────────────────────────┐   │
    │ │ 🏷️ 10,000 FCFA              [AUTO]       │   │
    │ │ Basé sur 264 km                           │   │
    │ └───────────────────────────────────────────┘   │
    │ Le prix est calculé automatiquement selon       │
    │ la distance réelle                              │
    └─────────────────────────────────────────────────┘
              │
              ▼

    Step 3: Continue Form
    ┌─────────────────────────────────────────────────┐
    │ 📅 Date du voyage *                             │
    │ ┌─────────────────────────────────────────┐     │
    │ │ 28 décembre 2025              >         │     │
    │ └─────────────────────────────────────────┘     │
    └─────────────────────────────────────────────────┘

    ┌─────────────────────────────────────────────────┐
    │ 🕐 Heure de départ *                            │
    │ ┌─────────────────────────────────────────┐     │
    │ │ 14:00                         >         │     │
    │ └─────────────────────────────────────────┘     │
    └─────────────────────────────────────────────────┘

    ┌─────────────────────────────────────────────────┐
    │ 🪑 Nombre de places disponibles *               │
    │ ┌─────────────────────────────────────────┐     │
    │ │ 3                                       │     │
    │ └─────────────────────────────────────────┘     │
    │ Maximum 8 places                                │
    └─────────────────────────────────────────────────┘

              │
              ▼

    Step 4: Publish Trip
    ┌─────────────────────────────────────────────────┐
    │ ┌───────────────────────────────────────────┐   │
    │ │ ✅ PUBLIER LE TRAJET                      │   │
    │ └───────────────────────────────────────────┘   │
    └─────────────────────────────────────────────────┘
              │
              ▼
    ┌─────────────────────────────────────────────────┐
    │ ✅ Succès!                                      │
    │ Votre trajet a été publié avec succès!          │
    │                                                  │
    │ [OK]                                            │
    └─────────────────────────────────────────────────┘
              │
              ▼
    Redirected to "My Trips" tab

    ┌─────────────────────────────────────────────────┐
    │ ℹ️ Conseils pour publier                        │
    │                                                  │
    │ • Soyez précis sur les horaires                │
    │ • Indiquez le point de rendez-vous             │
    │ • Répondez rapidement aux demandes             │
    │ • Soyez ponctuel et courtois                   │
    └─────────────────────────────────────────────────┘
```

---

## 🚗 MY TRIPS TAB - Driver Management

```
┌─────────────────────────────────────────────────────────────────────────────┐
│              🚗 MY TRIPS SCREEN (app/(tabs)/mes-trajets.tsx)                │
└─────────────────────────────────────────────────────────────────────────────┘

    View: Driver's Published Trips
    ┌─────────────────────────────────────────────────┐
    │ Mes trajets publiés                             │
    │                                                  │
    │ ┌─────────────────────────────────────────┐    │
    │ │ 🚗 Dakar → Saint-Louis                  │    │
    │ │ 📅 28 décembre 2025, 14:00              │    │
    │ │ 💰 10,000 FCFA                          │    │
    │ │ 🪑 3/3 places disponibles               │    │
    │ │                                          │    │
    │ │ 📨 2 demandes en attente ⚠️             │◄───┐
    │ │                                          │    │ Notification
    │ │ [VOIR LES DÉTAILS]                      │    │ badge
    │ └─────────────────────────────────────────┘    │
    │                                                  │
    │ [Additional trip cards...]                      │
    └─────────────────────────────────────────────────┘
              │
              │ Click "VOIR LES DÉTAILS"
              ▼

    Trip Details with Booking Requests
    ┌─────────────────────────────────────────────────┐
    │        TRIP DETAILS (app/trip-details.tsx)      │
    │ ──────────────────────────────────────────────  │
    │                                                  │
    │ 🚗 Dakar → Saint-Louis                          │
    │ 📅 28 décembre 2025, 14:00                      │
    │ 💰 10,000 FCFA · 🪑 3 places                    │
    │                                                  │
    │ ──────────────────────────────────────────────  │
    │ 📨 Demandes de réservation (2)                  │
    │                                                  │
    │ ┌─────────────────────────────────────────┐    │
    │ │ 👤 Fatou Sall                           │    │
    │ │    ⭐ 4.5 · 12 trajets                  │    │
    │ │ 🪑 1 place demandée                     │    │
    │ │ 💬 "Bonjour, je souhaiterais..."        │    │
    │ │                                          │    │
    │ │ ┌──────────┐  ┌──────────┐             │    │
    │ │ │ ✅ ACCEPTER│  │ ❌ REFUSER│             │    │
    │ │ └──────────┘  └──────────┘             │    │
    │ └─────────────────────────────────────────┘    │
    │                                                  │
    │ ┌─────────────────────────────────────────┐    │
    │ │ 👤 Ibrahima Kane                        │    │
    │ │    ⭐ 5.0 · 28 trajets                  │    │
    │ │ 🪑 2 places demandées                   │    │
    │ │                                          │    │
    │ │ ┌──────────┐  ┌──────────┐             │    │
    │ │ │ ✅ ACCEPTER│  │ ❌ REFUSER│             │    │
    │ │ └──────────┘  └──────────┘             │    │
    │ └─────────────────────────────────────────┘    │
    └─────────────────────────────────────────────────┘
              │
              │ Driver clicks "ACCEPTER"
              ▼

    ┌─────────────────────────────────────────────────┐
    │ ✅ Demande acceptée!                            │
    │ Le passager a été notifié.                      │
    └─────────────────────────────────────────────────┘
              │
              ▼
    📱 Notification sent to passenger
    Places remaining updated: 3 → 2 (or 1)

              │
              ▼

    View Confirmed Passengers
    ┌─────────────────────────────────────────────────┐
    │ 👥 Passagers confirmés (1)                      │
    │                                                  │
    │ ┌─────────────────────────────────────────┐    │
    │ │ 👤 Fatou Sall                           │    │
    │ │    ⭐ 4.5 · 12 trajets                  │    │
    │ │ 🪑 1 place · 💰 10,000 FCFA             │    │
    │ │ 📞 +221 77 123 45 67                    │◄───┐
    │ │                                          │    │ Contact
    │ │ [CONTACTER]                             │    │ info
    │ └─────────────────────────────────────────┘    │
    └─────────────────────────────────────────────────┘
```

---

## 📋 MY BOOKINGS TAB - Passenger Bookings

```
┌─────────────────────────────────────────────────────────────────────────────┐
│            📋 MY BOOKINGS SCREEN (app/my-bookings.tsx)                      │
└─────────────────────────────────────────────────────────────────────────────┘

    View: Passenger's Booking Requests
    ┌─────────────────────────────────────────────────┐
    │ Mes réservations                                │
    │                                                  │
    │ [EN ATTENTE] [CONFIRMÉES] [TERMINÉES]          │
    │                                                  │
    │ En attente (1)                                  │
    │ ┌─────────────────────────────────────────┐    │
    │ │ 🚗 Dakar → Saint-Louis                  │    │
    │ │ 📅 28 décembre, 14:00                   │    │
    │ │ 💰 10,000 FCFA · 🪑 1 place             │    │
    │ │                                          │    │
    │ │ 👤 Conducteur: Mamadou                  │    │
    │ │ ⏳ En attente de confirmation...        │◄───┐
    │ │                                          │    │ Status
    │ │ [ANNULER]                               │    │ indicator
    │ └─────────────────────────────────────────┘    │
    │                                                  │
    │ Confirmées (0)                                  │
    │ ┌─────────────────────────────────────────┐    │
    │ │    Aucune réservation confirmée          │    │
    │ └─────────────────────────────────────────┘    │
    └─────────────────────────────────────────────────┘
              │
              │ (Receives notification)
              ▼

    After Driver Accepts
    ┌─────────────────────────────────────────────────┐
    │ 🔔 NOTIFICATION                                 │
    │ ✅ Votre réservation a été confirmée!           │
    │ Mamadou a accepté votre demande pour            │
    │ Dakar → Saint-Louis                             │
    └─────────────────────────────────────────────────┘
              │
              ▼

    Updated View
    ┌─────────────────────────────────────────────────┐
    │ Confirmées (1)                                  │
    │ ┌─────────────────────────────────────────┐    │
    │ │ 🚗 Dakar → Saint-Louis                  │    │
    │ │ 📅 28 décembre, 14:00                   │    │
    │ │ 💰 10,000 FCFA · 🪑 1 place             │    │
    │ │                                          │    │
    │ │ 👤 Conducteur: Mamadou Diallo           │    │
    │ │    ⭐ 4.8 · 45 trajets                  │    │
    │ │ 📞 +221 77 987 65 43                    │    │
    │ │                                          │    │
    │ │ ✅ Confirmé                              │    │
    │ │                                          │    │
    │ │ [VOIR DÉTAILS] [CONTACTER]              │    │
    │ └─────────────────────────────────────────┘    │
    └─────────────────────────────────────────────────┘
              │
              │ Click "VOIR DÉTAILS"
              ▼

    Booking Details
    ┌─────────────────────────────────────────────────┐
    │   TRIP PASSENGERS (app/trip-passengers.tsx)     │
    │ ──────────────────────────────────────────────  │
    │                                                  │
    │ 🚗 Dakar → Saint-Louis                          │
    │ 📅 28 décembre 2025, 14:00                      │
    │                                                  │
    │ 📍 Point de rendez-vous:                        │
    │    Dakar Plateau, Place de l'Indépendance       │
    │                                                  │
    │ 👤 Conducteur: Mamadou Diallo                   │
    │    ⭐ 4.8/5 · 45 trajets                        │
    │    📞 +221 77 987 65 43                         │
    │                                                  │
    │ 💰 Prix payé: 10,000 FCFA                       │
    │ 🪑 Places réservées: 1                          │
    │                                                  │
    │ ┌─────────────────────────────────────┐         │
    │ │   📞 CONTACTER LE CONDUCTEUR         │         │
    │ └─────────────────────────────────────┘         │
    └─────────────────────────────────────────────────┘
```

---

## 👤 PROFILE TAB

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                PROFILE SCREEN (app/(tabs)/profile.tsx)                      │
└─────────────────────────────────────────────────────────────────────────────┘

    ┌─────────────────────────────────────────────────┐
    │              👤 Avatar                          │
    │         Mamadou Diallo                          │
    │         +221 77 123 45 67                       │
    │                                                  │
    │ ──────────────────────────────────────────────  │
    │                                                  │
    │ 📊 Statistiques                                 │
    │ ┌─────────────────────────────────────────┐    │
    │ │ ⭐ 4.8/5                                 │    │
    │ │ 45 trajets effectués                     │    │
    │ │ Membre depuis déc. 2024                  │    │
    │ └─────────────────────────────────────────┘    │
    │                                                  │
    │ ──────────────────────────────────────────────  │
    │                                                  │
    │ ⚙️ Paramètres                                   │
    │ • 🔐 Changer le code PIN                        │
    │ • 👆 Activer/Désactiver la biométrie            │
    │ • 🌙 Mode sombre                                │
    │ • 🔔 Notifications                              │
    │ • 🌐 Langue (Français/Wolof)                    │
    │                                                  │
    │ ──────────────────────────────────────────────  │
    │                                                  │
    │ ℹ️ Informations                                 │
    │ • 📖 Conditions d'utilisation                   │
    │ • 🔒 Politique de confidentialité               │
    │ • 💬 Nous contacter                             │
    │ • ❓ Aide & FAQ                                 │
    │                                                  │
    │ ──────────────────────────────────────────────  │
    │                                                  │
    │ ┌─────────────────────────────────────────┐    │
    │ │   🚪 SE DÉCONNECTER                      │    │
    │ └─────────────────────────────────────────┘    │
    └─────────────────────────────────────────────────┘
```

---

## 🔔 NOTIFICATION SYSTEM

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                          NOTIFICATION FLOW                                  │
└─────────────────────────────────────────────────────────────────────────────┘

    Trigger Events:
    ├─ Passenger sends booking request → Notify driver
    ├─ Driver accepts booking → Notify passenger
    ├─ Driver rejects booking → Notify passenger
    ├─ Trip cancelled → Notify all participants
    ├─ Trip starts soon (1 hour before) → Notify all
    └─ New message received → Notify recipient

    Notification Types:
    ┌─────────────────────────────────────────────────┐
    │ 🔔 Push Notification (Expo Notifications)      │
    │ ┌─────────────────────────────────────────┐    │
    │ │ Yoon                              📱    │    │
    │ │ ──────────────────────────────────────  │    │
    │ │ ✅ Réservation confirmée                │    │
    │ │ Mamadou a accepté votre demande         │    │
    │ │ pour Dakar → Saint-Louis                │    │
    │ │                                    Maintenant│
    │ └─────────────────────────────────────────┘    │
    └─────────────────────────────────────────────────┘

    In-App Badge:
    ┌─────────────────────────────────────────────────┐
    │ Bottom Navigation:                              │
    │ [🔍 Search] [➕ Publish] [🚗 Trips ②] [👤]     │◄─ Badge
    └─────────────────────────────────────────────────┘

    Notification Queue (services/notificationQueue.ts):
    • Bi-directional: Driver ↔ Passenger
    • Real-time: Firestore listeners
    • Persistent: Stored in database
    • Reliable: Auto-retry on failure
```

---

## 🛣️ KEY USER FLOWS SUMMARY

### Flow 1: Passenger Finding & Booking a Trip

```
Login → Search Tab → Select Locations → View Results →
Select Trip → View Details → Book Trip → Receive Confirmation
```

### Flow 2: Driver Publishing a Trip

```
Login → Publish Tab → Enter Departure → Enter Destination →
Auto Price Calculated → Set Date/Time/Seats → Publish →
View in My Trips
```

### Flow 3: Driver Managing Bookings

```
Notification Received → My Trips Tab → View Trip Details →
Review Booking Requests → Accept/Reject → Contact Passenger
```

### Flow 4: Trip Completion

```
Trip Day → Driver Confirms Departure → Trip in Progress →
Arrival Confirmed → Rating System → Trip Completed
```

---

## 📊 DATA FLOW

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                        FIREBASE FIRESTORE STRUCTURE                         │
└─────────────────────────────────────────────────────────────────────────────┘

users/
├─ {userId}/
   ├─ name: "Mamadou Diallo"
   ├─ phone: "+221771234567"
   ├─ rating: 4.8
   ├─ tripsCount: 45
   ├─ createdAt: timestamp

trips/
├─ {tripId}/
   ├─ departure: "Dakar"
   ├─ destination: "Saint-Louis"
   ├─ departureLocation: { lat, lng, address, ... }
   ├─ destinationLocation: { lat, lng, address, ... }
   ├─ date: "28 décembre 2025"
   ├─ time: "14:00"
   ├─ price: 10000 (auto-calculated)
   ├─ distance: 264 (km)
   ├─ availableSeats: 3
   ├─ totalSeats: 3
   ├─ driverId: "userId"
   ├─ status: "active" | "completed" | "cancelled"
   ├─ createdAt: timestamp

bookings/
├─ {bookingId}/
   ├─ tripId: "tripId"
   ├─ passengerId: "userId"
   ├─ driverId: "userId"
   ├─ seatsRequested: 1
   ├─ status: "pending" | "confirmed" | "rejected" | "cancelled"
   ├─ message: "Bonjour..."
   ├─ createdAt: timestamp

notifications/
├─ {notificationId}/
   ├─ userId: "userId"
   ├─ type: "booking_request" | "booking_confirmed" | ...
   ├─ title: "Réservation confirmée"
   ├─ body: "Mamadou a accepté..."
   ├─ data: { tripId, bookingId, ... }
   ├─ read: false
   ├─ createdAt: timestamp
```

---

## 🔐 SECURITY & AUTHENTICATION

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                      AUTHENTICATION FLOW DETAILS                            │
└─────────────────────────────────────────────────────────────────────────────┘

1. Firebase Phone Authentication
   ├─ User enters phone: +221 XX XXX XX XX
   ├─ Firebase sends SMS with 6-digit OTP
   ├─ User enters OTP code
   └─ Firebase verifies → Returns auth token

2. PIN Security (expo-secure-store)
   ├─ User creates 4-digit PIN
   ├─ PIN hashed and stored securely in device keychain
   ├─ Option to enable biometric (Face ID/Touch ID/Fingerprint)
   └─ Next login: PIN or biometric required

3. Session Management
   ├─ Auth state persisted via Firebase
   ├─ Auto-login on app relaunch if session valid
   ├─ Logout clears session and requires re-authentication
   └─ Token refresh handled automatically by Firebase

4. Data Access Rules (Firestore Security Rules)
   ├─ Users can only read/write their own profile
   ├─ Anyone can read active trips
   ├─ Only trip owner can modify their trip
   ├─ Booking data accessible only to involved parties
   └─ Admin-only operations restricted
```

---

## 🌍 EXTERNAL INTEGRATIONS

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         THIRD-PARTY SERVICES                                │
└─────────────────────────────────────────────────────────────────────────────┘

HERE Maps API (services/hereMapsService.ts)
├─ Autosuggest: Location autocomplete
├─ Routing: Calculate real road distance
├─ Reverse Geocoding: GPS → Address conversion
└─ Route Polylines: Check passenger destination compatibility

Firebase Services
├─ Authentication: Phone number verification
├─ Firestore: Real-time database
├─ Cloud Messaging: Push notifications
└─ Analytics: User behavior tracking

Expo Services
├─ expo-location: GPS access
├─ expo-notifications: Push notifications
├─ expo-secure-store: Encrypted PIN storage
├─ expo-local-authentication: Biometric authentication
└─ expo-router: Navigation system
```

---

## ✅ COMPLETE USER JOURNEY SUMMARY

1. **🔐 Authentication** → Phone + SMS OTP + PIN setup
2. **🔍 Search (Passenger)** → Select locations → View results → Book trip
3. **➕ Publish (Driver)** → Enter details → Auto price → Publish trip
4. **🚗 Manage Trips (Driver)** → View bookings → Accept/Reject → Contact
5. **📋 My Bookings (Passenger)** → Track status → View confirmations
6. **👤 Profile** → View stats → Settings → Logout
7. **🔔 Notifications** → Real-time updates → In-app badges

**The journey is seamless, intelligent, and production-ready! 🚗🇸🇳**
