// FutStar — Serviço de Meta Semanal (Firestore weekly_goals/{uid})

import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';

export const DEFAULT_WEEKLY_GOAL = 3;

export interface WeeklyGoalSetting {
  goal: number;
  isCustom: boolean;
}

const listeners = new Set<(goal: number) => void>();

export function subscribeWeeklyGoal(cb: (goal: number) => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

/**
 * Lê a meta semanal do Firestore e indica se já foi configurada pelo jogador.
 * Sem meta, sem db ou sem rede, devolve goal = 3 (isCustom = false).
 */
export async function fetchWeeklyGoalSetting(
  userId?: string | null,
): Promise<WeeklyGoalSetting> {
  if (!db || !userId) {
    return { goal: DEFAULT_WEEKLY_GOAL, isCustom: false };
  }
  try {
    const snap = await getDoc(doc(db, 'weekly_goals', userId));
    if (snap.exists()) {
      const val = snap.data().daysPerWeek;
      if (typeof val === 'number' && Number.isFinite(val) && val >= 1) {
        return { goal: Math.floor(val), isCustom: true };
      }
    }
  } catch {}
  return { goal: DEFAULT_WEEKLY_GOAL, isCustom: false };
}

/**
 * Retorna a meta semanal de treinos do usuário.
 * Sem meta definida, sem db ou sem rede, retorna 3.
 */
export async function getWeeklyGoal(userId?: string | null): Promise<number> {
  const { goal } = await fetchWeeklyGoalSetting(userId);
  return goal;
}

/**
 * Salva a meta semanal (dias por semana) em weekly_goals/{uid}.
 */
export async function setWeeklyGoal(userId: string, daysPerWeek: number): Promise<boolean> {
  if (!db || !userId) return false;
  try {
    await setDoc(
      doc(db, 'weekly_goals', userId),
      {
        daysPerWeek,
        setAt: serverTimestamp(),
      },
      { merge: true },
    );
    listeners.forEach((cb) => {
      try {
        cb(daysPerWeek);
      } catch {}
    });
    return true;
  } catch {
    return false;
  }
}
