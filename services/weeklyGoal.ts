// FutStar — Serviço de Meta Semanal (Firestore weekly_goals/{uid} + cache AsyncStorage)

import AsyncStorage from '@react-native-async-storage/async-storage';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';
import { createSharedAsync } from '../utils/sharedAsync';

export const DEFAULT_WEEKLY_GOAL = 3;
export const WEEKLY_GOAL_CACHE_KEY = 'futstar_weekly_goal_v1';
const FIRESTORE_TIMEOUT_MS = 1500;
const sharedGoalFetch = createSharedAsync<WeeklyGoalSetting>();

export interface WeeklyGoalSetting {
  goal: number;
  isCustom: boolean;
}

interface CachedWeeklyGoal {
  uid: string;
  goal: number;
}

const listeners = new Set<(goal: number) => void>();

export function subscribeWeeklyGoal(cb: (goal: number) => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function notifyGoalListeners(goal: number): void {
  listeners.forEach((cb) => {
    try {
      cb(goal);
    } catch {}
  });
}

async function readCachedGoalSetting(userId?: string | null): Promise<WeeklyGoalSetting> {
  try {
    const raw = await AsyncStorage.getItem(WEEKLY_GOAL_CACHE_KEY);
    if (!raw) return { goal: DEFAULT_WEEKLY_GOAL, isCustom: false };
    const parsed = JSON.parse(raw) as Partial<CachedWeeklyGoal>;
    const uidMatches = userId
      ? parsed?.uid === userId || parsed?.uid === '_local'
      : Boolean(parsed?.uid);
    if (
      parsed &&
      uidMatches &&
      typeof parsed.goal === 'number' &&
      Number.isFinite(parsed.goal) &&
      parsed.goal >= 1
    ) {
      return { goal: Math.floor(parsed.goal), isCustom: true };
    }
  } catch {}
  return { goal: DEFAULT_WEEKLY_GOAL, isCustom: false };
}

async function writeCachedGoal(uid: string, goal: number): Promise<void> {
  try {
    const payload: CachedWeeklyGoal = { uid, goal: Math.floor(goal) };
    await AsyncStorage.setItem(WEEKLY_GOAL_CACHE_KEY, JSON.stringify(payload));
  } catch {}
}

export async function getWeeklyGoalSettingFast(
  userId?: string | null,
): Promise<WeeklyGoalSetting> {
  return readCachedGoalSetting(userId);
}

/**
 * Lê apenas o AsyncStorage e devolve a meta guardada do mesmo uid, ou DEFAULT_WEEKLY_GOAL.
 * Nunca toca no Firestore — ideal para concluir treino sem aguardar rede.
 */
export async function getWeeklyGoalFast(userId?: string | null): Promise<number> {
  const { goal } = await readCachedGoalSetting(userId);
  return goal;
}

/**
 * Lê a meta semanal do Firestore com timeout máximo de 1500 ms.
 * Em timeout ou erro devolve a meta guardada no cache (ou 3).
 * Quando o Firestore responder, mesmo após o timeout, atualiza o cache local.
 */
export async function fetchWeeklyGoalSetting(
  userId?: string | null,
): Promise<WeeklyGoalSetting> {
  if (!db || !userId) {
    return readCachedGoalSetting(userId);
  }

  return sharedGoalFetch.run(userId, async () => {
    const cached = await readCachedGoalSetting(userId);
    let settled = false;
    let timerId: ReturnType<typeof setTimeout> | null = null;

    const remotePromise: Promise<WeeklyGoalSetting> = getDoc(doc(db!, 'weekly_goals', userId))
      .then(async (snap) => {
        if (snap.exists()) {
          const val = snap.data().daysPerWeek;
          if (typeof val === 'number' && Number.isFinite(val) && val >= 1) {
            const normalized = Math.floor(val);
            await writeCachedGoal(userId, normalized);
            if (settled && normalized !== cached.goal) {
              notifyGoalListeners(normalized);
            }
            return { goal: normalized, isCustom: true };
          }
        }
        return cached;
      })
      .catch(() => cached);

    const timeoutPromise = new Promise<WeeklyGoalSetting>((resolve) => {
      timerId = setTimeout(() => {
        settled = true;
        resolve(cached);
      }, FIRESTORE_TIMEOUT_MS);
    });

    try {
      const result = await Promise.race([remotePromise, timeoutPromise]);
      settled = true;
      return result;
    } finally {
      if (timerId !== null) {
        clearTimeout(timerId);
      }
    }
  });
}

/**
 * Retorna a meta semanal de treinos do usuário (Firestore com timeout 1500ms, fallback cache/3).
 */
export async function getWeeklyGoal(userId?: string | null): Promise<number> {
  const { goal } = await fetchWeeklyGoalSetting(userId);
  return goal;
}

/**
 * Salva a meta semanal primeiro no cache local e avisa os ouvintes na hora;
 * a sincronização em weekly_goals/{uid} vai em segundo plano, sem travar a interface.
 */
export async function setWeeklyGoal(
  userId: string | null | undefined,
  daysPerWeek: number,
): Promise<boolean> {
  const normalized = Math.floor(daysPerWeek);
  if (!Number.isFinite(normalized) || normalized < 1 || normalized > 7) {
    return false;
  }

  const cacheUid = userId || '_local';
  await writeCachedGoal(cacheUid, normalized);
  if (userId) {
    sharedGoalFetch.invalidate(userId);
  }
  notifyGoalListeners(normalized);

  if (db && userId) {
    setDoc(
      doc(db, 'weekly_goals', userId),
      {
        daysPerWeek: normalized,
        setAt: serverTimestamp(),
      },
      { merge: true },
    ).catch((err) => {
      console.warn('[WeeklyGoal] background sync failed:', err);
    });
  }

  return true;
}
