// FutStar — Serviço de Recordes Pessoais (local em AsyncStorage)

import AsyncStorage from '@react-native-async-storage/async-storage';
import { RECORD_CHALLENGES, getRecordChallenge, type RecordChallengeId } from '../data/records';

export const RECORDS_STORAGE_KEY = 'futstar_records_v1';
const MAX_RECORDS_PER_CHALLENGE = 100;

export interface RecordEntry {
  date: string; // ISO string
  value: number;
  verified?: boolean;
}

export interface AddRecordResult {
  isNewBest: boolean;
  previousBest: number | null;
}

export interface BrokenRecord {
  id: RecordChallengeId;
  from: number;
  to: number;
}

type RecordsStore = Partial<Record<RecordChallengeId, RecordEntry[]>>;

function isValidEntry(item: unknown): item is RecordEntry {
  if (!item || typeof item !== 'object') return false;
  const candidate = item as Partial<RecordEntry>;
  return (
    typeof candidate.date === 'string' &&
    candidate.date.length > 0 &&
    typeof candidate.value === 'number' &&
    Number.isFinite(candidate.value)
  );
}

async function loadAllRecords(): Promise<RecordsStore> {
  try {
    const raw = await AsyncStorage.getItem(RECORDS_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }

    const sanitized: RecordsStore = {};
    for (const [key, list] of Object.entries(parsed as Record<string, unknown>)) {
      if (!Array.isArray(list)) continue;
      const validList = list.filter(isValidEntry);
      sanitized[key as RecordChallengeId] = validList.slice(-MAX_RECORDS_PER_CHALLENGE);
    }
    return sanitized;
  } catch {
    return {};
  }
}

async function saveAllRecords(store: RecordsStore): Promise<void> {
  await AsyncStorage.setItem(RECORDS_STORAGE_KEY, JSON.stringify(store));
}

function validateValue(id: RecordChallengeId, value: number): void {
  const challenge = getRecordChallenge(id);
  if (!challenge) {
    throw new Error(`Desafio inválido: ${id}`);
  }
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error('Valor inválido');
  }
  if (challenge.id === 'slalom_5_cones') {
    const min = challenge.min ?? 0.1;
    if (value < min || value > challenge.max) {
      throw new Error(`Valor fora do intervalo permitido (${min} até ${challenge.max})`);
    }
    return;
  }
  if (value < 0 || value > challenge.max) {
    throw new Error(`Valor fora do intervalo permitido (0 a ${challenge.max})`);
  }
}

function computeBestValue(entries: RecordEntry[], better: 'higher' | 'lower'): number | null {
  if (entries.length === 0) return null;
  let best = entries[0].value;
  for (let i = 1; i < entries.length; i++) {
    const v = entries[i].value;
    if (better === 'lower' ? v < best : v > best) {
      best = v;
    }
  }
  return best;
}

/**
 * Adiciona uma marca validada e mantém no máximo 100 registros por desafio.
 */
export async function addRecord(
  id: RecordChallengeId,
  value: number,
): Promise<AddRecordResult> {
  validateValue(id, value);
  const challenge = getRecordChallenge(id)!;

  const store = await loadAllRecords();
  const current = store[id] ?? [];
  const previousBest = computeBestValue(current, challenge.better);

  const isNewBest =
    previousBest === null
      ? true
      : challenge.better === 'lower'
        ? value < previousBest
        : value > previousBest;

  const nextList = [...current, { date: new Date().toISOString(), value }].slice(
    -MAX_RECORDS_PER_CHALLENGE,
  );
  store[id] = nextList;
  await saveAllRecords(store);

  return { isNewBest, previousBest };
}

/**
 * Retorna o histórico cronológico (até 100 registros) do desafio.
 */
export async function getHistory(id: RecordChallengeId): Promise<RecordEntry[]> {
  const store = await loadAllRecords();
  return store[id] ?? [];
}

/**
 * Retorna a melhor marca do desafio, ou null se não houver registros.
 */
