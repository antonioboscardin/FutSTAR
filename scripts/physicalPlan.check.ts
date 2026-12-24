// Script de verificação de services/physicalPlan.ts
// Executar com: npx --yes tsx scripts/physicalPlan.check.ts

import {
  PHYSICAL_CATEGORY_IDS,
  PHYSICAL_CATEGORY_SPECS,
  adaptPhysicalExercise,
  getWeeklyPhysicalSuggestion,
  resolvePhysicalAgeBand,
} from '../services/physicalPlan';

function assertEqual<T>(actual: T, expected: T, label: string): void {
  if (actual !== expected) {
    throw new Error(`${label}: esperado ${String(expected)}, recebido ${String(actual)}`);
  }
}

function assertTrue(condition: boolean, label: string): void {
  if (!condition) {
    throw new Error(`${label}: condição falsa`);
  }
}

function findSpec(nameKey: string) {
  for (const cat of PHYSICAL_CATEGORY_SPECS) {
    const found = cat.exercises.find((e) => e.nameKey === nameKey);
    if (found) return found;
  }
  throw new Error(`Exercício não encontrado: ${nameKey}`);
}

// 1. Mapeamento das 3 faixas etárias
{
  assertEqual(resolvePhysicalAgeBand(6), '6-9', 'age 6');
  assertEqual(resolvePhysicalAgeBand(8), '6-9', 'age 8');
  assertEqual(resolvePhysicalAgeBand(9), '6-9', 'age 9');
  assertEqual(resolvePhysicalAgeBand(10), '10-12', 'age 10');
  assertEqual(resolvePhysicalAgeBand(11), '10-12', 'age 11');
  assertEqual(resolvePhysicalAgeBand(12), '10-12', 'age 12');
  assertEqual(resolvePhysicalAgeBand(13), '13-16', 'age 13');
  assertEqual(resolvePhysicalAgeBand(15), '13-16', 'age 15');
  assertEqual(resolvePhysicalAgeBand(16), '13-16', 'age 16');
  console.log('PASS 1: resolvePhysicalAgeBand mapeia 6-9, 10-12 e 13-16');
}

// 2. Idade desconhecida cai na faixa 6-9; fallback por faixaEtaria funciona
{
  assertEqual(resolvePhysicalAgeBand(undefined), '6-9', 'age undefined');
  assertEqual(resolvePhysicalAgeBand(null), '6-9', 'age null');
  assertEqual(resolvePhysicalAgeBand(NaN), '6-9', 'age NaN');
  assertEqual(resolvePhysicalAgeBand(0), '6-9', 'age 0');
  assertEqual(resolvePhysicalAgeBand(-5), '6-9', 'age -5');
  assertEqual(resolvePhysicalAgeBand(undefined, 'Sub-8'), '6-9', 'fallback Sub-8');
  assertEqual(resolvePhysicalAgeBand(undefined, 'Sub-10'), '6-9', 'fallback Sub-10');
  assertEqual(resolvePhysicalAgeBand(undefined, 'Sub-12'), '10-12', 'fallback Sub-12');
  assertEqual(resolvePhysicalAgeBand(undefined, 'Sub-14'), '13-16', 'fallback Sub-14');
  assertEqual(resolvePhysicalAgeBand(undefined, 'Sub-16'), '13-16', 'fallback Sub-16');
  assertEqual(resolvePhysicalAgeBand(null, 'desconhecida'), '6-9', 'fallback unknown string');
  console.log('PASS 2: idade desconhecida usa 6-9 e fallback por faixaEtaria funciona');
}

// 3. Faixa 6-9: max 2 séries, ~2/3 reps/distâncias, corrida contínua 8 min
{
  const squat = adaptPhysicalExercise(findSpec('physical_ex_agachamento'), '6-9');
  assertEqual(squat.sets, 2, '6-9 squat sets');
  assertEqual(squat.repsValue, 8, '6-9 squat reps (12 * 2/3)');
  assertEqual(squat.restSeconds, 60, '6-9 squat rest unchanged');

  const sprint = adaptPhysicalExercise(findSpec('physical_ex_sprint_20m'), '6-9');
  assertEqual(sprint.sets, 2, '6-9 sprint sets');
  assertEqual(sprint.repsValue, 13, '6-9 sprint dist (20 * 2/3 rounded)');
  assertEqual(sprint.restSeconds, 90, '6-9 sprint rest unchanged');

  const run = adaptPhysicalExercise(findSpec('physical_ex_corrida_continua'), '6-9');
  assertEqual(run.sets, 1, '6-9 steady run sets never increases');
  assertEqual(run.repsValue, 8, '6-9 steady run 8 min');
  assertEqual(run.restSeconds, null, '6-9 steady run rest null');

  const lunge = adaptPhysicalExercise(findSpec('physical_ex_afundo_dinamico'), '6-9');
  assertEqual(lunge.sets, 2, '6-9 lunge sets');
  assertEqual(lunge.repsValue, 7, '6-9 lunge reps (10 * 2/3 rounded)');

  const ladder = adaptPhysicalExercise(findSpec('physical_ex_escada_agilidade'), '6-9');
  assertEqual(ladder.sets, 2, '6-9 ladder sets');
  assertEqual(ladder.repsValue, 1, '6-9 ladder 1 pass preserved');
  console.log('PASS 3: faixa 6-9 (max 2 series, ~2/3 volume, corrida 8 min, descanso igual)');
}

