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
  title: string; subtitle: string;
  tips: string[];
}
const SLIDES: Slide[] = [
  {
    id: 'welcome', emoji: '⚽',
    accent: [c.accentGreen, c.accentBlue],
    title: 'Bem-vindo ao FutStar!',
    subtitle: 'Seu app de treino de futebol personalizado. Veja como funciona cada parte.',
    tips: [
      '🏃 Treinos diários adaptados ao seu nível',
      '📈 Acompanhe sua evolução em tempo real',
      '🏆 Compete com jogadores do mundo todo',
    ],
  },
  {
    id: 'treinos', emoji: '🔥',
    accent: ['#FF6B35', '#FF8C00'],
    title: 'Treinos',
    subtitle: 'Seus treinos do dia em fases. Toque em cada fase para expandir e ver os exercícios.',
    tips: [
      '▶️ Toque na fase para ver os exercícios',
      '✅ Complete cada exercício e ganhe XP',
      '💡 Veja dicas e erros comuns em cada um',
    ],
  },
  {
    id: 'progresso', emoji: '📈',
    accent: [c.accentBlue, c.accentCyan],
    title: 'Progresso',
    subtitle: 'Acompanhe seu nível, XP acumulado e todo histórico de atividades.',
    tips: [
      '⭐ Suba de nível completando treinos',
      '🗺️ Veja o mapa da sua jornada',
      '📅 Histórico completo de sessões',
    ],
  },
  {
    id: 'ranking', emoji: '🏆',
    accent: [c.accentYellow, '#FF8C00'],
    title: 'Ranking',
    subtitle: 'Compare seu desempenho com jogadores do mundo todo no ranking online.',
    tips: [
      '🌍 Ranking online com jogadores reais',
      '🏅 Veja XP e posição dos outros',
      '🔄 Atualizado automaticamente',
    ],
  },
  {
    id: 'perfil', emoji: '👤',
    accent: [c.accentGreen, '#00C853'],
    title: 'Perfil',
    subtitle: 'Personalize seu avatar, veja conquistas e configure as preferências do app.',
    tips: [
      '📸 Adicione foto de perfil',
      '🏅 Colecione conquistas',
      '⚙️ Ajuste notificações e tema',
    ],
  },
  {
    id: 'sono', emoji: '🌙',
    accent: ['#7B2FBE', c.accentBlue],
    title: 'Sono',
    subtitle: 'Atletas de elite dormem bem. Siga a rotina noturna para recuperar melhor.',
    tips: [
      '😴 Monitore suas horas de sono',
      '🌙 Siga a rotina recomendada',
      '⚡ Durma bem para treinar melhor',
    ],
  },
  {
    id: 'nutricao', emoji: '🥗',
    accent: [c.accentGreen, c.accentYellow],
    title: 'Nutrição',
    subtitle: 'Coma como um atleta. Dicas de alimentação para maximizar sua performance.',
    tips: [
      '🍎 Dicas por posição e fase do treino',
      '💧 Hidratação adequada',
      '⚡ Alimentos para mais energia',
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
          <Text style={styles.skipText}>Pular</Text>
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

            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.subtitle}>{item.subtitle}</Text>

            <View style={styles.tipsContainer}>
              {item.tips.map((tip, i) => (
                <View key={i} style={styles.tipRow}>
                  <LinearGradient
                    colors={item.accent}
                    style={styles.tipAccent}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 0, y: 1 }}
                  />
                  <Text style={styles.tipText}>{tip}</Text>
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
            <Text style={styles.ctaText}>{isLast ? '⚽  Começar!' : 'Próximo  →'}</Text>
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
