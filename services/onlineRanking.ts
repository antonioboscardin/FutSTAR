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
import { getOrCreateRankingNickname } from './rankingNickname';

const LEADERBOARD_COL = 'leaderboard';
const TOP_N = 50;

let _leaderboardUploadsBlocked = false;
const _cacheClearListeners = new Set<() => void>();

export function setLeaderboardUploadsBlocked(blocked: boolean): void {
  _leaderboardUploadsBlocked = blocked;
}

export function subscribeLeaderboardCacheClear(cb: () => void): () => void {
  _cacheClearListeners.add(cb);
  return () => {
    _cacheClearListeners.delete(cb);
  };
}

export function notifyLeaderboardCacheCleared(): void {
  _cacheClearListeners.forEach((cb) => {
    try {
      cb();
    } catch {}
  });
}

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
 * Upserts the real user's score in Firestore using ONLY the auto-generated ranking nickname.
 * Never writes the real profile name.
 */
export async function uploadMyScore(data: {
  position: string;
  xp: number;
  streak: number;
}): Promise<{ uid: string; nickname: string } | null> {
  if (!db || _leaderboardUploadsBlocked) return null;
  const uid = await getOrSignInAnonymously();
  if (!uid || _leaderboardUploadsBlocked) return null;

  const nickname = await getOrCreateRankingNickname();

  await setDoc(
    doc(db, LEADERBOARD_COL, uid),
    {
      position: data.position,
      xp: data.xp,
      streak: data.streak,
      nickname,
      name: nickname,
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );

  return { uid, nickname };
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
