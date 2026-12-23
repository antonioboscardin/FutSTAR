// FutStar — Configurações Parentais
// PIN de 4 dígitos, bloqueio por tentativas, limite de tempo e Técnico Virtual

import AsyncStorage from '@react-native-async-storage/async-storage';

const PARENT_SETTINGS_KEY = 'futstar_parent_settings';
const PARENT_LOCKOUT_KEY = 'futstar_parent_lockout_v1';

export const PIN_MAX_ATTEMPTS = 5;
export const PIN_LOCKOUT_MS = 60_000; // 1 minuto

export interface ParentSettings {
  pin: string | null;                   // PIN de 4 dígitos (null = não configurado)
  dailyTimeLimitMinutes: number | null; // null = ilimitado
  coachEnabled: boolean;                // Técnico Virtual (desligado por padrão)
  createdAt: string;
}

export interface ParentAuthLockout {
  failedAttempts: number;
  lockedUntilMs: number;
}

const DEFAULT_SETTINGS: ParentSettings = {
  pin: null,
  dailyTimeLimitMinutes: null,
  coachEnabled: false,
  createdAt: new Date().toISOString(),
};

export function isValidParentPin(pin: string): boolean {
  return /^\d{4}$/.test(pin);
}

export async function getParentSettings(): Promise<ParentSettings> {
  try {
    const raw = await AsyncStorage.getItem(PARENT_SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ParentSettings>;
      return {
        pin: typeof parsed.pin === 'string' && isValidParentPin(parsed.pin) ? parsed.pin : null,
        dailyTimeLimitMinutes:
          typeof parsed.dailyTimeLimitMinutes === 'number' || parsed.dailyTimeLimitMinutes === null
            ? parsed.dailyTimeLimitMinutes
            : null,
        coachEnabled: Boolean(parsed.coachEnabled),
        createdAt: typeof parsed.createdAt === 'string' ? parsed.createdAt : DEFAULT_SETTINGS.createdAt,
      };
    }
  } catch {}
  return { ...DEFAULT_SETTINGS };
}

export async function saveParentSettings(settings: ParentSettings): Promise<void> {
  const clean: ParentSettings = {
    pin: settings.pin,
    dailyTimeLimitMinutes: settings.dailyTimeLimitMinutes,
    coachEnabled: Boolean(settings.coachEnabled),
    createdAt: settings.createdAt,
  };
  await AsyncStorage.setItem(PARENT_SETTINGS_KEY, JSON.stringify(clean));
}

export async function verifyPin(enteredPin: string): Promise<boolean> {
  const settings = await getParentSettings();
  if (!settings.pin) return false;
  return settings.pin === enteredPin;
}

export async function setPin(pin: string): Promise<void> {
  const settings = await getParentSettings();
  settings.pin = pin;
  await saveParentSettings(settings);
}

export async function clearPin(): Promise<void> {
  const settings = await getParentSettings();
  settings.pin = null;
  await saveParentSettings(settings);
}

export async function getParentAuthLockout(): Promise<ParentAuthLockout> {
  try {
    const raw = await AsyncStorage.getItem(PARENT_LOCKOUT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ParentAuthLockout>;
      const lockedUntilMs =
        typeof parsed.lockedUntilMs === 'number' && Number.isFinite(parsed.lockedUntilMs)
          ? parsed.lockedUntilMs
          : 0;
      const failedAttempts =
        typeof parsed.failedAttempts === 'number' && Number.isFinite(parsed.failedAttempts)
          ? parsed.failedAttempts
          : 0;
      if (lockedUntilMs > Date.now()) {
        return { failedAttempts, lockedUntilMs };
      }
      if (lockedUntilMs > 0) {
        // Bloqueio anterior já expirou: reinicia contagem
        return { failedAttempts, lockedUntilMs: 0 };
      }
      return { failedAttempts, lockedUntilMs: 0 };
    }
  } catch {}
  return { failedAttempts: 0, lockedUntilMs: 0 };
}

export async function recordParentAuthFailure(): Promise<ParentAuthLockout> {
  const current = await getParentAuthLockout();
  if (current.lockedUntilMs > Date.now()) {
    return current;
  }
  const nextAttempts = current.failedAttempts + 1;
  const next: ParentAuthLockout =
    nextAttempts >= PIN_MAX_ATTEMPTS
      ? { failedAttempts: 0, lockedUntilMs: Date.now() + PIN_LOCKOUT_MS }
      : { failedAttempts: nextAttempts, lockedUntilMs: 0 };
  await AsyncStorage.setItem(PARENT_LOCKOUT_KEY, JSON.stringify(next)).catch(() => {});
  return next;
}

export async function resetParentAuthLockout(): Promise<void> {
  await AsyncStorage.removeItem(PARENT_LOCKOUT_KEY).catch(() => {});
}

export const TIME_LIMIT_OPTIONS = [
  { value: null, label: 'Ilimitado' },
  { value: 30, label: '30 min' },
  { value: 60, label: '1 hora' },
  { value: 120, label: '2 horas' },
] as const;
