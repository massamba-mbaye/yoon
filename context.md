# Yoon - Application de Covoiturage au Senegal

## Vue d'ensemble

Yoon est une application mobile de covoiturage conçue pour le Senegal. Elle connecte conducteurs et passagers pour des trajets interurbains avec calcul automatique des prix basé sur la distance réelle.

**Stack technique :** React Native (Expo SDK 54), TypeScript, Firebase (Auth + Firestore), HERE Maps API, Expo SecureStore

---

## Flux d'authentification

### Première utilisation (Inscription)

```
Ecran Auth (Inscription)
  -> Saisie : Nom, Email, Telephone, Mot de passe (6+ caractères)
  -> Creation compte Firebase Auth
  -> Creation profil Firestore (collection `users`)
  -> Redirection vers Pin Setup
```

### Configuration du PIN

```
Ecran Pin Setup
  -> Etape 1 : Saisir un code PIN a 4 chiffres
  -> Etape 2 : Confirmer le PIN
  -> Si appareil compatible : proposition d'activer biometrie (Face ID / Empreinte)
  -> Sauvegarde chiffree dans SecureStore : PIN, email, mot de passe, preference biometrie
  -> Redirection vers l'application (Tabs)
```

### Connexion rapide (ouvertures suivantes)

```
Ouverture de l'app
  -> Verification : PIN existe dans SecureStore ?
     OUI -> Ecran Pin Entry
            -> Biometrie proposee automatiquement (si activee)
            -> Ou saisie du PIN a 4 chiffres
            -> Verification PIN + connexion Firebase en arriere-plan
            -> Acces a l'application
     NON -> Ecran Auth (connexion email/mot de passe)
            -> Verification : PIN existe ?
               OUI -> Acces a l'application
               NON -> Redirection vers Pin Setup
```

### PIN oublie

```
Ecran Pin Entry -> Lien "PIN oublie ?"
  -> Retour a l'ecran Auth
  -> Connexion email/mot de passe
  -> Re-configuration du PIN
```

### Deconnexion

```
Profil -> Deconnexion
  -> Confirmation
  -> Suppression des donnees locales (SecureStore)
  -> Deconnexion Firebase
  -> Retour ecran Auth
```

---

## Navigation principale (4 onglets)

| Onglet      | Ecran                | Role                              |
| ----------- | -------------------- | --------------------------------- |
| Accueil     | `(tabs)/index`       | Rechercher des trajets (passager) |
| Publier     | `(tabs)/explore`     | Publier un trajet (conducteur)    |
| Mes Trajets | `(tabs)/mes-trajets` | Historique des trajets (les deux) |
| Profil      | `(tabs)/profile`     | Compte et parametres              |

---

## Flux Passager

### Recherche de trajets

```
Onglet Accueil
  -> Au lancement : chargement automatique des trajets proches (GPS)
  -> Saisie depart (autocomplete HERE Maps)
  -> Saisie destination (autocomplete HERE Maps)
  -> Recherche automatique quand les deux champs sont remplis
  -> Resultats :
     - Calcul distance reelle (API HERE Routing)
     - Estimation du prix
     - Tri par proximite de la destination
     - Affichage : depart, destination, conducteur, note, places, prix
```

### Reservation d'un trajet

```
Clic sur un trajet -> Ecran Trip Details
  -> Informations affichees :
     - Itineraire (depart -> destination)
     - Date, heure
     - Conducteur (nom, note, nombre de trajets)
     - Places disponibles
     - Prix par place
  -> Actions :
     - Choix du nombre de places (boutons +/-)
     - Message au conducteur (optionnel, 200 caractères max)
     - Affichage du prix total (places x prix)
     - Bouton "Confirmer la reservation"
  -> Confirmation :
     - Popup de confirmation avec le montant
     - Creation document dans `bookings`
     - Mise a jour places disponibles dans `trips`
     - Notification push au conducteur
     - Message de succes
```

### Verification anti-doublon

```
Avant toute reservation :
  -> Verification : le passager a-t-il deja reserve ce trajet ?
     OUI -> Erreur "Vous avez deja une reservation pour ce trajet"
     NON -> Continuer le processus
```

### Mes reservations

```
Ecran My Bookings (accessible depuis Mes Trajets)
  -> Liste des reservations du passager
  -> Pour chaque reservation :
     - Itineraire, date, conducteur
     - Places reservees, prix total, statut
  -> Actions :
     - Voir les details du trajet
     - Annuler la reservation (restitution des places au trajet)
     - Partager la reservation
```

---

## Flux Conducteur

### Publication d'un trajet

```
Onglet Publier
  -> Saisie depart (autocomplete HERE Maps, option "Ma position actuelle")
  -> Saisie destination (autocomplete HERE Maps)
  -> Calcul automatique :
     - Distance reelle via HERE Routing API
     - Prix selon la grille tarifaire
  -> Saisie date (date picker, minimum = aujourd'hui)
  -> Saisie heure (time picker, format 24h)
  -> Nombre de places (1 a 8)
  -> Validation et publication
  -> Creation document dans `trips` avec statut 'active'
  -> Redirection vers Mes Trajets
```

### Grille tarifaire

```
Base : 5 000 FCFA (0-100 km)
Chaque tranche de 100 km supplementaire : +2 500 FCFA

Exemples :
  Dakar -> Thies (70 km)        = 5 000 FCFA
  Dakar -> Saint-Louis (264 km) = 10 000 FCFA
  Dakar -> Ziguinchor (450 km)  = 15 000 FCFA
```

### Gestion des trajets

