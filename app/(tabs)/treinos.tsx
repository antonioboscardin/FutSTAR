// FutStar — Aba Treinos v4 (Design 2027)
// Glassmorphism, gradientes, spring animations, meta pills

import { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Pressable, Platform, Image,
  Modal, Dimensions,
  Animated as RNAnimated, Easing,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue, useAnimatedStyle, withSpring,
} from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import ChildSafeBanner from '../../components/ChildSafeBanner';
import { useAppContext } from '../../store/progress';
import { usePremium } from '../../hooks/usePremium';
import { withOpacity } from '../../constants/theme';
import { getCurrentLocale, t } from '../../i18n';
import {
  type Workout, type WorkoutPhase, type WorkoutExercise,
  i18nText, getPhaseIcon, getPhaseColor,
  WORKOUT_LEVELS, LEVEL_ORDER, DAY_LABELS,
} from '../../data/workoutsData';
import { calculateDivision, DIVISION_COLORS } from '../../utils/division';
import { useUid } from '../../hooks/useUid';
import {
  fetchWeeklyGoalSetting,
  getWeeklyGoalSettingFast,
  subscribeWeeklyGoal,
} from '../../services/weeklyGoal';
import { format } from 'date-fns';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ProWorkouts } from '../../components/ProWorkouts';
import { PhysicalWorkouts } from '../../components/PhysicalWorkouts';
import ExerciseDemoModal from '../../components/ExerciseDemoModal';
import { getExerciseDemo } from '../../data/exerciseDemos';
import CoachTipCard from '../../components/CoachTipCard';
import WeeklyGoalCard from '../../components/WeeklyGoalCard';
import DailyChallengeCard from '../../components/DailyChallengeCard';
import WeeklyMissionsCard from '../../components/WeeklyMissionsCard';
import WorkoutSectionTabs, { type WorkoutSection } from '../../components/WorkoutSectionTabs';
import ProgressBar from '../../components/ProgressBar';
import StreakFlame from '../../components/StreakFlame';
import AnimatedEntrance from '../../components/AnimatedEntrance';

type Lang = 'pt' | 'es' | 'en';

// ── BirthdayModal ───────────────────────────────────────────────────────────
const SCREEN_WIDTH = Dimensions.get('window').width;
const CONFETTI_EMOJIS = ['🎉', '🎊', '⭐', '🎈'];

function BirthdayModal({
  visible, name, c,
  onClose,
}: {
  visible: boolean; name: string; c: any; onClose: () => void;
}) {
  const confettiData = useMemo(() =>
    Array.from({ length: 20 }, (_, i) => ({
      x: Math.random() * SCREEN_WIDTH,
      emoji: CONFETTI_EMOJIS[i % 4],
    }))
  , []);

  const translateYRefs = useRef(confettiData.map(() => new RNAnimated.Value(-10)));
  const opacityRefs    = useRef(confettiData.map(() => new RNAnimated.Value(1)));

  useEffect(() => {
    if (!visible) return;
    // Reset
    translateYRefs.current.forEach(v => v.setValue(-10));
    opacityRefs.current.forEach(v => v.setValue(1));
    // Animate
    const animations = confettiData.map((_, i) =>
      RNAnimated.parallel([
        RNAnimated.timing(translateYRefs.current[i], {
          toValue: 450, duration: 2500, easing: Easing.linear, useNativeDriver: true,
        }),
        RNAnimated.timing(opacityRefs.current[i], {
          toValue: 0, duration: 2500, easing: Easing.linear, useNativeDriver: true,
        }),
      ])
    );
    RNAnimated.parallel(animations).start();
  }, [visible, confettiData]);

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent>
      <View style={styles.birthdayOverlay}>
        {/* Confetti */}
        {confettiData.map((item, i) => (
          <RNAnimated.Text
            key={i}
            style={[
              styles.birthdayConfetti,
              { left: item.x, transform: [{ translateY: translateYRefs.current[i] }], opacity: opacityRefs.current[i] },
            ]}
          >
            {item.emoji}
          </RNAnimated.Text>
        ))}
        {/* Card */}
        <View style={[styles.birthdayCard, { backgroundColor: '#0D1529', borderColor: '#00FF8730' }]}>
          <Text style={[styles.birthdayTitle, { color: '#00FF87' }]}>{t('birthday_title')}</Text>
          <Text style={[styles.birthdaySub, { color: c.textPrimary }]}>
            {name}{', '}{t('birthday_sub')}
          </Text>
          <View style={styles.birthdayPill}>
            <Text style={{ color: '#F59E0B', fontSize: 13, fontWeight: 'bold' }}>{t('birthday_xp')}</Text>
          </View>
          <TouchableOpacity style={styles.birthdayBtn} onPress={onClose} activeOpacity={0.85}>
            <Text style={styles.birthdayBtnText}>{t('birthday_btn')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}
// ────────────────────────────────────────────────────────────────────────────

// ── PressableScale: botão com spring ao toque ─────────────────────────────
function PressableScale({
  children,
  onPress,
  disabled,
  style,
}: {
  children: React.ReactNode;
  onPress: () => void;
  disabled?: boolean;
  style?: any;
}) {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));
  return (
    <Pressable
      onPressIn={() => {
        if (!disabled) scale.value = withSpring(0.97, { damping: 20, stiffness: 400 });
      }}
      onPressOut={() => {
        scale.value = withSpring(1.0, { damping: 15, stiffness: 300 });
      }}
      onPress={disabled ? undefined : onPress}
    >
      <Animated.View style={[animStyle, style]}>{children}</Animated.View>
    </Pressable>
  );
}

