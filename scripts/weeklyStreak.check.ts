// Script de verificação de getWeeklyStreak
// Executar com: npx --yes tsx scripts/weeklyStreak.check.ts

import { getWeeklyStreak } from '../utils/weeklyStreak';

function assertEqual<T>(actual: T, expected: T, label: string): void {
  if (actual !== expected) {
    throw new Error(`${label}: esperado ${String(expected)}, recebido ${String(actual)}`);
  }
}

function localIso(year: number, month: number, day: number, hour = 15): string {
  return new Date(year, month - 1, day, hour, 0, 0).toISOString();
}

// 1. Sem histórico dá 0
{
  const now = new Date(2026, 4, 13, 12, 0, 0); // Quarta 13/05/2026
  const res = getWeeklyStreak([], 3, now);
  assertEqual(res.current, 0, 'empty.current');
  assertEqual(res.best, 0, 'empty.best');
  assertEqual(res.thisWeekDone, 0, 'empty.thisWeekDone');
  assertEqual(res.thisWeekGoal, 3, 'empty.thisWeekGoal');
  assertEqual(res.thisWeekComplete, false, 'empty.thisWeekComplete');
  console.log('PASS 1: sem historico -> current=0, best=0');
}

// 2. Semana atual cumprida + 2 anteriores cumpridas dá 3
{
  const now = new Date(2026, 4, 13, 12, 0, 0); // Quarta 13/05/2026 (semana 11/05..17/05)
  const history = [
    // Semana -2 (27/04..03/05) -> 3 treinos
    { date: localIso(2026, 4, 27) },
    { date: localIso(2026, 4, 29) },
    { date: localIso(2026, 5, 1) },
    // Semana -1 (04/05..10/05) -> 3 treinos
    { date: localIso(2026, 5, 4) },
    { date: localIso(2026, 5, 6) },
    { date: localIso(2026, 5, 9) },
    // Semana atual (11/05..17/05) -> 3 treinos
    { date: localIso(2026, 5, 11) },
    { date: localIso(2026, 5, 12) },
    { date: localIso(2026, 5, 13) },
  ];
  const res = getWeeklyStreak(history, 3, now);
  assertEqual(res.current, 3, '3weeks.current');
  assertEqual(res.best, 3, '3weeks.best');
  assertEqual(res.thisWeekDone, 3, '3weeks.thisWeekDone');
  assertEqual(res.thisWeekComplete, true, '3weeks.thisWeekComplete');
  console.log('PASS 2: semana atual cumprida + 2 anteriores -> current=3');
}

// 3. Semana atual incompleta + 2 anteriores cumpridas dá 2
{
  const now = new Date(2026, 4, 13, 12, 0, 0);
  const history = [
    { date: localIso(2026, 4, 27) },
    { date: localIso(2026, 4, 29) },
    { date: localIso(2026, 5, 1) },
    { date: localIso(2026, 5, 4) },
    { date: localIso(2026, 5, 6) },
    { date: localIso(2026, 5, 9) },
    // Semana atual com apenas 1 treino (incompleta para meta 3)
    { date: localIso(2026, 5, 11) },
  ];
  const res = getWeeklyStreak(history, 3, now);
  assertEqual(res.current, 2, 'incomplete.current');
  assertEqual(res.best, 2, 'incomplete.best');
  assertEqual(res.thisWeekDone, 1, 'incomplete.thisWeekDone');
  assertEqual(res.thisWeekComplete, false, 'incomplete.thisWeekComplete');
  console.log('PASS 3: semana atual incompleta + 2 anteriores -> current=2');
}

// 4. Semana anterior fechada abaixo da meta quebra a sequência
{
  const now = new Date(2026, 4, 13, 12, 0, 0);
  const history = [
    // Semana -3 -> cumprida
    { date: localIso(2026, 4, 20) },
    { date: localIso(2026, 4, 22) },
    { date: localIso(2026, 4, 24) },
    // Semana -2 -> cumprida
    { date: localIso(2026, 4, 27) },
    { date: localIso(2026, 4, 29) },
    { date: localIso(2026, 5, 1) },
    // Semana -1 -> apenas 2 treinos (abaixo da meta 3) => quebra!
    { date: localIso(2026, 5, 4) },
    { date: localIso(2026, 5, 6) },
    // Semana atual -> 1 treino
    { date: localIso(2026, 5, 11) },
  ];
  const res = getWeeklyStreak(history, 3, now);
  assertEqual(res.current, 0, 'broken.current');
  assertEqual(res.best, 2, 'broken.best');
  console.log('PASS 4: semana anterior abaixo da meta quebra -> current=0, best=2');
}

// 5. Virada de ano (29/12/2025 segunda .. 04/01/2026 domingo, e 05/01/2026 segunda)
{
  const now = new Date(2026, 0, 7, 12, 0, 0); // Quarta 07/01/2026
  const history = [
    // Semana -2 (22/12..28/12/2025) -> 3 treinos
    { date: localIso(2025, 12, 22) },
    { date: localIso(2025, 12, 24) },
    { date: localIso(2025, 12, 27) },
    // Semana -1 (29/12/2025 a 04/01/2026) -> 2 em dez + 1 em jan = 3 na mesma semana!
    { date: localIso(2025, 12, 29) },
    { date: localIso(2025, 12, 31) },
    { date: localIso(2026, 1, 3) },
    // Semana atual (05/01..11/01/2026) -> 3 treinos
    { date: localIso(2026, 1, 5) },
    { date: localIso(2026, 1, 6) },
    { date: localIso(2026, 1, 7) },
  ];
  const res = getWeeklyStreak(history, 3, now);
  assertEqual(res.current, 3, 'newyear.current');
  assertEqual(res.best, 3, 'newyear.best');
  console.log('PASS 5: virada de ano -> current=3');
}

// 6. Meta 7 (todos os dias da semana)
{
  const now = new Date(2026, 4, 17, 18, 0, 0); // Domingo 17/05/2026
  const sixDays = [11, 12, 13, 14, 15, 16].map((d) => ({ date: localIso(2026, 5, d) }));
  const resIncomplete = getWeeklyStreak(sixDays, 7, now);
  assertEqual(resIncomplete.current, 0, 'goal7.incomplete.current');
  assertEqual(resIncomplete.thisWeekComplete, false, 'goal7.incomplete.flag');
  assertEqual(resIncomplete.thisWeekGoal, 7, 'goal7.incomplete.goal');

  const sevenDays = [...sixDays, { date: localIso(2026, 5, 17) }];
  const resComplete = getWeeklyStreak(sevenDays, 7, now);
  assertEqual(resComplete.current, 1, 'goal7.complete.current');
  assertEqual(resComplete.thisWeekDone, 7, 'goal7.complete.done');
  assertEqual(resComplete.thisWeekComplete, true, 'goal7.complete.flag');
  console.log('PASS 6: meta 7 -> 6/7 nao completa (0), 7/7 completa (1)');
}

// 7. Data inválida ignorada
{
  const now = new Date(2026, 4, 13, 12, 0, 0);
  const history = [
    { date: 'data-invalida' },
    { date: '' },
    { date: '2026-99-99' },
    { date: localIso(2026, 5, 11) },
    { date: localIso(2026, 5, 12) },
    { date: localIso(2026, 5, 13) },
  ];
  const res = getWeeklyStreak(history, 3, now);
  assertEqual(res.thisWeekDone, 3, 'invalid.done');
  assertEqual(res.current, 1, 'invalid.current');
  console.log('PASS 7: datas invalidas ignoradas -> thisWeekDone=3, current=1');
}

console.log('ALL_WEEKLY_STREAK_CHECKS_PASSED');
