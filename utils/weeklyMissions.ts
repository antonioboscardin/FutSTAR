// FutStar — Missões da semana (lógica pura, sem React e sem rede)
// Semana de segunda a domingo no fuso local

import { startOfWeek } from 'date-fns';
import { getWeeklyStreak } from './weeklyStreak';

export type MissionId = 'technique' | 'physical' | 'challenge' | 'sleep';

export interface MissionState {
  id: MissionId;
  progress: number;
  target: number;
  done: boolean;
}

export interface WeeklyMissionsInput {
  now: Date;
  workoutHistory: ReadonlyArray<{ date: string }>;
  goal: number;
  sleepCreatedAt: ReadonlyArray<string>;
  physicalDates?: ReadonlyArray<string>;
  challengeDates?: ReadonlyArray<string>;
  isPro?: boolean;
}

export interface WeeklyMissionsResult {
  missions: MissionState[];
  allDone: boolean;
}

function parseValidInCurrentWeek(
  iso: unknown,
  weekStartMs: number,
  nowMs: number,
): Date | null {
  if (typeof iso !== 'string' || !iso) return null;
  const d = new Date(iso);
  const ms = d.getTime();
  if (!Number.isFinite(ms)) return null;
  if (ms < weekStartMs || ms > nowMs) return null;
  return d;
}

/**
 * Converte 'YYYY-MM-DD' como data LOCAL (sem usar new Date('YYYY-MM-DD'), que é UTC).
 */
function parseLocalYmd(dateStr: unknown): Date | null {
  if (typeof dateStr !== 'string') return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const d = new Date(year, month - 1, day, 0, 0, 0, 0);
  if (
    d.getFullYear() !== year ||
    d.getMonth() !== month - 1 ||
    d.getDate() !== day
  ) {
    return null;
  }
  return d;
}

function toLocalDayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * Calcula o progresso das 3 missões fixas da semana.
 * - Pro: technique, physical, sleep
 * - Não-Pro: technique, challenge, sleep
 * Ignora datas inválidas, de outras semanas ou posteriores a `now`.
 */
export function getWeeklyMissions(
  input: WeeklyMissionsInput,
): WeeklyMissionsResult {
  const isPro = Boolean(input?.isPro);

  try {
    const rawNow = input?.now;
    const safeNow =
      rawNow instanceof Date && Number.isFinite(rawNow.getTime())
        ? rawNow
        : new Date();
    const nowMs = safeNow.getTime();
    const weekStart = startOfWeek(safeNow, { weekStartsOn: 1 });
    const weekStartMs = weekStart.getTime();
    const todayStartMs = new Date(
      safeNow.getFullYear(),
      safeNow.getMonth(),
      safeNow.getDate(),
      0,
      0,
      0,
      0,
    ).getTime();

    // 1. Missão técnica: bater a meta da semana (ignorando treinos após `safeNow`)
    const historyList = Array.isArray(input?.workoutHistory)
      ? input.workoutHistory
      : [];
    const validWorkouts = historyList.filter((item) => {
      if (!item || typeof item.date !== 'string' || !item.date) return false;
      const ms = new Date(item.date).getTime();
      return Number.isFinite(ms) && ms <= nowMs;
    });

    const weekly = getWeeklyStreak(validWorkouts, input?.goal ?? 3, safeNow);
    const techniqueTarget = weekly.thisWeekGoal;
    const techniqueProgress = Math.min(weekly.thisWeekDone, techniqueTarget);
    const techniqueDone = weekly.thisWeekComplete;

    // 2. Missão do meio: física (só Pro) ou desafio do dia em 3 dias (grátis)
    let middleMission: MissionState;
    if (isPro) {
      const physicalTarget = 1;
      const physicalList = Array.isArray(input?.physicalDates)
        ? input.physicalDates
        : [];
      let physicalCount = 0;
      for (const dateStr of physicalList) {
        if (parseValidInCurrentWeek(dateStr, weekStartMs, nowMs)) {
          physicalCount++;
        }
      }
      const physicalProgress = Math.min(physicalCount, physicalTarget);
      middleMission = {
        id: 'physical',
        progress: physicalProgress,
        target: physicalTarget,
        done: physicalProgress >= physicalTarget,
      };
    } else {
      const challengeTarget = 3;
      const challengeList = Array.isArray(input?.challengeDates)
        ? input.challengeDates
        : [];
      const challengeDays = new Set<string>();
      for (const ymd of challengeList) {
        const d = parseLocalYmd(ymd);
        if (!d) continue;
        const ms = d.getTime();
        if (ms >= weekStartMs && ms <= todayStartMs) {
          challengeDays.add(toLocalDayKey(d));
        }
      }
      const challengeProgress = Math.min(challengeDays.size, challengeTarget);
      middleMission = {
        id: 'challenge',
        progress: challengeProgress,
        target: challengeTarget,
        done: challengeProgress >= challengeTarget,
      };
    }

    // 3. Missão sono: registros em 3 dias locais diferentes da semana atual
    const sleepTarget = 3;
    const sleepList = Array.isArray(input?.sleepCreatedAt)
      ? input.sleepCreatedAt
      : [];
    const sleepDays = new Set<string>();
    for (const createdIso of sleepList) {
      const d = parseValidInCurrentWeek(createdIso, weekStartMs, nowMs);
      if (d) {
        sleepDays.add(toLocalDayKey(d));
      }
    }
    const sleepProgress = Math.min(sleepDays.size, sleepTarget);
    const sleepDone = sleepProgress >= sleepTarget;

    const missions: MissionState[] = [
      {
        id: 'technique',
        progress: techniqueProgress,
        target: techniqueTarget,
        done: techniqueDone,
      },
      middleMission,
      {
        id: 'sleep',
        progress: sleepProgress,
        target: sleepTarget,
        done: sleepDone,
      },
    ];

    return {
      missions,
      allDone: techniqueDone && middleMission.done && sleepDone,
    };
  } catch {
    return {
      missions: [
        { id: 'technique', progress: 0, target: 3, done: false },
        isPro
          ? { id: 'physical', progress: 0, target: 1, done: false }
          : { id: 'challenge', progress: 0, target: 3, done: false },
        { id: 'sleep', progress: 0, target: 3, done: false },
      ],
      allDone: false,
    };
  }
}
