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

import { initializeApp, getApps } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth, signInAnonymously } from 'firebase/auth';

const projectId = process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ?? '';

const firebaseConfig = {
  apiKey:            process.env.EXPO_PUBLIC_FIREBASE_API_KEY ?? '',
  authDomain:        `${projectId}.firebaseapp.com`,
  projectId,
  storageBucket:     `${projectId}.appspot.com`,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? '',
  appId:             process.env.EXPO_PUBLIC_FIREBASE_APP_ID ?? '',
};

// Guard against double-init on hot reload
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

export const db   = getFirestore(app);
export const auth = getAuth(app);

/**
 * Signs in anonymously (noop if already signed in).
 * Returns the UID, or null on error / missing config.
 */
export async function getOrSignInAnonymously(): Promise<string | null> {
  if (!projectId) return null;           // Firebase not configured yet
  const current = auth.currentUser;
  if (current) return current.uid;
  try {
    const cred = await signInAnonymously(auth);
    return cred.user.uid;
  } catch {
    return null;
  }
}
