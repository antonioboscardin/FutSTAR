// FutStar — Card de Resumo Semanal para a Área dos Pais
// Exibe resumo da semana atual ou anterior e permite compartilhar texto puro (sem nome do jogador)

import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Share,
} from 'react-native';
import { startOfWeek, endOfWeek, subWeeks } from 'date-fns';
import { useAppContext } from '../store/progress';
import { withOpacity } from '../constants/theme';
import { getCurrentLocale, t } from '../i18n';
import { auth } from '../services/firebase';
import { DEFAULT_WEEKLY_GOAL, getWeeklyGoal } from '../services/weeklyGoal';
import { getSleepRecords, type SleepLog, type SleepRecord } from '../services/sleep';
import { listBrokenRecordsInRange, type BrokenRecord } from '../services/records';
import {
  buildWeeklySummary,
  formatSummaryText,
  formatSummarySleepDuration,
  formatSummaryRecordValue,
  isSummaryEmpty,
} from '../services/weeklySummary';

interface WeeklySummaryCardProps {
  sleepLogs?: SleepLog[];
  weeklyGoal?: number;
}

function formatWeekDateRange(start: Date, end: Date, locale: string): string {
  const fmt = (d: Date) => {
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    return locale === 'en' ? `${month}/${day}` : `${day}/${month}`;
  };
  return `${fmt(start)} – ${fmt(end)}`;
}

