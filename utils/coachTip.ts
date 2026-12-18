// FutStar — Lógica pura do Técnico Virtual (execução 100% local, sem rede)

import { differenceInCalendarDays } from 'date-fns';
import { getWeeklyStreak } from './weeklyStreak';

export type CoachTipKey =
  | 'done_today'
  | 'rest_day'
  | 'welcome_back'
  | 'light_day'
  | 'goal_done'
  | 'goal_near'
  | 'ready';

export interface CoachTipInput {
  now: Date;
  workoutHistory: ReadonlyArray<{ date: string }>;
  goal: number;
  lastSleepMinutes: number | null;
}

/**
 * Seleciona a dica do Técnico Virtual pela ordem fixa de prioridade.
 * Usa datas de calendário no fuso local e ignora datas inválidas.
 */
export function getCoachTip(input: CoachTipInput): { key: CoachTipKey } {
  const safeNow = isNaN(input.now.getTime()) ? new Date() : input.now;

  let trainedToday = false;
  let minPastDiffDays: number | null = null;
  const pastDiffSet = new Set<number>();

  for (const item of input.workoutHistory) {
    if (!item || typeof item.date !== 'string' || !item.date) continue;
    const d = new Date(item.date);
    if (isNaN(d.getTime())) continue;

    const diffDays = differenceInCalendarDays(safeNow, d);
    if (diffDays < 0) continue; // Ignora datas futuras

    if (diffDays === 0) {
      trainedToday = true;
    } else {
      pastDiffSet.add(diffDays);
      if (minPastDiffDays === null || diffDays < minPastDiffDays) {
        minPastDiffDays = diffDays;
      }
    }
  }

  // 1. Treinou hoje
  if (trainedToday) {
    return { key: 'done_today' };
  }

  // 2. Não treinou hoje, mas treinou em cada um dos 3 dias anteriores
  if (pastDiffSet.has(1) && pastDiffSet.has(2) && pastDiffSet.has(3)) {
    return { key: 'rest_day' };
  }

  // 3. Há histórico válido e último treino foi há 7 dias ou mais
  if (minPastDiffDays !== null && minPastDiffDays >= 7) {
    return { key: 'welcome_back' };
  }

  // 4. Pouco sono registrado nas últimas 24h (< 7h / 420 min)
  if (input.lastSleepMinutes !== null && input.lastSleepMinutes < 420) {
    return { key: 'light_day' };
  }

  // 5. Meta da semana já cumprida
  const weekly = getWeeklyStreak(input.workoutHistory, input.goal, safeNow);
  if (weekly.thisWeekComplete) {
    return { key: 'goal_done' };
  }

  // 6. Falta exatamente 1 treino para cumprir a meta (>= 2)
  if (weekly.thisWeekGoal >= 2 && weekly.thisWeekDone === weekly.thisWeekGoal - 1) {
    return { key: 'goal_near' };
  }

  // 7. Caso padrão
  return { key: 'ready' };
}

/**
 * Calcula a mediana da hora local dos treinos nos últimos 30 dias.
 * Retorna null se houver menos de 5 treinos válidos nesse período.
 */
export function getUsualTrainingHour(
  workoutHistory: ReadonlyArray<{ date: string }>,
  now: Date = new Date(),
): number | null {
  const safeNow = isNaN(now.getTime()) ? new Date() : now;
  const hours: number[] = [];

  for (const item of workoutHistory) {
    if (!item || typeof item.date !== 'string' || !item.date) continue;
    const d = new Date(item.date);
    if (isNaN(d.getTime())) continue;

    const diffDays = differenceInCalendarDays(safeNow, d);
    if (diffDays < 0 || diffDays > 30) continue;

    hours.push(d.getHours());
  }

  if (hours.length < 5) {
    return null;
  }

  hours.sort((a, b) => a - b);
  const mid = Math.floor(hours.length / 2);
  if (hours.length % 2 === 1) {
    return hours[mid];
  }
  return Math.round((hours[mid - 1] + hours[mid]) / 2);
}
