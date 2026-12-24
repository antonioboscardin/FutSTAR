// FutStar — Registro local de treinos físicos concluídos (AsyncStorage)

import AsyncStorage from '@react-native-async-storage/async-storage';
import { isPhysicalCategoryId, type PhysicalCategoryId } from './physicalPlan';

export const PHYSICAL_LOG_STORAGE_KEY = 'futstar_physical_done_v1';
export const PHYSICAL_FOCUS_STORAGE_KEY = 'futstar_physical_focus_v1';
const MAX_PHYSICAL_ENTRIES = 60;

export interface PhysicalDone {
  date: string; // ISO string
  category: string;
}

const listeners = new Set<(list: PhysicalDone[]) => void>();

export function subscribePhysicalLog(
  cb: (list: PhysicalDone[]) => void,
): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function notifyListeners(list: PhysicalDone[]): void {
  listeners.forEach((cb) => {
    try {
      cb(list);
    } catch {}
  });
}

function toLocalDayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function isValidPhysicalEntry(item: unknown): item is PhysicalDone {
  if (!item || typeof item !== 'object') return false;
  const candidate = item as Partial<PhysicalDone>;
  if (typeof candidate.date !== 'string' || !candidate.date) return false;
  if (typeof candidate.category !== 'string' || !candidate.category) return false;
  return Number.isFinite(new Date(candidate.date).getTime());
}

/**
 * Lê todas as marcações locais de treino físico.
 * Em JSON inválido ou erro, retorna [].
 */
export async function getPhysicalDone(): Promise<PhysicalDone[]> {
  try {
    const raw = await AsyncStorage.getItem(PHYSICAL_LOG_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidPhysicalEntry).slice(-MAX_PHYSICAL_ENTRIES);
  } catch {
    return [];
  }
}

/**
 * Verifica se a categoria já foi marcada no mesmo dia local de `now`.
 */
export function isPhysicalDoneToday(
  list: ReadonlyArray<PhysicalDone>,
  category: string,
  now: Date = new Date(),
): boolean {
  if (!Array.isArray(list) || !category) return false;
  const safeNow =
    now instanceof Date && Number.isFinite(now.getTime()) ? now : new Date();
  const todayKey = toLocalDayKey(safeNow);

  for (const item of list) {
    if (!item || item.category !== category || typeof item.date !== 'string') {
      continue;
    }
    const d = new Date(item.date);
    if (!Number.isFinite(d.getTime())) continue;
    if (toLocalDayKey(d) === todayKey) {
      return true;
    }
  }
  return false;
}

/**
 * Marca a categoria como feita hoje no aparelho, sem duplicar no mesmo dia local.
 * Mantém no máximo 60 entradas, nunca lança erro e notifica os ouvintes.
 */
export async function markPhysicalDone(
  category: string,
  now: Date = new Date(),
): Promise<PhysicalDone[]> {
  try {
    if (!category) return [];
    const safeNow =
      now instanceof Date && Number.isFinite(now.getTime()) ? now : new Date();
    const current = await getPhysicalDone();

    if (isPhysicalDoneToday(current, category, safeNow)) {
      return current;
    }

    const next = [
      ...current,
      { date: safeNow.toISOString(), category },
    ].slice(-MAX_PHYSICAL_ENTRIES);

    await AsyncStorage.setItem(PHYSICAL_LOG_STORAGE_KEY, JSON.stringify(next));
    notifyListeners(next);
    return next;
  } catch {
    return [];
  }
}

/**
 * Lê o foco de treino físico escolhido pelo jogador (salvo só no aparelho).
 * Retorna null se ainda não foi escolhido ou se o valor salvo for inválido.
 */
export async function getPhysicalFocus(): Promise<PhysicalCategoryId | null> {
  try {
    const raw = await AsyncStorage.getItem(PHYSICAL_FOCUS_STORAGE_KEY);
    return isPhysicalCategoryId(raw) ? raw : null;
  } catch {
    return null;
  }
}

/**
 * Salva o foco de treino físico localmente em `futstar_physical_focus_v1`.
 * Nunca envia dados para a rede e nunca lança erro.
 */
export async function setPhysicalFocus(focus: PhysicalCategoryId): Promise<void> {
  try {
    if (!isPhysicalCategoryId(focus)) return;
    await AsyncStorage.setItem(PHYSICAL_FOCUS_STORAGE_KEY, focus);
  } catch {}
}
