# 🧪 Beta Testing Guide - Yoon v1.0.0

## 📥 Installing the APK

### For Beta Testers

1. **Download the APK** from the link provided
2. **Enable Unknown Sources** on your Android device:
   - Go to Settings → Security
   - Enable "Install unknown apps" or "Unknown sources"
   - Allow your browser/file manager to install apps
3. **Install the APK**:
   - Open the downloaded file
   - Tap "Install"
   - Wait for installation to complete
4. **Open Yoon** from your app drawer

---

## 🚀 Getting Started

### First Time Setup

1. **Launch the app**
2. **Create Account**:
   - Tap "S'inscrire" (Sign Up)
   - Enter your name, email, phone, and password
   - Tap "S'inscrire"
3. **Set Up PIN**:
   - Enter a 4-digit PIN
   - Confirm your PIN
   - (Optional) Enable biometric authentication
4. **You're ready!** The app will take you to the Search tab

---

## 🧪 What to Test

### Critical Features to Test

#### ✅ Authentication

- [ ] Sign up with email and password
- [ ] Set up 4-digit PIN
- [ ] Log out and log back in with PIN
- [ ] Try biometric authentication (if available)
- [ ] Test wrong PIN (should fail)

#### ✅ Search for Trips (As Passenger)

1. [ ] Open "Rechercher" (Search) tab
2. [ ] Enter departure city (e.g., "Dakar")
   - [ ] Test autocomplete suggestions
   - [ ] Try selecting from dropdown
3. [ ] Enter destination city (e.g., "Saint-Louis")
   - [ ] Verify different from departure
4. [ ] Tap "Rechercher un trajet"
5. [ ] See list of available trips (if any exist)
6. [ ] Check that prices are displayed correctly
7. [ ] Tap on a trip to see details

#### ✅ Publish a Trip (As Driver)

1. [ ] Open "Publier" (Publish) tab
2. [ ] Select departure location:
   - [ ] Try "Ma position actuelle" (GPS) if on physical device
   - [ ] Or select from autocomplete
3. [ ] Select destination location
4. [ ] Verify automatic price calculation appears
   - [ ] Price should show with distance (e.g., "10,000 FCFA - Basé sur 264 km")
   - [ ] "AUTO" badge should be visible
5. [ ] Select date (default: tomorrow)
6. [ ] Enter time
7. [ ] Enter number of available seats (1-8)
8. [ ] Tap "Publier le trajet"
9. [ ] Verify success message
10. [ ] Check trip appears in "Mes Trajets" tab

#### ✅ Book a Trip (As Passenger)

1. [ ] Search for a trip (see above)
2. [ ] Tap on a trip card
3. [ ] View trip details (driver info, route, price)
4. [ ] Select number of seats (1 to available)
5. [ ] (Optional) Add message to driver
6. [ ] Tap "Réserver"
7. [ ] Verify booking confirmation
8. [ ] Check booking appears in "Mes Réservations" (if tab exists)

#### ✅ Manage Trips (As Driver)

1. [ ] Open "Mes Trajets" tab
2. [ ] See notification badge if new bookings (red number)
3. [ ] Tap on a trip
4. [ ] View booking requests
5. [ ] Accept or reject bookings
6. [ ] Verify notifications are sent to passengers

#### ✅ Notifications

1. [ ] Receive booking notification (as driver)
2. [ ] See badge count on "Mes Trajets" tab
3. [ ] Tap notification to open app
4. [ ] Verify notification opens correct screen

#### ✅ Profile

1. [ ] Open "Profil" tab
2. [ ] View your profile information
3. [ ] Try editing name/phone
4. [ ] Test theme switcher (light/dark)
5. [ ] Log out

---

## 🐛 What to Report

### When You Find a Bug

**Please report**:

1. **What happened** (the bug/issue)
2. **What you expected** to happen
3. **Steps to reproduce**:
   - Step 1: I opened...
   - Step 2: I tapped...
   - Step 3: Then I saw...
4. **Screenshots** (if possible)
5. **Device info**:
   - Phone model
   - Android version
   - When it happened (date/time)

### Examples of Good Bug Reports

**Example 1**:

```
Bug: App crashes when publishing trip
Expected: Trip should be published successfully
Steps:
1. Open Publier tab
2. Select Dakar as departure
3. Select Thiès as destination
4. Tap "Publier le trajet"
5. App crashes

Device: Samsung Galaxy S21, Android 13
Time: Dec 28, 2:30 PM
```

**Example 2**:

```
Bug: Price doesn't update after changing destination
Expected: Price should recalculate automatically
Steps:
1. Select Dakar as departure
2. Select Saint-Louis as destination
3. Price shows 10,000 FCFA (correct)
4. Change destination to Thiès
5. Price still shows 10,000 FCFA (wrong, should be 5,000)

Device: Xiaomi Redmi Note 10, Android 12
Time: Dec 28, 3:15 PM
```