```
Onglet Mes Trajets
  -> Deux sous-onglets :
     - "A venir" : trajets actifs
     - "Historique" : trajets termines/annules
  -> Combine les trajets publies (conducteur) et reserves (passager)
  -> Pour chaque trajet :
     - Itineraire, date, heure
     - Statut (A venir, En cours, Complete, Annule)
     - Conducteur, prix, places
```

### Voir les passagers d'un trajet

```
Ecran Trip Passengers
  -> Statistiques :
     - Nombre de passagers
     - Places reservees / restantes
     - Revenu total
  -> Liste des passagers :
     - Nom, telephone
     - Places reservees, montant paye
  -> Actions par passager :
     - Appeler
     - Envoyer un SMS
```

---

## Profil utilisateur

### Informations affichees

```
- Avatar (initiale du nom)
- Badge verifie (si applicable)
- Nom, email, telephone
- Note moyenne, nombre de trajets
- Date d'inscription
```

### Parametres disponibles

```
- Modifier le profil (nom, telephone)
- Notifications (reservations, mises a jour, promotions)
- Confidentialite (visibilite profil, afficher note/trajets)
- Theme (clair / sombre / automatique)
- Securite (changer le PIN)
- Deconnexion
```

---

## Modele de donnees Firestore

### Collection `users`

| Champ      | Type    | Description                   |
| ---------- | ------- | ----------------------------- |
| name       | string  | Nom complet                   |
| email      | string  | Adresse email                 |
| phone      | string  | Numero de telephone           |
| rating     | number  | Note moyenne (0-5)            |
| tripsCount | number  | Nombre de trajets effectues   |
| verified   | boolean | Compte verifie                |
| pushToken  | string  | Token pour notifications push |
| createdAt  | string  | Date de creation (ISO)        |

### Collection `trips`

| Champ               | Type   | Description                                        |
| ------------------- | ------ | -------------------------------------------------- |
| driverId            | string | UID du conducteur                                  |
| driverName          | string | Nom du conducteur                                  |
| driverRating        | number | Note du conducteur                                 |
| driverTripsCount    | number | Nombre de trajets du conducteur                    |
| departure           | string | Ville de depart                                    |
| destination         | string | Ville d'arrivee                                    |
| departureLocation   | object | {address, latitude, longitude, placeId, shortName} |
| destinationLocation | object | {address, latitude, longitude, placeId, shortName} |
| date                | string | Date du trajet                                     |
| time                | string | Heure du trajet                                    |
| price               | number | Prix par place (FCFA)                              |
| distance            | number | Distance en km                                     |
| availableSeats      | number | Places restantes                                   |
| totalSeats          | number | Places totales                                     |
| status              | string | 'active' ou 'cancelled'                            |
| createdAt           | string | Date de creation (ISO)                             |

### Collection `bookings`

| Champ          | Type   | Description                |
| -------------- | ------ | -------------------------- |
| tripId         | string | ID du trajet reserve       |
| passengerId    | string | UID du passager            |
| passengerName  | string | Nom du passager            |
| passengerPhone | string | Telephone du passager      |
| driverId       | string | UID du conducteur          |
| seatsBooked    | number | Nombre de places reservees |
| totalPrice     | number | Montant total (FCFA)       |
| message        | string | Message au conducteur      |
| status         | string | 'confirmed' ou 'cancelled' |
| createdAt      | string | Date de creation (ISO)     |

---

## Notifications push

### Declencheurs

| Evenement            | Destinataire | Message                                                            |
| -------------------- | ------------ | ------------------------------------------------------------------ |
| Nouvelle reservation | Conducteur   | "{passager} a reserve {n} place(s) pour {depart} -> {destination}" |

### Systeme de file d'attente

```
Envoi notification
  -> Succes : notification delivree
  -> Echec (hors ligne) : ajout a la file d'attente (AsyncStorage)
     -> Retry automatique toutes les 30 secondes
     -> Backoff exponentiel (5s -> 10s -> 20s... max 600s)
     -> Maximum 3 tentatives
```

---

## Securite

### Verifications critiques

A chaque operation sensible, l'application verifie :

1. **L'utilisateur est connecte** (Firebase Auth)
2. **Le profil existe dans Firestore** (pas de compte orphelin)
3. **Si le profil n'existe pas** : deconnexion forcee + retour ecran Auth

Ces verifications sont presentes dans :

- Listener d'authentification (`_layout.tsx`)
- Connexion par PIN (`authService.ts`)
- Connexion biometrique (`authService.ts`)
- Publication de trajet (`explore.tsx`)
- Reservation de trajet (`trip-details.tsx`)

### Stockage securise

```
Expo SecureStore (chiffre par le systeme) :
  - user_pin : Code PIN a 4 chiffres
  - user_email : Email de l'utilisateur
  - user_password : Mot de passe
  - biometric_enabled : Preference biometrie
```

---

## Services externes

### HERE Maps API

| Service           | Utilisation                                   |
| ----------------- | --------------------------------------------- |
| Autosuggest       | Autocomplete des villes/lieux (focus Senegal) |
| Routing           | Calcul de distance reelle et itineraire       |
| Reverse Geocoding | Conversion coordonnees GPS -> adresse         |

### Firebase

| Service         | Utilisation                               |
| --------------- | ----------------------------------------- |
| Authentication  | Inscription, connexion email/mot de passe |
| Firestore       | Base de donnees (users, trips, bookings)  |
| Cloud Messaging | Notifications push                        |

### Expo

| Service             | Utilisation                         |
| ------------------- | ----------------------------------- |
| SecureStore         | Stockage chiffre (PIN, credentials) |
| Location            | Acces GPS                           |
| Notifications       | Gestion des notifications push      |
| LocalAuthentication | Biometrie (Face ID, empreinte)      |
