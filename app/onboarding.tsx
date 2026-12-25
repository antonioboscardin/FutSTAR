import React, { useState, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  FlatList, Dimensions, StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppContext } from '../store/progress';
import { t } from '../i18n';

const { width } = Dimensions.get('window');
export const ONBOARDING_KEY = 'futstar_onboarding_done_v1';

const c = {
  bgPrimary: '#050810', bgCard: '#0B1628',
  accentGreen: '#00FF87', accentBlue: '#4D9EFF',
  accentYellow: '#FFD147', accentCyan: '#00E5FF',
  textPrimary: '#FFFFFF',
  textSecondary: 'rgba(255,255,255,0.6)',
};

interface Slide {
  id: string; emoji: string;
  accent: [string, string];
  titleKey: string; subtitleKey: string;
  tipKeys: string[];
}
const SLIDES: Slide[] = [
  {
    id: 'welcome', emoji: '⚽',
    accent: [c.accentGreen, c.accentBlue],
    titleKey: 'onboarding_slide_welcome_title',
    subtitleKey: 'onboarding_slide_welcome_sub',
    tipKeys: [
      'onboarding_slide_welcome_tip1',
      'onboarding_slide_welcome_tip2',
      'onboarding_slide_welcome_tip3',
    ],
  },
  {
    id: 'treinos', emoji: '🔥',
    accent: ['#FF6B35', '#FF8C00'],
    titleKey: 'onboarding_slide_treinos_title',
    subtitleKey: 'onboarding_slide_treinos_sub',
    tipKeys: [
      'onboarding_slide_treinos_tip1',
      'onboarding_slide_treinos_tip2',
      'onboarding_slide_treinos_tip3',
    ],
  },
  {
    id: 'progresso', emoji: '📈',
    accent: [c.accentBlue, c.accentCyan],
    titleKey: 'onboarding_slide_progresso_title',
    subtitleKey: 'onboarding_slide_progresso_sub',
    tipKeys: [
      'onboarding_slide_progresso_tip1',
      'onboarding_slide_progresso_tip2',
      'onboarding_slide_progresso_tip3',
    ],
  },
  {
    id: 'ranking', emoji: '🏆',
    accent: [c.accentYellow, '#FF8C00'],
    titleKey: 'onboarding_slide_ranking_title',
    subtitleKey: 'onboarding_slide_ranking_sub',
    tipKeys: [
      'onboarding_slide_ranking_tip1',
      'onboarding_slide_ranking_tip2',
      'onboarding_slide_ranking_tip3',
    ],
  },
  {
    id: 'perfil', emoji: '👤',
    accent: [c.accentGreen, '#00C853'],
    titleKey: 'onboarding_slide_perfil_title',
    subtitleKey: 'onboarding_slide_perfil_sub',
    tipKeys: [
      'onboarding_slide_perfil_tip1',
      'onboarding_slide_perfil_tip2',
      'onboarding_slide_perfil_tip3',
    ],
  },
  {
    id: 'sono', emoji: '🌙',
    accent: ['#7B2FBE', c.accentBlue],
    titleKey: 'onboarding_slide_sono_title',
    subtitleKey: 'onboarding_slide_sono_sub',
    tipKeys: [
      'onboarding_slide_sono_tip1',
      'onboarding_slide_sono_tip2',
      'onboarding_slide_sono_tip3',
    ],
  },
  {
    id: 'nutricao', emoji: '🥗',
    accent: [c.accentGreen, c.accentYellow],
    titleKey: 'onboarding_slide_nutricao_title',
    subtitleKey: 'onboarding_slide_nutricao_sub',
    tipKeys: [
      'onboarding_slide_nutricao_tip1',
      'onboarding_slide_nutricao_tip2',
      'onboarding_slide_nutricao_tip3',
    ],
  },
];