export async function getBest(id: RecordChallengeId): Promise<RecordEntry | null> {
  const challenge = getRecordChallenge(id);
  if (!challenge) return null;
  const history = await getHistory(id);
  if (history.length === 0) return null;

  let bestEntry = history[0];
  for (let i = 1; i < history.length; i++) {
    const entry = history[i];
    if (
      challenge.better === 'lower'
        ? entry.value < bestEntry.value
        : entry.value > bestEntry.value
    ) {
      bestEntry = entry;
    }
  }
  return bestEntry;
}

/**
 * Retorna o registro mais recente do desafio, ou null se não houver registros.
 */
export async function getLast(id: RecordChallengeId): Promise<RecordEntry | null> {
  const history = await getHistory(id);
  if (history.length === 0) return null;
  return history[history.length - 1];
}

/**
 * Marca o registro específico (por data ISO) como conferido pelos pais (`verified = true`).
 * Não altera os demais registros nem envia dados para a rede.
 */
export async function markRecordVerified(
  id: RecordChallengeId,
  recordDate: string,
): Promise<boolean> {
  const store = await loadAllRecords();
  const list = store[id];
  if (!list || list.length === 0) return false;

  const idx = list.findIndex((entry) => entry.date === recordDate);
  if (idx < 0) return false;

  const nextList = list.map((entry, i) =>
    i === idx ? { ...entry, verified: true } : entry,
  );
  store[id] = nextList;
  await saveAllRecords(store);
  return true;
}

/**
 * Remove todos os recordes salvos no aparelho.
 */
export async function clearRecords(): Promise<void> {
  await AsyncStorage.removeItem(RECORDS_STORAGE_KEY);
}

/**
 * Identifica recordes batidos dentro do intervalo [start, end] a partir de um mapa já carregado.
 */
export function findBrokenRecordsInRange(
  store: Partial<Record<RecordChallengeId, ReadonlyArray<RecordEntry>>>,
  start: Date,
  end: Date,
): BrokenRecord[] {
  const startMs = start.getTime();
  const endMs = end.getTime();
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs < startMs) {
    return [];
  }

  const broken: BrokenRecord[] = [];

  for (const ch of RECORD_CHALLENGES) {
    const entries = store[ch.id];
    if (!entries || entries.length === 0) continue;

    const sorted = entries
      .map(e => ({ time: new Date(e.date).getTime(), value: e.value }))
      .filter(e => Number.isFinite(e.time) && Number.isFinite(e.value))
      .sort((a, b) => a.time - b.time);

    let runningBest: number | null = null;
    let brokenFrom: number | null = null;
    let brokenTo: number | null = null;

    for (const item of sorted) {
      const isBetter = (val: number, cur: number) =>
        ch.better === 'lower' ? val < cur : val > cur;

      if (item.time < startMs) {
        if (runningBest === null || isBetter(item.value, runningBest)) {
          runningBest = item.value;
        }
      } else if (item.time <= endMs) {
        if (runningBest === null) {
          runningBest = item.value;
        } else if (isBetter(item.value, runningBest)) {
          if (brokenFrom === null) brokenFrom = runningBest;
          runningBest = item.value;
          brokenTo = item.value;
        }
      }
    }

    if (brokenFrom !== null && brokenTo !== null) {
      broken.push({ id: ch.id, from: brokenFrom, to: brokenTo });
    }
  }

  return broken;
}

/**
 * Retorna os recordes batidos dentro do intervalo [start, end] lidos do AsyncStorage.
 */
export async function listBrokenRecordsInRange(
  start: Date,
  end: Date,
): Promise<BrokenRecord[]> {
  const store = await loadAllRecords();
  return findBrokenRecordsInRange(store, start, end);
}

/**
 * Carrega todos os históricos de recordes (por desafio) para cálculos locais puros.
 */
export async function getAllRecordsHistory(): Promise<RecordsStore> {
  return loadAllRecords();
}
