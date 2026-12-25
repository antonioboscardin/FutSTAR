// FutStar — Tela de Vitória ao Completar Treino
// Celebração épica com explosão de confetti, shockwave radial, troféu animado e contador de XP

import { useCallback, useEffect, useState, useRef, useMemo } from 'react';
import {
  View, Text, StyleSheet, Dimensions, Share, Animated, Easing, TouchableOpacity, BackHandler,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter, useLocalSearchParams, useNavigation } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useAppContext } from '../store/progress';
import { usePremium } from '../hooks/usePremium';
import {
  showSequentialRewardedAds,
  preloadInterstitial,
  shouldShowInterstitialForWorkoutCount,
  showInterstitialIfReady,
  REWARDED_AD_COUNT,
  SEQUENTIAL_REWARD_XP,
} from '../services/ads';
import { withOpacity } from '../constants/theme';
import PressableScale from '../components/PressableScale';
import { t } from '../i18n';
import { useRequestReview } from '../hooks/useRequestReview';

const PRO_UPSELL_LAST_KEY = 'futstar_pro_upsell_last_shown_v1';
const PRO_UPSELL_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;
const MIN_WORKOUTS_FOR_PRO_UPSELL = 2;

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const CONFETTI_COUNT = 40;
const CONFETTI_COLORS = ['#00ff88', '#FFD700', '#FF6B35', '#00B4D8', '#ffffff'];

interface ConfettiParticle {
  tx: Animated.Value;
  ty: Animated.Value;
  opacity: Animated.Value;
  rotate: Animated.Value;
  targetX: number;
  targetY: number;
  targetRotate: number;
  group: number;
  size: number;
  color: string;
}

function ShareIcon({ color }: { color: string }) {
  return (
    <View style={styles.shareIconBox}>
      <View style={[styles.shareLine, { top: 5.5, left: 4.5, width: 8.5, backgroundColor: color, transform: [{ rotate: '-28deg' }] }]} />
      <View style={[styles.shareLine, { bottom: 5.5, left: 4.5, width: 8.5, backgroundColor: color, transform: [{ rotate: '28deg' }] }]} />
      <View style={[styles.shareDot, { top: 1, right: 1, borderColor: color }]} />
      <View style={[styles.shareDot, { top: 6.5, left: 1, borderColor: color }]} />
      <View style={[styles.shareDot, { bottom: 1, right: 1, borderColor: color }]} />
    </View>
  );
}

