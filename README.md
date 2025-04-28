# VeloCity - IoT-Based Bicycle Renting App 🚲

A smart IoT-based bicycle renting system built with **React Native (Expo)** and **Firebase**, designed for urban mobility solutions.

---

## 🔄 Project Overview

VeloCity offers users the ability to rent bicycles via a mobile application, scan QR codes to unlock bicycles, track rides, and manage subscriptions. Admins can manage bicycle stations, bicycles, and locks, and track user activities.

The project integrates **ESP32 microcontrollers** at each bicycle lock, listening for database updates and automatically unlocking bicycles when users initiate a ride.

---

## 🔧 Key Features

- User Authentication (Email/Password, Phone OTP, Google Sign-In)
- Explore Bicycle Stations with Real-time Availability
- QR Code Scanning for Unlocking Bicycles
- Ride Time Tracking and History Management
- Subscription Management System
- Admin Panel for Managing Stations, Locks, Bicycles, and Notifications
- Realtime ESP32 Integration for Unlocking Bicycles
- Push Notifications (Plan reminders, promotions)
- Ride Path Recording (with Offline Sync)
- Animated Ride Summary and Ride Statistics

---

## 🔗 Technologies Used

- **Frontend:** React Native (Expo)
- **Navigation:** Expo Router
- **Backend Services:**
  - Firebase Authentication
  - Firestore Database (User profiles, rides, subscriptions)
  - Realtime Database (Stations, locks, bicycle statuses)
- **IoT Hardware:** ESP32 Microcontrollers
- **Location Services:** Expo Location, Google Maps API
- **Payments (Optional):** Stripe Integration (future)
- **Notifications:** Expo Push Notifications

---

## 🏛️ System Architecture

```plaintext
[Mobile App] ➔ [Firebase Backend]
                        ➔ [Firestore for User Data]
                        ➔ [Realtime Database for Station Data]
                        ➔ [ESP32 Devices listen to Realtime Database]
```

---

## 🔹 Screenshots

| App Screen | Description |
|:---|:---|
| Welcome Page | Beautiful cycling scenery animation |
| Login/Signup | Email/Phone/Google Authentication |
| Dashboard | Shows stations and available bicycles |
| QR Scanner | Scan to unlock bicycle |
| Ride Tracker | Live ride tracking and timer |
| Admin Panel | Manage stations, locks, users, and analytics |

*(Add your screenshots here if you want, like by uploading to GitHub or embedding)*

---

## 🔧 How to Run Locally

### Prerequisites
- Node.js installed
- Expo CLI installed globally:

```bash
npm install -g expo-cli
```

- A Firebase project (configured)
- Expo Go App (for testing on Android/iOS)

---

### 1. Clone the Repository

```bash
git clone https://github.com/your-username/velocity-bicycle-renting-app.git
cd velocity-bicycle-renting-app
```

---

### 2. Install Dependencies

```bash
npm install
```

or

```bash
yarn install
```

---

### 3. Setup Environment Variables

Create a `.env` file at the root with your Firebase credentials:

```env
FIREBASE_API_KEY=your_api_key
FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
FIREBASE_PROJECT_ID=your_project_id
FIREBASE_STORAGE_BUCKET=your_project.appspot.com
FIREBASE_MESSAGING_SENDER_ID=your_sender_id
FIREBASE_APP_ID=your_app_id
DATABASE_URL=https://your_project-default-rtdb.region.firebasedatabase.app/
GOOGLE_MAPS_API_KEY=your_google_maps_api_key
GOOGLE_CLIENT_ID=your_google_client_id
```

---

### 4. Start the Project

```bash
npm start
```

This will open the Expo DevTools in your browser. Then:
- Run on your Android device using Expo Go app (scan the QR code)
- Or run on an iOS simulator/Android emulator

---

### 5. Firebase Setup (Important!)

- **Authentication:** Enable Email/Password, Phone, Google Sign-In
- **Firestore Rules:** Secure your Firestore access properly
- **Realtime Database Rules:** Secure bicycle station and lock data
- **Push Notifications:** Setup Expo Push Tokens if needed

---

## 📥 Deployment

If you want to build the APK / AAB:

```bash
npx expo install expo-dev-client
expo run:android
```

Or use [EAS Build](https://docs.expo.dev/build/introduction/):

```bash
eas build -p android --profile production
eas build -p ios --profile production
```

---

## 📈 Future Improvements

- Integrate in-app payment gateway (Stripe)
- Gamify rides (points and achievements)
- Add multi-language support
- Predictive station demand using AI
- Full-fledged Web Admin Portal

---

## 🚀 Contributing

Contributions are welcome! Feel free to fork the repository, make changes, and submit a pull request.

---

## 📦 License

This project is licensed under the MIT License. See `LICENSE` file for more information.

---

# 📢 Contact

**Developer:** Pasindu Ravishan  
**LinkedIn:** www.linkedin.com/in/pasindu-ravishan-74281629b  
**GitHub:** https://github.com/PasinduRavishan  

Feel free to reach out if you have any questions or ideas!

---

# 💸 Project Demo Video (Optional)

*(If you record a small demo video, you can upload to YouTube and link it here.)*

