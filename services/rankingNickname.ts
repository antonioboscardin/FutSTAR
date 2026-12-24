// FutStar — Apelidos automáticos e neutros para o Ranking
// Nunca usa o nome real do perfil nem permite texto livre

import AsyncStorage from '@react-native-async-storage/async-storage';

export const RANKING_NICKNAME_KEY = 'futstar_ranking_nickname_v1';
export const MAX_NICKNAME_LENGTH = 40;

const NOUNS = [
  'Craque',
  'Atacante',
  'Goleiro',
  'Trovão',
  'Artilheiro',
  'Maestro',
  'Drible',
  'Chute',
  'Ponteiro',
  'Zagueiro',
  'Lateral',
  'Volante',
  'Pardal',
  'Falcão',
  'Tigre',
  'Gavião',
  'Foguete',
  'Cometa',
  'Raio',
  'Leão',
] as const;

const ADJECTIVES = [
  'Veloz',
  'Forte',
  'Esperto',
  'Calmo',
  'Firme',
  'Ágil',
  'Brilhante',
  'Valente',
  'Focado',
  'Rápido',
  'Certeiro',
  'Dedicado',
  'Criativo',
  'Ligado',
  'Preciso',
  'Incansável',
  'Atento',
  'Corajoso',
  'Habilidoso',
  'Destemido',
] as const;

function sanitizeNickname(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim().slice(0, MAX_NICKNAME_LENGTH);
  if (!trimmed || trimmed.toLowerCase() === 'boa') return null;
  return trimmed;
}

/**
 * Gera um apelido neutro no formato "Craque Veloz 42" (máx. 40 caracteres).
 */
export function generateRankingNickname(previous?: string | null): string {
  for (let attempt = 0; attempt < 5; attempt++) {
    const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)];
    const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
    const num = 10 + Math.floor(Math.random() * 90);
    const candidate = `${noun} ${adj} ${num}`.slice(0, MAX_NICKNAME_LENGTH);
    if (!previous || candidate !== previous) {
      return candidate;
    }
  }
  const fallbackNum = 10 + Math.floor(Math.random() * 90);
  return `Craque Veloz ${fallbackNum}`.slice(0, MAX_NICKNAME_LENGTH);
}

/**
 * Retorna o apelido salvo no aparelho ou gera e persiste um novo automaticamente.
 */
export async function getOrCreateRankingNickname(): Promise<string> {
  try {
    const raw = await AsyncStorage.getItem(RANKING_NICKNAME_KEY);
    const valid = sanitizeNickname(raw);
    if (valid) return valid;
  } catch {}

  const next = generateRankingNickname();
  try {
    await AsyncStorage.setItem(RANKING_NICKNAME_KEY, next);
  } catch {}
  return next;
}

/**
 * Gera um novo apelido diferente do atual, salva no aparelho e retorna.
 */
export async function regenerateRankingNickname(): Promise<string> {
  let previous: string | null = null;
  try {
    previous = sanitizeNickname(await AsyncStorage.getItem(RANKING_NICKNAME_KEY));
  } catch {}

  const next = generateRankingNickname(previous);
  try {
    await AsyncStorage.setItem(RANKING_NICKNAME_KEY, next);
  } catch {}
  return next;
}