export default function WeeklySummaryCard({
  sleepLogs = [],
  weeklyGoal,
}: WeeklySummaryCardProps) {
  const { theme, workoutHistory, locale } = useAppContext();
  const c = theme.colors;

  const [selectedOffset, setSelectedOffset] = useState<0 | 1>(0); // 0 = atual, 1 = anterior
  const [goal, setGoal] = useState<number>(weeklyGoal ?? DEFAULT_WEEKLY_GOAL);
  const [sleepRecords, setSleepRecords] = useState<SleepRecord[]>([]);
  const [brokenRecords, setBrokenRecords] = useState<BrokenRecord[]>([]);

  const uid = auth?.currentUser?.uid ?? null;

  useEffect(() => {
    if (typeof weeklyGoal === 'number' && weeklyGoal >= 1) {
      setGoal(weeklyGoal);
    }
  }, [weeklyGoal]);

  const { weekStart, weekEnd } = useMemo(() => {
    const base = startOfWeek(new Date(), { weekStartsOn: 1 });
    const targetStart = selectedOffset === 1 ? subWeeks(base, 1) : base;
    return {
      weekStart: targetStart,
      weekEnd: endOfWeek(targetStart, { weekStartsOn: 1 }),
    };
  }, [selectedOffset]);

  useEffect(() => {
    let active = true;

    if (weeklyGoal === undefined) {
      getWeeklyGoal(uid)
        .then((g) => {
          if (active) setGoal(g);
        })
        .catch(() => {});
    }

    getSleepRecords()
      .then((recs) => {
        if (active) setSleepRecords(recs);
      })
      .catch(() => {});

    listBrokenRecordsInRange(weekStart, weekEnd)
      .then((recs) => {
        if (active) setBrokenRecords(recs);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [uid, weeklyGoal, weekStart, weekEnd]);

  const summary = useMemo(
    () =>
      buildWeeklySummary(weekStart, {
        workoutHistory,
        goal,
        sleepLogs,
        sleepRecords,
        brokenRecords,
      }),
    [weekStart, workoutHistory, goal, sleepLogs, sleepRecords, brokenRecords],
  );

  const empty = isSummaryEmpty(summary);

  const handleShare = useCallback(async () => {
    const activeLocale = getCurrentLocale() || locale || 'pt';
    const message = formatSummaryText(summary, t, activeLocale);
    try {
      await Share.share({ message });
    } catch {
      // Cancelamento ou erro ignorado em silêncio
    }
  }, [summary, locale]);

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: c.bgCard,
          borderColor: withOpacity(c.accentBlue, 0.25),
        },
      ]}
    >
      {/* Header + intervalo */}
      <View style={styles.headerRow}>
        <Text style={[styles.title, { color: c.accentBlue }]}>
          📋 {t('summary_card_title')}
        </Text>
        <Text style={[styles.rangeText, { color: c.textMuted }]}>
          {formatWeekDateRange(summary.weekStart, summary.weekEnd, locale)}
        </Text>
      </View>

      {/* Seletor Semana Atual / Semana Anterior */}
      <View style={styles.tabsRow}>
        {([
          { offset: 0 as const, label: t('summary_current_week') },
          { offset: 1 as const, label: t('summary_previous_week') },
        ]).map((tab) => {
          const active = selectedOffset === tab.offset;
          return (
            <TouchableOpacity
              key={tab.offset}
              onPress={() => setSelectedOffset(tab.offset)}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel={tab.label}
              style={[
                styles.tabBtn,
                {
                  backgroundColor: active
                    ? withOpacity(c.accentBlue, 0.16)
                    : c.bgElevated,
                  borderColor: active ? c.accentBlue : c.borderDefault,
                },
              ]}
            >
              <Text
                style={[
                  styles.tabText,
                  { color: active ? c.accentBlue : c.textSecondary },
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Conteúdo */}
      {empty ? (
        <View style={[styles.emptyBox, { backgroundColor: c.bgElevated, borderColor: c.borderDefault }]}>
          <Text style={[styles.emptyText, { color: c.textMuted }]}>
            {t('summary_empty')}
          </Text>
        </View>
      ) : (
        <View style={styles.rowsWrap}>
          {summary.trainings > 0 && (
            <View style={styles.metricRow}>
              <Text style={[styles.metricLabel, { color: c.textSecondary }]}>
                ⚽ {t('summary_label_trainings')}
              </Text>
              <Text style={[styles.metricValue, { color: c.accentGreen }]}>
                {t('summary_value_trainings', { count: summary.trainings, goal: summary.goal })}
              </Text>
            </View>
          )}

          {summary.xp > 0 && (
            <View style={styles.metricRow}>
              <Text style={[styles.metricLabel, { color: c.textSecondary }]}>
                ⚡ {t('summary_label_xp')}
              </Text>
              <Text style={[styles.metricValue, { color: c.accentYellow }]}>
                +{summary.xp}
              </Text>
            </View>
          )}

          {summary.avgSleepHours !== null && summary.sleepNights > 0 && (
            <View style={styles.metricRow}>
              <Text style={[styles.metricLabel, { color: c.textSecondary }]}>
                🌙 {t('summary_label_sleep')}
              </Text>
              <Text style={[styles.metricValue, { color: c.accentBlue }]}>
                {t(
                  summary.sleepNights === 1 ? 'summary_value_sleep_one' : 'summary_value_sleep',
                  {
                    duration: formatSummarySleepDuration(summary.avgSleepHours),
                    nights: summary.sleepNights,
                  },
                )}
              </Text>
            </View>
          )}

          {summary.recordsBroken.length > 0 && (
            <View style={styles.metricRow}>
              <Text style={[styles.metricLabel, { color: c.textSecondary }]}>
                🏆 {t('summary_label_records')}
              </Text>
              <Text style={[styles.metricValue, { color: c.accentGreen, flex: 1, textAlign: 'right' }]}>
                {summary.recordsBroken
                  .map(
                    (r) => {
                      const activeLocale = getCurrentLocale() || locale || 'pt';
                      return `${t(`records_challenge_${r.id}`).toLowerCase()} ${formatSummaryRecordValue(r.id, r.from, activeLocale)} → ${formatSummaryRecordValue(r.id, r.to, activeLocale)}`;
                    },
                  )
                  .join(', ')}
              </Text>
            </View>
          )}

          {summary.weeklyStreak > 0 && (
            <View style={styles.metricRow}>
              <Text style={[styles.metricLabel, { color: c.textSecondary }]}>
                🔥 {t('summary_label_streak')}
              </Text>
              <Text style={[styles.metricValue, { color: c.accentOrange }]}>
                {summary.weeklyStreak}
              </Text>
            </View>
          )}
        </View>
      )}

      {/* Botão Compartilhar */}
      <TouchableOpacity
        onPress={handleShare}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel={t('summary_share')}
        style={[
          styles.shareBtn,
          {
            backgroundColor: withOpacity(c.accentGreen, 0.12),
            borderColor: withOpacity(c.accentGreen, 0.35),
          },
        ]}
      >
        <Text style={[styles.shareBtnText, { color: c.accentGreen }]}>
          📤 {t('summary_share')}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  title: {
    fontSize: 13,
    fontWeight: '900',
  },
  rangeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  tabsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  tabBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 8,
    alignItems: 'center',
  },
  tabText: {
    fontSize: 12,
    fontWeight: '700',
  },
  emptyBox: {
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  emptyText: {
    fontSize: 12,
    textAlign: 'center',
  },
  rowsWrap: {
    gap: 8,
    marginBottom: 12,
  },
  metricRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  metricLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  metricValue: {
    fontSize: 12,
    fontWeight: '800',
  },
  shareBtn: {
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareBtnText: {
    fontSize: 13,
    fontWeight: '800',
  },
});
