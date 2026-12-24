// FutStar — Serviço de Notificações
// Lembrete diário de treino no horário escolhido pelos pais

import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { t } from '../i18n';

const SETTINGS_KEY = 'futstar_notif_settings_v1';
const CHANNEL_ID = 'futstar_default';
const CURRENT_DEFAULTS_VERSION = 3;

export interface NotifSettings {
  enabled: boolean;
  reminderHour: number;
  reminderMinute: number;
  defaultsVersion?: number;
}

export const DEFAULT_NOTIF_SETTINGS: NotifSettings = {
  enabled: true,
  reminderHour: 17,
  reminderMinute: 0,
  defaultsVersion: CURRENT_DEFAULTS_VERSION,
};

// Configurar handler global
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

async function ensureAndroidChannel() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'FutStar',
      importance: Notifications.AndroidImportance.DEFAULT,
      sound: 'default',
    });
  }
}

export async function requestNotifPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === 'granted') return true;
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

export async function getNotifSettings(): Promise<NotifSettings> {
  try {
    const raw = await AsyncStorage.getItem(SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      const hasLegacyVersion = parsed.defaultsVersion !== CURRENT_DEFAULTS_VERSION;
      const hadStreakAlert = 'streakAlertEnabled' in parsed;

      const clean: NotifSettings = {
        enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : DEFAULT_NOTIF_SETTINGS.enabled,
        reminderHour:
          typeof parsed.reminderHour === 'number' && Number.isFinite(parsed.reminderHour)
            ? parsed.reminderHour
            : DEFAULT_NOTIF_SETTINGS.reminderHour,
        reminderMinute:
          typeof parsed.reminderMinute === 'number' && Number.isFinite(parsed.reminderMinute)
            ? parsed.reminderMinute
            : DEFAULT_NOTIF_SETTINGS.reminderMinute,
        defaultsVersion: CURRENT_DEFAULTS_VERSION,
      };

      if (hasLegacyVersion || hadStreakAlert) {
        await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(clean)).catch(() => {});
        // Garante cancelamento do antigo lembrete noturno das 20h
        scheduleAllNotifications(clean).catch(() => {});
      }

      return clean;
    }
  } catch {}
  return { ...DEFAULT_NOTIF_SETTINGS };
}

export async function saveNotifSettings(settings: NotifSettings): Promise<void> {
  try {
    const next: NotifSettings = {
      enabled: settings.enabled,
      reminderHour: settings.reminderHour,
      reminderMinute: settings.reminderMinute,
      defaultsVersion: CURRENT_DEFAULTS_VERSION,
    };
    await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
    await scheduleAllNotifications(next);
  } catch {}
}

async function scheduleDailyReminder(hour: number, minute: number): Promise<void> {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: t('notif_training_title'),
      body: t('notif_training_body'),
      sound: 'default',
      ...(Platform.OS === 'android' && { channelId: CHANNEL_ID }),
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
    },
  });
}

export async function scheduleAllNotifications(
  settings?: NotifSettings
): Promise<void> {
  if (Platform.OS === 'web') return;
  await Notifications.cancelAllScheduledNotificationsAsync();
  const s = settings ?? (await getNotifSettings());
  if (!s.enabled) return;

  const granted = await requestNotifPermission();
  if (!granted) return;

  await ensureAndroidChannel();
  await scheduleDailyReminder(s.reminderHour, s.reminderMinute);
}

export async function sendAchievementNotification(
  name: string, icon: string, xp: number
): Promise<void> {
  if (Platform.OS === 'web') return;
  const granted = await requestNotifPermission();
  if (!granted) return;
  await ensureAndroidChannel();
  await Notifications.scheduleNotificationAsync({
    content: {
      title: `${icon} ${t('notif_achievement_title')}`,
      body: t('notif_achievement_body', { name, xp }),
      sound: 'default',
      ...(Platform.OS === 'android' && { channelId: CHANNEL_ID }),
    },
    trigger: null, // imediata
  });
}

export async function cancelAllNotifications(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch {}
}

export async function initNotifications(): Promise<void> {
  if (Platform.OS === 'web') return;
  await scheduleAllNotifications();
}
