// FutStar — Cartão do Técnico Virtual (dicas calculadas localmente no aparelho)

import { useCallback, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import { useAppContext } from '../store/progress';
import { useWeeklyStreak } from '../hooks/useWeeklyStreak';
import { withOpacity } from '../constants/theme';
import { t } from '../i18n';
import { getParentSettings } from '../services/parentSettings';
import { getSleepRecords, type SleepRecord } from '../services/sleep';
import { getCoachTip } from '../utils/coachTip';

const COACH_DISMISSED_KEY = 'futstar_coach_dismissed_v1';
const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

function getLocalDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getLatestRecentSleepMinutes(
  records: SleepRecord[],
  now: Date,
): number | null {
  if (!records || records.length === 0) return null;

  let latestRecord: SleepRecord | null = null;
  let latestCreatedMs = -1;

  for (const r of records) {
    if (!r || typeof r.createdAt !== 'string') continue;
    const ms = new Date(r.createdAt).getTime();
    if (!Number.isFinite(ms)) continue;
    if (ms > latestCreatedMs) {
      latestCreatedMs = ms;
      latestRecord = r;
    }
  }

  if (!latestRecord) return null;
  const ageMs = now.getTime() - latestCreatedMs;
  if (ageMs < 0 || ageMs >= TWENTY_FOUR_HOURS_MS) {
    return null;
  }

  return typeof latestRecord.durationMinutes === 'number' &&
    Number.isFinite(latestRecord.durationMinutes)
    ? latestRecord.durationMinutes
    : null;
}

export default function CoachTipCard() {
  const { theme, workoutHistory } = useAppContext();
  const { thisWeekGoal } = useWeeklyStreak();
  const c = theme.colors;

  const [ready, setReady] = useState(false);
  const [coachEnabled, setCoachEnabled] = useState(false);
  const [dismissedToday, setDismissedToday] = useState(false);
  const [lastSleepMinutes, setLastSleepMinutes] = useState<number | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      const now = new Date();
      const todayKey = getLocalDateStr(now);

      Promise.all([
        getParentSettings().catch(() => null),
        getSleepRecords().catch(() => []),
        AsyncStorage.getItem(COACH_DISMISSED_KEY).catch(() => null),
      ]).then(([settings, sleepRecords, dismissedDate]) => {
        if (!active) return;
        setCoachEnabled(Boolean(settings?.coachEnabled));
        setLastSleepMinutes(getLatestRecentSleepMinutes(sleepRecords, now));
        setDismissedToday(dismissedDate === todayKey);
        setReady(true);
      });

      return () => {
        active = false;
      };
    }, []),
  );

  const handleDismiss = useCallback(async () => {
    const todayKey = getLocalDateStr(new Date());
    setDismissedToday(true);
    try {
      await AsyncStorage.setItem(COACH_DISMISSED_KEY, todayKey);
    } catch {}
  }, []);

  if (!ready || !coachEnabled || dismissedToday) {
    return null;
  }

  const tip = getCoachTip({
    now: new Date(),
    workoutHistory,
    goal: thisWeekGoal,
    lastSleepMinutes,
  });

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: c.bgCard,
          borderColor: c.borderDefault,
        },
      ]}
    >
      <Text style={styles.emoji}>⚽</Text>
      <Text style={[styles.message, { color: c.textPrimary }]}>
        {t(`coach_tip_${tip.key}`)}
      </Text>
      <TouchableOpacity
        onPress={handleDismiss}
        activeOpacity={0.75}
        accessibilityRole="button"
        accessibilityLabel={t('coach_dismiss')}
        style={[
          styles.dismissBtn,
          { backgroundColor: withOpacity(c.borderDefault, 0.25) },
        ]}
      >
        <Text style={[styles.dismissText, { color: c.textSecondary }]}>✕</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 14,
    paddingLeft: 14,
    paddingRight: 6,
    paddingVertical: 8,
    marginBottom: 10,
    gap: 10,
  },
  emoji: {
    fontSize: 20,
  },
  message: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  dismissBtn: {
    minWidth: 48,
    minHeight: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dismissText: {
    fontSize: 16,
    fontWeight: '700',
  },
});
