/**
 * ShokherSrity — Firebase Configuration
 * Single source of truth for Firebase initialization.
 * Exposes window.db (Realtime Database) and window.auth (Firebase Auth).
 *
 * SETUP INSTRUCTIONS:
 * 1. Go to https://console.firebase.google.com and create a project.
 * 2. Enable Realtime Database and Authentication (Email/Password provider).
 * 3. Replace every placeholder value below with your actual Firebase config.
 * 4. Import the firebase-db-seed.json into your Realtime Database.
 * 5. Replace TARGET_ADMIN_UID in firebase-security-rules.json with the
 *    UID of your admin user from Firebase Authentication.
 */

const FIREBASE_CONFIG = {
  apiKey:            "YOUR_API_KEY",
  authDomain:        "YOUR_PROJECT_ID.firebaseapp.com",
  databaseURL:       "https://YOUR_PROJECT_ID-default-rtdb.firebaseio.com",
  projectId:         "YOUR_PROJECT_ID",
  storageBucket:     "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId:             "YOUR_APP_ID"
};

(function initFirebase() {
  if (typeof firebase === "undefined") {
    console.error("[ShokherSrity] Firebase SDK not loaded. Ensure CDN scripts are included before firebase-config.js.");
    return;
  }
  if (!firebase.apps.length) {
    firebase.initializeApp(FIREBASE_CONFIG);
  }
  window.db   = firebase.database();
  window.auth = firebase.auth();
})();
