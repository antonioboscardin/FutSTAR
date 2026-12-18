// Script de verificação de utils/coachTip.ts
// Executar com: npx --yes tsx scripts/coach.check.ts

import { getCoachTip, getUsualTrainingHour } from '../utils/coachTip';

function assertEqual<T>(actual: T, expected: T, label: string): void {
  if (actual !== expected) {
    throw new Error(`${label}: esperado ${String(expected)}, recebido ${String(actual)}`);
  }
}

function localIso(year: number, month: number, day: number, hour = 17, minute = 0): string {
  return new Date(year, month - 1, day, hour, minute, 0).toISOString();
}

const now = new Date(2026, 4, 15, 12, 0, 0); // Sexta 15/05/2026 (semana 11..17/05)

// 1. Sem histórico -> ready
assertEqual(
  getCoachTip({ now, workoutHistory: [], goal: 3, lastSleepMinutes: null }).key,
  'ready',
  'empty history',
);
console.log('PASS 1: sem historico -> ready');

// 2. Treino hoje -> done_today
assertEqual(
  getCoachTip({
    now,
    workoutHistory: [{ date: localIso(2026, 5, 15, 9) }],
    goal: 3,
    lastSleepMinutes: null,
  }).key,
  'done_today',
  'trained today',
);
console.log('PASS 2: treino hoje -> done_today');

// 3. 3 dias seguidos anteriores sem treino hoje -> rest_day
assertEqual(
  getCoachTip({
    now,
    workoutHistory: [
      { date: localIso(2026, 5, 12, 17) },
      { date: localIso(2026, 5, 13, 17) },
      { date: localIso(2026, 5, 14, 17) },
    ],
    goal: 5,
    lastSleepMinutes: 500,
  }).key,
  'rest_day',
  '3 consecutive days before today',
);
console.log('PASS 3: 3 dias seguidos sem treino hoje -> rest_day');

// 4. Último treino há 7 dias -> welcome_back
assertEqual(
  getCoachTip({
    now,
    workoutHistory: [{ date: localIso(2026, 5, 8, 17) }],
    goal: 3,
    lastSleepMinutes: 500,
  }).key,
  'welcome_back',
  '7 days since last workout',
);
console.log('PASS 4: ultimo treino ha 7 dias -> welcome_back');

// 5. Sono de 360 min -> light_day; sono de 480 min -> não dá light_day
assertEqual(
  getCoachTip({
    now,
    workoutHistory: [{ date: localIso(2026, 5, 13, 17) }],
    goal: 3,
    lastSleepMinutes: 360,
  }).key,
  'light_day',
  'sleep 360 min',
);
assertEqual(
  getCoachTip({
    now,
    workoutHistory: [{ date: localIso(2026, 5, 13, 17) }],
    goal: 3,
    lastSleepMinutes: 480,
  }).key,
  'ready',
  'sleep 480 min not light_day',
);
console.log('PASS 5: sono 360 -> light_day, sono 480 -> ready');

// 6. Meta cumprida sem treino hoje -> goal_done (treino segunda/terça/quarta, sexta descansa com meta 3)
assertEqual(
  getCoachTip({
    now,
    workoutHistory: [
      { date: localIso(2026, 5, 11, 17) },
      { date: localIso(2026, 5, 12, 17) },
      { date: localIso(2026, 5, 13, 17) },
    ],
    goal: 3,
    lastSleepMinutes: 480,
  }).key,
  'goal_done',
  'goal complete without training today',
);
console.log('PASS 6: meta cumprida sem treino hoje -> goal_done');

// 7. Faltando 1 treino para a meta -> goal_near (meta 3, feitos segunda e quarta = 2)
assertEqual(
  getCoachTip({
    now,
    workoutHistory: [
      { date: localIso(2026, 5, 11, 17) },
      { date: localIso(2026, 5, 13, 17) },
    ],
    goal: 3,
    lastSleepMinutes: 480,
  }).key,
  'goal_near',
  '1 left for goal',
);
console.log('PASS 7: faltando 1 -> goal_near');

// 8. Prioridade: treino hoje com sono curto dá done_today
assertEqual(
  getCoachTip({
    now,
    workoutHistory: [{ date: localIso(2026, 5, 15, 10) }],
    goal: 3,
    lastSleepMinutes: 300,
  }).key,
  'done_today',
  'priority done_today over light_day',
);
console.log('PASS 8: treino hoje com sono curto -> done_today');

// 9. Datas inválidas ignoradas
assertEqual(
  getCoachTip({
    now,
    workoutHistory: [
      { date: '' },
      { date: 'data-invalida' },
      { date: '2026-99-99' },
    ],
    goal: 3,
    lastSleepMinutes: null,
  }).key,
  'ready',
  'invalid dates ignored -> ready (not welcome_back)',
);
console.log('PASS 9: datas invalidas ignoradas -> ready');

// 10. getUsualTrainingHour
assertEqual(
  getUsualTrainingHour(
    [
      { date: localIso(2026, 5, 1, 17) },
      { date: localIso(2026, 5, 4, 17) },
      { date: localIso(2026, 5, 6, 17) },
      { date: localIso(2026, 5, 10, 17) },
      { date: localIso(2026, 5, 14, 17) },
    ],
    now,
  ),
  17,
  '5 workouts at 17h -> 17',
);

assertEqual(
  getUsualTrainingHour(
    [
      { date: localIso(2026, 5, 1, 17) },
      { date: localIso(2026, 5, 4, 17) },
      { date: localIso(2026, 5, 6, 17) },
      { date: localIso(2026, 5, 10, 17) },
    ],
    now,
  ),
  null,
  'less than 5 workouts -> null',
);

// 4 dentro dos 30 dias + 2 com mais de 30 dias -> deve retornar null (< 5 válidos na janela)
assertEqual(
  getUsualTrainingHour(
    [
      { date: localIso(2026, 4, 10, 17) }, // 35 dias atrás
      { date: localIso(2026, 4, 14, 17) }, // 31 dias atrás
      { date: localIso(2026, 5, 1, 17) },
      { date: localIso(2026, 5, 4, 17) },
      { date: localIso(2026, 5, 6, 17) },
      { date: localIso(2026, 5, 10, 17) },
    ],
    now,
  ),
  null,
  'workouts older than 30 days excluded',
);
console.log('PASS 10: getUsualTrainingHour (17h, <5 -> null, >30d ignorado)');

console.log('ALL_COACH_TIP_CHECKS_PASSED');
