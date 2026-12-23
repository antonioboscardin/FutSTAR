// FutStar — Tela Área dos Pais
// Protegida por PIN de 4 dígitos + recuperação por código de 6 dígitos (oculto antes da autenticação)
// Notificações com seletor de horário nativo, Técnico Virtual e controles parentais

import { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, ActivityIndicator,
  TouchableOpacity, TextInput, Alert, Switch, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useAppContext } from '../store/progress';
import { PHASES } from '../data/phases';
import { ACHIEVEMENTS } from '../data/achievements';
import { withOpacity } from '../constants/theme';
import ProgressBar from '../components/ProgressBar';
import BackButton from '../components/BackButton';
import PinSetupView from '../components/PinSetupView';
import { getOrCreateParentCode, regenerateParentCode, type ParentAccess } from '../services/parentAccess';
import {
  getParentSettings, saveParentSettings, verifyPin, clearPin,
  getParentAuthLockout, recordParentAuthFailure, resetParentAuthLockout,
  PIN_MAX_ATTEMPTS, type ParentSettings, TIME_LIMIT_OPTIONS,
} from '../services/parentSettings';
import { getWeeklySleep, formatDuration, getWeeklySleepLogs, type WeeklySleep, type SleepLog } from '../services/sleep';
import { getWeeklyUsageReport, type DailyUsage } from '../services/usageTracking';
import { TestIds } from 'react-native-google-mobile-ads';
import ChildSafeBanner from '../components/ChildSafeBanner';
import WeeklySummaryCard from '../components/WeeklySummaryCard';
import { USE_TEST_ADS } from '../services/ads';
import { useUid } from '../hooks/useUid';
import { getWeeklyGoal, DEFAULT_WEEKLY_GOAL } from '../services/weeklyGoal';
import { getWeeklyStreak } from '../utils/weeklyStreak';
import { getUsualTrainingHour } from '../utils/coachTip';
import {
  DEFAULT_NOTIF_SETTINGS, getNotifSettings, saveNotifSettings,
  requestNotifPermission, type NotifSettings,
} from '../services/notifications';
import { t } from '../i18n';

type Stage = 'loading' | 'pin-entry' | 'recovery-code' | 'pin-setup' | 'dashboard';

