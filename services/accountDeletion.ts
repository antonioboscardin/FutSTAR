// FutStar — Exclusão segura de conta e dados (nuvem primeiro, depois aparelho)
// Se qualquer etapa remota falhar ou expirar, NÃO apaga os dados locais.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { deleteUser } from 'firebase/auth';
import { deleteDoc, doc } from 'firebase/firestore';
import { auth, db } from './firebase';
import { cancelAllNotifications } from './notifications';
import {
  notifyLeaderboardCacheCleared,
  setLeaderboardUploadsBlocked,
} from './onlineRanking';
import { toLocalDateString } from '../utils/sleepDates';

const STEP_TIMEOUT_MS = 10_000;
const CHALLENGE_DELETE_CHUNK_SIZE = 20;

export type DeleteAccountResult =
  | { ok: true }
  | { ok: false; reason: 'no_firebase' | 'timeout' | 'requires_recent_login' | 'error' };

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`timeout:${label}`));
    }, ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

/**
 * Gera todas as datas locais YYYY-MM-DD desde `startDateIso` até `endDate` (inclusive),
 * usando exatamente o mesmo formato de data do DailyChallengeCard.
 */
export function buildDeletionDateList(
  startDateIso?: string | null,
  endDate: Date = new Date(),
): string[] {
  const safeEnd =
    endDate instanceof Date && Number.isFinite(endDate.getTime())
      ? new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate())
      : new Date();
  safeEnd.setHours(0, 0, 0, 0);

  let start = new Date(safeEnd.getTime());
  if (typeof startDateIso === 'string' && startDateIso.length > 0) {
    const parsed = new Date(startDateIso);
    if (Number.isFinite(parsed.getTime())) {
      const localStart = new Date(
        parsed.getFullYear(),
        parsed.getMonth(),
        parsed.getDate(),
      );
      if (localStart.getTime() <= safeEnd.getTime()) {
        start = localStart;
      }
    }
  }

  const dates: string[] = [];
  const cursor = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  while (cursor.getTime() <= safeEnd.getTime()) {
    dates.push(toLocalDateString(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }
  return dates;
}

/**
 * Apaga conta e dados na ordem obrigatória:
 * 1. leaderboard/{uid} e weekly_goals/{uid}
 * 2. challenge_completions/{uid}_{data} desde profile.createdAt até hoje
 * 3. Usuário anônimo (deleteUser)
 * 4. Só então cancela notificações e limpa os dados locais
 */
export async function deleteAccountAndData(options: {
  createdAt?: string | null;
  onAfterCloudDeleted: () => Promise<void>;
}): Promise<DeleteAccountResult> {
  const user = auth?.currentUser ?? null;
  if (!db || !auth || !user) {
    return { ok: false, reason: 'no_firebase' };
  }

  const firestore = db;
  const uid = user.uid;

  // Bloqueia qualquer upload concorrente ou posterior ao ranking
  setLeaderboardUploadsBlocked(true);

  try {
    // 1. Apagar leaderboard/{uid} e weekly_goals/{uid}
    await withTimeout(
      Promise.all([
        deleteDoc(doc(firestore, 'leaderboard', uid)),
        deleteDoc(doc(firestore, 'weekly_goals', uid)),
      ]),
      STEP_TIMEOUT_MS,
      'leaderboard_and_goal',
    );

    // 2. Apagar challenge_completions/{uid}_{data} de createdAt até hoje
    const dates = buildDeletionDateList(options.createdAt, new Date());
    for (let i = 0; i < dates.length; i += CHALLENGE_DELETE_CHUNK_SIZE) {
      const chunk = dates.slice(i, i + CHALLENGE_DELETE_CHUNK_SIZE);
      await withTimeout(
        Promise.all(
          chunk.map((dateStr) =>
            deleteDoc(doc(firestore, 'challenge_completions', `${uid}_${dateStr}`)),
          ),
        ),
        STEP_TIMEOUT_MS,
        'challenge_completions',
      );
    }

    // 3. Apagar usuário anônimo no Firebase Auth
    await withTimeout(deleteUser(user), STEP_TIMEOUT_MS, 'delete_user');

    // 4. Só então cancelar notificações, limpar cache do ranking e apagar dados do aparelho
    await cancelAllNotifications();
    notifyLeaderboardCacheCleared();
    await AsyncStorage.clear();
    await options.onAfterCloudDeleted();

    // Mantém uploads bloqueados até que um novo cadastro seja criado
    return { ok: true };
  } catch (err: any) {
    setLeaderboardUploadsBlocked(false);

    if (err?.code === 'auth/requires-recent-login') {
      return { ok: false, reason: 'requires_recent_login' };
    }
    if (typeof err?.message === 'string' && err.message.startsWith('timeout:')) {
      return { ok: false, reason: 'timeout' };
    }
    return { ok: false, reason: 'error' };
  }
}
