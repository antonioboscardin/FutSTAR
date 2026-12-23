// FutStar — Cartão da Meta Semanal (gate inicial + cartão compacto com botão Alterar)

import { useCallback, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { withOpacity, type ThemeColors } from '../constants/theme';
import { t } from '../i18n';
import { DEFAULT_WEEKLY_GOAL, setWeeklyGoal } from '../services/weeklyGoal';
import { getWeeklyStreak } from '../utils/weeklyStreak';

const GOAL_OPTIONS = [2, 3, 4, 5, 6, 7] as const;

interface WeeklyGoalCardProps {
  userId: string | null;
  workoutHistory: ReadonlyArray<{ id: string; date: string; xp: number; title?: string }>;
  goal: number | null;
  onGoalChanged?: (goal: number) => void;
  isOnboardingGate?: boolean;
  colors: ThemeColors;
}

export default function WeeklyGoalCard({
  userId,
  workoutHistory,
  goal,
  onGoalChanged,
  isOnboardingGate = false,
  colors: c,
}: WeeklyGoalCardProps) {
  const [editing, setEditing] = useState(false);

  const weekly = getWeeklyStreak(workoutHistory, goal ?? DEFAULT_WEEKLY_GOAL);
  const current = weekly.thisWeekDone;

  const handleSelectGoal = useCallback(
    async (days: number) => {
      const ok = await setWeeklyGoal(userId, days);
      if (!ok) {
        Alert.alert(t('treinos_save_error_title'), t('treinos_save_error_msg'));
        return;
      }
      setEditing(false);
      onGoalChanged?.(days);
    },
    [userId, onGoalChanged],
  );

  const weeklyBadgeText =
    weekly.current === 0
      ? t('weekly_streak_empty')
      : weekly.current === 1
        ? t('weekly_streak_label_singular', { count: weekly.current })
        : t('weekly_streak_label', { count: weekly.current });

  // ── Cartão grande inicial ou edição da meta ──
  if (goal === null || editing || isOnboardingGate) {
    const isInitial = goal === null;
    return (
      <View
        style={[
          isInitial ? styles.gateCard : styles.compactCard,
          {
            backgroundColor: c.bgCard,
            borderColor: withOpacity(c.accentGreen, isInitial ? 0.35 : 0.25),
          },
        ]}
      >
        <Text
          style={[
            isInitial ? styles.gateTitle : styles.editTitle,
            { color: c.textPrimary },
          ]}
        >
          ⚽ {t('weekly_goal_prompt_title')}
        </Text>
        {isInitial && (
          <Text style={[styles.gateSubtitle, { color: c.textSecondary }]}>
            {t('weekly_goal_prompt_sub')}
          </Text>
        )}

        <View style={styles.pillRow}>
          {GOAL_OPTIONS.map((n) => {
            const active = goal === n;
            return (
              <TouchableOpacity
                key={n}
                onPress={() => handleSelectGoal(n)}
                activeOpacity={0.75}
                accessibilityRole="button"
                accessibilityLabel={t('weekly_goal_days_unit', { n })}
                style={[
                  isInitial ? styles.gatePill : styles.editPill,
                  {
                    backgroundColor: active
                      ? c.accentGreen
                      : c.bgElevated,
                    borderColor: active
                      ? c.accentGreen
                      : c.borderDefault,
                  },
                ]}
              >
                <Text
                  style={[
                    isInitial ? styles.gatePillText : styles.editPillText,
                    { color: active ? c.textInverse : c.textPrimary },
                  ]}
                >
                  {n}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={[styles.restHint, { color: c.textMuted, textAlign: 'center' }]}>
          {t('weekly_streak_rest_hint')}
        </Text>

        {!isInitial && editing && (
          <TouchableOpacity
            onPress={() => setEditing(false)}
            activeOpacity={0.75}
            accessibilityRole="button"
            accessibilityLabel={t('cancel')}
            style={styles.cancelEditBtn}
          >
            <Text style={[styles.cancelEditText, { color: c.textSecondary }]}>
              {t('cancel')}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    );
  }

  const reached = current >= goal;
  const fillPct = Math.min(current / goal, 1);
  const remaining = Math.max(goal - current, 0);

  // ── Cartão compacto após escolher a meta ──
  return (
    <View
      style={[
        styles.compactCard,
        {
          backgroundColor: c.bgCard,
          borderColor: reached
            ? withOpacity(c.accentGreen, 0.35)
            : c.borderDefault,
        },
      ]}
    >
      <View style={styles.compactTopRow}>
        <Text
          style={[
            styles.compactTitle,
            { color: reached ? c.accentGreen : c.textPrimary },
          ]}
        >
          {reached
            ? t('weekly_goal_done')
            : t('weekly_goal_progress', { current, goal })}
        </Text>
        <TouchableOpacity
          onPress={() => setEditing(true)}
          activeOpacity={0.75}
          accessibilityRole="button"
          accessibilityLabel={t('weekly_goal_change')}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          style={[
            styles.changeBtn,
            {
              backgroundColor: c.bgElevated,
              borderColor: c.borderDefault,
            },
          ]}
        >
          <Text style={[styles.changeBtnText, { color: c.textSecondary }]}>
            {t('weekly_goal_change')}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.progressTrack, { backgroundColor: c.bgElevated }]}>
        <View
          style={[
            styles.progressFill,
            {
              width: `${fillPct * 100}%` as any,
              backgroundColor: c.accentGreen,
            },
          ]}
        />
      </View>

      <Text style={[styles.compactSub, { color: c.textMuted }]}>
        {reached
          ? `${t('weekly_goal_great')} · ${weeklyBadgeText}`
          : `${t('weekly_goal_remaining', { n: remaining })} · ${weeklyBadgeText}`}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  gateCard: {
    borderWidth: 1.5,
    borderRadius: 18,
    padding: 20,
    marginBottom: 14,
    gap: 14,
  },
  gateTitle: {
    fontSize: 18,
    fontWeight: '900',
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  gateSubtitle: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  editTitle: {
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 4,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
  },
  gatePill: {
    minWidth: 48,
    minHeight: 48,
    paddingHorizontal: 18,
    borderRadius: 14,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gatePillText: {
    fontSize: 17,
    fontWeight: '900',
  },
  editPill: {
    minWidth: 48,
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editPillText: {
    fontSize: 15,
    fontWeight: '800',
  },
  restHint: {
    fontSize: 12,
  },
  cancelEditBtn: {
    alignSelf: 'center',
    minHeight: 40,
    paddingHorizontal: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelEditText: {
    fontSize: 13,
    fontWeight: '700',
  },
  compactCard: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
    gap: 8,
  },
  compactTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  compactTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '800',
  },
  changeBtn: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
    minHeight: 32,
    justifyContent: 'center',
  },
  changeBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: 6,
    borderRadius: 3,
  },
  compactSub: {
    fontSize: 12,
  },
});