// ── Tela principal ────────────────────────────────────────────────────────
export default function TreinosScreen() {
  const {
    theme, profile, streak, xp, playerLevel,
    getCurrentWorkout, completeWorkout, getWorkoutProgress,
    nivelAtual, semanaAtual, diaAtual, treinosConcluidos,
    workoutHistory, addBonusXP,
  } = useAppContext();
  const c = theme.colors;
  const router = useRouter();
  const lang = (getCurrentLocale() || 'pt') as Lang;
  const { isPremium } = usePremium();
  const isParent = profile?.userType === 'parent';
  const uid = useUid();

  const workout = getCurrentWorkout();
  const progress = getWorkoutProgress();
  const levelInfo = WORKOUT_LEVELS.find(l => l.key === nivelAtual);
  const dayLabel = DAY_LABELS[(diaAtual - 1)] || DAY_LABELS[0];
  const accentColor = levelInfo?.color || c.accentGreen;

  const [expandedPhase, setExpandedPhase] = useState<number | null>(0);
  const [openedPhases, setOpenedPhases] = useState<Set<number>>(new Set([0]));
  const [completing, setCompleting] = useState(false);
  const [showBirthday, setShowBirthday] = useState(false);
  const [weeklyGoal, setWeeklyGoalState] = useState<number | null>(null);
  const [goalLoaded, setGoalLoaded] = useState(false);
  const [activeSection, setActiveSection] = useState<WorkoutSection>('ball');

  // ── Meta semanal: cache rápido + sync remoto sem esconder treinos ao carregar ──
  useEffect(() => {
    let active = true;

    getWeeklyGoalSettingFast(uid)
      .then((res) => {
        if (!active) return;
        if (res.isCustom) {
          setWeeklyGoalState(res.goal);
          setGoalLoaded(true);
        } else if (!uid) {
          setGoalLoaded(true);
        }
      })
      .catch(() => {
        if (active && !uid) setGoalLoaded(true);
      });

    if (uid) {
      fetchWeeklyGoalSetting(uid)
        .then((res) => {
          if (!active) return;
          if (res.isCustom) {
            setWeeklyGoalState(res.goal);
          }
          setGoalLoaded(true);
        })
        .catch(() => {
          if (active) setGoalLoaded(true);
        });
    }

    const unsub = subscribeWeeklyGoal((newGoal) => {
      if (active) {
        setWeeklyGoalState(newGoal);
        setGoalLoaded(true);
      }
    });

    return () => {
      active = false;
      unsub();
    };
  }, [uid]);

  const showGoalGate = !isParent && goalLoaded && weeklyGoal === null;

  // ── Birthday detection ───────────────────────────────────────────────────
  useEffect(() => {
    if (!profile?.birthDate) return;
    const today = format(new Date(), 'MM-dd');
    const bday  = format(new Date(profile.birthDate), 'MM-dd');
    if (today !== bday) return;
    const key = `@futstar:birthday_${format(new Date(), 'yyyy')}`;
    AsyncStorage.getItem(key).then(seen => {
      if (!seen) {
        setShowBirthday(true);
        AsyncStorage.setItem(key, '1').catch(() => {});
      }
    }).catch(() => {});
  }, [profile?.birthDate]);
  const isCompleted = workout ? treinosConcluidos.includes(workout.id) : false;
  const [openedExercises, setOpenedExercises] = useState<Set<string>>(new Set());
  const handleExerciseOpen = useCallback((key: string) => {
    setOpenedExercises(prev => {
      if (prev.has(key)) return prev;
      const n = new Set(prev);
      n.add(key);
      return n;
    });
  }, []);

  const totalPhases = workout ? workout.fases.length : 0;
  const allPhasesViewed = totalPhases > 0 && openedPhases.size >= totalPhases;

  // ── Division pill ────────────────────────────────────────────────────────
  const profileBirthDate = profile?.birthDate ?? null;
  const profileDivision = profileBirthDate ? calculateDivision(profileBirthDate) : null;
  const profileDivColor = profileDivision ? DIVISION_COLORS[profileDivision] : null;

  const handleTogglePhase = useCallback((phaseIdx: number) => {
    setExpandedPhase(prev => prev === phaseIdx ? null : phaseIdx);
    setOpenedPhases(prev => {
      if (prev.has(phaseIdx)) return prev;
      const next = new Set(prev);
      next.add(phaseIdx);
      // Trigger premium upsell every 3 newly opened phases
      if (!isPremium && next.size % 3 === 0) {
        setTimeout(() => router.push('/premium' as any), 400);
      }
      return next;
    });
  }, [isPremium, router]);

  const handleComplete = useCallback(async () => {
    if (!workout || completing || isCompleted) return;
    setCompleting(true);
    try {
      const result = await completeWorkout(workout.id);
      router.push({
        pathname: '/workout-complete' as any,
        params: {
          xpGained: String(result.xpGained),
          levelUp: String(result.levelUp),
          workoutTitle: i18nText(workout.titulo, lang),
        },
      });
    } finally {
      setCompleting(false);
    }
  }, [workout, completing, isCompleted, completeWorkout, router, lang]);

  // ── Estado vazio ──────────────────────────────────────────────────────
  if (!workout) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: c.bgPrimary }]}>
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.content}>
            <Text style={[styles.greeting, { color: c.textPrimary }]}>
              {t('treinos_greeting', { name: profile?.name || t('treinos_player_fallback') })}
            </Text>
            <View style={[styles.emptyCard, { backgroundColor: c.bgCard, borderColor: c.borderDefault }]}>
              <Text style={styles.emptyEmoji}>🏆</Text>
              <Text style={[styles.emptyTitle, { color: c.textPrimary }]}>
                {t('treinos_empty_title')}
              </Text>
              <Text style={[styles.emptyText, { color: c.textSecondary }]}>
                {t('treinos_empty_text')}
              </Text>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: c.bgPrimary }]}>
      {/* ── Birthday Modal ──────────────────────────────────────────────── */}
      <BirthdayModal
        visible={showBirthday}
        name={profile?.name ?? 'Craque'}
        c={c}
        onClose={() => {
          setShowBirthday(false);
          addBonusXP(50).catch(() => {});
        }}
      />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>

          {/* ── Header ─────────────────────────────────────────────────── */}
          <AnimatedEntrance delay={0}>
            <View style={styles.headerRow}>
              {profile?.photoUri ? (
                <Image
                  source={{ uri: profile.photoUri }}
                  style={[styles.avatarImg, { borderColor: withOpacity(accentColor, 0.5) }]}
                />
              ) : (
                <View style={[styles.avatarPlaceholder, {
                  backgroundColor: withOpacity(accentColor, 0.10),
                  borderColor: withOpacity(accentColor, 0.30),
                }]}>
                  <Text style={{ fontSize: 18 }}>👤</Text>
                </View>
              )}
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={[styles.greeting, { color: c.textPrimary }]}>
                  {t('treinos_greeting', { name: profile?.name || t('treinos_player_fallback') })}
                </Text>
                {!isParent && profileDivision && profileDivColor ? (
                  <View style={[styles.divPill, { backgroundColor: profileDivColor + '18' }]}>
                    <Text style={{ color: profileDivColor, fontSize: 11, fontWeight: '700' }}>
                      ⚽ {profileDivision}
                    </Text>
                  </View>
                ) : null}
                <Text style={[styles.greetingSub, { color: isParent ? c.accentGreen : c.textSecondary }]}>
                  {isParent
                    ? t('treinos_parent_banner')
                    : `${i18nText(dayLabel, lang)} · ${t('treinos_week_label')} ${semanaAtual}`}
                </Text>
              </View>
              {!isParent && <StreakFlame size="sm" />}
            </View>
          </AnimatedEntrance>

          {/* ── Gate inicial da meta semanal (jogador sem meta definida) ─── */}
          {showGoalGate ? (
            <AnimatedEntrance delay={80}>
              <WeeklyGoalCard
                userId={uid}
                workoutHistory={workoutHistory}
                goal={weeklyGoal}
                onGoalChanged={setWeeklyGoalState}
                isOnboardingGate
                colors={c}
              />
            </AnimatedEntrance>
          ) : (
            <>
              {/* ── Nível + Progresso (apenas jogador) / Banner Pai ─────────── */}
              {!isParent ? (
                <AnimatedEntrance delay={80}>
                  <View style={[styles.levelCard, {
                    backgroundColor: c.bgCard,
                    borderColor: withOpacity(accentColor, 0.20),
                  }]}>
                    {/* Barra de acento no topo */}
                    <LinearGradient
                      colors={[withOpacity(accentColor, 0.75), 'transparent']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.levelAccentBar}
                    />
                    <View style={styles.levelRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.levelLabel, { color: c.textMuted }]}>
                          {t('treinos_level_label')}
                        </Text>
                        <Text style={[styles.levelName, { color: accentColor }]}>
                          {i18nText(levelInfo?.label || { pt: nivelAtual, es: nivelAtual, en: nivelAtual }, lang)}
                        </Text>
                      </View>
                      <View style={styles.levelStats}>
                        <Text style={[styles.levelXP, { color: c.accentYellow }]}>⚡ {xp} XP</Text>
                        <Text style={[styles.levelCount, { color: c.textSecondary }]}>
                          {progress.done}/{progress.total} {t('treinos_count_label')}
                        </Text>
                      </View>
                    </View>
                    <ProgressBar
                      progress={progress.pct}
                      color={accentColor}
                      gradientEnd={c.accentCyan}
                      height={7}
                      showLabel
                    />
                  </View>
                </AnimatedEntrance>
              ) : (
                <AnimatedEntrance delay={80}>
                  <TouchableOpacity
                    onPress={() => router.push('/area-pais' as any)}
                    activeOpacity={0.8}
                    style={[styles.levelCard, {
                      backgroundColor: c.bgCard,
                      borderColor: withOpacity(c.accentGreen, 0.28),
                    }]}
                  >
                    <View style={styles.levelRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.levelLabel, { color: c.accentGreen }]}>
                          {t('treinos_parent_mode_label')}
                        </Text>
                        <Text style={[styles.levelName, { color: c.textPrimary, fontSize: 16 }]}>
                          {t('treinos_parent_banner')}
                        </Text>
                      </View>
                      <Text style={{ color: c.accentGreen, fontSize: 20, fontWeight: '800' }}>›</Text>
                    </View>
                  </TouchableOpacity>
                </AnimatedEntrance>
              )}

              {/* ── Meta semanal (compacta, apenas jogador) ────────────────────── */}
              {!isParent && (
                <AnimatedEntrance delay={120}>
                  <WeeklyGoalCard
                    userId={uid}
                    workoutHistory={workoutHistory}
                    goal={weeklyGoal}
                    onGoalChanged={setWeeklyGoalState}
                    colors={c}
                  />
                </AnimatedEntrance>
              )}

              {/* ── Seletor de abas: Bola / Físico / Pro ───────────────────────── */}
              <WorkoutSectionTabs
                value={activeSection}
                onChange={setActiveSection}
                colors={c}
              />

              {activeSection === 'ball' && (
                <>
                  {/* ── Dica do técnico (apenas jogador) ───────────────────────── */}
                  {!isParent && <CoachTipCard />}

                  {/* ── Treino do Dia ─────────────────────────────────────────── */}
                  <AnimatedEntrance delay={160}>
                    <LinearGradient
                      colors={[withOpacity(accentColor, 0.14), withOpacity(c.bgCard, 0.98)]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 0.7, y: 1 }}
                      style={[styles.workoutCard, { borderColor: withOpacity(accentColor, 0.28) }]}
                    >
                      <Text style={[styles.workoutLabel, { color: withOpacity(accentColor, 0.85) }]}>
                        {t('treinos_today_label')}
                      </Text>
                      <Text style={[styles.workoutTitle, { color: c.textPrimary }]}>
                        {i18nText(workout.titulo, lang)}
                      </Text>

                      {/* Meta pills */}
                      <View style={styles.workoutMeta}>
                        <View style={[styles.metaPill, {
                          backgroundColor: withOpacity(c.accentBlue, 0.12),
                          borderColor: withOpacity(c.accentBlue, 0.22),
                        }]}>
                          <Text style={[styles.metaItem, { color: c.accentBlue }]}>
                            ⏱ {workout.duracao_minutos} min
                          </Text>
                        </View>
                        {!isParent && (
                          <View style={[styles.metaPill, {
                            backgroundColor: withOpacity(c.accentYellow, 0.12),
                            borderColor: withOpacity(c.accentYellow, 0.22),
                          }]}>
                            <Text style={[styles.metaItem, { color: c.accentYellow }]}>
                              ⚡ +{workout.xp_recompensa} XP
                            </Text>
                          </View>
                        )}
                        <View style={[styles.metaPill, {
                          backgroundColor: 'rgba(255,255,255,0.06)',
                          borderColor: 'rgba(255,255,255,0.10)',
                        }]}>
                          <Text style={[styles.metaItem, { color: c.textSecondary }]}>
                            📍 {workout.local}
                          </Text>
                        </View>
                      </View>

                      {/* Frase de início */}
                      <View style={[styles.quoteBox, {
                        backgroundColor: withOpacity(c.bgPrimary, 0.55),
                        borderLeftColor: withOpacity(accentColor, 0.45),
                      }]}>
                        <Text style={[styles.quoteText, { color: c.textSecondary }]}>
                          "{i18nText(workout.frase_inicio, lang)}"
                        </Text>
                      </View>

                      {/* Equipamentos */}
                      {workout.equipamentos.length > 0 && (
                        <View style={styles.equipRow}>
                          <Text style={[styles.equipLabel, { color: c.textMuted }]}>🎒 </Text>
                          <Text style={[styles.equipText, { color: c.textSecondary }]}>
                            {workout.equipamentos.join(' · ')}
                          </Text>
                        </View>
                      )}
                    </LinearGradient>
                  </AnimatedEntrance>

                  {/* ── Fases ──────────────────────────────────────────────────── */}
                  <Text style={[styles.sectionTitle, { color: c.textMuted }]}>
                    {t('treinos_phases_label')}
                  </Text>

                  {workout.fases.map((phase, phaseIdx) => (
                    <AnimatedEntrance key={phaseIdx} delay={240 + phaseIdx * 80}>
                      <PhaseCard
                        phase={phase}
                        index={phaseIdx}
                        isExpanded={expandedPhase === phaseIdx}
                        onToggle={() => handleTogglePhase(phaseIdx)}
                        colors={c}
                        lang={lang}
                        openedExercises={openedExercises}
                        onExerciseOpen={handleExerciseOpen}
                      />
                    </AnimatedEntrance>
                  ))}

                  {/* ── Botão Concluir (apenas jogador) / Nota de Acompanhamento (pai) ── */}
                  {isParent ? (
                    <AnimatedEntrance delay={500}>
                      <View style={[styles.completeBtnBase, {
                        backgroundColor: withOpacity(c.accentGreen, 0.08),
                        borderWidth: 1,
                        borderColor: withOpacity(c.accentGreen, 0.25),
                      }]}>
                        <Text style={[styles.lockHint, { color: c.textSecondary, marginTop: 0, marginBottom: 10, fontStyle: 'normal' }]}>
                          {t('treinos_parent_footer_note')}
                        </Text>
                        <TouchableOpacity
                          onPress={() => router.push('/area-pais' as any)}
                          activeOpacity={0.8}
                        >
                          <Text style={[styles.completeBtnText, { color: c.accentGreen, fontSize: 15 }]}>
                            {t('perfil_parent_area')} ›
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </AnimatedEntrance>
                  ) : (
                    <AnimatedEntrance delay={500}>
                      {isCompleted ? (
                        <View style={[styles.completeBtnBase, {
                          backgroundColor: withOpacity(c.accentGreen, 0.12),
                          borderWidth: 1,
                          borderColor: withOpacity(c.accentGreen, 0.30),
                        }]}>
                          <Text style={[styles.completeBtnText, { color: c.accentGreen }]}>
                            {t('treinos_completed_btn')}
                          </Text>
                        </View>
                      ) : allPhasesViewed ? (
                        <PressableScale onPress={handleComplete} disabled={completing}>
                          <LinearGradient
                            colors={['#00FF87', '#00CC6A']}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 0 }}
                            style={[
                              styles.completeBtnBase,
                              completing && { opacity: 0.6 },
                              Platform.OS === 'ios' && {
                                shadowColor: '#00FF87',
                                shadowOffset: { width: 0, height: 6 },
                                shadowOpacity: 0.45,
                                shadowRadius: 18,
                              },
                            ]}
                          >
                            <Text style={[styles.completeBtnText, { color: '#050810' }]}>
                              {completing ? t('treinos_saving') : t('treinos_complete_btn')}
                            </Text>
                          </LinearGradient>
                        </PressableScale>
                      ) : (
                        <View style={[styles.completeBtnBase, {
                          backgroundColor: 'rgba(255,255,255,0.06)',
                          borderWidth: 1,
                          borderColor: 'rgba(255,255,255,0.10)',
                        }]}>
                          <Text style={[styles.completeBtnText, { color: c.textMuted }]}>
                            {t('treinos_complete_btn')}
                          </Text>
                        </View>
                      )}

                      {!allPhasesViewed && !isCompleted && (
                        <Text style={[styles.lockHint, { color: c.textMuted }]}>
                          {t('treinos_lock_hint')
                            .replace('%{seen}', String(openedPhases.size))
                            .replace('%{total}', String(totalPhases))}
                        </Text>
                      )}
                    </AnimatedEntrance>
                  )}

                  {/* ── Desafio do dia e Missões (apenas jogador) ───────────────── */}
                  {!isParent && (
                    <AnimatedEntrance delay={540}>
                      <DailyChallengeCard colors={c} />
                      <WeeklyMissionsCard />
                    </AnimatedEntrance>
                  )}
                </>
              )}

              {activeSection === 'physical' && (
                <PhysicalWorkouts c={c} isPro={isPremium} />
              )}

              {activeSection === 'pro' && (
                <ProWorkouts isPro={isPremium} c={c} />
              )}
            </>
          )}

          <View style={{ height: 40 }} />
        </View>
      </ScrollView>

      {!isPremium && (
        <View style={styles.bannerContainer}>
          <ChildSafeBanner />
        </View>
      )}
    </SafeAreaView>
  );
}

