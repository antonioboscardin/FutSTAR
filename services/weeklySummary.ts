// FutStar — Serviço puro de Resumo Semanal para a Área dos Pais
// Calcula e formata o resumo da semana sem expor nome do jogador

import { startOfWeek, endOfWeek } from 'date-fns';
import { getRecordChallenge, type RecordChallengeId } from '../data/records';
import { findBrokenRecordsInRange, type BrokenRecord, type RecordEntry } from './records';
import { DEFAULT_WEEKLY_GOAL } from './weeklyGoal';
import { getWeeklyStreak } from '../utils/weeklyStreak';

export interface WeeklySummaryInputs {
  workoutHistory: ReadonlyArray<{ date: string; xp?: number }>;
  goal: number;
  sleepLogs?: ReadonlyArray<{ date: string; hours: number }>;
  sleepRecords?: ReadonlyArray<{ date: string; durationMinutes: number }>;
  recordsStore?: Partial<Record<RecordChallengeId, ReadonlyArray<RecordEntry>>>;
  brokenRecords?: BrokenRecord[];
  now?: Date;
}

export interface WeeklySummary {
  weekStart: Date;
  weekEnd: Date;
  trainings: number;
  goal: number;
  xp: number;
  avgSleepHours: number | null;
  sleepNights: number;
  recordsBroken: BrokenRecord[];
  weeklyStreak: number;
}

export type TranslateFn = (key: string, options?: Record<string, any>) => string;

function toLocalDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getWeekDateKeys(weekStart: Date): Set<string> {
  const keys = new Set<string>();
  for (let i = 0; i < 7; i++) {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + i);
    keys.add(toLocalDateKey(d));
  }
  return keys;
}

/**
 * Formata média em horas decimais para "8h20" ou "8h00".
 */
export function formatSummarySleepDuration(avgHours: number): string {
  const totalMinutes = Math.max(0, Math.round(avgHours * 60));
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${h}h${String(m).padStart(2, '0')}`;
}

/**
 * Formata valor de um recorde (segundos ou contagem inteira) para texto conforme o idioma.
 */
export function formatSummaryRecordValue(
  id: RecordChallengeId,
  value: number,
  locale = 'pt',
): string {
  const ch = getRecordChallenge(id);
  if (ch?.unit === 'seconds') {
    const fixed = value.toFixed(1);
    return `${locale === 'en' ? fixed : fixed.replace('.', ',')}s`;
  }
  return String(Math.round(value));
}

export function isSummaryEmpty(summary: WeeklySummary): boolean {
  return (
    summary.trainings === 0 &&
    summary.xp === 0 &&
    summary.sleepNights === 0 &&
    summary.recordsBroken.length === 0 &&
    summary.weeklyStreak === 0
  );
}

/**
 * Monta o resumo semanal puro a partir de dados já carregados.
 */
export function buildWeeklySummary(
  weekStartInput: Date,
  inputs: WeeklySummaryInputs,
): WeeklySummary {
  const start = startOfWeek(
    isNaN(weekStartInput.getTime()) ? new Date() : weekStartInput,
    { weekStartsOn: 1 },
  );
  const end = endOfWeek(start, { weekStartsOn: 1 });
  const startMs = start.getTime();
  const endMs = end.getTime();
  const safeGoal =
    Number.isFinite(inputs.goal) && inputs.goal >= 1
      ? Math.floor(inputs.goal)
      : DEFAULT_WEEKLY_GOAL;

  // 1. Treinos e XP da semana
  let trainings = 0;
  let xp = 0;
  for (const item of inputs.workoutHistory) {
    if (!item || typeof item.date !== 'string') continue;
    const tMs = new Date(item.date).getTime();
    if (!Number.isFinite(tMs) || tMs < startMs || tMs > endMs) continue;
    trainings++;
    if (typeof item.xp === 'number' && Number.isFinite(item.xp) && item.xp > 0) {
      xp += item.xp;
    }
  }

  // 2. Sono na semana (YYYY-MM-DD dentro da semana)
  const weekKeys = getWeekDateKeys(start);
  const minutesByDay = new Map<string, number>();

  if (inputs.sleepRecords) {
    for (const r of inputs.sleepRecords) {
      if (!r || typeof r.date !== 'string' || !weekKeys.has(r.date)) continue;
      if (typeof r.durationMinutes === 'number' && r.durationMinutes > 0) {
        minutesByDay.set(r.date, r.durationMinutes);
      }
    }
  }

  if (inputs.sleepLogs) {
    for (const log of inputs.sleepLogs) {
      if (!log || typeof log.date !== 'string' || !weekKeys.has(log.date)) continue;
      if (typeof log.hours === 'number' && log.hours > 0) {
        minutesByDay.set(log.date, Math.round(log.hours * 60));
      }
    }
  }

  const sleepMinutes = Array.from(minutesByDay.values());
  const sleepNights = sleepMinutes.length;
  const avgSleepHours =
    sleepNights > 0
      ? Math.round((sleepMinutes.reduce((s, m) => s + m, 0) / sleepNights / 60) * 100) / 100
      : null;

  // 3. Recordes batidos no intervalo
  const recordsBroken = inputs.brokenRecords
    ? inputs.brokenRecords
    : inputs.recordsStore
      ? findBrokenRecordsInRange(inputs.recordsStore, start, end)
      : [];

  // 4. Sequência semanal até o fim da semana consultada (ou hoje, se atual)
  const now = inputs.now && !isNaN(inputs.now.getTime()) ? inputs.now : new Date();
  const streakRef = end.getTime() < now.getTime() ? end : now;
  const weeklyStreak = getWeeklyStreak(inputs.workoutHistory, safeGoal, streakRef).current;

  return {
    weekStart: start,
    weekEnd: end,
    trainings,
    goal: safeGoal,
    xp,
    avgSleepHours,
    sleepNights,
    recordsBroken,
    weeklyStreak,
  };
}

/**
 * Formata o resumo em texto curto (até 8 linhas) no idioma do app.
 * Nunca inclui nome do jogador e omite linhas sem dados.
 */
export function formatSummaryText(
  summary: WeeklySummary,
  translate: TranslateFn,
  locale = 'pt',
): string {
  const title = translate('summary_text_title');

  if (isSummaryEmpty(summary)) {
    return `${title}\n${translate('summary_empty')}`;
  }

  const lines: string[] = [title];

  if (summary.trainings > 0) {
    lines.push(
      translate('summary_line_trainings', {
        count: summary.trainings,
        goal: summary.goal,
      }),
    );
  }

  if (summary.xp > 0) {
    lines.push(translate('summary_line_xp', { xp: summary.xp }));
  }

  if (summary.avgSleepHours !== null && summary.sleepNights > 0) {
    const duration = formatSummarySleepDuration(summary.avgSleepHours);
    lines.push(
      translate(
        summary.sleepNights === 1 ? 'summary_line_sleep_one' : 'summary_line_sleep',
        { duration, nights: summary.sleepNights },
      ),
    );
  }

  if (summary.recordsBroken.length > 0) {
    const listText = summary.recordsBroken
      .map((r) => {
        const name = translate(`records_challenge_${r.id}`).toLowerCase();
        return `${name} ${formatSummaryRecordValue(r.id, r.from, locale)} → ${formatSummaryRecordValue(r.id, r.to, locale)}`;
      })
      .join(', ');
    lines.push(translate('summary_line_records', { list: listText }));
  }

  if (summary.weeklyStreak > 0) {
    lines.push(
      translate('summary_line_streak', { count: summary.weeklyStreak }),
    );
  }

  return lines.slice(0, 8).join('\n');
}
