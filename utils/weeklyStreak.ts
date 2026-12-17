// FutStar — Cálculo puro da sequência semanal de treinos
// Semana de segunda a domingo (weekStartsOn: 1), fuso local

import { startOfWeek, differenceInCalendarWeeks } from 'date-fns';

export interface WeeklyStreakResult {
  current: number;
  best: number;
  thisWeekDone: number;
  thisWeekGoal: number;
  thisWeekComplete: boolean;
}

/**
 * Calcula a sequência de semanas cumpridas a partir de workoutHistory.
 * - Semana cumprida: total de treinos na semana (segunda a domingo) >= goal.
 * - Semana em andamento (atual): soma se já atingiu a meta; caso contrário não quebra.
 * - Apenas uma semana fechada abaixo da meta interrompe a sequência.
 */
export function getWeeklyStreak(
  workoutHistory: ReadonlyArray<{ date: string }>,
  goal: number,
  now: Date = new Date(),
): WeeklyStreakResult {
  const safeNow = isNaN(now.getTime()) ? new Date() : now;
  const thisWeekGoal = Number.isFinite(goal) && goal >= 1 ? Math.floor(goal) : 3;
  const currentWeekStart = startOfWeek(safeNow, { weekStartsOn: 1 });

  const countsByWeekOffset = new Map<number, number>();

  for (const item of workoutHistory) {
    if (!item || typeof item.date !== 'string' || !item.date) continue;
    const d = new Date(item.date);
    if (isNaN(d.getTime())) continue;

    const itemWeekStart = startOfWeek(d, { weekStartsOn: 1 });
    const diff = differenceInCalendarWeeks(currentWeekStart, itemWeekStart, {
      weekStartsOn: 1,
    });
    if (diff < 0) continue; // Ignora datas futuras fora da semana atual

    countsByWeekOffset.set(diff, (countsByWeekOffset.get(diff) ?? 0) + 1);
  }

  const thisWeekDone = countsByWeekOffset.get(0) ?? 0;
  const thisWeekComplete = thisWeekDone >= thisWeekGoal;

  // Sequência de semanas fechadas imediatamente anteriores (offset 1, 2, 3...)
  let closedStreak = 0;
  let offset = 1;
  while ((countsByWeekOffset.get(offset) ?? 0) >= thisWeekGoal) {
    closedStreak++;
    offset++;
  }

  const current = thisWeekComplete ? closedStreak + 1 : closedStreak;

  // Melhor sequência histórica (semanas fechadas + semana atual se cumprida)
  let maxOffset = 0;
  for (const key of countsByWeekOffset.keys()) {
    if (key > maxOffset) maxOffset = key;
  }

  let best = current;
  let running = 0;
  for (let d = maxOffset; d >= 1; d--) {
    if ((countsByWeekOffset.get(d) ?? 0) >= thisWeekGoal) {
      running++;
      if (running > best) best = running;
    } else {
      running = 0;
    }
  }
  if (thisWeekComplete) {
    running++;
    if (running > best) best = running;
  }

  return {
    current,
    best,
    thisWeekDone,
    thisWeekGoal,
    thisWeekComplete,
  };
}