// 4. Faixa 10-12: max 3 séries, ~80% reps/distâncias, corrida contínua 12 min
{
  const squat = adaptPhysicalExercise(findSpec('physical_ex_agachamento'), '10-12');
  assertEqual(squat.sets, 3, '10-12 squat sets');
  assertEqual(squat.repsValue, 10, '10-12 squat reps (12 * 0.8 rounded)');
  assertEqual(squat.restSeconds, 60, '10-12 squat rest unchanged');

  const sprint = adaptPhysicalExercise(findSpec('physical_ex_sprint_20m'), '10-12');
  assertEqual(sprint.sets, 3, '10-12 sprint sets capped at 3');
  assertEqual(sprint.repsValue, 16, '10-12 sprint dist (20 * 0.8)');
  assertEqual(sprint.restSeconds, 90, '10-12 sprint rest unchanged');

  const run = adaptPhysicalExercise(findSpec('physical_ex_corrida_continua'), '10-12');
  assertEqual(run.sets, 1, '10-12 steady run sets never increases');
  assertEqual(run.repsValue, 12, '10-12 steady run 12 min');

  const jog = adaptPhysicalExercise(findSpec('physical_ex_trote_intervalado'), '10-12');
  assertEqual(jog.sets, 3, '10-12 interval jog sets capped 5->3');
  assertEqual(jog.repsValue, 2, '10-12 interval jog min (3 * 0.8 rounded)');
  assertEqual(jog.restSeconds, 60, '10-12 interval jog rest unchanged');
  console.log('PASS 4: faixa 10-12 (max 3 series, ~80% volume, corrida 12 min, descanso igual)');
}

// 5. Faixa 13-16: valores atuais preservados
{
  for (const cat of PHYSICAL_CATEGORY_SPECS) {
    for (const spec of cat.exercises) {
      const adapted = adaptPhysicalExercise(spec, '13-16');
      assertEqual(adapted.sets, spec.sets, `13-16 sets ${spec.nameKey}`);
      assertEqual(adapted.repsValue, spec.repsValue, `13-16 reps ${spec.nameKey}`);
      assertEqual(adapted.restSeconds, spec.restSeconds, `13-16 rest ${spec.nameKey}`);
    }
  }
  console.log('PASS 5: faixa 13-16 preserva todos os valores atuais dos 16 exercicios');
}

// 6. Invariantes em todas as faixas: séries nunca aumentam e descanso nunca diminui
{
  const bands = ['6-9', '10-12', '13-16'] as const;
  for (const band of bands) {
    for (const cat of PHYSICAL_CATEGORY_SPECS) {
      for (const spec of cat.exercises) {
        const adapted = adaptPhysicalExercise(spec, band);
        assertTrue(adapted.sets <= spec.sets, `${band} ${spec.nameKey} sets did not increase`);
        assertTrue(adapted.sets >= 1, `${band} ${spec.nameKey} sets >= 1`);
        assertTrue(adapted.repsValue >= 1, `${band} ${spec.nameKey} reps >= 1`);
        if (spec.restSeconds !== null) {
          assertTrue(
            adapted.restSeconds !== null && adapted.restSeconds >= spec.restSeconds,
            `${band} ${spec.nameKey} rest did not decrease`,
          );
        } else {
          assertEqual(adapted.restSeconds, null, `${band} ${spec.nameKey} rest stays null`);
        }
      }
    }
  }
  console.log('PASS 6: invariantes (series nunca sobem, descanso nunca cai) em todas as faixas');
}

// 7. Sugestão semanal por foco: 3 treinos (2 do foco + 1 diferente), sem dias seguidos
{
  for (const focus of PHYSICAL_CATEGORY_IDS) {
    const plan = getWeeklyPhysicalSuggestion(focus);
    assertEqual(plan.length, 3, `suggestion length for ${focus}`);

    const focusCount = plan.filter((s) => s.categoryId === focus).length;
    const otherCount = plan.filter((s) => s.categoryId !== focus).length;
    assertEqual(focusCount, 2, `suggestion has 2 of focus ${focus}`);
    assertEqual(otherCount, 1, `suggestion has 1 different for ${focus}`);

    const days = plan.map((s) => s.dayIndex).sort((a, b) => a - b);
    for (let i = 1; i < days.length; i++) {
      assertTrue(days[i] - days[i - 1] >= 2, `non-consecutive days for ${focus}`);
    }
    const wrapDiff = days[0] + 7 - days[days.length - 1];
    assertTrue(wrapDiff >= 2, `non-consecutive wrap-around for ${focus}`);
  }
  console.log('PASS 7: sugestao semanal (2 do foco + 1 diferente, sem dias seguidos) para os 4 focos');
}

console.log('ALL_PHYSICAL_PLAN_CHECKS_PASSED');
