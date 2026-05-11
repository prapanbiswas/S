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

// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyCuFEa8Z-FACVQOu8pKN4b37W_cVZ-hZx0",
  authDomain: "shokher-srity.firebaseapp.com",
  databaseURL: "https://shokher-srity-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "shokher-srity",
  storageBucket: "shokher-srity.firebasestorage.app",
  messagingSenderId: "207020465987",
  appId: "1:207020465987:web:80456d9cae781fa4e7d9f6",
  measurementId: "G-D6MX56R4LN"
};

(function initFirebase() {
  if (typeof firebase === "undefined") {
    console.error("[ShokherSrity] Firebase SDK not loaded. Ensure CDN scripts are included before firebase-config.js.");
    return;
  }
  if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
  }
  window.db   = firebase.database();
  window.auth = firebase.auth();
})();
