// FutStar — Serviço de Notificações v2
// Lembrete diário de treino + alerta de streak

import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const SETTINGS_KEY = 'futstar_notif_settings_v1';
const CHANNEL_ID = 'futstar_default';

export interface NotifSettings {
  enabled: boolean;
  reminderHour: number;
  reminderMinute: number;
  streakAlertEnabled: boolean;
}

const DEFAULT_SETTINGS: NotifSettings = {
  enabled: true,
  reminderHour: 17,
  reminderMinute: 0,
  streakAlertEnabled: true,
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
    if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {}
  return DEFAULT_SETTINGS;
}

export async function saveNotifSettings(settings: NotifSettings): Promise<void> {
  try {
    await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    await scheduleAllNotifications(settings);
  } catch {}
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
  await Notifications.scheduleNotificationAsync({
    content: {
      title: '⚽ Hora do treino!',
      body: 'Mantenha seu streak. Treina agora e sobe de nível! 🔥',
      sound: 'default',
      ...(Platform.OS === 'android' && { channelId: CHANNEL_ID }),
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: s.reminderHour,
      minute: s.reminderMinute,
    },
  });

  // Alerta de streak às 20h (se ativado)
  if (s.streakAlertEnabled) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: '🔥 Seu streak está em risco!',
        body: 'Falta pouco para acabar o dia — faz um treino agora!',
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
  // Na prática, cancelamos todas e reagendamos sem o alerta de hoje
  // (expo-notifications não permite cancelar por tag facilmente)
  const s = await getNotifSettings();
  if (!s.enabled) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
  // Reagenda só o lembrete diário
  await Notifications.scheduleNotificationAsync({
    content: {
      title: '⚽ Hora do treino!',
      body: 'Mantenha seu streak. Treina agora e sobe de nível! 🔥',
      sound: 'default',
      ...(Platform.OS === 'android' && { channelId: CHANNEL_ID }),
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: s.reminderHour,
      minute: s.reminderMinute,
    },
  });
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
      title: `${icon} Conquista desbloqueada!`,
      body: `${name} — +${xp} XP ganhos 🎉`,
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