export default function OnboardingScreen() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);
  const insets = useSafeAreaInsets();
  const { profile, updateProfileField } = useAppContext();

  const isLast = currentIndex === SLIDES.length - 1;

  const finishOnboarding = async () => {
    await AsyncStorage.setItem('hasCompletedOnboarding', 'true');
    await AsyncStorage.setItem(ONBOARDING_KEY, '1');
    if (profile) {
      await updateProfileField('onboardingDone', true);
    }
    router.replace((profile ? '/(tabs)/treinos' : '/cadastro') as any);
  };

  const handleNext = async () => {
    if (!isLast) {
      flatListRef.current?.scrollToIndex({ index: currentIndex + 1, animated: true });
    } else {
      await finishOnboarding();
    }
  };

  const handleSkip = async () => {
    await finishOnboarding();
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" backgroundColor={c.bgPrimary} />

      {!isLast && (
        <TouchableOpacity style={styles.skipBtn} onPress={handleSkip}>
          <Text style={styles.skipText}>{t('onboarding_skip')}</Text>
        </TouchableOpacity>
      )}

      <FlatList
        ref={flatListRef}
        data={SLIDES}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.id}
        onMomentumScrollEnd={(e) => {
          const idx = Math.round(e.nativeEvent.contentOffset.x / width);
          setCurrentIndex(idx);
        }}
        renderItem={({ item }) => (
          <View style={[styles.slide, { width }]}>
            <LinearGradient
              colors={[item.accent[0] + '33', item.accent[1] + '11', 'transparent']}
              style={styles.emojiCircle}
            >
              <Text style={styles.emoji}>{item.emoji}</Text>
            </LinearGradient>

            <Text style={styles.title}>{t(item.titleKey)}</Text>
            <Text style={styles.subtitle}>{t(item.subtitleKey)}</Text>

            <View style={styles.tipsContainer}>
              {item.tipKeys.map((tipKey, i) => (
                <View key={i} style={styles.tipRow}>
                  <LinearGradient
                    colors={item.accent}
                    style={styles.tipAccent}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 0, y: 1 }}
                  />
                  <Text style={styles.tipText}>{t(tipKey)}</Text>
                </View>
              ))}
            </View>
          </View>
        )}
      />

      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 24 }]}>
        <View style={styles.dotsRow}>
          {SLIDES.map((_, i) => (
            <View
              key={i}
              style={[styles.dot, i === currentIndex && styles.dotActive,
                i === currentIndex && { backgroundColor: SLIDES[i].accent[0] }]}
            />
          ))}
        </View>

        <TouchableOpacity onPress={handleNext} activeOpacity={0.85}>
          <LinearGradient
            colors={isLast ? [c.accentGreen, c.accentBlue] : [c.accentBlue, c.accentCyan]}
            style={styles.ctaBtn}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Text style={styles.ctaText}>{isLast ? t('onboarding_start_btn') : t('onboarding_next')}</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: c.bgPrimary },
  skipBtn: {
    position: 'absolute', top: 52, right: 20, zIndex: 10,
    paddingVertical: 6, paddingHorizontal: 14, borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  skipText: { color: c.textSecondary, fontSize: 14 },
  slide: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 32, paddingTop: 60, paddingBottom: 20,
  },
  emojiCircle: {
    width: 148, height: 148, borderRadius: 74,
    alignItems: 'center', justifyContent: 'center', marginBottom: 32,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
  },
  emoji: { fontSize: 68 },
  title: {
    fontSize: 26, fontWeight: '700', color: c.textPrimary,
    textAlign: 'center', marginBottom: 12, letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 15, color: c.textSecondary,
    textAlign: 'center', lineHeight: 23, marginBottom: 32,
  },
  tipsContainer: { width: '100%', gap: 10 },
  tipRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: c.bgCard, borderRadius: 12,
    paddingVertical: 14, paddingHorizontal: 16, gap: 14,
  },
  tipAccent: { width: 3, height: 34, borderRadius: 2 },
  tipText: { flex: 1, fontSize: 14, color: c.textPrimary, lineHeight: 21 },
  bottomBar: { paddingHorizontal: 24, paddingTop: 16, alignItems: 'center', gap: 16 },
  dotsRow: { flexDirection: 'row', gap: 7 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.18)' },
  dotActive: { width: 26, borderRadius: 4 },
  ctaBtn: { paddingVertical: 15, paddingHorizontal: 56, borderRadius: 30 },
  ctaText: { fontSize: 17, fontWeight: '700', color: '#000', letterSpacing: 0.3 },
});
