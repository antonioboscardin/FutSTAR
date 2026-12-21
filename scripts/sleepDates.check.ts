// Script de verificação de utils/sleepDates.ts
// Executar com: npx --yes tsx scripts/sleepDates.check.ts

import { toLocalDateString, normalizeSleepRecords } from '../utils/sleepDates';

function assertEqual<T>(actual: T, expected: T, label: string): void {
  if (actual !== expected) {
    throw new Error(`${label}: esperado ${String(expected)}, recebido ${String(actual)}`);
  }
}

// 1. toLocalDateString de 14/12/2026 às 21h devolve 2026-12-14
{
  const d = new Date(2026, 11, 14, 21, 0, 0);
  assertEqual(toLocalDateString(d), '2026-12-14', 'local 21h date');
  console.log('PASS 1: toLocalDateString(14/12/2026 21h) -> 2026-12-14');
}

// 2. Registro com date de um dia a mais e createdAt às 21h local volta para o dia local
{
  const created = new Date(2026, 11, 14, 21, 30, 0).toISOString();
  const res = normalizeSleepRecords([
    { id: '1', date: '2026-12-15', createdAt: created, durationMinutes: 480 },
  ]);
  assertEqual(res.length, 1, 'normalized length');
  assertEqual(res[0].date, '2026-12-14', 'date fixed from createdAt');
  console.log('PASS 2: date de dia seguinte volta para data local de createdAt');
}

// 3. Dois registros no mesmo dia local ficam um só, o mais recente (ordem preservada)
{
  const older = new Date(2026, 11, 14, 20, 0, 0).toISOString();
  const newer = new Date(2026, 11, 14, 22, 0, 0).toISOString();
  const otherDay = new Date(2026, 11, 13, 21, 0, 0).toISOString();
  const res = normalizeSleepRecords([
    { id: 'day13', date: '2026-12-14', createdAt: otherDay, val: 1 },
    { id: 'old14', date: '2026-12-15', createdAt: older, val: 2 },
    { id: 'new14', date: '2026-12-15', createdAt: newer, val: 3 },
  ]);
  assertEqual(res.length, 2, 'deduplicated length');
  assertEqual(res[0].id, 'day13', 'order preserved [0]');
  assertEqual(res[0].date, '2026-12-13', 'day13 local date');
  assertEqual(res[1].id, 'new14', 'newest kept [1]');
  assertEqual(res[1].date, '2026-12-14', 'new14 local date');
  console.log('PASS 3: dois registros no mesmo dia local mantem o mais recente na ordem');
}

// 4. createdAt inválido mantém o date original
{
  const res = normalizeSleepRecords([
    { id: 'bad', date: '2026-12-10', createdAt: 'invalido', durationMinutes: 450 },
    { id: 'missing', date: '2026-12-11', durationMinutes: 460 },
  ]);
  assertEqual(res.length, 2, 'invalid createdAt keeps records');
  assertEqual(res[0].date, '2026-12-10', 'invalid createdAt preserves date');
  assertEqual(res[1].date, '2026-12-11', 'missing createdAt preserves date');
  console.log('PASS 4: createdAt invalido ou ausente mantem date original');
}

// 5. Idempotente (normalizar duas vezes dá o mesmo resultado)
{
  const input = [
    { id: 'a', date: '2026-12-15', createdAt: new Date(2026, 11, 14, 21, 0, 0).toISOString() },
    { id: 'b', date: '2026-12-16', createdAt: new Date(2026, 11, 15, 22, 0, 0).toISOString() },
  ];
  const once = normalizeSleepRecords(input);
  const twice = normalizeSleepRecords(once);
  assertEqual(JSON.stringify(once), JSON.stringify(twice), 'idempotent');
  console.log('PASS 5: normalizeSleepRecords e idempotente');
}

// 6. Entrada que não é lista devolve []
{
  assertEqual(normalizeSleepRecords(null as any).length, 0, 'null -> []');
  assertEqual(normalizeSleepRecords(undefined as any).length, 0, 'undefined -> []');
  assertEqual(normalizeSleepRecords({} as any).length, 0, 'object -> []');
  assertEqual(normalizeSleepRecords('abc' as any).length, 0, 'string -> []');
  console.log('PASS 6: entrada que nao e lista devolve [] sem erro');
}

console.log('ALL_SLEEP_DATE_CHECKS_PASSED');
