// FutStar — Cartão de Missões da Semana (3 missões fixas, 100% no aparelho)

import { useState, useCallback, useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useAppContext } from '../store/progress';
import { useWeeklyStreak } from '../hooks/useWeeklyStreak';
import { usePremium } from '../hooks/usePremium';
import { withOpacity } from '../constants/theme';
import { t } from '../i18n';
import { getSleepRecords, type SleepRecord } from '../services/sleep';
import {
  getPhysicalDone,
  subscribePhysicalLog,
  type PhysicalDone,
} from '../services/physicalLog';
import {
  getDailyChallengeDoneDates,
  subscribeDailyChallengeDone,
} from './DailyChallengeCard';
import { getWeeklyMissions, type MissionId } from '../utils/weeklyMissions';

const MISSION_META: Record<
  MissionId,
  { emoji: string; titleKey: string; hintKey?: string; interactive?: boolean }
> = {
  technique: {
    emoji: '⚽',
    titleKey: 'missions_technique',
  },
  physical: {
    emoji: '🏋️',
    titleKey: 'missions_physical',
    hintKey: 'missions_physical_hint',
  },
  challenge: {
    emoji: '⚡',
    titleKey: 'missions_challenge',
    hintKey: 'missions_challenge_hint',
  },
  sleep: {
    emoji: '🌙',
    titleKey: 'missions_sleep',
    hintKey: 'missions_sleep_hint',
    interactive: true,
  },
};

export default function WeeklyMissionsCard() {
  const { theme, workoutHistory } = useAppContext();
  const { thisWeekGoal } = useWeeklyStreak();
  const { isPremium } = usePremium();
  const router = useRouter();
  const c = theme.colors;

  const [sleepRecords, setSleepRecords] = useState<SleepRecord[]>([]);
  const [physicalList, setPhysicalList] = useState<PhysicalDone[]>([]);
  const [challengeDates, setChallengeDates] = useState<string[]>([]);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      getSleepRecords()
        .catch(() => [] as SleepRecord[])
        .then((recs) => {
          if (active) setSleepRecords(recs);
        });

      getPhysicalDone()
        .catch(() => [] as PhysicalDone[])
        .then((list) => {
          if (active) setPhysicalList(list);
        });

      getDailyChallengeDoneDates()
        .catch(() => [] as string[])
        .then((dates) => {
          if (active) setChallengeDates(dates);
        });

      const unsubPhysical = subscribePhysicalLog((list) => {
        if (active) setPhysicalList(list);
      });

      const unsubChallenge = subscribeDailyChallengeDone((dates) => {
        if (active) setChallengeDates(dates);
      });

      return () => {
        active = false;
        unsubPhysical();
        unsubChallenge();
      };
    }, []),
  );

  const { missions, allDone } = useMemo(
    () =>
      getWeeklyMissions({
        now: new Date(),
        workoutHistory,
        goal: thisWeekGoal,
        sleepCreatedAt: sleepRecords.map((r) => r.createdAt),
        physicalDates: physicalList.map((p) => p.date),
        challengeDates,
        isPro: isPremium,
      }),
    [workoutHistory, thisWeekGoal, sleepRecords, physicalList, challengeDates, isPremium],
  );

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: c.bgCard,
          borderColor: allDone
            ? withOpacity(c.accentGreen, 0.35)
            : c.borderDefault,
        },
      ]}
    >
      <Text style={[styles.title, { color: c.textPrimary }]}>
        🎯 {t('missions_title')}
      </Text>

      <View style={styles.rows}>
        {missions.map((mission, idx) => {
          const meta = MISSION_META[mission.id];
          const isLast = idx === missions.length - 1;

          const content = (
            <View style={styles.rowInner}>
              <Text style={styles.emoji}>{meta.emoji}</Text>
              <View style={styles.textCol}>
                <Text
                  style={[
                    styles.missionName,
                    { color: mission.done ? c.accentGreen : c.textPrimary },
                  ]}
                >
                  {t(meta.titleKey)}
                </Text>
                {meta.hintKey && (
                  <Text style={[styles.missionHint, { color: c.textMuted }]}>
                    {t(meta.hintKey)}
                  </Text>
                )}
              </View>
              <View
                style={[
                  styles.progressBadge,
                  {
                    backgroundColor: mission.done
                      ? withOpacity(c.accentGreen, 0.14)
                      : c.bgElevated,
                    borderColor: mission.done
                      ? withOpacity(c.accentGreen, 0.35)
                      : c.borderDefault,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.progressText,
                    { color: mission.done ? c.accentGreen : c.textSecondary },
                  ]}
                >
                  {mission.progress}/{mission.target}
                  {mission.done ? ' ✓' : ''}
                </Text>
              </View>
            </View>
          );

          const rowBorderStyle = !isLast
            ? { borderBottomWidth: 1, borderBottomColor: c.borderDefault }
            : null;

          if (meta.interactive) {
            return (
              <TouchableOpacity
                key={mission.id}
                onPress={() => router.navigate('/(tabs)/sono' as any)}
                activeOpacity={0.75}
                accessibilityRole="button"
                accessibilityLabel={t(meta.titleKey)}
                style={[styles.rowContainer, styles.interactiveRow, rowBorderStyle]}
              >
                {content}
              </TouchableOpacity>
            );
          }

          return (
            <View key={mission.id} style={[styles.rowContainer, rowBorderStyle]}>
              {content}
            </View>
          );
        })}
      </View>

      {allDone && (
        <View
          style={[
            styles.allDoneBanner,
            {
              backgroundColor: withOpacity(c.accentGreen, 0.10),
              borderColor: withOpacity(c.accentGreen, 0.28),
            },
          ]}
        >
          <Text style={[styles.allDoneText, { color: c.accentGreen }]}>
            {t('missions_all_done')}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
  },
  title: {
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 8,
  },
  rows: {
    gap: 2,
  },
  rowContainer: {
    paddingVertical: 10,
  },
  interactiveRow: {
    minHeight: 48,
    justifyContent: 'center',
  },
  rowInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  emoji: {
    fontSize: 20,
  },
  textCol: {
    flex: 1,
    gap: 2,
  },
  missionName: {
    fontSize: 13,
    fontWeight: '700',
  },
  missionHint: {
    fontSize: 11,
    lineHeight: 15,
  },
  progressBadge: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
    minWidth: 54,
    alignItems: 'center',
  },
  progressText: {
    fontSize: 12,
    fontWeight: '800',
  },
  allDoneBanner: {
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginTop: 8,
    alignItems: 'center',
  },
  allDoneText: {
    fontSize: 12,
    fontWeight: '800',
    textAlign: 'center',
  },
});
