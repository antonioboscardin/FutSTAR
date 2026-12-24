// FutStar — Meus Recordes Card
// Lista dos 5 desafios locais, modal de entrada com validação e minigráfico das últimas 8 marcas

import { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Alert,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useAppContext } from '../store/progress';
import { withOpacity } from '../constants/theme';
import { t } from '../i18n';
import {
  RECORD_CHALLENGES,
  type RecordChallenge,
  type RecordChallengeId,
} from '../data/records';
import {
  addRecord,
  getHistory,
  markRecordVerified,
  type RecordEntry,
} from '../services/records';
import { getParentSettings } from '../services/parentSettings';
import PinPromptModal from './PinPromptModal';
import Toast, { type ToastData } from './Toast';
import ConfettiOverlay from './ConfettiOverlay';

type RecordsMap = Partial<Record<RecordChallengeId, RecordEntry[]>>;

interface RecordsCardProps {
  onNewRecord?: (message: string) => void;
}

function formatRecordValue(
  value: number | null,
  unit: RecordChallenge['unit'],
  locale: string,
): string {
  if (value === null) return '—';
  if (unit === 'seconds') {
    const fixed = value.toFixed(1);
    return `${locale === 'en' ? fixed : fixed.replace('.', ',')}s`;
  }
  return String(Math.round(value));
}

function formatShortDate(isoDate: string, locale: string): string {
  try {
    const d = new Date(isoDate);
    if (isNaN(d.getTime())) return '—';
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    return locale === 'en' ? `${month}/${day}` : `${day}/${month}`;
  } catch {
    return '—';
  }
}

function getBestEntryFromHistory(
  entries: RecordEntry[],
  better: RecordChallenge['better'],
): RecordEntry | null {
  if (entries.length === 0) return null;
  let best = entries[0];
  for (let i = 1; i < entries.length; i++) {
    const e = entries[i];
    if (better === 'lower' ? e.value < best.value : e.value > best.value) {
      best = e;
    }
  }
  return best;
}

function getBestFromHistory(
  entries: RecordEntry[],
  better: RecordChallenge['better'],
): number | null {
  return getBestEntryFromHistory(entries, better)?.value ?? null;
}

function getVariation(
  entries: RecordEntry[],
  better: RecordChallenge['better'],
  accentGreen: string,
  accentRed: string,
  textMuted: string,
): { arrow: string; color: string } {
  if (entries.length < 2) {
    return { arrow: '—', color: textMuted };
  }
  const prev = entries[entries.length - 2].value;
  const last = entries[entries.length - 1].value;
  if (last === prev) {
    return { arrow: '=', color: textMuted };
  }
  const improved = better === 'lower' ? last < prev : last > prev;
  const arrow = last > prev ? '↑' : '↓';
  return { arrow, color: improved ? accentGreen : accentRed };
}

