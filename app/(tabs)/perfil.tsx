// FutStar — Aba Perfil
// Foto + nome + posição + nível + badges + estatísticas + config

import { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, Image, Alert, Modal, Platform, TextInput, Switch,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useAppContext } from '../../store/progress';
import { useWeeklyStreak } from '../../hooks/useWeeklyStreak';
import { useTour } from '../../context/TourContext';
import { TOUR_STORAGE_KEY } from '../../components/AppTour/tourSteps';
import { POSITIONS } from '../../data/positions';
import { ACHIEVEMENTS } from '../../data/achievements';
import { withOpacity } from '../../constants/theme';
import ProgressBar from '../../components/ProgressBar';
import {
  getNotifSettings, saveNotifSettings,
  requestNotifPermission, type NotifSettings,
} from '../../services/notifications';
import { AVAILABLE_LANGUAGES } from '../../i18n';
import { t } from '../../i18n';
import { usePremium } from '../../hooks/usePremium';
import { PRO_TEST_ENABLED } from '../../services/premium';
import {
  getReferralCode,
  saveReferralCode,
  checkReferralReward,
} from '../../services/referral';
import { calculateDivision, DIVISION_COLORS } from '../../utils/division';
import { auth, db } from '../../services/firebase';
import { doc, setDoc, getDoc } from 'firebase/firestore';

