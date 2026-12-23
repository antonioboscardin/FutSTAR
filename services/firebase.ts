// services/firebase.ts
// Firebase initialization for FutStar
//
// ─── SETUP (do once in Firebase Console) ──────────────────────────
//  1. console.firebase.google.com → Create project → Add web app
//  2. Firestore Database → Create → Start in production mode
//     Apply these security rules:
//       rules_version = '2';
//       service cloud.firestore {
//         match /databases/{database}/documents {
//           match /leaderboard/{uid} {
//             allow read: if true;
//             allow create, update: if request.auth != null && request.auth.uid == uid;
//             allow delete: if false;
//           }
//         }
//       }
//  3. Authentication → Sign-in method → Anonymous → Enable
//  4. Copy the web app config values into .env:
//       EXPO_PUBLIC_FIREBASE_API_KEY=AIza...
//       EXPO_PUBLIC_FIREBASE_PROJECT_ID=futstar-xxxxx
//       EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=12345...
//       EXPO_PUBLIC_FIREBASE_APP_ID=1:12345:web:abcde...
// ──────────────────────────────────────────────────────────────────

import AsyncStorage from '@react-native-async-storage/async-storage';
import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { getFirestore, type Firestore } from 'firebase/firestore';
import * as firebaseAuth from 'firebase/auth';
import { getAuth, initializeAuth, signInAnonymously, type Auth } from 'firebase/auth';

const { getReactNativePersistence } = firebaseAuth as unknown as {
  getReactNativePersistence: (s: typeof AsyncStorage) => firebaseAuth.Persistence;
};

const apiKey = process.env.EXPO_PUBLIC_FIREBASE_API_KEY ?? '';
const projectId = process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ?? '';
const hasValidConfig = Boolean(apiKey && projectId);

const firebaseConfig = {
  apiKey,
  authDomain:        `${projectId}.firebaseapp.com`,
  projectId,
  storageBucket:     `${projectId}.appspot.com`,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? '',
  appId:             process.env.EXPO_PUBLIC_FIREBASE_APP_ID ?? '',
};

let app: FirebaseApp | null = null;
let db: Firestore | null = null;
let auth: Auth | null = null;

// Guard against missing/invalid env vars in builds without .env and hot reload
if (hasValidConfig) {
  try {
    app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
    db = getFirestore(app);
    try {
      auth = initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
    } catch {
      auth = getAuth(app);
    }
  } catch (err) {
    console.warn('[FutStar] Firebase init failed:', err);
  }
} else {
  console.warn('[FutStar] Firebase config missing — running in offline mode');
}

export { db, auth };

/**
 * Signs in anonymously (noop if already signed in).
 * Returns the UID, or null on error / missing config.
 */
export async function getOrSignInAnonymously(): Promise<string | null> {
  if (!hasValidConfig || !auth) return null; // Firebase not configured yet
  const current = auth.currentUser;
  if (current) return current.uid;
  try {
    const cred = await signInAnonymously(auth);
    return cred.user.uid;
  } catch {
    return null;
  }
}
