// Script de verificação de utils/weeklyMissions.ts
// Executar com: npx --yes tsx scripts/missions.check.ts

import { getWeeklyMissions } from '../utils/weeklyMissions';

function assertEqual<T>(actual: T, expected: T, label: string): void {
  if (actual !== expected) {
    throw new Error(`${label}: esperado ${String(expected)}, recebido ${String(actual)}`);
  }
}

function localIso(year: number, month: number, day: number, hour = 17, minute = 0): string {
  return new Date(year, month - 1, day, hour, minute, 0).toISOString();
}

// Quarta-feira, 13 de maio de 2026 às 18:00 (semana: seg 11/05 .. dom 17/05/2026)
const now = new Date(2026, 4, 13, 18, 0, 0);

// 1. Nada feito (Pro e grátis)
{
  const resPro = getWeeklyMissions({
    now,
    workoutHistory: [],
    goal: 3,
    sleepCreatedAt: [],
    physicalDates: [],
    isPro: true,
  });
  assertEqual(resPro.missions.length, 3, 'pro missions length');
  assertEqual(resPro.missions[0].id, 'technique', 'pro order[0]');
  assertEqual(resPro.missions[1].id, 'physical', 'pro order[1]');
  assertEqual(resPro.missions[2].id, 'sleep', 'pro order[2]');
  assertEqual(resPro.allDone, false, 'pro empty allDone');

  const resFree = getWeeklyMissions({
    now,
    workoutHistory: [],
    goal: 3,
    sleepCreatedAt: [],
    physicalDates: [localIso(2026, 5, 12, 18)],
    challengeDates: [],
    isPro: false,
  });
  assertEqual(resFree.missions.length, 3, 'free missions length');
  assertEqual(resFree.missions[0].id, 'technique', 'free order[0]');
  assertEqual(resFree.missions[1].id, 'challenge', 'free order[1]');
  assertEqual(resFree.missions[2].id, 'sleep', 'free order[2]');
  assertEqual(resFree.missions[1].target, 3, 'free challenge target=3');
  assertEqual(resFree.missions[1].progress, 0, 'free challenge empty=0');
  assertEqual(resFree.allDone, false, 'free empty allDone');
  console.log('PASS 1: nada feito -> Pro tem physical, gratis tem challenge');
}

// 2. technique: meta 3 com 3 treinos => feita; com 2 => progresso 2/3, não feita
{
  const two = getWeeklyMissions({
    now,
    workoutHistory: [
      { date: localIso(2026, 5, 11, 16) },
      { date: localIso(2026, 5, 12, 16) },
    ],
    goal: 3,
    sleepCreatedAt: [],
    isPro: false,
  });
  assertEqual(two.missions[0].progress, 2, 'tech 2/3 progress');
  assertEqual(two.missions[0].done, false, 'tech 2/3 done');

  const fourCapped = getWeeklyMissions({
    now,
    workoutHistory: [
      { date: localIso(2026, 5, 11, 16) },
      { date: localIso(2026, 5, 12, 16) },
      { date: localIso(2026, 5, 13, 10) },
      { date: localIso(2026, 5, 13, 17) },
    ],
    goal: 3,
    sleepCreatedAt: [],
    isPro: false,
  });
  assertEqual(fourCapped.missions[0].progress, 3, 'tech capped at target');
  assertEqual(fourCapped.missions[0].done, true, 'tech 3/3 done');
  console.log('PASS 2: technique meta 3 (2/3 nao feita, 3+ limitada a 3 feita)');
}

// 3. Fronteira da semana: domingo da semana passada (10/05) e segunda desta (11/05)
{
  const res = getWeeklyMissions({
    now,
    workoutHistory: [
      { date: localIso(2026, 5, 10, 23, 30) }, // domingo passado
      { date: localIso(2026, 5, 11, 8, 0) },   // segunda atual
    ],
    goal: 3,
    sleepCreatedAt: [],
    challengeDates: ['2026-05-10', '2026-05-11'],
    isPro: false,
  });
  assertEqual(res.missions[0].progress, 1, 'boundary workout only monday counts');
  assertEqual(res.missions[1].progress, 1, 'boundary challenge sunday ignored, monday counts');
  console.log('PASS 3: fronteira domingo/segunda (treino e desafio do dia)');
}