export default function WorkoutCompleteScreen() {
  const { theme, streak, xp, addBonusXP, completedTrainings, treinosConcluidos } = useAppContext();
  const c = theme.colors;
  const router = useRouter();
  const navigation = useNavigation();
  const exitingRef = useRef(false);
  const allowExitRef = useRef(false);
  const totalCompletedWorkouts = Math.max(
    Object.keys(completedTrainings).length,
    treinosConcluidos.length,
  );
  const params = useLocalSearchParams<{
    xpGained?: string;
    achievement?: string;
    achievementIcon?: string;
    weekComplete?: string;
    phaseComplete?: string;
    levelUp?: string;
    workoutTitle?: string;
  }>();

  const xpGained = parseInt(params.xpGained || '0', 10);
  const achievement = params.achievement || null;
  const achievementIcon = params.achievementIcon || '🏆';
  const weekComplete = params.weekComplete === 'true';
  const phaseComplete = params.phaseComplete === 'true';
  const levelUp = params.levelUp === 'true';
  const workoutTitle = params.workoutTitle || null;

  // Animated XP counter state
  const [displayXP, setDisplayXP] = useState(0);

  // Background shockwave values
  const shockwaveScale = useRef(new Animated.Value(1)).current;
  const shockwaveOpacity = useRef(new Animated.Value(0.8)).current;

  // Trophy values
  const trophyScale = useRef(new Animated.Value(0)).current;
  const trophyGlowOpacity = useRef(new Animated.Value(0)).current;

  // Sequence entrance values
  const titleOpacity = useRef(new Animated.Value(0)).current;
  const titleTranslateY = useRef(new Animated.Value(20)).current;
  const xpCardOpacity = useRef(new Animated.Value(0)).current;
  const xpCardTranslateY = useRef(new Animated.Value(20)).current;
  const xpCounterAnim = useRef(new Animated.Value(0)).current;
  const streakOpacity = useRef(new Animated.Value(0)).current;
  const bottomOpacity = useRef(new Animated.Value(0)).current;
  const bottomTranslateY = useRef(new Animated.Value(20)).current;

  // 40 radial confetti particles exploding from screen center
  const confettiParticles = useMemo<ConfettiParticle[]>(() => {
    return Array.from({ length: CONFETTI_COUNT }, (_, i) => {
      const angle = (Math.PI * 2 * i) / CONFETTI_COUNT + (Math.random() - 0.5) * 0.35;
      const distance = 200 + Math.random() * 150;
      const size = 6 + Math.random() * 4;
      return {
        tx: new Animated.Value(0),
        ty: new Animated.Value(0),
        opacity: new Animated.Value(1),
        rotate: new Animated.Value(0),
        targetX: Math.cos(angle) * distance,
        targetY: Math.sin(angle) * distance,
        targetRotate: 360 + Math.random() * 720,
        group: i % 3,
        size,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
      };
    });
  }, []);

  const { requestReview } = useRequestReview();
  const { isPremium } = usePremium();
  const [watchingAd, setWatchingAd] = useState(false);
  const [adStatus, setAdStatus] = useState<string | null>(null);
  const [showRewardedSuccess, setShowRewardedSuccess] = useState(false);
  const [showSkippedMessage, setShowSkippedMessage] = useState(false);

  useEffect(() => {
    let isMounted = true;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});

    const runningAnims: Animated.CompositeAnimation[] = [];

    // Background radial shockwave loop (scale 1.0 -> 2.0, opacity 0.8 -> 0, 2000ms)
    const shockwaveLoop = Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(shockwaveScale, {
            toValue: 2,
            duration: 2000,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(shockwaveOpacity, {
            toValue: 0,
            duration: 2000,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
        ]),
        Animated.parallel([
          Animated.timing(shockwaveScale, { toValue: 1, duration: 0, useNativeDriver: true }),
          Animated.timing(shockwaveOpacity, { toValue: 0.8, duration: 0, useNativeDriver: true }),
        ]),
      ]),
    );
    runningAnims.push(shockwaveLoop);
    shockwaveLoop.start();

    // 0ms: Confetti burst in 3 staggered groups (15ms between groups)
    const confettiGroups = [0, 1, 2].map((groupIdx) =>
      Animated.sequence([
        Animated.delay(groupIdx * 15),
        Animated.parallel(
          confettiParticles
            .filter((p) => p.group === groupIdx)
            .map((p) =>
              Animated.parallel([
                Animated.timing(p.tx, {
                  toValue: p.targetX,
                  duration: 1200,
                  easing: Easing.out(Easing.cubic),
                  useNativeDriver: true,
                }),
                Animated.timing(p.ty, {
                  toValue: p.targetY,
                  duration: 1200,
                  easing: Easing.out(Easing.cubic),
                  useNativeDriver: true,
                }),
                Animated.timing(p.rotate, {
                  toValue: p.targetRotate,
                  duration: 1200,
                  easing: Easing.out(Easing.cubic),
                  useNativeDriver: true,
                }),
                Animated.timing(p.opacity, {
                  toValue: 0,
                  duration: 1200,
                  easing: Easing.out(Easing.cubic),
                  useNativeDriver: true,
                }),
              ]),
            ),
        ),
      ]),
    );
    const confettiAnim = Animated.parallel(confettiGroups);
    runningAnims.push(confettiAnim);
    confettiAnim.start();

    // 200ms: Trophy bounce (0 -> 1.3 -> 1.0 in 600ms), then infinite pulse (1.0 -> 1.05 -> 1.0, 1500ms)
    let trophyPulseLoop: Animated.CompositeAnimation | null = null;
    const trophyEntrance = Animated.sequence([
      Animated.delay(200),
      Animated.parallel([
        Animated.timing(trophyGlowOpacity, {
          toValue: 1,
          duration: 450,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.sequence([
          Animated.timing(trophyScale, {
            toValue: 1.3,
            duration: 360,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(trophyScale, {
            toValue: 1.0,
            duration: 240,
            easing: Easing.inOut(Easing.cubic),
            useNativeDriver: true,
          }),
        ]),
      ]),
    ]);
    runningAnims.push(trophyEntrance);
    trophyEntrance.start(({ finished }) => {
      if (!finished || !isMounted) return;
      trophyPulseLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(trophyScale, {
            toValue: 1.05,
            duration: 750,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
          Animated.timing(trophyScale, {
            toValue: 1.0,
            duration: 750,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
        ]),
      );
      runningAnims.push(trophyPulseLoop);
      trophyPulseLoop.start();
    });

    // 400ms: "Treino Completo!" fade-in + slide-up (translateY: 20 -> 0)
    const titleEntrance = Animated.sequence([
      Animated.delay(400),
      Animated.parallel([
        Animated.timing(titleOpacity, {
          toValue: 1,
          duration: 360,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(titleTranslateY, {
          toValue: 0,
          duration: 360,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
    ]);
    runningAnims.push(titleEntrance);
    titleEntrance.start();

    // 600ms: XP card + counter animation 0 -> xpGained in 1000ms (Easing.out(quad))
    const xpListenerId = xpCounterAnim.addListener(({ value }) => {
      if (isMounted) setDisplayXP(Math.round(value));
    });
    const xpEntrance = Animated.sequence([
      Animated.delay(600),
      Animated.parallel([
        Animated.timing(xpCardOpacity, {
          toValue: 1,
          duration: 320,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(xpCardTranslateY, {
          toValue: 0,
          duration: 320,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
    ]);
    const xpCountAnim = Animated.sequence([
      Animated.delay(600),
      Animated.timing(xpCounterAnim, {
        toValue: xpGained,
        duration: 1000,
        easing: Easing.out(Easing.quad),
        useNativeDriver: false,
      }),
    ]);
    runningAnims.push(xpEntrance, xpCountAnim);
    xpEntrance.start();
    xpCountAnim.start();

    // 800ms: Streak row fade-in
    const streakEntrance = Animated.sequence([
      Animated.delay(800),
      Animated.timing(streakOpacity, {
        toValue: 1,
        duration: 360,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]);
    runningAnims.push(streakEntrance);
    streakEntrance.start();

    // 1000ms: Bottom buttons fade-in + slide-up
    const bottomEntrance = Animated.sequence([
      Animated.delay(1000),
      Animated.parallel([
        Animated.timing(bottomOpacity, {
          toValue: 1,
          duration: 380,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(bottomTranslateY, {
          toValue: 0,
          duration: 380,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
    ]);
    runningAnims.push(bottomEntrance);
    bottomEntrance.start();

    return () => {
      isMounted = false;
      xpCounterAnim.removeListener(xpListenerId);
      xpCounterAnim.removeAllListeners();

      runningAnims.forEach((anim) => anim.stop());
      shockwaveScale.stopAnimation();
      shockwaveOpacity.stopAnimation();
      trophyScale.stopAnimation();
      trophyGlowOpacity.stopAnimation();
      titleOpacity.stopAnimation();
      titleTranslateY.stopAnimation();
      xpCardOpacity.stopAnimation();
      xpCardTranslateY.stopAnimation();
      xpCounterAnim.stopAnimation();
      streakOpacity.stopAnimation();
      bottomOpacity.stopAnimation();
      bottomTranslateY.stopAnimation();
      confettiParticles.forEach((p) => {
        p.tx.stopAnimation();
        p.ty.stopAnimation();
        p.opacity.stopAnimation();
        p.rotate.stopAnimation();
      });
    };
  }, [
    xpGained,
    confettiParticles,
    shockwaveScale,
    shockwaveOpacity,
    trophyScale,
    trophyGlowOpacity,
    titleOpacity,
    titleTranslateY,
    xpCardOpacity,
    xpCardTranslateY,
    xpCounterAnim,
    streakOpacity,
    bottomOpacity,
    bottomTranslateY,
  ]);

  useEffect(() => {
    // Pré-carrega anúncio de tela cheia (sem exibir durante a tela) caso elegível ao sair
    if (!isPremium && shouldShowInterstitialForWorkoutCount(totalCompletedWorkouts)) {
      preloadInterstitial().catch(() => {});
    }
  }, [isPremium, totalCompletedWorkouts]);

  const handleExit = useCallback(async () => {
    if (exitingRef.current) return;
    exitingRef.current = true;

    try {
      // 1. Avaliação (a partir do 5º treino, cooldown de 30 dias). Se pediu, não mostra anúncio nem Pro.
      const didRequestReview = await requestReview(totalCompletedWorkouts);
      if (didRequestReview) {
        allowExitRef.current = true;
        router.back();
        return;
      }

      // 2. Para não-Pro: checar "Vire Pro" (a partir do 2º treino, 1x a cada 7 dias).
      //    Se cair junto com o anúncio, mostra só o "Vire Pro".
      if (!isPremium) {
        let shouldShowPro = false;
        if (totalCompletedWorkouts >= MIN_WORKOUTS_FOR_PRO_UPSELL) {
          try {
            const rawLast = await AsyncStorage.getItem(PRO_UPSELL_LAST_KEY);
            const lastMs = rawLast ? parseInt(rawLast, 10) : 0;
            if (!lastMs || !Number.isFinite(lastMs) || Date.now() - lastMs >= PRO_UPSELL_COOLDOWN_MS) {
              shouldShowPro = true;
            }
          } catch {
            shouldShowPro = true;
          }
        }

        if (shouldShowPro) {
          await AsyncStorage.setItem(PRO_UPSELL_LAST_KEY, Date.now().toString()).catch(() => {});
          allowExitRef.current = true;
          router.replace('/premium' as any);
          return;
        }

        // 3. Anúncio de tela cheia a cada 3 treinos concluídos (nunca trava se não carregou)
        if (shouldShowInterstitialForWorkoutCount(totalCompletedWorkouts)) {
          await showInterstitialIfReady();
        }
      }

      allowExitRef.current = true;
      router.back();
    } catch {
      allowExitRef.current = true;
      router.back();
    }
  }, [isPremium, requestReview, router, totalCompletedWorkouts]);

  useEffect(() => {
    const backSub = BackHandler.addEventListener('hardwareBackPress', () => {
      handleExit();
      return true;
    });
    const navUnsub = (
      navigation as unknown as {
        addListener: (event: string, cb: (e: any) => void) => () => void;
      }
    ).addListener('beforeRemove', (e: any) => {
      if (allowExitRef.current) return;
      const actionType = e?.data?.action?.type;
      if (actionType === 'GO_BACK' || actionType === 'POP') {
        e.preventDefault();
        handleExit();
      }
    });
    return () => {
      backSub.remove();
      navUnsub();
    };
  }, [navigation, handleExit]);

  const handleWatchSequentialAds = async () => {
    if (showRewardedSuccess || watchingAd) return;
    setShowSkippedMessage(false);
    setWatchingAd(true);
    setAdStatus(`${t('ads_progress', { current: 1, total: REWARDED_AD_COUNT })} — ${t('ads_stay_to_earn')}`);

    await showSequentialRewardedAds(
      () => {
        setAdStatus(null);
        setWatchingAd(false);
        addBonusXP(SEQUENTIAL_REWARD_XP).catch(() => {});
        setShowRewardedSuccess(true);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      },
      () => {
        setAdStatus(null);
        setWatchingAd(false);
        setShowSkippedMessage(true);
      },
      (current, total) => {
        setAdStatus(`${t('ads_progress', { current, total })} — ${t('ads_stay_to_earn')}`);
      },
    );
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: t('workout_complete_share_msg', {
          xp: xpGained,
          streak,
          total: xp,
        }),
      });
    } catch {}
  };

  const mainEmoji = phaseComplete ? '⭐' : weekComplete ? '🏆' : '🏆';
  const titleKey = phaseComplete
    ? 'workout_complete_phase'
    : weekComplete
      ? 'workout_complete_week'
      : 'workout_complete_title';

  const streakColor = streak >= 7 ? c.accentRed : c.accentOrange;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: c.bgPrimary }]}>
      {/* Simulated radial gradient + pulsing shockwave behind everything */}
      <View pointerEvents="none" style={styles.bgRadialLayer}>
        <View style={[styles.radialCircleOuter, { backgroundColor: '#00ff8802' }]} />
        <View style={[styles.radialCircleMid, { backgroundColor: '#00ff8805' }]} />
        <View style={[styles.radialCircleInner, { backgroundColor: '#00ff8808' }]} />
        <Animated.View
          style={[
            styles.shockwaveCircle,
            {
              opacity: shockwaveOpacity,
              transform: [{ scale: shockwaveScale }],
            },
          ]}
        />
      </View>

      {/* 40 Confetti particles exploding from center */}
      <View pointerEvents="none" style={styles.confettiLayer}>
        {confettiParticles.map((p, i) => (
          <Animated.View
            key={i}
            style={{
              position: 'absolute',
              left: SCREEN_WIDTH / 2 - p.size / 2,
              top: SCREEN_HEIGHT / 2 - p.size / 2,
              width: p.size,
              height: p.size,
              borderRadius: p.size / 2,
              backgroundColor: p.color,
              opacity: p.opacity,
              transform: [
                { translateX: p.tx },
                { translateY: p.ty },
                {
                  rotate: p.rotate.interpolate({
                    inputRange: [0, 1080],
                    outputRange: ['0deg', '1080deg'],
                  }),
                },
              ],
            }}
          />
        ))}
      </View>

      <View style={styles.center}>
        {/* Trophy with golden glow behind */}
        <View style={styles.trophyWrap}>
          <Animated.View
            style={[
              styles.trophyGlow,
              { opacity: trophyGlowOpacity },
            ]}
          />
          <Animated.View style={{ transform: [{ scale: trophyScale }] }}>
            <Text style={styles.trophyEmoji}>{mainEmoji}</Text>
          </Animated.View>
        </View>

        {/* Title (400ms fade-in + slide-up) */}
        <Animated.View
          style={{
            opacity: titleOpacity,
            transform: [{ translateY: titleTranslateY }],
            alignItems: 'center',
          }}
        >
          <Text style={[styles.title, { color: c.textPrimary }]}>
            {t(titleKey)}
          </Text>

          {/* Level-up banner */}
          {levelUp && (
            <View
              style={[styles.levelUpBanner, {
                backgroundColor: withOpacity(c.accentPurple, 0.12),
                borderColor: withOpacity(c.accentPurple, 0.35),
              }]}
            >
              <Text style={styles.levelUpEmoji}>⬆️</Text>
              <View>
                <Text style={[styles.levelUpLabel, { color: c.textMuted }]}>{t('workout_complete_level_up_label')}</Text>
                <Text style={[styles.levelUpText, { color: c.accentPurple }]}>{t('workout_complete_level_up_msg')}</Text>
              </View>
            </View>
          )}

          {/* Workout subtitle */}
          {workoutTitle && (
            <Text style={[styles.workoutSubtitle, { color: c.textMuted }]}>
              {workoutTitle}
            </Text>
          )}
        </Animated.View>

        {/* XP Gained (600ms + animated counter 0 -> xpGained) */}
        <Animated.View
          style={[
            styles.xpCard,
            {
              backgroundColor: withOpacity(c.accentYellow, 0.08),
              borderColor: withOpacity(c.accentYellow, 0.2),
              overflow: 'hidden',
              opacity: xpCardOpacity,
              transform: [{ translateY: xpCardTranslateY }],
            },
          ]}
        >
          <LinearGradient colors={[c.accentYellow, 'transparent']} style={styles.cardBar} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} />
          <Text style={[styles.xpLabel, { color: c.accentYellow }]}>{t('workout_complete_xp_gained')}</Text>
          <Text style={[styles.xpNumber, { color: c.accentYellow }]}>+{displayXP} XP</Text>
        </Animated.View>

        {/* Streak row + extras (800ms fade-in) */}
        <Animated.View style={{ width: '100%', opacity: streakOpacity }}>
          <View
            style={[styles.streakCard, {
              backgroundColor: withOpacity(streakColor, 0.08),
              borderColor: withOpacity(streakColor, 0.2),
              overflow: 'hidden',
            }]}
          >
            <LinearGradient colors={[streakColor, 'transparent']} style={styles.cardBar} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} />
            <Text style={styles.streakFlame}>🔥</Text>
            <View>
              <Text style={[styles.streakNum, { color: streakColor }]}>
                {streak} {streak === 1 ? t('workout_complete_day') : t('workout_complete_days')}
              </Text>
              <Text style={[styles.streakLabel, { color: c.textMuted }]}>
                {t('workout_complete_streak')}
              </Text>
            </View>
          </View>

          {/* Rewarded ads sequenciais — só para não-PRO */}
          {!isPremium && !showRewardedSuccess && (
            <View style={{ width: '100%', marginBottom: 10 }}>
              <PressableScale
                onPress={handleWatchSequentialAds}
                disabled={watchingAd}
                style={[styles.adBtn, {
                  backgroundColor: withOpacity(c.accentYellow, 0.08),
                  borderColor: withOpacity(c.accentYellow, 0.25),
                  opacity: watchingAd ? 0.75 : 1,
                }]}
              >
                <Text style={[styles.adBtnText, { color: c.accentYellow }]}>
                  {watchingAd
                    ? `⏳ ${adStatus || t('ads_progress', { current: 1, total: REWARDED_AD_COUNT })}`
                    : t('ads_watch_sequential_cta', { xp: SEQUENTIAL_REWARD_XP })}
                </Text>
              </PressableScale>
              <Text
                style={[
                  styles.adStatusText,
                  { color: showSkippedMessage ? c.accentOrange : c.textMuted },
                ]}
              >
                {adStatus
                  ? adStatus
                  : showSkippedMessage
                    ? t('ads_skipped')
                    : t('ads_watch_to_earn')}
              </Text>
            </View>
          )}

          {showRewardedSuccess && (
            <View
              style={[styles.adWatchedBadge, {
                backgroundColor: withOpacity(c.accentGreen, 0.08),
                borderColor: withOpacity(c.accentGreen, 0.2),
              }]}
            >
              <Text style={[styles.adWatchedText, { color: c.accentGreen }]}>{t('ads_earned')}</Text>
            </View>
          )}

          {/* Achievement unlocked */}
          {achievement && (
            <View
              style={[styles.achievementCard, {
                backgroundColor: withOpacity(c.accentPurple, 0.08),
                borderColor: withOpacity(c.accentPurple, 0.2),
                overflow: 'hidden',
              }]}
            >
              <LinearGradient colors={[c.accentPurple, 'transparent']} style={styles.cardBar} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} />
              <Text style={styles.achievementIcon}>{achievementIcon}</Text>
              <View style={{ flex: 1 }}>
                <Text style={[styles.achievementLabel, { color: c.textMuted }]}>
                  {t('workout_complete_achievement')}
                </Text>
                <Text style={[styles.achievementName, { color: c.accentPurple }]}>
                  {achievement}
                </Text>
              </View>
            </View>
          )}
        </Animated.View>
      </View>

      {/* Bottom buttons (1000ms fade-in + slide-up) */}
      <Animated.View
        style={[
          styles.bottomButtons,
          {
            opacity: bottomOpacity,
            transform: [{ translateY: bottomTranslateY }],
          },
        ]}
      >
        <PressableScale
          onPress={handleExit}
          style={[styles.continueBtn, { backgroundColor: c.accentGreen }]}
        >
          <Text style={[styles.continueBtnText, { color: c.textInverse }]}>
            {t('workout_complete_continue')}
          </Text>
        </PressableScale>

        <TouchableOpacity
          onPress={handleShare}
          activeOpacity={0.75}
          style={[
            styles.shareBtn,
            {
              borderColor: theme.mode === 'pro' ? '#ffffff22' : c.borderDefault,
              backgroundColor: theme.mode === 'pro' ? '#ffffff0a' : c.bgCard,
            },
          ]}
        >
          <ShareIcon color={theme.mode === 'pro' ? '#ffffffaa' : c.textSecondary} />
          <Text style={[styles.shareBtnText, { color: theme.mode === 'pro' ? '#ffffffaa' : c.textSecondary }]}>
            {t('workout_complete_share')}
          </Text>
        </TouchableOpacity>
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  bgRadialLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: -1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radialCircleOuter: {
    position: 'absolute',
    width: 440,
    height: 440,
    borderRadius: 220,
  },
  radialCircleMid: {
    position: 'absolute',
    width: 310,
    height: 310,
    borderRadius: 155,
  },
  radialCircleInner: {
    position: 'absolute',
    width: 190,
    height: 190,
    borderRadius: 95,
  },
  shockwaveCircle: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: '#00ff8808',
    borderWidth: 1.5,
    borderColor: '#00ff8833',
  },
  confettiLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 20,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  trophyWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    width: 150,
    height: 150,
  },
  trophyGlow: {
    position: 'absolute',
    width: 144,
    height: 144,
    borderRadius: 72,
    backgroundColor: '#FFD70033',
    shadowColor: '#FFD700',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.75,
    shadowRadius: 28,
    elevation: 10,
  },
  trophyEmoji: {
    fontSize: 80,
  },
  title: {
    fontSize: 24,
    fontWeight: '900',
    textAlign: 'center',
    marginBottom: 24,
  },
  xpCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    width: '100%',
    marginBottom: 10,
  },
  xpLabel: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 4,
  },
  xpNumber: {
    fontSize: 36,
    fontWeight: '900',
  },
  streakCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    width: '100%',
    marginBottom: 10,
  },
  streakFlame: {
    fontSize: 28,
  },
  streakNum: {
    fontSize: 18,
    fontWeight: '900',
  },
  streakLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  achievementCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    width: '100%',
  },
  achievementIcon: {
    fontSize: 32,
  },
  achievementLabel: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  achievementName: {
    fontSize: 16,
    fontWeight: '900',
    marginTop: 2,
  },
  cardBar: { position: 'absolute', top: 0, left: 0, right: 0, height: 3 },
  bottomButtons: {
    padding: 20,
    gap: 10,
  },
  continueBtn: {
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
  },
  continueBtnText: {
    fontSize: 16,
    fontWeight: '900',
  },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 8,
  },
  shareBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
  shareIconBox: {
    width: 18,
    height: 18,
    position: 'relative',
  },
  shareDot: {
    position: 'absolute',
    width: 5,
    height: 5,
    borderRadius: 2.5,
    borderWidth: 1.5,
    backgroundColor: 'transparent',
  },
  shareLine: {
    position: 'absolute',
    height: 1.5,
  },
  adBtn: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    alignItems: 'center',
  },
  adBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  levelUpBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    width: '100%',
    marginBottom: 10,
  },
  levelUpEmoji: { fontSize: 24 },
  levelUpLabel: { fontSize: 9, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1 },
  levelUpText: { fontSize: 13, fontWeight: '800', marginTop: 1 },
  adWatchedBadge: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    alignItems: 'center',
    width: '100%',
    marginBottom: 10,
  },
  adWatchedText: { fontSize: 13, fontWeight: '700' },
  adStatusText: {
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 6,
  },
  workoutSubtitle: {
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: -16,
    marginBottom: 16,
    letterSpacing: 0.3,
  },
});
