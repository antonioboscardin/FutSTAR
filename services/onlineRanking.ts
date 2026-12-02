// services/onlineRanking.ts
// Firestore-backed leaderboard for FutStar
//
// Collection: 'leaderboard'
// Document ID: Firebase Anonymous Auth UID
// Fields: nickname, position, xp, streak, updatedAt

import {
  doc, setDoc, getDocs,
  collection, query, orderBy, limit,
  serverTimestamp,
} from 'firebase/firestore';
import { db, getOrSignInAnonymously } from './firebase';

const LEADERBOARD_COL = 'leaderboard';
const TOP_N = 50;

export interface OnlinePlayer {
  id: string;
  nickname: string;
  position: string;
  xp: number;
  streak: number;
}

/**
 * Upserts the real user's score in Firestore.
 * Call this whenever XP or streak changes (at minimum on screen mount).
 */
export async function uploadMyScore(data: {
  nickname: string;
  position: string;
  xp: number;
  streak: number;
}): Promise<string | null> {
  if (!db) return null;
  const uid = await getOrSignInAnonymously();
  if (!uid) return null;

  await setDoc(
    doc(db, LEADERBOARD_COL, uid),
    { ...data, updatedAt: serverTimestamp() },
    { merge: true },
  );
  return uid;
}

/**
 * Fetches the top-N players ordered by XP descending.
 * Returns [] on any network or config error (safe for offline use).
 */
export async function fetchLeaderboard(): Promise<OnlinePlayer[]> {
  if (!db) return [];
  try {
    const q = query(
      collection(db, LEADERBOARD_COL),
      orderBy('xp', 'desc'),
      limit(TOP_N),
    );
    const snap = await getDocs(q);
    const players = snap.docs.map(d => ({
      id: d.id,
      ...(d.data() as Omit<OnlinePlayer, 'id'>),
    }));
    return players;
  } catch (err) {
    console.warn('[FutStar] fetchLeaderboard error:', err);
    return [];
  }
}

export { getOrSignInAnonymously };