export default function PerfilScreen() {
  const {
    theme, profile, xp, streak,
    playerLevel, levelProgress,
    getTotalProgress, unlockedAchievements,
    updateProfileField, resetAllData, logoutProfile,
    locale, changeLocale,
  } = useAppContext();
  const { startTour } = useTour();
  const weeklyStreak = useWeeklyStreak();
  const router = useRouter();
  const c = theme.colors;
  const isKids = theme.mode === 'kids';
  const isParent = profile?.userType === 'parent';
  const [switching, setSwitching] = useState(false);
  const [notifSettings, setNotifSettings] = useState<NotifSettings | null>(null);
  const { isPremium, toggleDevOverride } = usePremium();
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showAccountSheet, setShowAccountSheet] = useState(false);
  const [referralCode, setReferralCode] = useState<string | null>(null);
  const [referralConfirmed, setReferralConfirmed] = useState(0);

  // ── Division / birthDate state ────────────────────────────────────────────
  const [birthDate, setBirthDate] = useState<string | null>(profile?.birthDate ?? null);
  const [bdDay,  setBdDay]  = useState('');
  const [bdMonth, setBdMonth] = useState('');
  const [bdYear,  setBdYear]  = useState('');
  const [bdEditing, setBdEditing] = useState(false);
  const [bdError,  setBdError]   = useState('');
  const [bdSaving, setBdSaving]  = useState(false);

  const division = birthDate ? calculateDivision(birthDate) : null;
  const divColor = division ? DIVISION_COLORS[division] : null;

  useEffect(() => {
    getNotifSettings().then(setNotifSettings);
    // Load referral data
    (async () => {
      let code = await getReferralCode();
      if (!code) {
        code = await saveReferralCode();
      }
      setReferralCode(code);
      const reward = await checkReferralReward();
      setReferralConfirmed(reward.confirmed);
    })();
    // Load birthDate from Firestore
    const uid = auth?.currentUser?.uid;
    if (uid && db) {
      getDoc(doc(db, 'users', uid)).then(snap => {
        if (snap.exists()) {
          const bd = snap.data().birthDate as string | undefined;
          if (bd) setBirthDate(bd);
        }
      }).catch(() => {});
    }
  }, []);

  const handleToggleNotif = async () => {
    if (!notifSettings) return;
    const newEnabled = !notifSettings.enabled;
    if (newEnabled) {
      const ok = await requestNotifPermission();
      if (!ok) {
        Alert.alert(t('perfil_notif_denied_title'), t('perfil_notif_denied_msg'));
        return;
      }
    }
    const updated = { ...notifSettings, enabled: newEnabled };
    setNotifSettings(updated);
    await saveNotifSettings(updated);
  };

  const handleCycleTime = async () => {
    if (!notifSettings) return;
    const times = [7, 8, 9, 15, 16, 17, 18, 19, 20];
    const idx = times.indexOf(notifSettings.reminderHour);
    const next = times[(idx + 1) % times.length];
    const updated = { ...notifSettings, reminderHour: next, reminderMinute: 0 };
    setNotifSettings(updated);
    await saveNotifSettings(updated);
  };

  const handleToggleExtraNotif = async () => {
    if (!notifSettings) return;
    const updated = { ...notifSettings, streakAlertEnabled: !notifSettings.streakAlertEnabled };
    setNotifSettings(updated);
    await saveNotifSettings(updated);
  };

  const pos = profile ? POSITIONS[profile.position] : null;
  const total = getTotalProgress();
  const totalPct = total.total > 0 ? Math.round((total.done / total.total) * 100) : 0;

  const handleChangePhoto = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (!result.canceled && result.assets[0]) {
      await updateProfileField('photoUri', result.assets[0].uri);
    }
  };

  const handleToggleTheme = async () => {
    if (!profile) return;
    const newOverride = profile.themeOverride
      ? null // reset to auto
      : theme.mode === 'pro' ? 'kids' : 'pro';
    await updateProfileField('themeOverride', newOverride as any);
  };

  const handleReset = () => {
    Alert.alert(
      t('perfil_reset_title'),
      t('perfil_reset_msg'),
      [
        { text: t('cancel'), style: 'cancel' },
        { text: t('perfil_reset_confirm'), style: 'destructive', onPress: () => resetAllData() },
      ]
    );
  };

  const handleLogout = () => {
    Alert.alert(
      t('perfil_logout_title'),
      t('perfil_logout_msg'),
      [
        { text: t('cancel'), style: 'cancel' },
        {
          text: t('perfil_logout_confirm'),
          style: 'destructive',
          onPress: async () => {
            await logoutProfile();
            router.replace('/cadastro' as any);
          },
        },
      ]
    );
  };

  // ── Save birthDate ────────────────────────────────────────────────────────
  const handleSaveBirthDate = useCallback(async () => {
    setBdError('');
    const d = parseInt(bdDay, 10);
    const m = parseInt(bdMonth, 10);
    const y = parseInt(bdYear, 10);
    if (
      isNaN(d) || isNaN(m) || isNaN(y) ||
      d < 1 || d > 31 || m < 1 || m > 12 ||
      y < 1960 || y > new Date().getFullYear()
    ) {
      setBdError(t('division_invalid_date'));
      return;
    }
    const dateStr = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const testDate = new Date(dateStr);
    if (isNaN(testDate.getTime()) || testDate > new Date()) {
      setBdError(t('division_invalid_date'));
      return;
    }
    const uid = auth?.currentUser?.uid;
    if (!uid || !db) {
      await updateProfileField('birthDate', dateStr);
      setBirthDate(dateStr);
      setBdEditing(false);
      setBdDay(''); setBdMonth(''); setBdYear('');
      return;
    }
    setBdSaving(true);
    try {
      await setDoc(doc(db, 'users', uid), { birthDate: dateStr }, { merge: true });
      await updateProfileField('birthDate', dateStr);
      setBirthDate(dateStr);
      setBdEditing(false);
      setBdDay(''); setBdMonth(''); setBdYear('');
    } catch {
      setBdError(t('division_invalid_date'));
    }
    setBdSaving(false);
  }, [bdDay, bdMonth, bdYear, updateProfileField]);

  // Tema label (valores internos 'kids'/'pro' não mudam — só o texto exibido)
  const themeLabel = theme.mode === 'pro' ? 'Escuro' : 'Claro';
  const themeToggleLabel = theme.mode === 'pro' ? '🎨 Tema: Escuro → Claro' : '🎨 Tema: Claro → Escuro';

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: c.bgPrimary }]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Hero */}
        <LinearGradient colors={c.headerGradient} style={styles.hero}>
          {/* Avatar */}
          <TouchableOpacity onPress={handleChangePhoto} activeOpacity={0.7}>
            <View style={[
              styles.avatarRing,
              { borderColor: playerLevel.color + '44' },
              Platform.OS === 'ios' && {
                shadowColor: c.accentGreen,
                shadowOpacity: 0.4,
                shadowRadius: 16,
                shadowOffset: { width: 0, height: 0 },
              },
            ]}>
              {profile?.photoUri ? (
                <Image source={{ uri: profile.photoUri }} style={styles.avatarImg} />
              ) : (
                <View style={[styles.avatarPlaceholder, { backgroundColor: c.bgCard }]}>
                  <Text style={styles.avatarEmoji}>
                    {isParent
                      ? '👨‍👩‍👧'
                      : profile?.gender === 'M'
                      ? (isKids ? '👦' : '🧑')
                      : profile?.gender === 'F'
                      ? (isKids ? '👧' : '👩')
                      : '👤'}
                  </Text>
                </View>
              )}
              <View style={[styles.cameraBadge, { backgroundColor: playerLevel.color, borderColor: c.bgPrimary }]}>
                <Text style={styles.cameraBadgeText}>📷</Text>
              </View>
            </View>
          </TouchableOpacity>

          <Text style={[styles.heroName, { color: c.textPrimary }]}>{profile?.name || t('perfil_player')}</Text>
          {isParent ? (
            <View style={[styles.parentBadge, { backgroundColor: withOpacity(c.accentGreen, 0.14), borderColor: withOpacity(c.accentGreen, 0.45) }]}>
              <Text style={[styles.parentBadgeText, { color: c.accentGreen }]}>👨‍👩‍👧 {t('perfil_parent_badge')}</Text>
            </View>
          ) : pos ? (
            <Text style={[styles.heroPos, { color: pos.color }]}>{pos.icon} {pos.label}</Text>
          ) : null}
          <Text style={[styles.heroAge, { color: c.textSecondary }]}>
            {isParent
              ? `Tema ${themeLabel}`
              : `${profile?.age} ${t('perfil_years', { age: '' }).replace(/ $/, '')} · Tema ${themeLabel}`}
          </Text>
          {profile?.favoriteTeam ? (
            <Text style={[styles.heroTeam, { color: c.accentYellow }]}>⚽ {profile.favoriteTeam}</Text>
          ) : null}
          <TouchableOpacity
            onPress={() => router.push('/edit-perfil' as any)}
            activeOpacity={0.7}
            style={[styles.editBtn, { borderColor: withOpacity(c.accentGreen, 0.2) }]}
          >
            <Text style={[styles.editBtnText, { color: c.accentGreen }]}>✏️ {t('perfil_edit')}</Text>
          </TouchableOpacity>

          {/* ── Division badge (apenas jogador) ─────────────────────────── */}
          {!isParent && division && divColor ? (
            <View style={[styles.divisionBadge, { backgroundColor: divColor + '22', borderColor: divColor }]}>
              <Text style={[styles.divisionBadgeText, { color: divColor }]}>⚽ {division}</Text>
            </View>
          ) : null}

          {/* ── BirthDate editor (apenas jogador) ───────────────────────── */}
          {!isParent && (!birthDate && !bdEditing ? (
            <TouchableOpacity onPress={() => setBdEditing(true)} activeOpacity={0.7} style={{ marginTop: 8 }}>
              <Text style={{ color: c.textMuted, fontSize: 12 }}>{t('division_add_birth')}</Text>
            </TouchableOpacity>
          ) : bdEditing ? (
            <View style={{ marginTop: 10, alignItems: 'center' }}>
              <Text style={{ color: c.textMuted, fontSize: 11, marginBottom: 6 }}>{t('division_birthdate')}</Text>
              <View style={styles.birthDateRow}>
                <TextInput
                  style={[styles.birthDateInput, { backgroundColor: c.bgCard, color: c.textPrimary, borderColor: c.borderDefault }]}
                  placeholder="DD" placeholderTextColor={c.textMuted}
                  keyboardType="numeric" maxLength={2}
                  value={bdDay} onChangeText={setBdDay}
                />
                <Text style={[styles.birthDateSep, { color: c.textMuted }]}>/</Text>
                <TextInput
                  style={[styles.birthDateInput, { backgroundColor: c.bgCard, color: c.textPrimary, borderColor: c.borderDefault }]}
                  placeholder="MM" placeholderTextColor={c.textMuted}
                  keyboardType="numeric" maxLength={2}
                  value={bdMonth} onChangeText={setBdMonth}
                />
                <Text style={[styles.birthDateSep, { color: c.textMuted }]}>/</Text>
                <TextInput
                  style={[styles.birthDateInput, { backgroundColor: c.bgCard, color: c.textPrimary, borderColor: c.borderDefault, width: 60 }]}
                  placeholder="AAAA" placeholderTextColor={c.textMuted}
                  keyboardType="numeric" maxLength={4}
                  value={bdYear} onChangeText={setBdYear}
                />
              </View>
              {bdError ? <Text style={{ color: '#FF6B6B', fontSize: 11, marginTop: 4 }}>{bdError}</Text> : null}
              <TouchableOpacity
                style={[styles.birthDateSaveBtn, { backgroundColor: bdSaving ? c.bgElevated : '#00FF87' }]}
                onPress={handleSaveBirthDate}
                disabled={bdSaving}
                activeOpacity={0.8}
              >
                <Text style={{ color: '#050810', fontWeight: '800', fontSize: 13 }}>
                  {bdSaving ? '...' : t('division_save')}
                </Text>
              </TouchableOpacity>
            </View>
          ) : birthDate ? (
            <TouchableOpacity onPress={() => { setBdEditing(true); setBdError(''); }} activeOpacity={0.7} style={{ marginTop: 4 }}>
              <Text style={{ color: c.textMuted, fontSize: 11 }}>{t('division_birthdate')}: {birthDate}</Text>
            </TouchableOpacity>
          ) : null)}
        </LinearGradient>

        <View style={styles.content}>
          {/* Level card */}
          <View style={[styles.levelCard, { backgroundColor: c.bgCard, borderColor: withOpacity(playerLevel.color, 0.2) }]}>
            <LinearGradient
              colors={[c.accentGreen, c.accentBlue]}
              start={{x:0, y:0}} end={{x:1, y:0}}
              style={{height: 2, borderRadius: 1, marginBottom: 10}}
            />
            <View style={styles.levelRow}>
              <View style={styles.levelLeft}>
                <Text style={[styles.levelIcon, { color: playerLevel.color }]}>{playerLevel.icon}</Text>
                <View>
                  <Text style={[styles.levelName, { color: playerLevel.color }]}>{playerLevel.name}</Text>
                  <Text style={[styles.levelLabel, { color: c.textSecondary }]}>{t('perfil_level', { level: playerLevel.level })}</Text>
                </View>
              </View>
              <Text style={[styles.xpText, { color: c.accentYellow }]}>⚡ {xp} XP</Text>
            </View>
            <ProgressBar progress={levelProgress} color={playerLevel.color} height={6} showLabel />
          </View>

          {/* Stats row */}
          <View style={styles.statsRow}>
            <View style={[styles.statBox, { backgroundColor: c.bgCard, borderColor: c.borderDefault, overflow: 'hidden' }]}>
              <LinearGradient colors={[c.accentOrange, 'transparent']} style={styles.statBoxBar} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} />
              <Text style={styles.statEmoji}>🔥</Text>
              <Text style={[styles.statNum, { color: c.accentOrange }]}>{weeklyStreak.current}</Text>
              <Text style={[styles.statLabel, { color: c.textMuted }]}>{t('weekly_streak_short')}</Text>
            </View>
            <View style={[styles.statBox, { backgroundColor: c.bgCard, borderColor: c.borderDefault, overflow: 'hidden' }]}>
              <LinearGradient colors={[c.accentGreen, 'transparent']} style={styles.statBoxBar} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} />
              <Text style={styles.statEmoji}>✅</Text>
              <Text style={[styles.statNum, { color: c.accentGreen }]}>{total.done}</Text>
              <Text style={[styles.statLabel, { color: c.textMuted }]}>{t('perfil_trainings')}</Text>
            </View>
            <View style={[styles.statBox, { backgroundColor: c.bgCard, borderColor: c.borderDefault, overflow: 'hidden' }]}>
              <LinearGradient colors={[c.accentBlue, 'transparent']} style={styles.statBoxBar} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} />
              <Text style={styles.statEmoji}>📊</Text>
              <Text style={[styles.statNum, { color: c.accentBlue }]}>{totalPct}%</Text>
              <Text style={[styles.statLabel, { color: c.textMuted }]}>{t('perfil_complete')}</Text>
            </View>
            <View style={[styles.statBox, { backgroundColor: c.bgCard, borderColor: c.borderDefault, overflow: 'hidden' }]}>
              <LinearGradient colors={[c.accentPink, 'transparent']} style={styles.statBoxBar} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} />
              <Text style={styles.statEmoji}>🏆</Text>
              <Text style={[styles.statNum, { color: c.accentPink }]}>{unlockedAchievements.length}</Text>
              <Text style={[styles.statLabel, { color: c.textMuted }]}>{t('perfil_badges')}</Text>
            </View>
          </View>

          {/* Badges */}
          <Text style={[styles.sectionTitle, { color: c.textMuted }]}>{t('perfil_achievements')}</Text>
          <View style={styles.badgeGrid}>
            {ACHIEVEMENTS.map(ach => {
              const unlocked = unlockedAchievements.includes(ach.key);
              const achLabel =
                ach.key === 'semana_2' || ach.key === 'semana_4' || ach.key === 'semana_8'
                  ? t(`achievement_${ach.key}`)
                  : ach.name;
              return (
                <View key={ach.key} style={[styles.badgeItem, { backgroundColor: unlocked ? withOpacity(c.accentGreen, 0.06) : c.bgCard, borderColor: unlocked ? withOpacity(c.accentGreen, 0.2) : c.borderDefault, opacity: unlocked ? 1 : 0.4 }]}>
                  <Text style={styles.badgeIcon}>{ach.icon}</Text>
                  <Text style={[styles.badgeName, { color: unlocked ? c.textPrimary : c.textMuted }]}>{achLabel}</Text>
                </View>
              );
            })}
          </View>

          {/* Banner Premium — só para não-premium */}
          {!isPremium && (
            <TouchableOpacity
              onPress={() => router.push('/premium' as any)}
              activeOpacity={0.85}
              style={styles.premiumBannerWrap}
            >
              <LinearGradient
                colors={[c.accentGreen, c.accentYellow]}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                style={styles.premiumBanner}
              >
                <Text style={styles.premiumBannerText}>💎 Seja PRO — treinos exclusivos, sem anúncios</Text>
                <Text style={styles.premiumBannerArrow}>›</Text>
              </LinearGradient>
            </TouchableOpacity>
          )}

          {/* Seção principal (sem título) */}
          <TouchableOpacity
            onPress={() => router.push('/area-pais' as any)}
            style={[styles.settingRow, { backgroundColor: withOpacity(c.accentBlue, 0.07), borderColor: withOpacity(c.accentBlue, 0.18) }]}
          >
            <Text style={[styles.settingText, { color: c.accentBlue }]}>👪 {t('perfil_parent_area')}</Text>
            <Text style={[styles.settingArrow, { color: c.accentBlue }]}>›</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => router.push('/referral' as any)}
            style={[styles.settingRow, { backgroundColor: withOpacity(c.accentGreen, 0.06), borderColor: withOpacity(c.accentGreen, 0.2) }]}
          >
            <View style={{ flex: 1 }}>
              <Text style={[styles.settingText, { color: c.accentGreen }]}>📣 {t('perfil_referral_title')}</Text>
              {referralCode && (
                <Text style={{ fontSize: 10, color: c.textSecondary, marginTop: 2 }}>
                  {t('perfil_referral_code', { code: referralCode })} · {referralConfirmed}/5
                </Text>
              )}
            </View>
            <Text style={[styles.settingArrow, { color: c.accentGreen }]}>›</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleToggleNotif}
            style={[styles.settingRow, { backgroundColor: c.bgCard, borderColor: c.borderDefault }]}
          >
            <Text style={[styles.settingText, { color: c.textSecondary }]}>
              🔔 {notifSettings?.enabled ? t('perfil_notif_on') : t('perfil_notif_off')}
            </Text>
            <Text style={[styles.settingArrow, { color: c.textMuted }]}>›</Text>
          </TouchableOpacity>

          {notifSettings?.enabled && (
            <>
              <TouchableOpacity onPress={handleCycleTime} style={[styles.settingRow, { backgroundColor: c.bgCard, borderColor: c.borderDefault }]}>
                <Text style={[styles.settingText, { color: c.textSecondary }]}>
                  ⏰ {t('perfil_daily_reminder', { hour: notifSettings.reminderHour })}
                </Text>
                <Text style={[styles.settingArrow, { color: c.textMuted }]}>›</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleToggleExtraNotif} activeOpacity={0.8} style={[styles.settingRow, { backgroundColor: c.bgCard, borderColor: c.borderDefault }]}>
                <Text style={[styles.settingText, { color: c.textSecondary, flex: 1 }]}>
                  🌙 {t('notif_streak_alert_label')}
                </Text>
                <Switch
                  value={notifSettings.streakAlertEnabled}
                  onValueChange={handleToggleExtraNotif}
                  trackColor={{ false: c.borderDefault, true: c.accentGreen }}
                  thumbColor={c.textPrimary}
                />
              </TouchableOpacity>
            </>
          )}

          {/* Premium (só se ativo) */}
          {isPremium && (
            <TouchableOpacity
              onPress={() => router.push('/premium' as any)}
              style={[styles.settingRow, { backgroundColor: withOpacity(c.accentPurple, 0.06), borderColor: withOpacity(c.accentPurple, 0.2) }]}
            >
              <Text style={[styles.settingText, { color: c.accentYellow }]}>💎 FutStar Premium — ativo</Text>
              <Text style={[styles.settingArrow, { color: c.accentPurple }]}>›</Text>
            </TouchableOpacity>
          )}

          {/* Modo Pro (teste): só em Expo Go e no perfil preview do EAS (ver PRO_TEST_ENABLED) */}
          {PRO_TEST_ENABLED && (
            <TouchableOpacity
              onPress={toggleDevOverride}
              style={[styles.settingRow, {
                paddingVertical: 6,
                backgroundColor: isPremium ? withOpacity(c.accentGreen, 0.06) : withOpacity(c.accentRed, 0.06),
                borderColor: isPremium ? withOpacity(c.accentGreen, 0.2) : withOpacity(c.accentRed, 0.2),
              }]}
            >
              <Text style={[styles.settingText, { fontSize: 12, color: isPremium ? c.accentGreen : c.accentRed }]}>
                {isPremium ? '🧪 Modo Pro: ON (Teste)' : '🧪 Modo Pro: OFF (Teste)'}
              </Text>
              <Text style={[styles.settingArrow, { color: c.textMuted }]}>›</Text>
            </TouchableOpacity>
          )}

          {/* CONFIGURAÇÕES */}
          <Text style={[styles.sectionTitle, { color: c.textMuted }]}>CONFIGURAÇÕES</Text>

          <TouchableOpacity onPress={handleToggleTheme} style={[styles.settingRow, { backgroundColor: c.bgCard, borderColor: c.borderDefault }]}>
            <Text style={[styles.settingText, { color: c.textSecondary }]}>{themeToggleLabel}</Text>
            <Text style={[styles.settingArrow, { color: c.textMuted }]}>›</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={async () => {
              const idx = AVAILABLE_LANGUAGES.findIndex(l => l.code === locale);
              const next = AVAILABLE_LANGUAGES[(idx + 1) % AVAILABLE_LANGUAGES.length];
              await changeLocale(next.code);
            }}
            style={[styles.settingRow, { backgroundColor: c.bgCard, borderColor: c.borderDefault }]}
          >
            <Text style={[styles.settingText, { color: c.textSecondary }]}>
              🌍 {t('perfil_language', { lang: AVAILABLE_LANGUAGES.find(l => l.code === locale)?.label || locale })}
            </Text>
            <Text style={[styles.settingArrow, { color: c.textMuted }]}>›</Text>
          </TouchableOpacity>

          {/* SUPORTE */}
          <Text style={[styles.sectionTitle, { color: c.textMuted }]}>SUPORTE</Text>

          <TouchableOpacity
            onPress={() => router.push('/report-bug' as any)}
            style={[styles.settingRow, { backgroundColor: withOpacity(c.accentBlue, 0.10), borderColor: withOpacity(c.accentBlue, 0.25) }]}
          >
            <Text style={[styles.settingText, { color: c.accentBlue }]}>🆘 {t('perfil_report_bug')}</Text>
            <Text style={[styles.settingArrow, { color: c.accentBlue }]}>›</Text>
          </TouchableOpacity>

          {/* CONTA */}
          <Text style={[styles.sectionTitle, { color: c.textMuted }]}>CONTA</Text>

          <TouchableOpacity
            onPress={() => setShowAccountSheet(true)}
            style={[styles.settingRow, { backgroundColor: c.bgCard, borderColor: c.borderDefault }]}
          >
            <Text style={[styles.settingText, { color: c.textSecondary }]}>⚙ Conta e Dados</Text>
            <Text style={[styles.settingArrow, { color: c.textMuted }]}>›</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={async () => {
              await AsyncStorage.removeItem(TOUR_STORAGE_KEY).catch(() => {});
              startTour();
            }}
            activeOpacity={0.6}
            style={styles.debugTourBtn}
          >
            <Text style={[styles.debugTourText, { color: c.textMuted }]}>Ver Tour</Text>
          </TouchableOpacity>

          <View style={{ height: 30 }} />
        </View>

        {/* Account Sheet Modal */}
        <Modal
          visible={showAccountSheet}
          transparent
          animationType="slide"
          onRequestClose={() => setShowAccountSheet(false)}
        >
          <TouchableOpacity
            style={styles.sheetOverlay}
            activeOpacity={1}
            onPress={() => setShowAccountSheet(false)}
          />
          <View style={[styles.sheetContainer, { backgroundColor: c.bgCard, borderColor: c.borderDefault }]}>
            <View style={[styles.sheetHandle, { backgroundColor: c.textMuted }]} />

            <TouchableOpacity
              onPress={() => { setShowAccountSheet(false); router.push('/privacy-policy' as any); }}
              style={[styles.sheetRow, { borderBottomColor: c.borderDefault }]}
            >
              <Text style={[styles.sheetRowText, { color: c.textSecondary }]}>📋 {t('perfil_privacy_policy')}</Text>
              <Text style={[styles.settingArrow, { color: c.textMuted }]}>›</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => { setShowAccountSheet(false); router.push('/terms-of-use' as any); }}
              style={[styles.sheetRow, { borderBottomColor: c.borderDefault }]}
            >
              <Text style={[styles.sheetRowText, { color: c.textSecondary }]}>📄 {t('perfil_terms_of_use')}</Text>
              <Text style={[styles.settingArrow, { color: c.textMuted }]}>›</Text>
            </TouchableOpacity>

            {/* Separador */}
            <View style={[styles.sheetSeparator, { backgroundColor: c.borderDefault }]} />

            <TouchableOpacity
              onPress={() => { setShowAccountSheet(false); handleLogout(); }}
              style={[styles.sheetRow, { borderBottomColor: c.borderDefault }]}
            >
              <Text style={[styles.sheetRowText, { color: c.accentOrange }]}>{t('perfil_logout')}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => { setShowAccountSheet(false); handleReset(); }}
              style={[styles.sheetRow, { borderBottomColor: c.borderDefault }]}
            >
              <Text style={[styles.sheetRowText, { color: c.accentOrange }]}>{t('perfil_reset')}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => { setShowAccountSheet(false); setShowDeleteModal(true); }}
              style={[styles.sheetRow, { borderBottomColor: c.borderDefault }]}
            >
              <Text style={[styles.sheetRowText, { color: c.accentRed }]}>{t('perfil_delete_account')}</Text>
            </TouchableOpacity>

            {/* Separador */}
            <View style={[styles.sheetSeparator, { backgroundColor: c.borderDefault }]} />

            <TouchableOpacity
              onPress={() => setShowAccountSheet(false)}
              style={styles.sheetCancelBtn}
            >
              <Text style={[styles.sheetCancelText, { color: c.textMuted }]}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </Modal>

        {/* Delete Account Modal — 2 etapas LGPD */}
        <Modal
          visible={showDeleteModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowDeleteModal(false)}
        >
          <View style={[styles.modalOverlay, { backgroundColor: c.bgOverlay }]}>
            <View style={[styles.modalContent, { backgroundColor: c.bgCard, borderColor: c.borderDefault }]}>
              <Text style={styles.modalEmoji}>⚠️</Text>
              <Text style={[styles.modalTitle, { color: c.accentRed }]}>{t('perfil_delete_title')}</Text>
              <Text style={[styles.modalBody, { color: c.textSecondary }]}>{t('perfil_delete_msg')}</Text>

              <View style={styles.modalBtnRow}>
                <TouchableOpacity
                  onPress={() => setShowDeleteModal(false)}
                  style={[styles.modalBtn, { backgroundColor: c.bgElevated, borderColor: c.textMuted }]}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.modalBtnText, { color: c.textPrimary }]}>{t('cancel')}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={async () => {
                    // Confirmação extra (2º passo LGPD)
                    Alert.alert(
                      '⚠️ Última confirmação',
                      'Isso apagará TODOS os seus dados permanentemente. Tem certeza?',
                      [
                        { text: 'Cancelar', style: 'cancel' },
                        {
                          text: 'Sim, apagar tudo',
                          style: 'destructive',
                          onPress: async () => {
                            setShowDeleteModal(false);
                            // Apaga TODOS os dados do AsyncStorage (LGPD)
                            const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
                            await AsyncStorage.clear();
                            await resetAllData();
                            router.replace('/cadastro' as any);
                          },
                        },
                      ]
                    );
                  }}
                  style={[styles.modalBtn, { backgroundColor: c.accentRed }]}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.modalBtnText, { color: c.textPrimary }]}>{t('perfil_delete_confirm')}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { paddingBottom: 100 },
  hero: { alignItems: 'center', paddingTop: 20, paddingBottom: 18 },
  avatarRing: { width: 88, height: 88, borderRadius: 44, borderWidth: 3, justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
  avatarImg: { width: 80, height: 80, borderRadius: 40 },
  avatarPlaceholder: { width: 80, height: 80, borderRadius: 40, justifyContent: 'center', alignItems: 'center' },
  avatarEmoji: { fontSize: 32 },
  cameraBadge: { position: 'absolute', bottom: -2, right: -2, width: 26, height: 26, borderRadius: 13, justifyContent: 'center', alignItems: 'center', borderWidth: 2 },
  cameraBadgeText: { fontSize: 12 },
  heroName: { fontSize: 20, fontWeight: '900' },
  heroPos: { fontSize: 12, fontWeight: '700', marginTop: 3 },
  parentBadge: {
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 4,
    marginTop: 5,
  },
  parentBadgeText: { fontSize: 12, fontWeight: '800' },
  heroAge: { fontSize: 10, marginTop: 2 },
  heroTeam: { fontSize: 11, fontWeight: '700', marginTop: 3 },
  editBtn: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 6, marginTop: 8 },
  editBtnText: { fontSize: 11, fontWeight: '700' },
  content: { padding: 14 },
  levelCard: { borderWidth: 1, borderRadius: 14, padding: 12, marginBottom: 10, gap: 8 },
  levelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  levelLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  levelIcon: { fontSize: 22 },
  levelName: { fontSize: 14, fontWeight: '900' },
  levelLabel: { fontSize: 9 },
  xpText: { fontSize: 14, fontWeight: '800' },
  statsRow: { flexDirection: 'row', gap: 6, marginBottom: 14 },
  statBox: { flex: 1, borderWidth: 1, borderRadius: 12, padding: 8, alignItems: 'center', gap: 2 },
  statBoxBar: { position: 'absolute', top: 0, left: 0, right: 0, height: 3 },
  statEmoji: { fontSize: 14 },
  statNum: { fontSize: 16, fontWeight: '900' },
  statLabel: { fontSize: 8 },
  sectionTitle: { fontSize: 9, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 8, marginTop: 14 },
  badgeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 14 },
  badgeItem: { width: '31%', borderWidth: 1, borderRadius: 12, padding: 10, alignItems: 'center', gap: 4, flexGrow: 1 },
  badgeIcon: { fontSize: 20 },
  badgeName: { fontSize: 9, fontWeight: '700', textAlign: 'center' },
  // Premium banner
  premiumBannerWrap: { marginBottom: 14 },
  premiumBanner: { borderRadius: 14, paddingVertical: 14, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  premiumBannerText: { fontSize: 13, fontWeight: '800', color: '#050810', flex: 1 },
  premiumBannerArrow: { fontSize: 22, fontWeight: '900', color: '#050810' },
  // Rows
  settingRow: { borderWidth: 1, borderRadius: 12, padding: 14, marginBottom: 6, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  settingText: { fontSize: 13, fontWeight: '600' },
  settingArrow: { fontSize: 18 },
  // Account Sheet
  sheetOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' },
  sheetContainer: { borderTopLeftRadius: 20, borderTopRightRadius: 20, borderWidth: 1, paddingBottom: 34, paddingTop: 12 },
  sheetHandle: { width: 40, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 16 },
  sheetRow: { paddingVertical: 16, paddingHorizontal: 24, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: StyleSheet.hairlineWidth },
  sheetRowText: { fontSize: 16, fontWeight: '600' },
  sheetSeparator: { height: 6 },
  sheetCancelBtn: { paddingVertical: 18, alignItems: 'center' },
  sheetCancelText: { fontSize: 16, fontWeight: '700' },
  // Delete modal
  modalOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  modalContent: { borderWidth: 1, borderRadius: 20, padding: 24, width: '100%', alignItems: 'center' },
  modalEmoji: { fontSize: 40, marginBottom: 12 },
  modalTitle: { fontSize: 18, fontWeight: '900', marginBottom: 8 },
  modalBody: { fontSize: 13, textAlign: 'center', lineHeight: 20, marginBottom: 20 },
  modalBtnRow: { flexDirection: 'row', gap: 10, width: '100%' },
  modalBtn: { flex: 1, borderRadius: 12, padding: 14, alignItems: 'center', borderWidth: 1, borderColor: 'transparent' },
  modalBtnText: { fontSize: 14, fontWeight: '800' },

  // Division & BirthDate
  divisionBadge: {
    borderWidth: 1, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 4, marginTop: 6,
  },
  divisionBadgeText: { fontSize: 13, fontWeight: 'bold' },
  birthDateRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  birthDateInput: {
    width: 44, height: 38, borderWidth: 1, borderRadius: 8,
    textAlign: 'center', fontSize: 14, fontWeight: '700',
  },
  birthDateSep: { fontSize: 16, fontWeight: '700' },
  birthDateSaveBtn: {
    marginTop: 10, borderRadius: 10, paddingHorizontal: 24, paddingVertical: 10,
  },
  debugTourBtn: {
    alignSelf: 'center',
    marginTop: 18,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  debugTourText: {
    fontSize: 11,
    fontWeight: '500',
    opacity: 0.65,
  },
});
