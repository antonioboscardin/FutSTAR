// FutStar — Aba Progresso v3 (Banco Unificado)
// Nível atual, semana, treinos concluídos, XP, streak, conquistas, histórico

import { useState, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useAppContext } from '../../store/progress';
import { useWeeklyStreak } from '../../hooks/useWeeklyStreak';
import { ACHIEVEMENTS } from '../../data/achievements';
import { withOpacity } from '../../constants/theme';
import ProgressBar from '../../components/ProgressBar';
import StreakCalendar from '../../components/StreakCalendar';
import RecordsCard from '../../components/RecordsCard';
import Toast, { type ToastData } from '../../components/Toast';
import ConfettiOverlay from '../../components/ConfettiOverlay';
import { usePremium } from '../../hooks/usePremium';
import { useRewardedAd } from '../../hooks/useRewardedAd';
import { getCurrentLocale, t } from '../../i18n';
import {
  WORKOUT_LEVELS, LEVEL_ORDER, DAY_LABELS,
  i18nText, type WorkoutLevel,
} from '../../data/workoutsData';

type Lang = 'pt' | 'es' | 'en';

export default function ProgressoScreen() {
  const {
    theme, streak, xp,
    playerLevel, levelProgress, unlockedAchievements,
    nivelAtual, semanaAtual, diaAtual, treinosConcluidos, workoutHistory,
    getWorkoutProgress,
  } = useAppContext();
  const router = useRouter();
  const { isPremium } = usePremium();
  const c = theme.colors;
  const lang = (getCurrentLocale() || 'pt') as Lang;
  const LOCALE_MAP: Record<string, string> = { pt: 'pt-BR', es: 'es-ES', en: 'en-US' };
  const dateLocale = LOCALE_MAP[lang] ?? 'pt-BR';

  const progress = getWorkoutProgress();
  const weeklyStreak = useWeeklyStreak();
  const levelInfo = WORKOUT_LEVELS.find(l => l.key === nivelAtual);
  const levelIdx = LEVEL_ORDER.indexOf(nivelAtual);
  const dayLabel = DAY_LABELS[(diaAtual - 1)] || DAY_LABELS[0];

  // Last 10 history items reversed
  const recentHistory = [...workoutHistory].reverse().slice(0, 10);

  const { canShow, remaining, isLoading: adLoading, watchAd, rewardXP } = useRewardedAd();
  const [adJustRewarded, setAdJustRewarded] = useState(false);
  const [recordToast, setRecordToast] = useState<ToastData | null>(null);
  const [showRecordConfetti, setShowRecordConfetti] = useState(false);

  // Training calendar: date → xp lookup (84 days / 12 weeks)
  const trainedMap = useMemo(() => {
    const m: Record<string, number> = {};
    for (const h of workoutHistory) {
      try {
        const d = new Date(h.date);
        const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
        m[key] = (m[key] || 0) + (h.xp || 0);
      } catch {}
    }
    return m;
  }, [workoutHistory]);

  const handleWatchAd = async () => {
    const success = await watchAd();
    if (success) {
      setAdJustRewarded(true);
      setTimeout(() => setAdJustRewarded(false), 2500);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: c.bgPrimary }]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>

          {/* ---- Header ---- */}
          <Text style={[styles.title, { color: c.textPrimary }]}>{t('progresso_title')}</Text>

          {/* ---- Nível atual ---- */}
          <LinearGradient
            colors={[
              withOpacity(levelInfo?.color || c.accentGreen, 0.12),
              withOpacity(c.bgCard, 0.95),
            ]}
            style={[styles.levelCard, { borderColor: withOpacity(levelInfo?.color || c.accentGreen, 0.25) }]}
          >
            <LinearGradient
              colors={[c.accentBlue, c.accentCyan]}
              start={{x:0, y:0}} end={{x:1, y:0}}
              style={{height: 3, borderRadius: 2, marginBottom: 12}}
            />
            <View style={styles.levelRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.levelLabel, { color: c.textSecondary }]}>{t('progresso_nivel_label')}</Text>
                <Text style={[styles.levelName, { color: levelInfo?.color || c.accentGreen }]}>
                  {i18nText(levelInfo?.label || { pt: nivelAtual, es: nivelAtual, en: nivelAtual }, lang)}
                </Text>
                <Text style={[styles.levelSub, { color: c.textSecondary }]}>
                  {t('progresso_nivel_sub', { num: levelIdx + 1, total: LEVEL_ORDER.length })}
                </Text>
              </View>
              <View style={styles.levelRight}>
                <Text style={[styles.bigStat, { color: c.accentYellow }]}>⚡ {xp}</Text>
                <Text style={[styles.statLabel, { color: c.textSecondary }]}>{t('progresso_xp_total')}</Text>
              </View>
            </View>
          </LinearGradient>

          {/* ---- Stats row ---- */}
          <View style={styles.statsRow}>
            <View style={[styles.statBox, { backgroundColor: c.bgCard, borderColor: c.borderDefault, overflow: 'hidden' }]}>
              <LinearGradient colors={[c.accentBlue, 'transparent']} style={styles.statBoxBar} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} />
              <Text style={styles.statEmoji}>📅</Text>
              <Text style={[styles.statNum, { color: c.textPrimary }]}>S{semanaAtual}</Text>
              <Text style={[styles.statLabel, { color: c.textMuted }]}>{t('progresso_semana')}</Text>
            </View>
            <View style={[styles.statBox, { backgroundColor: c.bgCard, borderColor: c.borderDefault, overflow: 'hidden' }]}>
              <LinearGradient colors={[c.accentGreen, 'transparent']} style={styles.statBoxBar} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} />
              <Text style={styles.statEmoji}>🏋️</Text>
              <Text style={[styles.statNum, { color: c.accentGreen }]}>{progress.done}/{progress.total}</Text>
              <Text style={[styles.statLabel, { color: c.textMuted }]}>{t('progresso_treinos')}</Text>
            </View>
            <View style={[styles.statBox, { backgroundColor: c.bgCard, borderColor: c.borderDefault, overflow: 'hidden' }]}>
              <LinearGradient colors={[c.accentOrange, 'transparent']} style={styles.statBoxBar} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} />
              <Text style={styles.statEmoji}>🔥</Text>
              <Text style={[styles.statNum, { color: c.accentOrange }]}>{weeklyStreak.current}</Text>
              <Text style={[styles.statLabel, { color: c.textMuted }]}>{t('weekly_streak_short')}</Text>
            </View>
            <View style={[styles.statBox, { backgroundColor: c.bgCard, borderColor: c.borderDefault, overflow: 'hidden' }]}>
              <LinearGradient colors={[c.accentYellow, 'transparent']} style={styles.statBoxBar} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} />
              <Text style={styles.statEmoji}>📆</Text>
              <Text style={[styles.statNum, { color: c.textPrimary }]}>D{diaAtual}</Text>
              <Text style={[styles.statLabel, { color: c.textMuted }]}>{i18nText(dayLabel, lang)}</Text>
            </View>
          </View>

          {/* ---- Progresso no nível ---- */}
          <View style={[styles.progressCard, { backgroundColor: c.bgCard, borderColor: c.borderDefault }]}>
            <Text style={[styles.sectionLabel, { color: c.textMuted }]}>{t('progresso_nivel_section')}</Text>
            <ProgressBar
              progress={progress.pct}
              color={levelInfo?.color || c.accentGreen}
              height={8}
              showLabel
            />
            <Text style={[styles.progressSub, { color: c.textSecondary }]}>
              {t('progresso_pct_restantes', { pct: progress.pct, remaining: progress.total - progress.done })}
            </Text>
          </View>

          <RecordsCard
            onNewRecord={(message) => {
              setRecordToast({
                id: String(Date.now()),
                message,
                emoji: '🏆',
                type: 'celebration',
              });
              setShowRecordConfetti(true);
            }}
          />

          {/* ---- Sequência semanal ---- */}
          <View style={[styles.progressCard, { backgroundColor: c.bgCard, borderColor: c.borderDefault }]}>
            <Text style={[styles.sectionLabel, { color: c.accentOrange }]}>
              🔥 {weeklyStreak.current === 0
                ? t('weekly_streak_empty')
                : weeklyStreak.current === 1
                  ? t('weekly_streak_label_singular', { count: weeklyStreak.current })
                  : t('weekly_streak_label', { count: weeklyStreak.current })}
            </Text>
            <Text style={[styles.progressSub, { color: c.textSecondary }]}>
              {t('weekly_goal_progress', { current: weeklyStreak.thisWeekDone, goal: weeklyStreak.thisWeekGoal })}
              {' · '}
              {t('weekly_streak_daily_sub', { count: streak })}
            </Text>
            <Text style={[styles.progressSub, { color: c.textMuted }]}>
              {t('weekly_streak_rest_hint')}
            </Text>
          </View>

          {/* ---- Calendário de treinos (7×12) ---- */}
          {(() => {
            const WEEKS = 12;
            const DAYS_TOTAL = WEEKS * 7; // 84 days

            // Build lookup: date → xp (computed at component level, used here)
            const localMap = trainedMap;

            const today = new Date();
            const todayStr = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;

            // Align grid start to Monday
            const dow = today.getDay(); // 0=Sun
            const daysFromMon = (dow + 6) % 7; // 0=Mon
            const gridEnd = new Date(today);
            gridEnd.setDate(today.getDate() + (6 - daysFromMon)); // end on Sunday

            // Build 84 cells from gridEnd back
            const cells: { dateStr: string; xp: number; trained: boolean; isToday: boolean; month: number; dayOfWeek: number }[] = [];
            for (let i = DAYS_TOTAL - 1; i >= 0; i--) {
              const d = new Date(gridEnd);
              d.setDate(gridEnd.getDate() - i);
              const ds = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
              const xpVal = localMap[ds] || 0;
              cells.push({
                dateStr: ds,
                xp: xpVal,
                trained: ds in localMap,
                isToday: ds === todayStr,
                month: d.getMonth(),
                dayOfWeek: (d.getDay() + 6) % 7, // 0=Mon
              });
            }

            // Columns (weeks), rows (days Mon-Sun)
            const cols = WEEKS;
            const MONTH_ABBR = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
            const DAY_ABBR   = ['S','T','Q','Q','S','S','D'];

            function cellBg(cell: typeof cells[0]): string {
              if (!cell.trained) return '#1E2535';
              if (cell.xp >= 300) return '#00FF87';
              if (cell.xp >= 100) return '#00FF8799';
              if (cell.xp > 0)   return '#00FF8755';
              return '#00FF87'; // trained, no xp data
            }

            return (
              <View>
                <Text style={[styles.sectionTitle, { color: c.textMuted }]}>
                  {t('calendar_title')}
                </Text>
                <View style={[styles.calendarCard, { backgroundColor: c.bgCard, borderColor: c.borderDefault }]}>
                  {/* Month labels row */}
                  <View style={styles.calendarMonthRow}>
                    <View style={{ width: 14 }} />
                    {Array.from({ length: cols }, (_, ci) => {
                      const colCells = cells.slice(ci * 7, ci * 7 + 7);
                      const firstCell = colCells[0];
                      const showMonth = ci === 0 || (firstCell && firstCell.dayOfWeek === 0 && (ci === 0 || cells[(ci-1)*7]?.month !== firstCell.month));
                      return (
                        <Text key={ci} style={[styles.calendarMonthLabel, { color: c.textMuted }]}>
                          {showMonth && firstCell ? MONTH_ABBR[firstCell.month] : ''}
                        </Text>
                      );
                    })}
                  </View>

                  {/* Day rows: Mon=0 → Sun=6 */}
                  {Array.from({ length: 7 }, (_, row) => (
                    <View key={row} style={styles.calendarRow}>
                      <Text style={[styles.calendarDayLabel, { color: c.textMuted }]}>
                        {[0,2,4].includes(row) ? DAY_ABBR[row] : ''}
                      </Text>
                      {Array.from({ length: cols }, (_, col) => {
                        const cell = cells[col * 7 + row];
                        if (!cell) return <View key={col} style={styles.calendarCell} />;
                        return (
                          <View
                            key={col}
                            style={[
                              styles.calendarCell,
                              { backgroundColor: cellBg(cell) },
                              cell.isToday && styles.calendarCellToday,
                            ]}
                          />
                        );
                      })}
                    </View>
                  ))}

                  {/* Legend */}
                  <View style={styles.calendarLegend}>
                    <Text style={[{ color: c.textMuted, fontSize: 10, marginRight: 4 }]}>{t('progresso_less')}</Text>
                    {['#1E2535','#00FF8755','#00FF8799','#00FF87'].map((bg, i) => (
                      <View key={i} style={[styles.calendarCell, { backgroundColor: bg, marginHorizontal: 1 }]} />
                    ))}
                    <Text style={[{ color: c.textMuted, fontSize: 10, marginLeft: 4 }]}>{t('progresso_more')}</Text>
                  </View>
                </View>
              </View>
            );
          })()}

          {/* ---- Roadmap de níveis ---- */}
          <Text style={[styles.sectionTitle, { color: c.textMuted }]}>{t('progresso_roadmap')}</Text>
          <View style={styles.roadmap}>
            {WORKOUT_LEVELS.map((level, idx) => {
              const isCurrent = level.key === nivelAtual;
              const isPast = idx < levelIdx;
              const opacity = isCurrent ? 1 : isPast ? 0.7 : 0.3;
              return (
                <View key={level.key} style={[styles.roadmapItem, { opacity }]}>
                  <View style={[styles.roadmapDot, {
                    backgroundColor: isPast
                      ? c.accentGreen
                      : isCurrent
                        ? c.accentBlue
                        : c.textMuted,
                    borderColor: level.color,
                  }]}>
                    {isPast && <Text style={[styles.roadmapCheck, { color: c.textPrimary }]}>✓</Text>}
                    {isCurrent && <Text style={[styles.roadmapCheck, { color: c.textPrimary }]}>●</Text>}
                  </View>
                  <Text style={[styles.roadmapLabel, {
                    color: isCurrent ? level.color : c.textSecondary,
                    fontWeight: isCurrent ? '900' : '600',
                  }]}>
                    {i18nText(level.label, lang)}
                  </Text>
                  <Text style={[styles.roadmapXP, { color: c.textMuted }]}>+{level.xp} XP</Text>
                </View>
              );
            })}
          </View>

          {/* ---- Conquistas ---- */}
          <Text style={[styles.sectionTitle, { color: c.textMuted }]}>
            {t('progresso_conquistas', { done: unlockedAchievements.length, total: ACHIEVEMENTS.length })}
          </Text>
          <View style={styles.badgeGrid}>
            {ACHIEVEMENTS.map(ach => {
              const unlocked = unlockedAchievements.includes(ach.key);
              const achLabel =
                ach.key === 'semana_2' || ach.key === 'semana_4' || ach.key === 'semana_8'
                  ? t(`achievement_${ach.key}`)
                  : ach.name;
              return (
                <View key={ach.key} style={[styles.badge, { opacity: unlocked ? 1 : 0.25 }]}>
                  <Text style={styles.badgeIcon}>{ach.icon}</Text>
                  <Text style={[styles.badgeName, { color: unlocked ? c.accentYellow : c.textMuted }]}>
                    {achLabel}
                  </Text>
                </View>
              );
            })}
          </View>

          {/* ---- Bônus XP (Rewarded Ad) ---- */}
          {canShow && (
            <TouchableOpacity
              onPress={handleWatchAd}
              disabled={adLoading || adJustRewarded}
              activeOpacity={0.8}
              style={[
                styles.bonusBtn,
                {
                  backgroundColor: withOpacity(c.accentYellow, 0.1),
                  borderColor: withOpacity(c.accentYellow, 0.2),
                  borderWidth: 1,
                  opacity: adLoading ? 0.7 : 1,
                },
              ]}
            >
              {adLoading ? (
                <ActivityIndicator size="small" color={c.accentYellow} />
              ) : adJustRewarded ? (
                <Text style={[styles.bonusBtnText, { color: c.accentYellow }]}>
                  ✅ +{rewardXP} XP ganhos!
                </Text>
              ) : (
                <Text style={[styles.bonusBtnText, { color: c.accentYellow }]}>
                  {t('progresso_bonus_remaining', { xp: rewardXP, remaining })}
                </Text>
              )}
            </TouchableOpacity>
          )}

          {/* ---- Histórico ---- */}
          <Text style={[styles.sectionTitle, { color: c.textMuted }]}>{t('progresso_historico')}</Text>
          {recentHistory.length === 0 ? (
            <View style={[styles.emptyHistory, { backgroundColor: c.bgCard, borderColor: c.borderDefault }]}>
              <Text style={styles.emptyHistoryEmoji}>🏃</Text>
              <Text style={[styles.emptyText, { color: c.textMuted }]}>
                {t('progresso_empty')}
              </Text>
            </View>
          ) : (
            recentHistory.map((h, i) => (
              <View key={i} style={[styles.historyItem, { backgroundColor: c.bgCard, borderColor: c.borderDefault }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.historyId, { color: c.textSecondary }]} numberOfLines={1}>
                    {h.title || h.id.replace(/treino_|geral_|goleiro_/g, '').replace(/_/g, ' ')}
                  </Text>
                  <Text style={[styles.historyDate, { color: c.textMuted }]}>
                    {new Date(h.date).toLocaleDateString(dateLocale, { day: '2-digit', month: 'short', year: 'numeric' })}
                  </Text>
                </View>
                <Text style={[styles.historyXP, { color: c.accentYellow }]}>+{h.xp} XP</Text>
              </View>
            ))
          )}

          <View style={{ height: 40 }} />
        </View>
      </ScrollView>

      <ConfettiOverlay
        visible={showRecordConfetti}
        onComplete={() => setShowRecordConfetti(false)}
      />
      {recordToast && (
        <Toast toast={recordToast} onDismiss={() => setRecordToast(null)} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { paddingBottom: 40 },
  content: { padding: 16 },

  title: { fontSize: 20, fontWeight: '900', marginBottom: 16 },

  // Level card
  levelCard: { borderWidth: 1, borderRadius: 16, padding: 16, marginBottom: 12 },
  levelRow: { flexDirection: 'row', alignItems: 'center' },
  levelLabel: { fontSize: 9, fontWeight: '700', letterSpacing: 2, textTransform: 'uppercase' },
  levelName: { fontSize: 20, fontWeight: '900', marginTop: 2 },
  levelSub: { fontSize: 10, marginTop: 2 },
  levelRight: { alignItems: 'flex-end' },
  bigStat: { fontSize: 18, fontWeight: '900' },

  // Stats row
  statsRow: { flexDirection: 'row', gap: 6, marginBottom: 12 },
  statBox: { flex: 1, borderWidth: 1, borderRadius: 12, padding: 10, alignItems: 'center', gap: 2 },
  statBoxBar: { position: 'absolute', top: 0, left: 0, right: 0, height: 3 },
  statEmoji: { fontSize: 16 },
  statNum: { fontSize: 14, fontWeight: '900' },
  statLabel: { fontSize: 8, textTransform: 'uppercase' },

  // Progress card
  progressCard: { borderWidth: 1, borderRadius: 14, padding: 14, marginBottom: 14, gap: 8 },
  progressSub: { fontSize: 10 },

  // Calendar
  calendarCard: { borderWidth: 1, borderRadius: 14, padding: 12, marginBottom: 12 },
  calendarMonthRow: { flexDirection: 'row', marginBottom: 2, alignItems: 'center' },
  calendarMonthLabel: { width: 15, fontSize: 7, textAlign: 'center', fontWeight: '600' },
  calendarRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 3 },
  calendarDayLabel: { width: 14, fontSize: 9, fontWeight: '600', textAlign: 'right', marginRight: 2 },
  calendarCell: { width: 12, height: 12, borderRadius: 3, marginHorizontal: 1.5 },
  calendarCellToday: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.6)' },
  calendarLegend: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 8 },

  // Section
  sectionTitle: { fontSize: 10, fontWeight: '700', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 8, marginTop: 8 },
  sectionLabel: { fontSize: 9, fontWeight: '700', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 6 },

  // Roadmap
  roadmap: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 14, paddingHorizontal: 8 },
  roadmapItem: { alignItems: 'center', gap: 4 },
  roadmapDot: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  roadmapCheck: { fontSize: 10, fontWeight: '900' },
  roadmapLabel: { fontSize: 9 },
  roadmapXP: { fontSize: 9 },

  // Badges
  badgeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  badge: { alignItems: 'center', width: 64 },
  badgeIcon: { fontSize: 26, marginBottom: 2 },
  badgeName: { fontSize: 9, textAlign: 'center', fontWeight: '600' },

  // Bonus
  bonusBtn: { borderRadius: 12, padding: 14, alignItems: 'center', marginBottom: 14 },
  bonusBtnText: { fontSize: 13, fontWeight: '700' },

  // History
  historyItem: { borderWidth: 1, borderRadius: 10, padding: 10, marginBottom: 4, flexDirection: 'row', alignItems: 'center' },
  historyId: { fontSize: 11, fontWeight: '700' },
  historyDate: { fontSize: 9, marginTop: 1 },
  historyXP: { fontSize: 12, fontWeight: '900' },

  emptyText: { fontSize: 12, textAlign: 'center', padding: 16 },
  emptyHistory: { borderWidth: 1, borderRadius: 14, padding: 20, alignItems: 'center', gap: 6, marginBottom: 8 },
  emptyHistoryEmoji: { fontSize: 28 },
});