// 4. sleep: 3 dias locais diferentes => feita; 3 no mesmo dia => progresso 1; semana passada não conta
{
  const threeDays = getWeeklyMissions({
    now,
    workoutHistory: [],
    goal: 3,
    sleepCreatedAt: [
      localIso(2026, 5, 11, 23, 30),
      localIso(2026, 5, 12, 8, 0),
      localIso(2026, 5, 13, 8, 0),
    ],
    isPro: false,
  });
  assertEqual(threeDays.missions[2].progress, 3, 'sleep 3 different local days');
  assertEqual(threeDays.missions[2].done, true, 'sleep 3/3 done');

  const sameDayAndLastWeek = getWeeklyMissions({
    now,
    workoutHistory: [],
    goal: 3,
    sleepCreatedAt: [
      localIso(2026, 5, 10, 20, 0),
      localIso(2026, 5, 11, 8, 0),
      localIso(2026, 5, 11, 14, 0),
      localIso(2026, 5, 11, 23, 0),
    ],
    isPro: false,
  });
  assertEqual(sameDayAndLastWeek.missions[2].progress, 1, 'sleep same day counts 1');
  assertEqual(sameDayAndLastWeek.missions[2].done, false, 'sleep 1/3 not done');
  console.log('PASS 4: sleep (3 dias locais=feita, mesmo dia=1, semana passada=ignorado)');
}

// 5. physical (Pro) vs challenge (grátis)
{
  const proLastWeek = getWeeklyMissions({
    now,
    workoutHistory: [],
    goal: 3,
    sleepCreatedAt: [],
    physicalDates: [localIso(2026, 5, 10, 18)],
    isPro: true,
  });
  assertEqual(proLastWeek.missions[1].progress, 0, 'pro physical last week ignored');
  assertEqual(proLastWeek.missions[1].done, false, 'pro physical last week not done');

  const proThisWeek = getWeeklyMissions({
    now,
    workoutHistory: [],
    goal: 3,
    sleepCreatedAt: [],
    physicalDates: [localIso(2026, 5, 12, 18)],
    isPro: true,
  });
  assertEqual(proThisWeek.missions[1].progress, 1, 'pro physical this week 1/1');
  assertEqual(proThisWeek.missions[1].done, true, 'pro physical this week done');

  // Grátis: 3 datas YYYY-MM-DD na semana (deduplica repetidas, ignora domingo passado e quinta futura)
  const freeChallengeTwo = getWeeklyMissions({
    now,
    workoutHistory: [],
    goal: 3,
    sleepCreatedAt: [],
    challengeDates: ['2026-05-10', '2026-05-11', '2026-05-11', '2026-05-12', '2026-05-14'],
    isPro: false,
  });
  assertEqual(freeChallengeTwo.missions[1].progress, 2, 'free challenge counts 2 valid days');
  assertEqual(freeChallengeTwo.missions[1].done, false, 'free challenge 2/3 not done');

  const freeChallengeThree = getWeeklyMissions({
    now,
    workoutHistory: [],
    goal: 3,
    sleepCreatedAt: [],
    challengeDates: ['2026-05-11', '2026-05-12', '2026-05-13'],
    isPro: false,
  });
  assertEqual(freeChallengeThree.missions[1].progress, 3, 'free challenge 3/3');
  assertEqual(freeChallengeThree.missions[1].done, true, 'free challenge 3/3 done');
  console.log('PASS 5: physical (Pro) e challenge (gratis) com YYYY-MM-DD local');
}