// ── PhaseCard ─────────────────────────────────────────────────────────────

interface PhaseCardProps {
  phase: WorkoutPhase;
  index: number;
  isExpanded: boolean;
  onToggle: () => void;
  colors: any;
  lang: Lang;
  openedExercises: Set<string>;
  onExerciseOpen: (key: string) => void;
}

function PhaseCard({ phase, index, isExpanded, onToggle, colors: c, lang, openedExercises, onExerciseOpen }: PhaseCardProps) {
  const phaseColor = getPhaseColor(phase.tipo);
  const phaseIcon = getPhaseIcon(phase.tipo);
  const readCount = phase.exercicios.filter((_, i) => openedExercises.has(`${index}-${i}`)).length;
  const totalEx = phase.exercicios.length;
  const allRead = readCount === totalEx;

  return (
    <View style={[styles.phaseCard, {
      backgroundColor: c.bgCard,
      borderColor: withOpacity(phaseColor, 0.22),
      borderLeftColor: phaseColor,
    }]}>
      <TouchableOpacity onPress={onToggle} activeOpacity={0.7} style={styles.phaseHeader}>
        <View style={[styles.phaseIconBadge, {
          backgroundColor: withOpacity(phaseColor, 0.12),
        }]}>
          <Text style={styles.phaseIcon}>{phaseIcon}</Text>
        </View>
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={[styles.phaseName, { color: phaseColor }]}>
            {i18nText(phase.nome, lang)}
          </Text>
          <Text style={[styles.phaseMeta, { color: allRead ? phaseColor : c.textMuted }]}>
            {phase.duracao_minutos} min · {readCount}/{totalEx} exercícios lidos{allRead ? ' ✓' : ''}
          </Text>
        </View>
        <View style={[styles.chevronBadge, {
          backgroundColor: isExpanded ? withOpacity(phaseColor, 0.12) : 'transparent',
          borderColor: withOpacity(phaseColor, 0.22),
        }]}>
          <Text style={[styles.phaseChevron, {
            color: isExpanded ? phaseColor : c.textMuted,
          }]}>
            {isExpanded ? '▼' : '▶'}
          </Text>
        </View>
      </TouchableOpacity>

      {isExpanded && (
        <View style={styles.exerciseList}>
          {phase.exercicios.map((ex, exIdx) => (
            <ExerciseItem
              key={exIdx}
              exercise={ex}
              index={exIdx}
              phaseIndex={index}
              colors={c}
              lang={lang}
              phaseColor={phaseColor}
              isRead={openedExercises.has(`${index}-${exIdx}`)}
              onOpened={() => onExerciseOpen(`${index}-${exIdx}`)}
            />
          ))}
        </View>
      )}
    </View>
  );
}

