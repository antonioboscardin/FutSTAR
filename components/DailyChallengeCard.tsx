// FutStar — Cartão do Desafio do Dia com cronômetro baseado em horário de início
// Persiste conclusão local em futstar_daily_challenge_done_v1 e grava Firestore em segundo plano

import { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  AppState,
  ActivityIndicator,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { withOpacity, type ThemeColors } from '../constants/theme';
import { getDailyChallenge } from '../data/dailyChallenges';
import { getCurrentLocale, t } from '../i18n';
import { db } from '../services/firebase';
import { useAppContext } from '../store/progress';
import { useUid } from '../hooks/useUid';
import { toLocalDateString } from '../utils/sleepDates';

type Lang = 'pt' | 'es' | 'en';

export const DAILY_CHALLENGE_DONE_KEY = 'futstar_daily_challenge_done_v1';
const TIMER_STORAGE_KEY = 'futstar_daily_challenge_timer_v1';

const doneListeners = new Set<(dates: string[]) => void>();

export function subscribeDailyChallengeDone(cb: (dates: string[]) => void): () => void {
  doneListeners.add(cb);
  return () => {
    doneListeners.delete(cb);
  };
}

function notifyDoneListeners(dates: string[]): void {
  doneListeners.forEach((cb) => {
    try {
      cb(dates);
    } catch {}
  });
}

interface StoredTimer {
  date: string;
  challengeId: string;
  startedAtMs: number;
  durationMs: number;
}

export async function getDailyChallengeDoneDates(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(DAILY_CHALLENGE_DONE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string')
      : [];
  } catch {
    return [];
  }
}

async function saveDoneDate(dateStr: string): Promise<boolean> {
  const existing = await getDailyChallengeDoneDates();
  if (existing.includes(dateStr)) return false;
  const next = [...existing, dateStr].slice(-30);
  await AsyncStorage.setItem(DAILY_CHALLENGE_DONE_KEY, JSON.stringify(next));
  notifyDoneListeners(next);
  return true;
}

function formatRemaining(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

interface DailyChallengeCardProps {
  colors: ThemeColors;
}

export default function DailyChallengeCard({ colors: c }: DailyChallengeCardProps) {
  const { addBonusXP } = useAppContext();
  const uid = useUid();
  const lang = ((getCurrentLocale() || 'pt') as Lang);

  const now = new Date();
  const todayStr = toLocalDateString(now);
  const challenge = getDailyChallenge(now);
  const durationMs = challenge.durationMin * 60 * 1000;

  const [loading, setLoading] = useState(true);
  const [done, setDone] = useState(false);
  const [startedAtMs, setStartedAtMs] = useState<number | null>(null);
  const [remainingMs, setRemainingMs] = useState<number>(durationMs);
  const [saving, setSaving] = useState(false);

  // Carrega primeiro do aparelho e já mostra o cartão; Firestore roda depois sem segurar
  useEffect(() => {
    let active = true;

    (async () => {
      const doneDates = await getDailyChallengeDoneDates();
      if (!active) return;

      const alreadyDoneLocal = doneDates.includes(todayStr);
      if (alreadyDoneLocal) {
        setDone(true);
        setLoading(false);
        return;
      }

      try {
        const rawTimer = await AsyncStorage.getItem(TIMER_STORAGE_KEY);
        if (rawTimer && active) {
          const parsed = JSON.parse(rawTimer) as Partial<StoredTimer>;
          if (
            parsed.date === todayStr &&
            parsed.challengeId === challenge.id &&
            typeof parsed.startedAtMs === 'number' &&
            Number.isFinite(parsed.startedAtMs)
          ) {
            setStartedAtMs(parsed.startedAtMs);
            setRemainingMs(
              Math.max(0, durationMs - (Date.now() - parsed.startedAtMs)),
            );
          } else {
            AsyncStorage.removeItem(TIMER_STORAGE_KEY).catch(() => {});
          }
        }
      } catch {}

      if (active) setLoading(false);

      if (db && uid) {
        getDoc(doc(db, 'challenge_completions', `${uid}_${todayStr}`))
          .then(async (snap) => {
            if (!active || !snap.exists()) return;
            await saveDoneDate(todayStr).catch(() => {});
            if (!active) return;
            setDone(true);
            setStartedAtMs(null);
          })
          .catch(() => {});
      }
    })();

    return () => {
      active = false;
    };
  }, [todayStr, challenge.id, durationMs, uid]);

  // Atualiza cronômetro pelo horário de início (sobrevive a minimização)
  useEffect(() => {
    if (startedAtMs === null || done) return;

    const updateRemaining = () => {
      const left = Math.max(0, durationMs - (Date.now() - startedAtMs));
      setRemainingMs(left);
    };

    updateRemaining();
    const intervalId = setInterval(updateRemaining, 1000);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') updateRemaining();
    });

    return () => {
      clearInterval(intervalId);
      sub.remove();
    };
  }, [startedAtMs, durationMs, done]);

  const handleStart = useCallback(async () => {
    if (done || startedAtMs !== null) return;
    const start = Date.now();
    setStartedAtMs(start);
    setRemainingMs(durationMs);
    try {
      const payload: StoredTimer = {
        date: todayStr,
        challengeId: challenge.id,
        startedAtMs: start,
        durationMs,
      };
      await AsyncStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(payload));
    } catch {}
  }, [done, startedAtMs, durationMs, todayStr, challenge.id]);

  const handleCancel = useCallback(async () => {
    setStartedAtMs(null);
    setRemainingMs(durationMs);
    try {
      await AsyncStorage.removeItem(TIMER_STORAGE_KEY);
    } catch {}
  }, [durationMs]);

  const handleComplete = useCallback(async () => {
    if (saving || done || remainingMs > 0) return;
    setSaving(true);
    try {
      const newlyRecorded = await saveDoneDate(todayStr);
      await AsyncStorage.removeItem(TIMER_STORAGE_KEY).catch(() => {});

      if (newlyRecorded) {
        await addBonusXP(50);
      }

      setDone(true);
      setStartedAtMs(null);

      // Sincroniza no Firestore em segundo plano sem travar a criança
      if (db && uid) {
        const docId = `${uid}_${todayStr}`;
        setDoc(doc(db, 'challenge_completions', docId), {
          userId: uid,
          date: todayStr,
          challengeId: challenge.id,
          xp: 50,
          completedAt: serverTimestamp(),
        }).catch((err) => {
          console.warn('[DailyChallenge] background save failed:', err);
        });
      }
    } finally {
      setSaving(false);
    }
  }, [saving, done, remainingMs, todayStr, addBonusXP, uid, challenge.id]);

  const pillColor =
    challenge.difficulty === 1
      ? c.accentGreen
      : challenge.difficulty === 2
        ? c.accentYellow
        : c.accentRed;
  const pillLabel =
    challenge.difficulty === 1
      ? t('daily_challenge_easy')
      : challenge.difficulty === 2
        ? t('daily_challenge_medium')
        : t('daily_challenge_hard');

  if (loading) {
    return (
      <View
        style={[
          styles.card,
          { backgroundColor: c.bgCard, borderColor: c.borderDefault },
        ]}
      >
        <ActivityIndicator size="small" color={c.accentGreen} />
      </View>
    );
  }

  if (done) {
    return (
      <View
        style={[
          styles.cardDone,
          {
            backgroundColor: c.bgCard,
            borderColor: withOpacity(c.accentGreen, 0.35),
          },
        ]}
      >
        <Text style={[styles.doneTitle, { color: c.accentGreen }]}>
          {t('daily_challenge_done')}
        </Text>
        <Text style={[styles.doneSubtitle, { color: c.textSecondary }]}>
          {challenge.name[lang]} · {t('daily_challenge_xp', { xp: 50 })}
        </Text>
      </View>
    );
  }

  const isRunning = startedAtMs !== null;
  const timerFinished = isRunning && remainingMs === 0;
  const elapsedPct = isRunning
    ? Math.min(1, Math.max(0, (durationMs - remainingMs) / durationMs))
    : 0;

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: c.bgCard, borderColor: c.borderDefault },
      ]}
    >
      <View
        style={[
          styles.pill,
          { backgroundColor: withOpacity(pillColor, 0.14) },
        ]}
      >
        <Text style={[styles.pillText, { color: pillColor }]}>{pillLabel}</Text>
      </View>

      <Text style={[styles.label, { color: c.textMuted }]}>
        {t('daily_challenge_label')}
      </Text>
      <Text style={[styles.name, { color: c.textPrimary }]}>
        {challenge.name[lang]}
      </Text>
      <Text style={[styles.howTo, { color: c.textSecondary }]}>
        {challenge.howTo[lang]}
      </Text>

      <View
        style={[styles.separator, { backgroundColor: c.borderDefault }]}
      />

      <Text style={[styles.meta, { color: c.textMuted }]}>
        ⏱ {t('daily_challenge_meta', { min: challenge.durationMin })}  •  🎯 +50 XP
      </Text>

      {!isRunning ? (
        <TouchableOpacity
          onPress={handleStart}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel={t('daily_challenge_start')}
          style={[styles.primaryBtn, { backgroundColor: c.accentGreen }]}
        >
          <Text style={[styles.primaryBtnText, { color: c.textInverse }]}>
            ▶ {t('daily_challenge_start')}
          </Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.timerBox}>
          <Text
            style={[
              styles.timerText,
              { color: timerFinished ? c.accentGreen : c.textPrimary },
            ]}
          >
            {formatRemaining(remainingMs)}
          </Text>

          <View style={[styles.progressTrack, { backgroundColor: c.bgElevated }]}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${elapsedPct * 100}%` as any,
                  backgroundColor: c.accentGreen,
                },
              ]}
            />
          </View>

          <Text style={[styles.timerHint, { color: timerFinished ? c.accentGreen : c.textMuted }]}>
            {timerFinished
              ? t('daily_challenge_timer_ready')
              : t('daily_challenge_timer_wait')}
          </Text>

          <View style={styles.timerBtnRow}>
            <TouchableOpacity
              onPress={handleCancel}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel={t('daily_challenge_cancel')}
              style={[
                styles.cancelBtn,
                {
                  backgroundColor: c.bgElevated,
                  borderColor: c.borderDefault,
                },
              ]}
            >
              <Text style={[styles.cancelBtnText, { color: c.textSecondary }]}>
                {t('daily_challenge_cancel')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleComplete}
              disabled={!timerFinished || saving}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel={t('daily_challenge_complete_btn')}
              style={[
                styles.completeBtn,
                {
                  backgroundColor: timerFinished ? c.accentGreen : c.bgElevated,
                  borderColor: timerFinished ? c.accentGreen : c.borderDefault,
                  opacity: timerFinished ? 1 : 0.55,
                },
              ]}
            >
              {saving ? (
                <ActivityIndicator size="small" color={c.textInverse} />
              ) : (
                <Text
                  style={[
                    styles.completeBtnText,
                    { color: timerFinished ? c.textInverse : c.textMuted },
                  ]}
                >
                  {t('daily_challenge_complete_btn')}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  cardDone: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
  },
  pill: {
    alignSelf: 'flex-start',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginBottom: 8,
  },
  pillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  label: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  name: {
    fontSize: 19,
    fontWeight: '900',
    marginBottom: 6,
  },
  howTo: {
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 12,
  },
  separator: {
    height: 1,
    marginBottom: 10,
  },
  meta: {
    fontSize: 12,
    marginBottom: 14,
  },
  primaryBtn: {
    borderRadius: 12,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  primaryBtnText: {
    fontWeight: '800',
    fontSize: 15,
  },
  timerBox: {
    gap: 10,
  },
  timerText: {
    fontSize: 32,
    fontWeight: '900',
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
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
  timerHint: {
    fontSize: 12,
    textAlign: 'center',
    fontWeight: '600',
  },
  timerBtnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 2,
  },
  cancelBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  completeBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  completeBtnText: {
    fontSize: 14,
    fontWeight: '800',
  },
  doneTitle: {
    fontWeight: '800',
    fontSize: 16,
    marginBottom: 4,
  },
  doneSubtitle: {
    fontSize: 13,
  },
});