export default function RecordsCard({ onNewRecord }: RecordsCardProps) {
  const router = useRouter();
  const { theme, locale, xp, treinosConcluidos } = useAppContext();
  const c = theme.colors;

  const [recordsMap, setRecordsMap] = useState<RecordsMap>({});
  const [chartChallengeId, setChartChallengeId] = useState<RecordChallengeId>('embaixadinhas');
  const [modalChallenge, setModalChallenge] = useState<RecordChallenge | null>(null);
  const [inputText, setInputText] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [pendingVerify, setPendingVerify] = useState<{
    id: RecordChallengeId;
    date: string;
  } | null>(null);

  // Fallback local celebration state when used standalone without onNewRecord
  const [localToast, setLocalToast] = useState<ToastData | null>(null);
  const [localConfetti, setLocalConfetti] = useState(false);

  const loadAll = useCallback(async () => {
    const entries = await Promise.all(
      RECORD_CHALLENGES.map(async (ch) => [ch.id, await getHistory(ch.id)] as const),
    );
    const nextMap: RecordsMap = {};
    for (const [id, list] of entries) {
      nextMap[id] = list;
    }
    setRecordsMap(nextMap);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadAll();
    }, [loadAll]),
  );

  // Reload if global progress state is reset
  useEffect(() => {
    if (xp === 0 && treinosConcluidos.length === 0) {
      loadAll();
    }
  }, [xp, treinosConcluidos.length, loadAll]);

  const openModal = (challenge: RecordChallenge) => {
    setModalChallenge(challenge);
    setInputText('');
    setErrorMsg(null);
  };

  const closeModal = () => {
    if (saving) return;
    setModalChallenge(null);
    setInputText('');
    setErrorMsg(null);
  };

  const parseAndValidateInput = (
    raw: string,
    challenge: RecordChallenge,
  ): { value?: number; error?: string } => {
    const trimmed = raw.trim();
    if (!trimmed) {
      return { error: t('records_error_empty') };
    }

    if (challenge.unit === 'seconds') {
      const minVal = challenge.min ?? 0.1;
      if (!/^\d+([.,]\d+)?$/.test(trimmed)) {
        if (/^-\d/.test(trimmed)) {
          return {
            error: t('records_error_range_seconds', { min: minVal, max: challenge.max }),
          };
        }
        return { error: t('records_error_invalid') };
      }
      if (/[.,]\d{2,}$/.test(trimmed)) {
        return { error: t('records_error_decimals') };
      }
      const normalized = Number(trimmed.replace(',', '.'));
      if (!Number.isFinite(normalized) || normalized < minVal || normalized > challenge.max) {
        return {
          error: t('records_error_range_seconds', { min: minVal, max: challenge.max }),
        };
      }
      return { value: Math.round(normalized * 10) / 10 };
    }

    if (!/^\d+$/.test(trimmed)) {
      if (/^-\d+$/.test(trimmed)) {
        return { error: t('records_error_range_count', { max: challenge.max }) };
      }
      return { error: t('records_error_invalid') };
    }
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > challenge.max) {
      return { error: t('records_error_range_count', { max: challenge.max }) };
    }
    return { value: parsed };
  };

  const commitSave = async (challenge: RecordChallenge, value: number) => {
    setSaving(true);
    try {
      const result = await addRecord(challenge.id, value);
      await loadAll();
      setChartChallengeId(challenge.id);
      setModalChallenge(null);
      setInputText('');
      setErrorMsg(null);

      // Show Toast + Confetti only when improving an existing record
      if (result.isNewBest && result.previousBest !== null) {
        const msg = t('records_new_record');
        if (onNewRecord) {
          onNewRecord(msg);
        } else {
          setLocalToast({
            id: String(Date.now()),
            message: msg,
            emoji: '🏆',
            type: 'celebration',
          });
          setLocalConfetti(true);
        }
      }
    } catch {
      setErrorMsg(t('records_error_invalid'));
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async () => {
    if (!modalChallenge || saving) return;

    const { value, error } = parseAndValidateInput(inputText, modalChallenge);
    if (error || value === undefined) {
      setErrorMsg(error || t('records_error_invalid'));
      return;
    }

    const previousBest = getBestFromHistory(
      recordsMap[modalChallenge.id] ?? [],
      modalChallenge.better,
    );
    const isExtremeJump =
      previousBest !== null &&
      previousBest > 0 &&
      (modalChallenge.better === 'lower'
        ? value < previousBest / 2
        : value > previousBest * 2);

    if (isExtremeJump) {
      const challengeToSave = modalChallenge;
      Alert.alert(
        t('records_confirm_jump_title'),
        t('records_confirm_jump_msg', {
          value: formatRecordValue(value, challengeToSave.unit, locale),
          best: formatRecordValue(previousBest, challengeToSave.unit, locale),
        }),
        [
          { text: t('cancel'), style: 'cancel' },
          {
            text: t('records_save'),
            onPress: () => {
              commitSave(challengeToSave, value);
            },
          },
        ],
      );
      return;
    }

    await commitSave(modalChallenge, value);
  };

  const handleRequestVerifyBest = async (
    challenge: RecordChallenge,
    bestEntry: RecordEntry,
  ) => {
    if (bestEntry.verified) return;
    const settings = await getParentSettings();
    if (!settings.pin) {
      Alert.alert(
        t('records_verify_no_pin_title'),
        t('records_verify_no_pin_msg'),
        [
          { text: t('cancel'), style: 'cancel' },
          {
            text: t('records_verify_open_parents'),
            onPress: () => router.push('/area-pais' as any),
          },
        ],
      );
      return;
    }
    setPendingVerify({ id: challenge.id, date: bestEntry.date });
  };

  const handlePinVerifiedForRecord = async () => {
    const target = pendingVerify;
    setPendingVerify(null);
    if (!target) return;
    await markRecordVerified(target.id, target.date);
    await loadAll();
  };

  const chartChallenge =
    RECORD_CHALLENGES.find(ch => ch.id === chartChallengeId) || RECORD_CHALLENGES[0];
  const chartHistory = (recordsMap[chartChallenge.id] ?? []).slice(-8);
  const chartBest = getBestFromHistory(recordsMap[chartChallenge.id] ?? [], chartChallenge.better);
  const chartMax = chartHistory.reduce((acc, item) => Math.max(acc, item.value), 0);

  return (
    <View>
      <Text style={[styles.sectionTitle, { color: c.textMuted }]}>
        {t('records_title')}
      </Text>

      <View style={[styles.card, { backgroundColor: c.bgCard, borderColor: c.borderDefault }]}>
        <Text style={[styles.subtitle, { color: c.textSecondary }]}>
          {t('records_subtitle')}
        </Text>

        {/* Table Header */}
        <View style={[styles.tableHeader, { borderBottomColor: withOpacity(c.borderDefault, 0.7) }]}>
          <Text style={[styles.colNameHeader, { color: c.textMuted }]}> </Text>
          <Text style={[styles.colValHeader, { color: c.textMuted }]}>
            {t('records_best_label')}
          </Text>
          <Text style={[styles.colValHeader, { color: c.textMuted }]}>
            {t('records_last_label')}
          </Text>
          <Text style={[styles.colTrendHeader, { color: c.textMuted }]}>
            {t('records_trend_label')}
          </Text>
        </View>

        {/* 5 Challenge Rows */}
        {RECORD_CHALLENGES.map((challenge, idx) => {
          const history = recordsMap[challenge.id] ?? [];
          const bestEntry = getBestEntryFromHistory(history, challenge.better);
          const best = bestEntry?.value ?? null;
          const last = history.length > 0 ? history[history.length - 1].value : null;
          const variation = getVariation(
            history,
            challenge.better,
            c.accentGreen,
            c.accentRed,
            c.textMuted,
          );
          const isLastRow = idx === RECORD_CHALLENGES.length - 1;

          return (
            <TouchableOpacity
              key={challenge.id}
              onPress={() => openModal(challenge)}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel={t('records_row_a11y', { name: t(challenge.nameKey) })}
              style={[
                styles.row,
                !isLastRow && { borderBottomWidth: 1, borderBottomColor: withOpacity(c.borderDefault, 0.45) },
              ]}
            >
              <View style={styles.colName}>
                <Text style={[styles.rowTitle, { color: c.textPrimary }]} numberOfLines={1}>
                  {t(challenge.nameKey)}
                </Text>
                {challenge.unit === 'seconds' && (
                  <Text style={[styles.rowUnitHint, { color: c.textMuted }]}>
                    {t('records_unit_seconds_hint')}
                  </Text>
                )}
                {bestEntry && (
                  bestEntry.verified ? (
                    <View
                      style={[
                        styles.verifiedBadge,
                        {
                          backgroundColor: withOpacity(c.accentGreen, 0.14),
                          borderColor: withOpacity(c.accentGreen, 0.35),
                        },
                      ]}
                    >
                      <Text style={[styles.verifiedBadgeText, { color: c.accentGreen }]}>
                        ✓ {t('records_verified_badge')}
                      </Text>
                    </View>
                  ) : (
                    <TouchableOpacity
                      onPress={(e) => {
                        e.stopPropagation();
                        handleRequestVerifyBest(challenge, bestEntry);
                      }}
                      activeOpacity={0.75}
                      hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                      accessibilityRole="button"
                      accessibilityLabel={t('records_verify_btn')}
                      style={[
                        styles.verifyActionBtn,
                        {
                          backgroundColor: withOpacity(c.accentBlue, 0.10),
                          borderColor: withOpacity(c.accentBlue, 0.28),
                        },
                      ]}
                    >
                      <Text style={[styles.verifyActionText, { color: c.accentBlue }]}>
                        {t('records_verify_btn')}
                      </Text>
                    </TouchableOpacity>
                  )
                )}
              </View>

              <Text style={[styles.colVal, { color: best !== null ? c.accentYellow : c.textMuted }]}>
                {formatRecordValue(best, challenge.unit, locale)}
              </Text>

              <Text style={[styles.colVal, { color: last !== null ? c.textPrimary : c.textMuted }]}>
                {formatRecordValue(last, challenge.unit, locale)}
              </Text>

              <Text style={[styles.colTrend, { color: variation.color }]}>
                {variation.arrow}
              </Text>
            </TouchableOpacity>
          );
        })}

        {/* Mini-chart of last 8 marks (View-based, SleepChart style) */}
        <View style={[styles.chartBox, { backgroundColor: c.bgElevated, borderColor: c.borderDefault }]}>
          <View style={styles.chartPillsRow}>
            {RECORD_CHALLENGES.map(ch => {
              const selected = ch.id === chartChallenge.id;
              return (
                <TouchableOpacity
                  key={ch.id}
                  onPress={() => setChartChallengeId(ch.id)}
                  activeOpacity={0.75}
                  accessibilityRole="button"
                  accessibilityLabel={t('records_chart_tab_a11y', { name: t(ch.nameKey) })}
                  style={[
                    styles.chartPill,
                    {
                      backgroundColor: selected
                        ? withOpacity(c.accentGreen, 0.16)
                        : withOpacity(c.bgCard, 0.8),
                      borderColor: selected ? c.accentGreen : c.borderDefault,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.chartPillText,
                      { color: selected ? c.accentGreen : c.textMuted },
                    ]}
                    numberOfLines={1}
                  >
                    {t(ch.nameKey)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {chartHistory.length === 0 ? (
            <Text style={[styles.chartEmpty, { color: c.textMuted }]}>
              {t('records_chart_empty')}
            </Text>
          ) : (
            <View style={styles.chartArea}>
              <Text style={[styles.chartTitle, { color: c.accentBlue }]}>
                📊 {t(chartChallenge.nameKey)} · {t('records_chart_title', { count: chartHistory.length })}
              </Text>
              {chartHistory.map((entry, idx) => {
                const isBest = chartBest !== null && entry.value === chartBest;
                const isLatest = idx === chartHistory.length - 1;
                const pct =
                  chartMax > 0
                    ? Math.max((entry.value / chartMax) * 100, entry.value > 0 ? 8 : 0)
                    : 0;
                const barColor = isBest
                  ? c.accentGreen
                  : isLatest
                    ? c.accentBlue
                    : c.accentCyan;

                return (
                  <View key={`${entry.date}-${idx}`} style={styles.barRow}>
                    <Text
                      style={[
                        styles.barLabel,
                        {
                          color: isLatest ? c.accentBlue : c.textMuted,
                          fontWeight: isLatest ? '800' : '600',
                        },
                      ]}
                    >
                      {formatShortDate(entry.date, locale)}
                    </Text>

                    <View style={[styles.barTrack, { backgroundColor: withOpacity(c.borderDefault, 0.35) }]}>
                      {pct > 0 && (
                        <View
                          style={[
                            styles.barFill,
                            {
                              width: `${pct}%`,
                              backgroundColor: withOpacity(barColor, 0.72),
                              borderColor: withOpacity(barColor, 0.35),
                            },
                          ]}
                        />
                      )}
                    </View>

                    <Text
                      style={[
                        styles.barValue,
                        {
                          color: isBest ? c.accentGreen : c.textSecondary,
                          fontWeight: isBest ? '900' : '700',
                        },
                      ]}
                    >
                      {formatRecordValue(entry.value, chartChallenge.unit, locale)}
                    </Text>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </View>

      {/* Input Modal */}
      <Modal
        visible={modalChallenge !== null}
        transparent
        animationType="fade"
        onRequestClose={closeModal}
      >
        <KeyboardAvoidingView
          style={[styles.modalOverlay, { backgroundColor: c.bgOverlay }]}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={closeModal} />
          {modalChallenge && (
            <View style={[styles.modalCard, { backgroundColor: c.bgCard, borderColor: c.borderActive }]}>
              <Text style={[styles.modalTitle, { color: c.textPrimary }]}>
                {t(modalChallenge.nameKey)}
              </Text>
              <Text style={[styles.modalHint, { color: c.textSecondary }]}>
                {t(modalChallenge.hintKey)}
              </Text>

              <Text style={[styles.inputLabel, { color: c.textMuted }]}>
                {t('records_input_label')}
              </Text>
              <TextInput
                value={inputText}
                onChangeText={(txt) => {
                  setInputText(txt);
                  if (errorMsg) setErrorMsg(null);
                }}
                keyboardType={modalChallenge.unit === 'seconds' ? 'decimal-pad' : 'number-pad'}
                placeholder={
                  modalChallenge.unit === 'seconds'
                    ? t('records_placeholder_seconds', {
                        min: modalChallenge.min ?? 3,
                        max: modalChallenge.max,
                      })
                    : t('records_placeholder_count', { max: modalChallenge.max })
                }
                placeholderTextColor={c.textMuted}
                maxLength={8}
                autoFocus
                returnKeyType="done"
                onSubmitEditing={handleSave}
                style={[
                  styles.input,
                  {
                    backgroundColor: c.bgInput,
                    color: c.textPrimary,
                    borderColor: errorMsg ? c.accentRed : c.borderActive,
                  },
                ]}
              />

              {errorMsg ? (
                <Text style={[styles.errorText, { color: c.accentRed }]}>{errorMsg}</Text>
              ) : null}

              <View style={styles.modalBtnRow}>
                <TouchableOpacity
                  onPress={closeModal}
                  disabled={saving}
                  activeOpacity={0.75}
                  accessibilityRole="button"
                  accessibilityLabel={t('cancel')}
                  style={[
                    styles.modalBtn,
                    { backgroundColor: c.bgElevated, borderColor: c.borderDefault },
                  ]}
                >
                  <Text style={[styles.modalBtnText, { color: c.textSecondary }]}>
                    {t('cancel')}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleSave}
                  disabled={saving}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityLabel={t('records_save')}
                  style={[
                    styles.modalBtn,
                    { backgroundColor: c.accentGreen, borderColor: c.accentGreen },
                  ]}
                >
                  <Text style={[styles.modalBtnText, { color: c.textInverse }]}>
                    {t('records_save')}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </KeyboardAvoidingView>
      </Modal>

      {/* PIN Verification Modal for parent-verified badge */}
      <PinPromptModal
        visible={pendingVerify !== null}
        subtitle={t('records_verify_pin_subtitle')}
        colors={c}
        onVerified={handlePinVerifiedForRecord}
        onCancel={() => setPendingVerify(null)}
      />

      {/* Standalone celebration overlay if parent doesn't supply onNewRecord */}
      {!onNewRecord && (localConfetti || localToast) && (
        <Modal
          visible
          transparent
          statusBarTranslucent
          animationType="none"
          onRequestClose={() => {
            setLocalConfetti(false);
            setLocalToast(null);
          }}
        >
          <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
            <ConfettiOverlay
              visible={localConfetti}
              onComplete={() => setLocalConfetti(false)}
            />
            {localToast && (
              <Toast toast={localToast} onDismiss={() => setLocalToast(null)} />
            )}
          </View>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  sectionTitle: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginBottom: 8,
    marginTop: 8,
  },
  card: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
  },
  subtitle: {
    fontSize: 11,
    marginBottom: 10,
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 6,
    borderBottomWidth: 1,
  },
  colNameHeader: {
    flex: 1,
    fontSize: 9,
    fontWeight: '700',
  },
  colValHeader: {
    width: 60,
    textAlign: 'right',
    fontSize: 9,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  colTrendHeader: {
    width: 52,
    textAlign: 'center',
    fontSize: 9,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
  },
  colName: {
    flex: 1,
    paddingRight: 8,
  },
  rowTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  rowUnitHint: {
    fontSize: 9,
    marginTop: 2,
  },
  verifiedBadge: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginTop: 4,
  },
  verifiedBadgeText: {
    fontSize: 9,
    fontWeight: '800',
  },
  verifyActionBtn: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 3,
    marginTop: 4,
  },
  verifyActionText: {
    fontSize: 9,
    fontWeight: '700',
  },
  colVal: {
    width: 60,
    textAlign: 'right',
    fontSize: 13,
    fontWeight: '800',
  },
  colTrend: {
    width: 52,
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '900',
  },
  chartBox: {
    marginTop: 12,
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
  },
  chartPillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 10,
  },
  chartPill: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  chartPillText: {
    fontSize: 10,
    fontWeight: '700',
  },
  chartEmpty: {
    fontSize: 11,
    textAlign: 'center',
    paddingVertical: 12,
  },
  chartArea: {
    gap: 6,
  },
  chartTitle: {
    fontSize: 10,
    fontWeight: '800',
    marginBottom: 4,
  },
  barRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  barLabel: {
    width: 40,
    fontSize: 10,
  },
  barTrack: {
    flex: 1,
    height: 12,
    borderRadius: 6,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 6,
    borderWidth: 1,
  },
  barValue: {
    width: 52,
    textAlign: 'right',
    fontSize: 11,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    borderWidth: 1,
    borderRadius: 18,
    padding: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '900',
    marginBottom: 6,
  },
  modalHint: {
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  input: {
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 18,
    fontWeight: '800',
  },
  errorText: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 6,
  },
  modalBtnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
  },
  modalBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBtnText: {
    fontSize: 14,
    fontWeight: '800',
  },
});