// ── ExerciseItem ──────────────────────────────────────────────────────────

interface ExerciseItemProps {
  exercise: WorkoutExercise;
  index: number;
  phaseIndex: number;
  colors: any;
  lang: Lang;
  phaseColor: string;
  isRead: boolean;
  onOpened: () => void;
}

function ExerciseItem({ exercise, index, phaseIndex, colors: c, lang, phaseColor, isRead, onOpened }: ExerciseItemProps) {
  const [expanded, setExpanded] = useState(false);
  const [showDemo, setShowDemo] = useState(false);
  const demo = getExerciseDemo(exercise);

  let durationText = '';
  if (exercise.duracao_segundos) {
    const mins = Math.floor(exercise.duracao_segundos / 60);
    const secs = exercise.duracao_segundos % 60;
    durationText = mins > 0 ? `${mins}min${secs > 0 ? ` ${secs}s` : ''}` : `${secs}s`;
  }

  let repsText = '';
  if (exercise.repeticoes) {
    repsText = `${exercise.repeticoes}${exercise.series ? ` × ${exercise.series} ${t('treinos_series')}` : ' reps'}`;
  }

  return (
    <TouchableOpacity
      onPress={() => {
        if (!expanded && !isRead) onOpened();
        setExpanded(!expanded);
      }}
      activeOpacity={0.75}
      style={[styles.exerciseItem, {
        backgroundColor: withOpacity(c.bgPrimary, 0.50),
        borderColor: withOpacity(phaseColor, 0.12),
      }]}
    >
      <View style={styles.exerciseRow}>
        <View style={[styles.exerciseNumBadge, {
          backgroundColor: withOpacity(phaseColor, 0.12),
        }]}>
          <Text style={[styles.exerciseNum, { color: isRead ? phaseColor : c.textMuted }]}>{index + 1}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.exerciseName, { color: c.textPrimary }]}>
            {i18nText(exercise.nome, lang)}
          </Text>
          <View style={styles.exerciseMetaRow}>
            {durationText ? (
              <Text style={[styles.exerciseMetaItem, { color: c.textSecondary }]}>⏱ {durationText}</Text>
            ) : null}
            {repsText ? (
              <Text style={[styles.exerciseMetaItem, { color: c.textSecondary }]}>🔄 {repsText}</Text>
            ) : null}
            {exercise.descanso_segundos ? (
              <Text style={[styles.exerciseMetaItem, { color: c.textSecondary }]}>
                😮💨 {exercise.descanso_segundos}s {t('treinos_rest_abbr')}
              </Text>
            ) : null}
          </View>
        </View>
        <View style={{ alignItems: 'center', gap: 3 }}>
          {isRead && (
            <View style={[styles.readBadge, { backgroundColor: phaseColor }]}>
              <Text style={styles.readBadgeTxt}>✓</Text>
            </View>
          )}
          <Text style={[styles.exerciseChevron, { color: isRead ? phaseColor : c.textMuted }]}>
            {expanded ? '▼' : '▶'}
          </Text>
        </View>
      </View>

      {expanded && (
        <View style={styles.exerciseDetails}>
          <Text style={[styles.exerciseDesc, { color: c.textSecondary }]}>
            {i18nText(exercise.descricao, lang)}
          </Text>
          {exercise.dica && (
            <View style={[styles.tipBox, {
              backgroundColor: withOpacity(c.accentGreen, 0.08),
              borderLeftColor: withOpacity(c.accentGreen, 0.45),
            }]}>
              <Text style={[styles.tipLabel, { color: c.accentGreen }]}>
                {t('treinos_tip_label')}
              </Text>
              <Text style={[styles.tipText, { color: c.textSecondary }]}>
                {i18nText(exercise.dica, lang)}
              </Text>
            </View>
          )}
          {exercise.erro_comum && (
            <View style={[styles.tipBox, {
              backgroundColor: withOpacity(c.accentRed, 0.08),
              borderLeftColor: withOpacity(c.accentRed, 0.45),
            }]}>
              <Text style={[styles.tipLabel, { color: c.accentRed }]}>
                {t('treinos_mistake_label')}
              </Text>
              <Text style={[styles.tipText, { color: c.textSecondary }]}>
                {i18nText(exercise.erro_comum, lang)}
              </Text>
            </View>
          )}
          {demo && (
            <>
              <TouchableOpacity
                onPress={() => setShowDemo(true)}
                activeOpacity={0.75}
                style={[
                  styles.demoBtn,
                  {
                    backgroundColor: withOpacity(phaseColor, 0.10),
                    borderColor: withOpacity(phaseColor, 0.30),
                  },
                ]}
              >
                <Text style={[styles.demoBtnText, { color: phaseColor }]}>
                  {t('demo_watch')}
                </Text>
              </TouchableOpacity>
              <ExerciseDemoModal
                visible={showDemo}
                uri={demo.uri}
                title={i18nText(exercise.nome, lang)}
                onClose={() => setShowDemo(false)}
              />
            </>
          )}
        </View>
      )}
    </TouchableOpacity>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { paddingBottom: 40 },
  content: { padding: 16 },

  headerRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 18 },
  greeting: { fontSize: 22, fontWeight: '900', letterSpacing: -0.5 },
  greetingSub: { fontSize: 12, marginTop: 2 },
  divPill: { alignSelf: 'flex-start', borderRadius: 20, paddingHorizontal: 8, paddingVertical: 2, marginTop: 2, marginBottom: 2 },
  avatarImg: { width: 42, height: 42, borderRadius: 21, borderWidth: 2 },
  avatarPlaceholder: {
    width: 42, height: 42, borderRadius: 21,
    borderWidth: 1.5,
    justifyContent: 'center', alignItems: 'center',
  },

  levelCard: {
    borderWidth: 1, borderRadius: 18,
    padding: 16, marginBottom: 14,
    gap: 10, overflow: 'hidden',
  },
  levelAccentBar: {
    position: 'absolute', top: 0, left: 0, right: 0,
    height: 2,
    borderTopLeftRadius: 18, borderTopRightRadius: 18,
  },
  levelRow: { flexDirection: 'row', alignItems: 'center' },
  levelLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 2.5, textTransform: 'uppercase' },
  levelName: { fontSize: 17, fontWeight: '900', marginTop: 2, letterSpacing: -0.3 },
  levelStats: { alignItems: 'flex-end' },
  levelXP: { fontSize: 14, fontWeight: '800' },
  levelCount: { fontSize: 10, marginTop: 2 },

  workoutCard: { borderWidth: 1, borderRadius: 18, padding: 18, marginBottom: 18 },
  workoutLabel: {
    fontSize: 10, fontWeight: '800',
    letterSpacing: 2.5, textTransform: 'uppercase', marginBottom: 6,
  },
  workoutTitle: { fontSize: 20, fontWeight: '900', marginBottom: 12, letterSpacing: -0.4 },
  workoutMeta: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  metaPill: { borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5, borderWidth: 1 },
  metaItem: { fontSize: 11, fontWeight: '700' },
  quoteBox: { borderRadius: 10, padding: 12, marginBottom: 8, borderLeftWidth: 2 },
  quoteText: { fontSize: 13, fontStyle: 'italic', lineHeight: 20 },
  equipRow: { flexDirection: 'row', alignItems: 'flex-start', marginTop: 2 },
  equipLabel: { fontSize: 12 },
  equipText: { fontSize: 10, flex: 1, lineHeight: 16 },

  sectionTitle: {
    fontSize: 10, fontWeight: '800',
    letterSpacing: 2.5, textTransform: 'uppercase',
    marginBottom: 12, marginTop: 4,
  },

  phaseCard: {
    borderWidth: 1, borderLeftWidth: 3,
    borderRadius: 14, marginBottom: 10, overflow: 'hidden',
  },
  phaseHeader: { flexDirection: 'row', alignItems: 'center', padding: 14 },
  phaseIconBadge: {
    width: 38, height: 38, borderRadius: 11,
    justifyContent: 'center', alignItems: 'center',
  },
  phaseIcon: { fontSize: 18 },
  phaseName: { fontSize: 14, fontWeight: '800', letterSpacing: -0.2 },
  phaseMeta: { fontSize: 11, marginTop: 2 },
  chevronBadge: {
    width: 28, height: 28, borderRadius: 8, borderWidth: 1,
    justifyContent: 'center', alignItems: 'center',
  },
  phaseChevron: { fontSize: 9, fontWeight: '700' },

  exerciseList: { paddingHorizontal: 12, paddingBottom: 12, gap: 7 },
  exerciseItem: { borderWidth: 1, borderRadius: 12, padding: 12 },
  exerciseRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  exerciseNumBadge: {
    width: 24, height: 24, borderRadius: 6,
    justifyContent: 'center', alignItems: 'center',
  },
  exerciseNum: { fontSize: 12, fontWeight: '900' },
  exerciseName: { fontSize: 14, fontWeight: '700', letterSpacing: -0.2 },
  exerciseMetaRow: { flexDirection: 'row', gap: 10, marginTop: 4, flexWrap: 'wrap' },
  exerciseMetaItem: { fontSize: 10 },
  exerciseChevron: { fontSize: 9, marginTop: 4 },

  exerciseDetails: { marginTop: 10, marginLeft: 34, gap: 7 },
  exerciseDesc: { fontSize: 13, lineHeight: 20 },
  tipBox: { borderRadius: 8, padding: 10, gap: 3, borderLeftWidth: 2 },
  tipLabel: { fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  tipText: { fontSize: 12, lineHeight: 17 },

  demoBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    borderWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 14,
    marginTop: 4,
  },
  demoBtnText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.3,
  },

  completeBtnBase: { borderRadius: 16, padding: 18, alignItems: 'center', marginTop: 10 },
  completeBtnText: { fontSize: 17, fontWeight: '900', letterSpacing: -0.2 },
  lockHint: { fontSize: 11, textAlign: 'center', marginTop: 8, fontStyle: 'italic' },

  emptyCard: { borderWidth: 1, borderRadius: 18, padding: 28, alignItems: 'center', gap: 8 },
  emptyEmoji: { fontSize: 44 },
  emptyTitle: { fontSize: 17, fontWeight: '900' },
  emptyText: { fontSize: 13, textAlign: 'center', lineHeight: 20 },

  readBadge: { width: 16, height: 16, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  readBadgeTxt: { color: '#000', fontSize: 9, fontWeight: '900' },

  // Birthday Modal
  birthdayOverlay: {
    flex: 1, backgroundColor: '#000000BB',
    justifyContent: 'center' as const, alignItems: 'center' as const,
  },
  birthdayCard: {
    borderRadius: 20, borderWidth: 1, padding: 32,
    alignItems: 'center' as const, marginHorizontal: 24, width: '85%' as any,
  },
  birthdayConfetti: {
    position: 'absolute' as const, top: 0, fontSize: 22,
  },
  birthdayTitle: { fontSize: 28, fontWeight: '900' as const, textAlign: 'center' as const, marginBottom: 8 },
  birthdaySub:   { fontSize: 15, textAlign: 'center' as const, marginBottom: 16 },
  birthdayPill:  {
    backgroundColor: '#F59E0B22', borderRadius: 20, borderWidth: 1, borderColor: '#F59E0B',
    paddingVertical: 6, paddingHorizontal: 18, marginBottom: 24,
  },
  birthdayBtn:  {
    backgroundColor: '#00FF87', borderRadius: 12,
    paddingVertical: 14, paddingHorizontal: 40,
  },
  birthdayBtnText: { color: '#050810', fontSize: 16, fontWeight: 'bold' as const },
  bannerContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    backgroundColor: 'transparent',
    zIndex: 10,
  },
});