---

## 💡 Tips for Testing

### Best Practices

1. **Test in real scenarios**:
   - Use actual city names in Senegal
   - Use realistic dates and times
   - Try booking with different seat counts

2. **Test edge cases**:
   - Very long trip (Dakar → Ziguinchor)
   - Very short trip (Dakar → Thiès)
   - Same day vs future dates
   - Full capacity trips

3. **Test error conditions**:
   - No internet connection
   - GPS disabled
   - Invalid inputs
   - Wrong PIN

4. **Test different user roles**:
   - Create one account as "driver"
   - Create another as "passenger"
   - Test the interaction between them

---

## 🔍 Known Limitations

### Current Beta Version

1. **GPS Accuracy**:
   - GPS location may not work on emulators
   - Requires physical device with location enabled
   - May be slow on first use (needs location permission)

2. **HERE Maps Coverage**:
   - Some small towns may not appear in autocomplete
   - Route matching uses 15km tolerance
   - Prices based on real road distances

3. **Notifications**:
   - Push notifications require setup
   - May be delayed on some devices
   - Badge count updates in real-time when app is open

4. **Internet Required**:
   - App requires internet connection for most features
   - Offline mode not available in beta

---

## 🎯 Testing Scenarios

### Scenario 1: Driver publishes, Passenger books

**As Driver (User A)**:

1. Create account and set up PIN
2. Publish trip: Dakar → Saint-Louis, tomorrow 8:00, 4 seats, 10,000 FCFA
3. Wait for booking notification

**As Passenger (User B)**:

1. Create account and set up PIN
2. Search for trip: Dakar → Saint-Louis
3. Book 2 seats
4. Add message: "Je voyage avec un grand bagage"
5. Confirm booking

**Expected Results**:

- Driver receives notification: "🎉 Nouvelle réservation !"
- Badge appears on driver's "Mes Trajets" tab
- Driver sees booking request with passenger message
- Passenger sees confirmation in bookings

### Scenario 2: Automatic Price Calculation

**Test Different Distances**:

1. Dakar → Thiès (70 km): Should be 5,000 FCFA
2. Dakar → Kaolack (200 km): Should be 7,500 FCFA
3. Dakar → Saint-Louis (264 km): Should be 10,000 FCFA
4. Dakar → Ziguinchor (450 km): Should be 15,000 FCFA

**Verify**:

- Price updates automatically when destination changes
- Distance is displayed (e.g., "Basé sur 264 km")
- "AUTO" badge is visible
- Price matches the formula: 5,000 + (distance > 100 ? ⌈(distance - 100) / 100⌉ × 2,500 : 0)

### Scenario 3: Route Matching

**Publish**: Dakar → Saint-Louis (direct route)

**Search Tests**:

1. Dakar → Saint-Louis: Should find trip ✅
2. Dakar → Louga: Should find trip ✅ (Louga is on the way, within 15km)
3. Thiès → Saint-Louis: Should find trip ✅ (Thiès is on the way)
4. Dakar → Ziguinchor: Should NOT find trip ❌ (different route)

---

## 📊 Feedback Form

### Quick Feedback

**Rate your experience** (1-5 stars):

- [ ] ⭐ Overall app experience
- [ ] ⭐ Ease of use
- [ ] ⭐ Design and UI
- [ ] ⭐ Speed and performance
- [ ] ⭐ Feature completeness

**Would you use this app?**

- [ ] Yes, definitely
- [ ] Maybe, with improvements
- [ ] No, not interested

**What did you like most?**
(Write here)

**What needs improvement?**
(Write here)

**Any other comments?**
(Write here)

---

## 📞 Contact & Support

### Beta Testing Support

- **Email**: [Your Email]
- **WhatsApp**: [Your Number]
- **Response Time**: Within 24 hours

### Beta Testing Period

- **Start Date**: [Date you distribute APK]
- **End Date**: [Date]
- **Expected Updates**: Weekly (based on feedback)

---

## 🔄 Update Process

### When a New Version is Released

1. You'll receive a notification
2. Download the new APK
3. Install over the existing version
4. Your data will be preserved (if using same account)

**Note**: Firebase data persists across app updates, so your account, trips, and bookings are safe.

---

## ⚠️ Important Notes

### Beta Testing Agreement

By testing this app, you agree to:

- Provide honest feedback
- Report bugs and issues
- Not share the APK publicly
- Understand this is a beta version (may have bugs)
- Keep testing data confidential

### Data Privacy

- All data is stored securely in Firebase
- Your personal information is private
- We follow GDPR guidelines
- You can request data deletion at any time

---

## 🎉 Thank You!

Thank you for being a beta tester for Yoon! Your feedback is invaluable in making this app better for everyone in Senegal.

**Happy testing!** 🚗🇸🇳

---

**Yoon Team**
_Making carpooling simple, safe, and sustainable in Senegal_
