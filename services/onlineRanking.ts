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
const USERS_COL = 'users';
const TOP_N = 50;

export interface OnlinePlayer {
  id: string;
  nickname: string;
  name?: string;
  position: string;
  xp: number;
  streak: number;
}

/**
 * Formats a safe UID-based player fallback name (e.g. "Jogador #A3F2").
 */
export function formatFallbackPlayerName(uid?: string | null): string {
  const clean = typeof uid === 'string' ? uid.replace(/[^a-zA-Z0-9]/g, '') : '';
  const suffix = (clean || '0000').slice(0, 4).toUpperCase().padEnd(4, '0');
  return `Jogador #${suffix}`;
}

/**
 * Normalizes player names from Firestore/profile, replacing missing values
 * or legacy placeholder "Boa" with a UID-based fallback.
 */
export function resolvePlayerDisplayName(rawName: unknown, uid?: string | null): string {
  const trimmed = typeof rawName === 'string' ? rawName.trim() : '';
  if (!trimmed || trimmed.toLowerCase() === 'boa') {
    return formatFallbackPlayerName(uid);
  }
  return trimmed;
}

/**
 * Best-effort sync of user profile fields to Firestore users/{uid}.
 */
export async function syncUserProfileToFirestore(profile: {
  name?: string | null;
  age?: number;
  position?: string;
  createdAt?: string;
  userType?: 'player' | 'parent';
}): Promise<void> {
  if (!db) return;
  const uid = await getOrSignInAnonymously();
  if (!uid) return;

  const displayName = resolvePlayerDisplayName(profile.name, uid);
  try {
    await setDoc(
      doc(db, USERS_COL, uid),
      {
        name: displayName,
        ...(profile.age !== undefined ? { age: profile.age } : {}),
        ...(profile.position ? { position: profile.position } : {}),
        ...(profile.createdAt ? { createdAt: profile.createdAt } : {}),
        ...(profile.userType ? { userType: profile.userType } : {}),
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
  } catch {
    // Ignore permission/offline errors; leaderboard collection remains primary
  }
}

/**
 * Upserts the real user's score in Firestore.
 * Call this whenever XP, streak, or profile name/position changes.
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

  const displayName = resolvePlayerDisplayName(data.nickname, uid);

  await setDoc(
    doc(db, LEADERBOARD_COL, uid),
    {
      ...data,
      nickname: displayName,
      name: displayName,
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );

  try {
    await setDoc(
      doc(db, USERS_COL, uid),
      { name: displayName, position: data.position, updatedAt: serverTimestamp() },
      { merge: true },
    );
  } catch {
    // Optional mirror write
  }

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
    const players = snap.docs.map(d => {
      const raw = d.data() as Partial<OnlinePlayer> & { name?: string };
      const displayName = resolvePlayerDisplayName(raw.nickname ?? raw.name, d.id);
      return {
        id: d.id,
        nickname: displayName,
        name: displayName,
        position: raw.position ?? '',
        xp: typeof raw.xp === 'number' ? raw.xp : 0,
        streak: typeof raw.streak === 'number' ? raw.streak : 0,
      };
    });
    return players;
  } catch (err) {
    console.warn('[FutStar] fetchLeaderboard error:', err);
    return [];
  }
}

export { getOrSignInAnonymously };