// 6. Domingo fim de semana vs segunda nova semana (teste explícito em Cuiabá/qualquer fuso)
{
  const sundayNow = new Date(2026, 4, 17, 22, 0, 0); // dom 17/05/2026 22:00
  const sundayRes = getWeeklyMissions({
    now: sundayNow,
    workoutHistory: [],
    goal: 3,
    sleepCreatedAt: [],
    challengeDates: ['2026-05-11', '2026-05-15', '2026-05-17'],
    isPro: false,
  });
  assertEqual(sundayRes.missions[1].progress, 3, 'sunday includes monday 11/05..sunday 17/05');
  assertEqual(sundayRes.missions[1].done, true, 'sunday 3/3 done');

  const mondayMorning = new Date(2026, 4, 18, 8, 0, 0); // seg 18/05/2026 08:00
  const mondayRes = getWeeklyMissions({
    now: mondayMorning,
    workoutHistory: [],
    goal: 3,
    sleepCreatedAt: [],
    challengeDates: ['2026-05-17', '2026-05-18'],
    isPro: false,
  });
  assertEqual(mondayRes.missions[1].progress, 1, 'monday ignores previous sunday 17/05');
  assertEqual(mondayRes.missions[1].done, false, 'monday 1/3');
  console.log('PASS 6: domingo/segunda (segunda 08h conta 18/05 e ignora domingo 17/05)');
}

// 7. allDone só é true com as 3 feitas (Pro e grátis)
{
  const proAll = getWeeklyMissions({
    now,
    workoutHistory: [
      { date: localIso(2026, 5, 11, 17) },
      { date: localIso(2026, 5, 12, 17) },
      { date: localIso(2026, 5, 13, 17) },
    ],
    goal: 3,
    sleepCreatedAt: [
      localIso(2026, 5, 11, 9),
      localIso(2026, 5, 12, 9),
      localIso(2026, 5, 13, 9),
    ],
    physicalDates: [localIso(2026, 5, 13, 15)],
    isPro: true,
  });
  assertEqual(proAll.allDone, true, 'pro allDone true');

  const freeAll = getWeeklyMissions({
    now,
    workoutHistory: [
      { date: localIso(2026, 5, 11, 17) },
      { date: localIso(2026, 5, 12, 17) },
      { date: localIso(2026, 5, 13, 17) },
    ],
    goal: 3,
    sleepCreatedAt: [
      localIso(2026, 5, 11, 9),
      localIso(2026, 5, 12, 9),
      localIso(2026, 5, 13, 9),
    ],
    challengeDates: ['2026-05-11', '2026-05-12', '2026-05-13'],
    isPro: false,
  });
  assertEqual(freeAll.allDone, true, 'free allDone true');
  console.log('PASS 7: allDone true apenas com as 3 feitas (Pro e gratis)');
}

// 8. Datas inválidas e datas depois de "agora" são ignoradas sem lançar erro
{
  const res = getWeeklyMissions({
    now,
    workoutHistory: [
      { date: 'invalida' },
      { date: '' },
      { date: localIso(2026, 5, 13, 21) },
      { date: localIso(2026, 5, 14, 10) },
    ],
    goal: 3,
    sleepCreatedAt: ['nao-e-data', localIso(2026, 5, 14, 8)],
    challengeDates: ['xxx', '2026-02-30', '2026-05-14'],
    isPro: false,
  });
  assertEqual(res.missions[0].progress, 0, 'future/invalid workouts ignored');
  assertEqual(res.missions[1].progress, 0, 'future/invalid challenge ignored');
  assertEqual(res.missions[2].progress, 0, 'future/invalid sleep ignored');
  assertEqual(res.allDone, false, 'future/invalid allDone false');
  console.log('PASS 8: datas invalidas e futuras ignoradas sem erro');
}

// 9. now inválido não lança erro
{
  const res = getWeeklyMissions({
    now: new Date('invalid-date'),
    workoutHistory: [],
    goal: 3,
    sleepCreatedAt: [],
    isPro: false,
  });
  assertEqual(res.missions.length, 3, 'invalid now returns 3 missions');
  assertEqual(res.allDone, false, 'invalid now allDone false');
  console.log('PASS 9: now invalido nao lanca erro');
}

console.log('ALL_MISSION_CHECKS_PASSED');
