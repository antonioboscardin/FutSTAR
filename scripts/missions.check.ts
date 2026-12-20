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

// 1. Nada feito: 3 missões não feitas, allDone false
{
  const res = getWeeklyMissions({
    now,
    workoutHistory: [],
    goal: 3,
    sleepCreatedAt: [],
    physicalDates: [],
  });
  assertEqual(res.missions.length, 3, 'missions length');
  assertEqual(res.missions[0].id, 'technique', 'order[0]');
  assertEqual(res.missions[1].id, 'physical', 'order[1]');
  assertEqual(res.missions[2].id, 'sleep', 'order[2]');
  assertEqual(res.missions[0].done, false, 'empty technique done');
  assertEqual(res.missions[1].done, false, 'empty physical done');
  assertEqual(res.missions[2].done, false, 'empty sleep done');
  assertEqual(res.allDone, false, 'empty allDone');
  console.log('PASS 1: nada feito -> 3 missoes pendentes, allDone=false');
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
    physicalDates: [],
  });
  assertEqual(two.missions[0].progress, 2, 'tech 2/3 progress');
  assertEqual(two.missions[0].target, 3, 'tech 2/3 target');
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
    physicalDates: [],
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
    physicalDates: [],
  });
  assertEqual(res.missions[0].progress, 1, 'boundary only monday counts');
  console.log('PASS 3: fronteira da semana (domingo passado nao conta, segunda conta)');
}

// 4. sleep: 3 dias locais diferentes => feita; 3 no mesmo dia => progresso 1; semana passada não conta
{
  const threeDays = getWeeklyMissions({
    now,
    workoutHistory: [],
    goal: 3,
    sleepCreatedAt: [
      localIso(2026, 5, 11, 23, 30), // noite de seg (UTC pode virar ter, local é 11/05)
      localIso(2026, 5, 12, 8, 0),
      localIso(2026, 5, 13, 8, 0),
    ],
    physicalDates: [],
  });
  assertEqual(threeDays.missions[2].progress, 3, 'sleep 3 different local days');
  assertEqual(threeDays.missions[2].done, true, 'sleep 3/3 done');

  const sameDayAndLastWeek = getWeeklyMissions({
    now,
    workoutHistory: [],
    goal: 3,
    sleepCreatedAt: [
      localIso(2026, 5, 10, 20, 0), // semana passada
      localIso(2026, 5, 11, 8, 0),
      localIso(2026, 5, 11, 14, 0),
      localIso(2026, 5, 11, 23, 0), // 3 no mesmo dia 11/05
    ],
    physicalDates: [],
  });
  assertEqual(sameDayAndLastWeek.missions[2].progress, 1, 'sleep same day counts 1');
  assertEqual(sameDayAndLastWeek.missions[2].done, false, 'sleep 1/3 not done');
  console.log('PASS 4: sleep (3 dias locais=feita, mesmo dia=1, semana passada=ignorado)');
}

// 5. physical: 1 marcação na semana => feita; semana passada => não
{
  const lastWeekOnly = getWeeklyMissions({
    now,
    workoutHistory: [],
    goal: 3,
    sleepCreatedAt: [],
    physicalDates: [localIso(2026, 5, 10, 18)],
  });
  assertEqual(lastWeekOnly.missions[1].progress, 0, 'physical last week ignored');
  assertEqual(lastWeekOnly.missions[1].done, false, 'physical last week not done');

  const thisWeek = getWeeklyMissions({
    now,
    workoutHistory: [],
    goal: 3,
    sleepCreatedAt: [],
    physicalDates: [localIso(2026, 5, 12, 18)],
  });
  assertEqual(thisWeek.missions[1].progress, 1, 'physical this week 1/1');
  assertEqual(thisWeek.missions[1].done, true, 'physical this week done');
  console.log('PASS 5: physical (semana atual=feita, semana passada=0)');
}

// 6. allDone só é true com as 3 feitas
{
  const onlyTwo = getWeeklyMissions({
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
    physicalDates: [],
  });
  assertEqual(onlyTwo.allDone, false, 'allDone false when physical pending');

  const allThree = getWeeklyMissions({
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
  });
  assertEqual(allThree.allDone, true, 'allDone true when all 3 done');
  console.log('PASS 6: allDone true apenas com as 3 feitas');
}

// 7. Datas inválidas e datas depois de "agora" são ignoradas sem lançar erro
{
  const res = getWeeklyMissions({
    now,
    workoutHistory: [
      { date: 'invalida' },
      { date: '' },
      { date: localIso(2026, 5, 13, 21) }, // futuro no mesmo dia (now é 18h)
      { date: localIso(2026, 5, 14, 10) }, // futuro na mesma semana
    ],
    goal: 3,
    sleepCreatedAt: ['nao-e-data', localIso(2026, 5, 14, 8)],
    physicalDates: ['xxx', localIso(2026, 5, 13, 19)],
  });
  assertEqual(res.missions[0].progress, 0, 'future/invalid workouts ignored');
  assertEqual(res.missions[1].progress, 0, 'future/invalid physical ignored');
  assertEqual(res.missions[2].progress, 0, 'future/invalid sleep ignored');
  assertEqual(res.allDone, false, 'future/invalid allDone false');
  console.log('PASS 7: datas invalidas e futuras ignoradas sem erro');
}

// 8. now inválido não lança erro
{
  const res = getWeeklyMissions({
    now: new Date('invalid-date'),
    workoutHistory: [],
    goal: 3,
    sleepCreatedAt: [],
    physicalDates: [],
  });
  assertEqual(res.missions.length, 3, 'invalid now returns 3 missions');
  assertEqual(res.allDone, false, 'invalid now allDone false');
  console.log('PASS 8: now invalido nao lanca erro');
}

console.log('ALL_MISSION_CHECKS_PASSED');