function formatTimeHHMM(hour: number, minute: number): string {
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

export default function AreaPaisScreen() {
  const router = useRouter();
  const {
    theme, profile, xp, streak, playerLevel, levelProgress,
    getTotalProgress, getPhaseProgress, unlockedAchievements,
    workoutHistory,
  } = useAppContext();
  const c = theme.colors;
  const uid = useUid();

  const [stage, setStage] = useState<Stage>('loading');
  const [pinSetupFromDashboard, setPinSetupFromDashboard] = useState(false);
  const [parentAccess, setParentAccess] = useState<ParentAccess | null>(null);
  const [enteredCode, setEnteredCode] = useState('');
  const [enteredPin, setEnteredPin] = useState('');
  const [lockoutUntilMs, setLockoutUntilMs] = useState(0);
  const [lockoutSec, setLockoutSec] = useState(0);
  const [expandedSection, setExpandedSection] = useState<string | null>(null);
  const [parentSettings, setParentSettings] = useState<ParentSettings | null>(null);
  const [notifSettings, setNotifSettings] = useState<NotifSettings | null>(null);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [weeklySleep, setWeeklySleep] = useState<WeeklySleep | null>(null);
  const [sleepLogs, setSleepLogs] = useState<SleepLog[]>([]);
  const [weeklyGoal, setWeeklyGoal] = useState<number>(DEFAULT_WEEKLY_GOAL);
  const [usageReport, setUsageReport] = useState<{
    records: DailyUsage[];
    averageMinutes: number;
    totalMinutes: number;
    daysActive: number;
  } | null>(null);

  const toggleSection = (key: string) => {
    setExpandedSection(prev => prev === key ? null : key);
  };

  useEffect(() => {
    Promise.all([
      getOrCreateParentCode(),
      getParentSettings(),
      getParentAuthLockout(),
    ]).then(([access, settings, lock]) => {
      setParentAccess(access);
      setParentSettings(settings);
      setLockoutUntilMs(lock.lockedUntilMs);
      setStage(settings.pin ? 'pin-entry' : 'pin-setup');
    });

    getNotifSettings().then(setNotifSettings);
    getWeeklySleep().then(setWeeklySleep);
    getWeeklyUsageReport().then(setUsageReport);
    getWeeklySleepLogs().then(setSleepLogs).catch(() => {});
  }, []);

  useEffect(() => {
    getWeeklyGoal(uid).then(setWeeklyGoal).catch(() => {});
  }, [uid]);

  useEffect(() => {
    if (lockoutUntilMs <= Date.now()) {
      setLockoutSec(0);
      return;
    }
    const tick = () => {
      const left = Math.max(0, Math.ceil((lockoutUntilMs - Date.now()) / 1000));
      setLockoutSec(left);
      if (left === 0) setLockoutUntilMs(0);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [lockoutUntilMs]);

  const isLockedOut = lockoutSec > 0;
  const hasPin = !!parentSettings?.pin;

  const handleAuthFailure = async (wrongTitle: string, wrongFallbackMsg: string) => {
    const nextLock = await recordParentAuthFailure();
    if (nextLock.lockedUntilMs > Date.now()) {
      setLockoutUntilMs(nextLock.lockedUntilMs);
      const secs = Math.max(1, Math.ceil((nextLock.lockedUntilMs - Date.now()) / 1000));
      Alert.alert(t('pais_lockout_title'), t('pais_lockout_msg', { seconds: secs }));
    } else {
      const remaining = Math.max(1, PIN_MAX_ATTEMPTS - nextLock.failedAttempts);
      Alert.alert(wrongTitle, `${wrongFallbackMsg}\n${t('pais_attempts_left', { count: remaining })}`);
    }
  };

  const handleVerifyPin = async () => {
    if (isLockedOut) return;
    const valid = await verifyPin(enteredPin);
    if (valid) {
      await resetParentAuthLockout();
      setLockoutUntilMs(0);
      setEnteredPin('');
      setStage('dashboard');
    } else {
      setEnteredPin('');
      await handleAuthFailure(t('pais_wrong_pin'), t('pais_wrong_pin_msg'));
    }
  };

  const handleVerifyCode = async () => {
    if (isLockedOut) return;
    if (enteredCode === parentAccess?.code) {
      await resetParentAuthLockout();
      setLockoutUntilMs(0);
      setEnteredCode('');
      setPinSetupFromDashboard(false);
      setStage('pin-setup');
    } else {
      setEnteredCode('');
      await handleAuthFailure(t('pais_wrong_code'), t('pais_recovery_wrong_msg'));
    }
  };

  const handleRegenerate = async () => {
    const newAccess = await regenerateParentCode();
    setParentAccess(newAccess);
    Alert.alert(t('pais_new_code'), `${t('pais_new_code_msg')}: ${newAccess.code}`);
  };

  const handleToggleCoach = async () => {
    if (!parentSettings) return;
    const updated = { ...parentSettings, coachEnabled: !parentSettings.coachEnabled };
    setParentSettings(updated);
    await saveParentSettings(updated);
  };

  const handleUseUsualTrainingHour = async (hour: number) => {
    const current = await getNotifSettings();
    if (!current.enabled) return;
    const updated = { ...current, reminderHour: hour, reminderMinute: 0 };
    setNotifSettings(updated);
    await saveNotifSettings(updated);
    Alert.alert(t('coach_parent_title'), t('coach_parent_time_saved'));
  };

  const handleToggleNotif = async () => {
    const base = notifSettings ?? DEFAULT_NOTIF_SETTINGS;
    const newEnabled = !base.enabled;
    if (newEnabled) {
      const ok = await requestNotifPermission();
      if (!ok) {
        Alert.alert(t('pais_notif_denied_title'), t('pais_notif_denied_msg'));
        return;
      }
    } else {
      setShowTimePicker(false);
    }
    const updated: NotifSettings = { ...base, enabled: newEnabled };
    setNotifSettings(updated);
    await saveNotifSettings(updated);
  };

  const handleTimePickerChange = async (event: DateTimePickerEvent, selectedDate?: Date) => {
    if (Platform.OS === 'android') {
      setShowTimePicker(false);
    }
    if (event.type === 'dismissed' || !selectedDate) {
      return;
    }
    const base = notifSettings ?? DEFAULT_NOTIF_SETTINGS;
    const hour = selectedDate.getHours();
    const minute = selectedDate.getMinutes();
    const updated: NotifSettings = { ...base, reminderHour: hour, reminderMinute: minute };
    setNotifSettings(updated);
    await saveNotifSettings(updated);
  };

  const handleCycleTimeLimit = async () => {
    if (!parentSettings) return;
    const currentIdx = TIME_LIMIT_OPTIONS.findIndex(
      opt => opt.value === parentSettings.dailyTimeLimitMinutes
    );
    const nextIdx = (currentIdx + 1) % TIME_LIMIT_OPTIONS.length;
    const updated = {
      ...parentSettings,
      dailyTimeLimitMinutes: TIME_LIMIT_OPTIONS[nextIdx].value,
    };
    setParentSettings(updated);
    await saveParentSettings(updated);
  };

  const handleRemovePin = () => {
    Alert.alert(
      t('pais_pin_remove_title'),
      t('pais_pin_remove_msg'),
      [
        { text: t('cancel'), style: 'cancel' },
        {
          text: t('confirm'),
          style: 'destructive',
          onPress: async () => {
            await clearPin();
            const updated = await getParentSettings();
            setParentSettings(updated);
          },
        },
      ]
    );
  };

  const handlePinAction = () => {
    Alert.alert(
      t('pais_pin_manage_title'),
      t('pais_pin_manage_msg'),
      [
        { text: t('cancel'), style: 'cancel' },
        {
          text: t('pais_pin_change_action'),
          onPress: () => {
            setPinSetupFromDashboard(true);
            setStage('pin-setup');
          },
        },
        {
          text: t('pais_pin_remove_action'),
          style: 'destructive',
          onPress: handleRemovePin,
        },
      ]
    );
  };

  const total = getTotalProgress();
  const totalPct = total.total > 0 ? Math.round((total.done / total.total) * 100) : 0;

  const currentTimeLimitLabel = TIME_LIMIT_OPTIONS.find(
    opt => opt.value === parentSettings?.dailyTimeLimitMinutes
  )?.label || t('pais_unlimited');

  const formatUsageMinutes = (min: number): string => {
    if (min < 60) return `${min}min`;
    const h = Math.floor(min / 60);
    const m = min % 60;
    return m > 0 ? `${h}h${m.toString().padStart(2, '0')}` : `${h}h`;
  };

  // ---- Carregamento inicial ----
  if (stage === 'loading') {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: c.bgPrimary, justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={c.accentGreen} />
      </SafeAreaView>
    );
  }

  // ---- Tela: Criação / Redefinição de PIN (sem PIN abre direto aqui) ----
  if (stage === 'pin-setup') {
    const goBack = () => {
      if (pinSetupFromDashboard) {
        setPinSetupFromDashboard(false);
        setStage('dashboard');
      } else if (hasPin) {
        setStage('pin-entry');
      } else {
        router.back();
      }
    };
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: c.bgPrimary }]}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.content}>
            <BackButton onPress={goBack} style={styles.backBtn} />
            <PinSetupView
              title={t('pais_pin_setup_title')}
              subtitle={t('pais_pin_setup_sub')}
              completeLabel={t('pais_pin_enter_panel')}
              onComplete={async () => {
                const [settings, access] = await Promise.all([
                  getParentSettings(),
                  getOrCreateParentCode(),
                ]);
                setParentSettings(settings);
                setParentAccess(access);
                setPinSetupFromDashboard(false);
                setStage('dashboard');
              }}
              colors={c}
            />
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ---- Tela: Digitação do PIN de 4 dígitos ----
  if (stage === 'pin-entry') {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: c.bgPrimary }]}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.content}>
            <BackButton style={styles.backBtn} />

            <View style={styles.header}>
              <Text style={styles.headerEmoji}>🔐</Text>
              <Text style={[styles.headerTitle, { color: c.textPrimary }]}>{t('pais_pin_title')}</Text>
              <Text style={[styles.headerSub, { color: c.textSecondary }]}>
                {t('pais_pin_sub')}
              </Text>
            </View>

            {/* PIN dots */}
            <View style={styles.pinDotsRow}>
              {[0, 1, 2, 3].map(i => (
                <View
                  key={i}
                  style={[styles.pinDot, {
                    backgroundColor: i < enteredPin.length ? c.accentPurple : 'transparent',
                    borderColor: i < enteredPin.length ? c.accentPurple : c.borderDefault,
                  }]}
                />
              ))}
            </View>

            <TextInput
              style={[styles.pinInput, { backgroundColor: c.bgInput, color: c.textPrimary, borderColor: c.borderDefault }]}
              placeholder="••••"
              placeholderTextColor={c.textMuted}
              value={enteredPin}
              onChangeText={(txt) => setEnteredPin(txt.replace(/\D/g, '').slice(0, 4))}
              keyboardType="number-pad"
              maxLength={4}
              secureTextEntry
              textAlign="center"
              editable={!isLockedOut}
              autoFocus
            />

            {isLockedOut && (
              <Text style={[styles.lockoutText, { color: c.accentRed }]}>
                {t('pais_lockout_msg', { seconds: lockoutSec })}
              </Text>
            )}

            <TouchableOpacity
              onPress={handleVerifyPin}
              disabled={enteredPin.length !== 4 || isLockedOut}
              style={[styles.verifyBtn, {
                backgroundColor: enteredPin.length === 4 && !isLockedOut ? c.accentPurple : c.bgCard,
                opacity: enteredPin.length === 4 && !isLockedOut ? 1 : 0.4,
              }]}
            >
              <Text style={[styles.verifyBtnText, { color: enteredPin.length === 4 && !isLockedOut ? '#fff' : c.textMuted }]}>
                {t('pais_verify')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                setEnteredPin('');
                setEnteredCode('');
                setStage('recovery-code');
              }}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel={t('pais_forgot_pin')}
              style={styles.forgotBtn}
            >
              <Text style={[styles.forgotBtnText, { color: c.accentBlue }]}>
                {t('pais_forgot_pin')}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ---- Tela: Esqueci o PIN (pede código de recuperação sem exibi-lo) ----
  if (stage === 'recovery-code') {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: c.bgPrimary }]}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.content}>
            <BackButton onPress={() => setStage('pin-entry')} style={styles.backBtn} />

            <View style={styles.header}>
              <Text style={styles.headerEmoji}>🔑</Text>
              <Text style={[styles.headerTitle, { color: c.textPrimary }]}>{t('pais_recovery_enter_title')}</Text>
              <Text style={[styles.headerSub, { color: c.textSecondary }]}>
                {t('pais_recovery_enter_sub')}
              </Text>
            </View>

            <TextInput
              style={[styles.codeInput, { backgroundColor: c.bgInput, color: c.textPrimary, borderColor: c.borderDefault }]}
              placeholder="000000"
              placeholderTextColor={c.textMuted}
              value={enteredCode}
              onChangeText={(txt) => setEnteredCode(txt.replace(/\D/g, '').slice(0, 6))}
              keyboardType="number-pad"
              maxLength={6}
              editable={!isLockedOut}
              textAlign="center"
            />

            {isLockedOut && (
              <Text style={[styles.lockoutText, { color: c.accentRed }]}>
                {t('pais_lockout_msg', { seconds: lockoutSec })}
              </Text>
            )}

            <TouchableOpacity
              onPress={handleVerifyCode}
              disabled={enteredCode.length !== 6 || isLockedOut}
              style={[styles.verifyBtn, {
                backgroundColor: enteredCode.length === 6 && !isLockedOut ? c.accentGreen : c.bgCard,
                opacity: enteredCode.length === 6 && !isLockedOut ? 1 : 0.4,
              }]}
            >
              <Text style={[styles.verifyBtnText, { color: enteredCode.length === 6 && !isLockedOut ? c.textInverse : c.textMuted }]}>
                {t('pais_verify')}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ---- Tela: Dashboard completo ----
  const notifEnabled = Boolean(notifSettings?.enabled);
  const notifHour = notifSettings?.reminderHour ?? DEFAULT_NOTIF_SETTINGS.reminderHour;
  const notifMinute = notifSettings?.reminderMinute ?? DEFAULT_NOTIF_SETTINGS.reminderMinute;
  const pickerDate = new Date();
  pickerDate.setHours(notifHour, notifMinute, 0, 0);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: c.bgPrimary }]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          <BackButton style={styles.backBtn} />

          <View style={styles.header}>
            <Text style={styles.headerEmoji}>👨‍👩‍👦</Text>
            <Text style={[styles.headerTitle, { color: c.textPrimary }]}>
              {t('pais_progress', { name: profile?.name || t('perfil_player') })}
            </Text>
            <Text style={[styles.headerSub, { color: c.textSecondary }]}>
              {profile?.age} {t('perfil_years', { age: '' }).replace(/ $/, '')} · {t('pais_readonly')}
            </Text>
          </View>

          {/* Weekly Summary */}
          <View style={[styles.summaryCard, { backgroundColor: withOpacity(c.accentBlue, 0.06), borderColor: withOpacity(c.accentBlue, 0.15) }]}>
            <Text style={[styles.summaryTitle, { color: c.accentBlue }]}>📊 {t('pais_weekly_summary')}</Text>
            <View style={styles.summaryGrid}>
              <View style={styles.summaryItem}>
                <Text style={[styles.summaryValue, { color: c.accentGreen }]}>{Math.min(streak, 7)}</Text>
                <Text style={[styles.summaryLabel, { color: c.textMuted }]}>{t('pais_days_trained')}</Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={[styles.summaryValue, { color: c.accentOrange }]}>{streak}</Text>
                <Text style={[styles.summaryLabel, { color: c.textMuted }]}>{t('pais_streak')}</Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={[styles.summaryValue, { color: c.accentBlue }]}>
                  {weeklySleep && weeklySleep.daysLogged > 0
                    ? formatDuration(weeklySleep.averageMinutes)
                    : '—'}
                </Text>
                <Text style={[styles.summaryLabel, { color: c.textMuted }]}>{t('pais_avg_sleep')}</Text>
              </View>
            </View>
          </View>

          {/* Usage Report */}
          <View style={[styles.summaryCard, {
            backgroundColor: withOpacity(c.accentPurple, 0.06),
            borderColor: withOpacity(c.accentPurple, 0.15),
          }]}>
            <Text style={[styles.summaryTitle, { color: c.accentPurple }]}>
              📱 {t('pais_usage_report')}
            </Text>
            <View style={styles.summaryGrid}>
              <View style={styles.summaryItem}>
                <Text style={[styles.summaryValue, { color: c.accentPurple }]}>
                  {usageReport ? formatUsageMinutes(usageReport.averageMinutes) : '—'}
                </Text>
                <Text style={[styles.summaryLabel, { color: c.textMuted }]}>{t('pais_avg_usage')}</Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={[styles.summaryValue, { color: c.accentBlue }]}>
                  {usageReport ? `${usageReport.daysActive}/7` : '—'}
                </Text>
                <Text style={[styles.summaryLabel, { color: c.textMuted }]}>{t('pais_days_active')}</Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={[styles.summaryValue, { color: c.accentGreen }]}>
                  {usageReport ? formatUsageMinutes(usageReport.totalMinutes) : '—'}
                </Text>
                <Text style={[styles.summaryLabel, { color: c.textMuted }]}>{t('pais_total_usage')}</Text>
              </View>
            </View>
          </View>

          {/* ── Semana de Sono ──────────────────────────────────────────── */}
          {sleepLogs.length > 0 && (() => {
            const DAY_INITIALS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];
            const filled = sleepLogs.map((log, i) => ({
              initial: DAY_INITIALS[i] ?? '?',
              hours: log.hours,
            }));
            const logged = filled.filter(d => d.hours > 0);
            const avg = logged.length > 0
              ? (logged.reduce((s, d) => s + d.hours, 0) / logged.length).toFixed(1)
              : null;
            return (
              <View style={[styles.sleepWeekCard, { backgroundColor: c.bgCard, borderColor: c.borderDefault }]}>
                <View style={styles.sleepWeekHeader}>
                  <Text style={[styles.sleepWeekTitle, { color: c.textPrimary }]}>
                    🌙 {t('parents_sleep_week')}
                  </Text>
                  {avg && (
                    <Text style={[styles.sleepWeekAvg, { color: c.textMuted }]}>
                      {t('parents_sleep_avg', { hours: avg })}
                    </Text>
                  )}
                </View>
                <View style={styles.sleepDaysRow}>
                  {filled.map((d, i) => {
                    const bgColor = d.hours >= 8 ? '#00FF87'
                      : d.hours >= 6 ? '#F59E0B'
                      : d.hours > 0 ? '#FF6B6B'
                      : c.bgElevated;
                    const textColor = d.hours >= 8 ? '#050810'
                      : d.hours >= 6 ? '#fff'
                      : d.hours > 0 ? '#fff'
                      : c.textMuted;
                    return (
                      <View key={i} style={styles.sleepDayCol}>
                        <View style={[styles.sleepCircle, { backgroundColor: bgColor }]}>
                          <Text style={[styles.sleepCircleText, { color: textColor }]}>
                            {d.hours > 0 ? `${d.hours}` : '—'}
                          </Text>
                        </View>
                        <Text style={[styles.sleepDayLabel, { color: c.textMuted }]}>{d.initial}</Text>
                      </View>
                    );
                  })}
                </View>
              </View>
            );
          })()}

          {/* ── Treinos essa semana ───────────────────────────────────────── */}
          {(() => {
            const weeklyInfo = getWeeklyStreak(workoutHistory, weeklyGoal);
            const daysThisWeek = weeklyInfo.thisWeekDone;
            const pct = Math.min(Math.round((daysThisWeek / weeklyInfo.thisWeekGoal) * 100), 100);
            return (
              <View style={[styles.trainingWeekCard, { backgroundColor: c.bgCard, borderColor: c.borderDefault }]}>
                <View style={styles.trainingWeekRow}>
                  <Text style={{ fontSize: 20 }}>⚽</Text>
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <Text style={[styles.trainingWeekTitle, { color: c.textPrimary }]}>
                      {t('parents_training_week')}
                    </Text>
                    <Text style={[styles.trainingWeekSub, { color: c.textMuted }]}>
                      {t('parents_training_days', { count: daysThisWeek, total: weeklyInfo.thisWeekGoal })}
                    </Text>
                  </View>
                </View>
                <ProgressBar progress={pct} color={c.accentGreen} height={6} />
              </View>
            );
          })()}

          {/* ── Resumo semanal compartilhável ─────────────────────────────── */}
          <WeeklySummaryCard sleepLogs={sleepLogs} weeklyGoal={weeklyGoal} />

          {/* Stats overview */}
          <View style={styles.statsRow}>
            <View style={[styles.statBox, { backgroundColor: c.bgCard, borderColor: c.borderDefault }]}>
              <Text style={styles.statEmoji}>✅</Text>
              <Text style={[styles.statNum, { color: c.accentGreen }]}>{total.done}/{total.total}</Text>
              <Text style={[styles.statLabel, { color: c.textMuted }]}>{t('perfil_trainings')}</Text>
            </View>
            <View style={[styles.statBox, { backgroundColor: c.bgCard, borderColor: c.borderDefault }]}>
              <Text style={styles.statEmoji}>🔥</Text>
              <Text style={[styles.statNum, { color: c.accentOrange }]}>{streak}</Text>
              <Text style={[styles.statLabel, { color: c.textMuted }]}>{t('pais_streak')}</Text>
            </View>
            <View style={[styles.statBox, { backgroundColor: c.bgCard, borderColor: c.borderDefault }]}>
              <Text style={styles.statEmoji}>⚡</Text>
              <Text style={[styles.statNum, { color: c.accentYellow }]}>{xp}</Text>
              <Text style={[styles.statLabel, { color: c.textMuted }]}>XP</Text>
            </View>
          </View>

          {/* Level */}
          <View style={[styles.levelCard, { backgroundColor: c.bgCard, borderColor: withOpacity(playerLevel.color, 0.2) }]}>
            <Text style={[styles.levelText, { color: playerLevel.color }]}>
              {playerLevel.icon} {t('common_level')}: {playerLevel.name} ({playerLevel.level}/6)
            </Text>
            <ProgressBar progress={levelProgress} color={playerLevel.color} height={6} showLabel />
          </View>

          {/* Overall progress */}
          <View style={[styles.overallCard, { backgroundColor: c.bgCard, borderColor: c.borderDefault }]}>
            <Text style={[styles.overallLabel, { color: c.textSecondary }]}>{t('pais_overall')}</Text>
            <ProgressBar progress={totalPct} color={c.accentGreen} height={8} showLabel />
          </View>

          {/* Per phase */}
          <Text style={[styles.sectionLabel, { color: c.textMuted }]}>{t('pais_per_phase')}</Text>
          {PHASES.map((p, pi) => {
            const pp = getPhaseProgress(pi);
            const ppct = pp.total > 0 ? Math.round((pp.done / pp.total) * 100) : 0;
            return (
              <View key={pi} style={[styles.phaseItem, { backgroundColor: c.bgCard, borderColor: withOpacity(p.color, 0.13), borderLeftColor: p.color }]}>
                <View style={styles.phaseRow}>
                  <Text style={[styles.phaseName, { color: p.color }]}>{p.label}</Text>
                  <Text style={[styles.phaseCount, { color: c.textMuted }]}>{pp.done}/{pp.total}</Text>
                </View>
                <ProgressBar progress={ppct} color={p.color} height={4} />
              </View>
            );
          })}

          {/* Badges */}
          <Text style={[styles.sectionLabel, { color: c.textMuted }]}>{t('perfil_achievements')} ({unlockedAchievements.length}/{ACHIEVEMENTS.length})</Text>
          <View style={styles.badgeRow}>
            {ACHIEVEMENTS.map(ach => {
              const unlocked = unlockedAchievements.includes(ach.key);
              return (
                <View key={ach.key} style={[styles.badgeItem, { opacity: unlocked ? 1 : 0.3 }]}>
                  <Text style={styles.badgeIcon}>{ach.icon}</Text>
                  <Text style={[styles.badgeName, { color: unlocked ? c.textPrimary : c.textMuted }]}>{ach.name}</Text>
                </View>
              );
            })}
          </View>

          {/* ---- Controles Parentais ---- */}
          <Text style={[styles.sectionLabel, { color: c.accentPurple }]}>🎛️ {t('pais_controls')}</Text>

          {/* Notificações (ligar/desligar + horário com DateTimePicker nativo) */}
          <View
            style={[styles.coachBlock, {
              backgroundColor: c.bgCard,
              borderColor: notifEnabled ? withOpacity(c.accentGreen, 0.25) : c.borderDefault,
            }]}
          >
            <View style={styles.coachTopRow}>
              <Text style={[styles.controlText, { color: c.textPrimary, flex: 1 }]}>
                🔔 {notifEnabled ? t('pais_notif_on') : t('pais_notif_off')}
              </Text>
              <Switch
                value={notifEnabled}
                onValueChange={handleToggleNotif}
                accessibilityLabel={t('pais_notif_switch_label')}
                trackColor={{ false: c.borderDefault, true: c.accentGreen }}
                thumbColor={c.textPrimary}
              />
            </View>

            {notifEnabled && (
              <>
                <TouchableOpacity
                  onPress={() => setShowTimePicker(true)}
                  activeOpacity={0.75}
                  accessibilityRole="button"
                  accessibilityLabel={t('pais_notif_time', { time: formatTimeHHMM(notifHour, notifMinute) })}
                  style={[styles.notifTimeBtn, {
                    backgroundColor: c.bgElevated,
                    borderColor: c.borderDefault,
                  }]}
                >
                  <Text style={[styles.controlText, { color: c.textSecondary }]}>
                    ⏰ {t('pais_notif_time', { time: formatTimeHHMM(notifHour, notifMinute) })}
                  </Text>
                  <Text style={[styles.controlArrow, { color: c.textMuted }]}>›</Text>
                </TouchableOpacity>

                {showTimePicker && (
                  <View style={styles.timePickerWrap}>
                    <DateTimePicker
                      value={pickerDate}
                      mode="time"
                      is24Hour
                      display={Platform.OS === 'android' ? 'clock' : 'spinner'}
                      onChange={handleTimePickerChange}
                    />
                    {Platform.OS === 'ios' && (
                      <TouchableOpacity
                        onPress={() => setShowTimePicker(false)}
                        activeOpacity={0.8}
                        style={[styles.timeDoneBtn, { backgroundColor: c.accentGreen }]}
                      >
                        <Text style={[styles.timeDoneText, { color: c.textInverse }]}>
                          {t('pais_notif_time_done')}
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                )}
              </>
            )}
          </View>

          {/* PIN management */}
          <TouchableOpacity
            onPress={() => {
              if (hasPin) {
                handlePinAction();
              } else {
                setPinSetupFromDashboard(true);
                setStage('pin-setup');
              }
            }}
            activeOpacity={0.7}
            style={[styles.controlRow, {
              backgroundColor: c.bgCard,
              borderColor: hasPin
                ? withOpacity(c.accentPurple, 0.2)
                : c.borderDefault,
            }]}
          >
            <Text style={[styles.controlText, { color: c.textSecondary }]}>
              {hasPin
                ? `🔐 ${t('pais_pin_configured_manage')}`
                : `🔓 ${t('pais_pin_not_set')}`}
            </Text>
            <Text style={[styles.controlArrow, { color: c.textMuted }]}>›</Text>
          </TouchableOpacity>

          {/* Código de recuperação (visível apenas dentro do painel) */}
          <View style={[styles.coachBlock, { backgroundColor: c.bgCard, borderColor: c.borderDefault }]}>
            <View style={styles.coachTopRow}>
              <Text style={[styles.controlText, { color: c.textSecondary }]}>
                🔑 {t('pais_recovery_code_label')}:
              </Text>
              <Text style={[styles.dashboardRecoveryCode, { color: c.accentGreen }]}>
                {parentAccess?.code || '------'}
              </Text>
            </View>
            <TouchableOpacity
              onPress={handleRegenerate}
              activeOpacity={0.75}
              style={styles.regenBtnInline}
            >
              <Text style={[styles.regenText, { color: c.textMuted }]}>{t('pais_regen')}</Text>
            </TouchableOpacity>
          </View>

          {/* Técnico Virtual (local, opt-in pelos pais) */}
          {(() => {
            const coachOn = Boolean(parentSettings?.coachEnabled);
            const usualHour = coachOn ? getUsualTrainingHour(workoutHistory, new Date()) : null;
            return (
              <View
                style={[styles.coachBlock, {
                  backgroundColor: c.bgCard,
                  borderColor: coachOn
                    ? withOpacity(c.accentGreen, 0.2)
                    : c.borderDefault,
                }]}
              >
                <View style={styles.coachTopRow}>
                  <Text style={[styles.controlText, { color: c.textPrimary, flex: 1 }]}>
                    ⚽ {t('coach_parent_title')}
                  </Text>
                  <Switch
                    value={coachOn}
                    onValueChange={handleToggleCoach}
                    accessibilityLabel={t('coach_parent_title')}
                    trackColor={{ false: c.borderDefault, true: c.accentGreen }}
                    thumbColor={c.textPrimary}
                  />
                </View>
                <Text style={[styles.coachDesc, { color: c.textSecondary }]}>
                  {t('coach_parent_desc')}
                </Text>
                {coachOn && usualHour !== null && (
                  <View style={[styles.coachTimeBox, { borderTopColor: c.borderDefault }]}>
                    <Text style={[styles.coachUsualTime, { color: c.textSecondary }]}>
                      {t('coach_parent_usual_time', { hour: usualHour })}
                    </Text>
                    {notifEnabled && (
                      <TouchableOpacity
                        onPress={() => handleUseUsualTrainingHour(usualHour)}
                        activeOpacity={0.75}
                        accessibilityRole="button"
                        accessibilityLabel={t('coach_parent_use_time')}
                        style={[styles.coachUseTimeBtn, {
                          backgroundColor: withOpacity(c.accentGreen, 0.12),
                          borderColor: withOpacity(c.accentGreen, 0.35),
                        }]}
                      >
                        <Text style={[styles.coachUseTimeText, { color: c.accentGreen }]}>
                          {t('coach_parent_use_time')}
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                )}
              </View>
            );
          })()}

          {/* Time Limit */}
          <TouchableOpacity
            onPress={handleCycleTimeLimit}
            activeOpacity={0.7}
            style={[styles.controlRow, { backgroundColor: c.bgCard, borderColor: c.borderDefault }]}
          >
            <Text style={[styles.controlText, { color: c.textSecondary }]}>
              ⏱️ {t('pais_time_limit')}: {currentTimeLimitLabel}
            </Text>
            <Text style={[styles.controlArrow, { color: c.textMuted }]}>›</Text>
          </TouchableOpacity>

          {/* Note for parents */}
          <View style={[styles.noteCard, { backgroundColor: withOpacity(c.accentBlue, 0.06), borderColor: withOpacity(c.accentBlue, 0.13) }]}>
            <Text style={[styles.noteTitle, { color: c.accentBlue }]}>{t('pais_tip_title')}</Text>
            <Text style={[styles.noteText, { color: c.textSecondary }]}>
              {t('pais_tip_text')}
            </Text>
          </View>

          {/* SEÇÃO A — Por que este exercício faz bem? */}
          <TouchableOpacity
            onPress={() => toggleSection('science')}
            activeOpacity={0.7}
            style={[styles.collapsibleHeader, { backgroundColor: withOpacity(c.accentGreen, 0.06), borderColor: withOpacity(c.accentGreen, 0.15) }]}
          >
            <Text style={[styles.collapsibleTitle, { color: c.accentGreen }]}>
              🧬 {t('pais_science_title')}
            </Text>
            <Text style={[styles.collapsibleArrow, { color: c.accentGreen }]}>
              {expandedSection === 'science' ? '▲' : '▼'}
            </Text>
          </TouchableOpacity>
          {expandedSection === 'science' && (
            <View style={[styles.collapsibleBody, { borderColor: withOpacity(c.accentGreen, 0.1) }]}>
              <View style={styles.scienceItem}>
                <Text style={[styles.sciencePhase, { color: c.accentGreen }]}>{t('pais_science_phase1')}</Text>
                <Text style={[styles.scienceText, { color: c.textSecondary }]}>
                  {t('pais_science_phase1_text')}
                </Text>
              </View>
              <View style={styles.scienceItem}>
                <Text style={[styles.sciencePhase, { color: c.accentGreen }]}>{t('pais_science_memory')}</Text>
                <Text style={[styles.scienceText, { color: c.textSecondary }]}>
                  {t('pais_science_memory_text')}
                </Text>
              </View>
              <View style={styles.scienceItem}>
                <Text style={[styles.sciencePhase, { color: c.accentGreen }]}>{t('pais_science_recovery')}</Text>
                <Text style={[styles.scienceText, { color: c.textSecondary }]}>
                  {t('pais_science_recovery_text')}
                </Text>
              </View>
            </View>
          )}

          {/* SEÇÃO B — Como você pode ajudar */}
          <TouchableOpacity
            onPress={() => toggleSection('tips')}
            activeOpacity={0.7}
            style={[styles.collapsibleHeader, { backgroundColor: withOpacity(c.accentYellow, 0.06), borderColor: withOpacity(c.accentYellow, 0.15), marginTop: 8 }]}
          >
            <Text style={[styles.collapsibleTitle, { color: c.accentYellow }]}>
              🧑‍🏫 {t('pais_tips_title')}
            </Text>
            <Text style={[styles.collapsibleArrow, { color: c.accentYellow }]}>
              {expandedSection === 'tips' ? '▲' : '▼'}
            </Text>
          </TouchableOpacity>
          {expandedSection === 'tips' && (
            <View style={[styles.collapsibleBody, { borderColor: withOpacity(c.accentYellow, 0.1) }]}>
              <View style={styles.tipItem}>
                <Text style={styles.tipEmoji}>⚽</Text>
                <Text style={[styles.tipText, { color: c.textSecondary }]}>{t('pais_tips_ask')}</Text>
              </View>
              <View style={styles.tipItem}>
                <Text style={styles.tipEmoji}>🥗</Text>
                <Text style={[styles.tipText, { color: c.textSecondary }]}>{t('pais_tips_food')}</Text>
              </View>
              <View style={styles.tipItem}>
                <Text style={styles.tipEmoji}>📱</Text>
                <Text style={[styles.tipText, { color: c.textSecondary }]}>{t('pais_tips_phone')}</Text>
              </View>
              <View style={styles.tipItem}>
                <Text style={styles.tipEmoji}>💬</Text>
                <Text style={[styles.tipText, { color: c.textSecondary }]}>{t('pais_tips_praise')}</Text>
              </View>
            </View>
          )}

          {/* Contact */}
          <View style={[styles.contactCard, { backgroundColor: c.bgCard, borderColor: c.borderDefault }]}>
            <Text style={[styles.contactText, { color: c.textSecondary }]}>
              {t('pais_support')}
            </Text>
          </View>

          <View style={{ height: 40 }} />
        </View>
      </ScrollView>

      {/* ── Banner AdMob — rodapé fixo (zona adultos) ───────────────────── */}
      <View style={[styles.bannerContainer, { backgroundColor: c.bgPrimary }]}>
        <ChildSafeBanner
          unitId={USE_TEST_ADS ? TestIds.BANNER : 'ca-app-pub-9242849123042157/7033977826'}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { paddingBottom: 40 },
  content: { padding: 16 },
  backBtn: { marginBottom: 14 },
  header: { alignItems: 'center', marginBottom: 20 },
  headerEmoji: { fontSize: 30, marginBottom: 4 },
  headerTitle: { fontSize: 18, fontWeight: '900' },
  headerSub: { fontSize: 12, marginTop: 4, textAlign: 'center', lineHeight: 18 },
  codeInput: { borderWidth: 1, borderRadius: 14, padding: 18, fontSize: 28, fontWeight: '900', letterSpacing: 10, marginBottom: 16 },
  pinInput: { borderWidth: 1, borderRadius: 14, padding: 18, fontSize: 28, fontWeight: '900', letterSpacing: 12, marginBottom: 16 },
  pinDotsRow: { flexDirection: 'row', justifyContent: 'center', gap: 12, marginBottom: 20 },
  pinDot: { width: 16, height: 16, borderRadius: 8, borderWidth: 2 },
  lockoutText: { fontSize: 12, fontWeight: '700', textAlign: 'center', marginBottom: 12 },
  verifyBtn: { borderRadius: 14, minHeight: 50, padding: 16, alignItems: 'center', justifyContent: 'center' },
  verifyBtnText: { fontSize: 15, fontWeight: '900' },
  forgotBtn: { minHeight: 48, marginTop: 14, alignItems: 'center', justifyContent: 'center' },
  forgotBtnText: { fontSize: 13, fontWeight: '700' },
  // Summary
  summaryCard: { borderWidth: 1, borderRadius: 14, padding: 14, marginBottom: 12 },
  summaryTitle: { fontSize: 12, fontWeight: '800', marginBottom: 10 },
  summaryGrid: { flexDirection: 'row', justifyContent: 'space-around' },
  summaryItem: { alignItems: 'center', gap: 2 },
  summaryValue: { fontSize: 18, fontWeight: '900' },
  summaryLabel: { fontSize: 9, fontWeight: '600' },
  // Stats
  statsRow: { flexDirection: 'row', gap: 6, marginBottom: 10 },
  statBox: { flex: 1, borderWidth: 1, borderRadius: 12, padding: 10, alignItems: 'center', gap: 3 },
  statEmoji: { fontSize: 16 },
  statNum: { fontSize: 16, fontWeight: '900' },
  statLabel: { fontSize: 8 },
  // Level
  levelCard: { borderWidth: 1, borderRadius: 12, padding: 12, marginBottom: 10, gap: 6 },
  levelText: { fontSize: 13, fontWeight: '800' },
  // Overall
  overallCard: { borderWidth: 1, borderRadius: 12, padding: 12, marginBottom: 14, gap: 6 },
  overallLabel: { fontSize: 11, fontWeight: '700' },
  // Section
  sectionLabel: { fontSize: 9, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 7, marginTop: 4 },
  // Phase
  phaseItem: { borderWidth: 1, borderLeftWidth: 3, borderRadius: 10, padding: 10, marginBottom: 6, gap: 5 },
  phaseRow: { flexDirection: 'row', justifyContent: 'space-between' },
  phaseName: { fontSize: 12, fontWeight: '800' },
  phaseCount: { fontSize: 11 },
  // Badges
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  badgeItem: { alignItems: 'center', width: 56 },
  badgeIcon: { fontSize: 20, marginBottom: 2 },
  badgeName: { fontSize: 8, textAlign: 'center', fontWeight: '600' },
  // Controls
  controlRow: { borderWidth: 1, borderRadius: 12, padding: 14, marginBottom: 6, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  controlText: { fontSize: 13, fontWeight: '600' },
  controlArrow: { fontSize: 18 },
  coachBlock: { borderWidth: 1, borderRadius: 12, padding: 14, marginBottom: 6, gap: 8 },
  coachTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  coachDesc: { fontSize: 11, lineHeight: 17 },
  coachTimeBox: { borderTopWidth: 1, paddingTop: 10, marginTop: 2, gap: 8 },
  coachUsualTime: { fontSize: 12, fontWeight: '700' },
  coachUseTimeBtn: { borderWidth: 1, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 12, alignItems: 'center' },
  coachUseTimeText: { fontSize: 12, fontWeight: '700' },
  notifTimeBtn: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, minHeight: 48, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  timePickerWrap: { marginTop: 6, alignItems: 'center', gap: 8 },
  timeDoneBtn: { borderRadius: 10, paddingVertical: 8, paddingHorizontal: 20 },
  timeDoneText: { fontSize: 13, fontWeight: '800' },
  dashboardRecoveryCode: { fontSize: 18, fontWeight: '900', letterSpacing: 4 },
  regenBtnInline: { alignSelf: 'flex-start', paddingVertical: 4 },
  regenText: { fontSize: 12 },
  // Note
  noteCard: { borderWidth: 1, borderRadius: 12, padding: 14, marginTop: 8 },
  noteTitle: { fontSize: 11, fontWeight: '800', marginBottom: 6 },
  noteText: { fontSize: 11, lineHeight: 18 },
  // Collapsible
  collapsibleHeader: { borderWidth: 1, borderRadius: 12, padding: 14, marginTop: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  collapsibleTitle: { fontSize: 13, fontWeight: '800', flex: 1 },
  collapsibleArrow: { fontSize: 12, fontWeight: '700' },
  collapsibleBody: { borderWidth: 1, borderTopWidth: 0, borderBottomLeftRadius: 12, borderBottomRightRadius: 12, padding: 14, gap: 12, marginTop: -1 },
  scienceItem: { gap: 4 },
  sciencePhase: { fontSize: 11, fontWeight: '800' },
  scienceText: { fontSize: 11, lineHeight: 18 },
  tipItem: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  tipEmoji: { fontSize: 16, marginTop: 1 },
  tipText: { fontSize: 11, lineHeight: 18, flex: 1 },
  // Contact
  contactCard: { borderWidth: 1, borderRadius: 12, padding: 14, marginTop: 12, alignItems: 'center' },
  contactText: { fontSize: 10, textAlign: 'center' },

  // Sleep week card
  sleepWeekCard: {
    borderWidth: 1, borderRadius: 16, padding: 16, marginBottom: 10,
    shadowColor: '#000', shadowOpacity: 0.07, shadowRadius: 6, shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  sleepWeekHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sleepWeekTitle: { fontSize: 13, fontWeight: '800' },
  sleepWeekAvg: { fontSize: 11 },
  sleepDaysRow: { flexDirection: 'row', justifyContent: 'space-between' },
  sleepDayCol: { alignItems: 'center', gap: 5 },
  sleepCircle: { width: 32, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  sleepCircleText: { fontSize: 10, fontWeight: '800' },
  sleepDayLabel: { fontSize: 10 },

  // Training week card
  trainingWeekCard: {
    borderWidth: 1, borderRadius: 16, padding: 16, marginBottom: 10,
  },
  trainingWeekRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  trainingWeekTitle: { fontSize: 13, fontWeight: '800' },
  trainingWeekSub: { fontSize: 11, marginTop: 2 },

  // Banner
  bannerContainer: { alignItems: 'center', paddingBottom: 8, paddingTop: 4 },
});
