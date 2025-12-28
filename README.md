# 🚗 Yoon - Carpooling App for Senegal

**Version**: 1.0.0 (Beta)
**Platform**: React Native (Expo)
**Target**: iOS & Android

---

## 📱 About Yoon

Yoon is a modern carpooling application designed specifically for Senegal, connecting drivers and passengers for safe, affordable, and eco-friendly travel across the country.

### Key Features

✅ **Smart Search** - Find trips with automatic route matching (15km tolerance)
✅ **Automatic Pricing** - Fair, transparent pricing based on real road distances
✅ **Real-time Notifications** - Stay updated on bookings and trip changes
✅ **Secure Authentication** - PIN and biometric authentication
✅ **Trip Management** - Easy booking and trip publishing
✅ **Location Services** - GPS integration with HERE Maps

---

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ and npm
- Expo CLI
- Firebase project with Firestore
- HERE Maps API key

### Installation

```bash
# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Edit .env with your API keys

# Start development server
npx expo start
```

### Environment Variables

Create a `.env` file with:

```
EXPO_PUBLIC_HERE_MAPS_API_KEY=your_here_maps_api_key
```

---

## 📦 Project Structure

```
yoon/
├── app/                    # Expo Router screens
│   ├── (tabs)/            # Tab navigation screens
│   ├── auth.tsx           # Authentication screen
│   ├── pin-entry.tsx      # PIN entry screen
│   ├── pin-setup.tsx      # PIN setup screen
│   └── trip-details.tsx   # Trip details screen
├── components/            # Reusable components
├── config/               # Configuration files
│   ├── firebase.ts       # Firebase setup
│   └── notifications.ts  # Notification config
├── services/             # Business logic
│   ├── authService.ts    # Authentication
│   ├── hereMapsService.ts # HERE Maps integration
│   └── notificationService.ts # Notification management
├── types/                # TypeScript definitions
├── utils/                # Helper functions
└── data/                 # Static data and pricing models
```

---

## 🔧 Tech Stack

- **Framework**: React Native with Expo SDK 54
- **Language**: TypeScript
- **Backend**: Firebase (Firestore, Authentication, Cloud Messaging)
- **Maps**: HERE Maps API (Autosuggest, Routing, Geocoding)
- **Navigation**: Expo Router (file-based)
- **Storage**: Expo SecureStore (encrypted)
- **Notifications**: Expo Notifications + Firebase Cloud Messaging

---

## 🎯 Features Overview

### For Passengers

1. **Search Trips**
   - Enter departure and destination
   - Automatic route matching with 15km tolerance
   - See available trips with pricing and schedule

2. **Book Trips**
   - Select number of seats
   - Add optional message to driver
   - Instant booking confirmation

3. **Manage Bookings**
   - View all bookings
   - Track trip status
   - Receive notifications

### For Drivers

1. **Publish Trips**
   - GPS or manual location selection
   - Automatic price calculation based on distance
   - Set date, time, and available seats

2. **Manage Trips**
   - View all published trips
   - See booking requests
   - Accept/reject bookings

3. **Track Bookings**
   - Real-time booking notifications
   - See passenger details
   - Manage trip capacity

---

## 💰 Pricing Model

Yoon uses a transparent, step-based pricing model:

- **Base Price**: 5,000 FCFA (up to 100 km)
- **Additional**: +2,500 FCFA per 100 km

**Examples**:

- Dakar → Thiès (70 km): 5,000 FCFA
- Dakar → Saint-Louis (264 km): 10,000 FCFA
- Dakar → Ziguinchor (450 km): 15,000 FCFA

Prices are calculated automatically using real road distances from HERE Maps.

---

## 🔐 Security

- **Firebase Authentication**: Secure user management
- **Expo SecureStore**: Encrypted credential storage
- **Firestore Rules**: Row-level security
- **PIN Protection**: 4-digit PIN with biometric fallback
- **Data Privacy**: Users only see their own data

---

## 📲 Building for Production

### Android APK

```bash
# Install EAS CLI
npm install -g eas-cli

# Login to Expo
eas login

# Configure build
eas build:configure

# Build APK
eas build --platform android --profile preview
```

### iOS Build

```bash
# Build for iOS
eas build --platform ios --profile preview
```

---

## 🧪 Beta Testing

This is a **beta version** for testing purposes. Please report any issues you encounter.

### How to Test

1. Install the APK on your Android device
2. Create an account with email and password
3. Set up your 4-digit PIN
4. Try publishing a trip (as driver) or searching for trips (as passenger)
5. Test booking flow and notifications

### Known Issues

- Push notifications require device setup
- GPS accuracy depends on device and location
- Some routes may not be found (limited HERE Maps coverage)

---

## 📝 Firestore Structure

### Collections

- **users**: User profiles and settings
- **trips**: Published trips from drivers
- **bookings**: Confirmed bookings
- **notifications**: User notifications with read/unread status

See `firestore.rules` and `firestore.indexes.json` for security rules and indexes.

---

## 🤝 Contributing

This is a private beta project. For bug reports or feature requests, please contact the development team.

---

## 📄 License

Proprietary - All Rights Reserved

---

## 📞 Support

For beta testing support, contact: [Your Contact Info]

---

**Made with ❤️ for Senegal** 🇸🇳
