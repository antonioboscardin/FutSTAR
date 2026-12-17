// FutStar — Serviço de Notificações v2
// Lembrete diário de treino + lembrete extra opcional da meta semanal

import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { t } from '../i18n';

const SETTINGS_KEY = 'futstar_notif_settings_v1';
const CHANNEL_ID = 'futstar_default';
const CURRENT_DEFAULTS_VERSION = 2;

export interface NotifSettings {
  enabled: boolean;
  reminderHour: number;
  reminderMinute: number;
  streakAlertEnabled: boolean;
  defaultsVersion?: number;
}

const DEFAULT_SETTINGS: NotifSettings = {
  enabled: true,
  reminderHour: 17,
  reminderMinute: 0,
  streakAlertEnabled: false,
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
      const parsed = JSON.parse(raw) as Partial<NotifSettings>;
      if (parsed.defaultsVersion !== CURRENT_DEFAULTS_VERSION) {
        const migrated: NotifSettings = {
          ...DEFAULT_SETTINGS,
          ...parsed,
          streakAlertEnabled: false,
          defaultsVersion: CURRENT_DEFAULTS_VERSION,
        };
        await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(migrated)).catch(() => {});
        return migrated;
      }
      return { ...DEFAULT_SETTINGS, ...parsed };
    }
  } catch {}
  return { ...DEFAULT_SETTINGS };
}

export async function saveNotifSettings(settings: NotifSettings): Promise<void> {
  try {
    const next: NotifSettings = {
      ...settings,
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

  // Lembrete diário
  await scheduleDailyReminder(s.reminderHour, s.reminderMinute);

  // Lembrete extra às 20h (se ativado)
  if (s.streakAlertEnabled) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: t('notif_streak_title'),
        body: t('notif_streak_body'),
        sound: 'default',
        ...(Platform.OS === 'android' && { channelId: CHANNEL_ID }),
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: 20,
        minute: 0,
      },
    });
  }
}

export async function cancelTodayStreakAlert(): Promise<void> {
  if (Platform.OS === 'web') return;
  // Cancela todas e reagenda apenas o lembrete diário
  const s = await getNotifSettings();
  if (!s.enabled) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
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

export async function initNotifications(): Promise<void> {
  if (Platform.OS === 'web') return;
  await scheduleAllNotifications();
}
