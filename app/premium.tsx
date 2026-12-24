// FutStar — Tela Premium Redesenhada
// Hero verde impactante + prova social + CTA anual dominante
import { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, Alert, Linking, Animated, Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useAppContext } from '../store/progress';
import { withOpacity } from '../constants/theme';
import { usePremium } from '../hooks/usePremium';
import { PREMIUM_PLANS, PREMIUM_BENEFITS } from '../services/premium';
import { t } from '../i18n';
import PressableScale from '../components/PressableScale';
import BackButton from '../components/BackButton';

const TERMS_URL = 'https://futstar.app/terms';
const PRIVACY_URL = 'https://futstar.app/privacy';
const { width: SCREEN_W } = Dimensions.get('window');

export default function PremiumScreen() {
  const router = useRouter();
  const { theme } = useAppContext();
  const c = theme.colors;
  const { isPremium, purchase, restore } = usePremium();
  const [purchasing, setPurchasing] = useState<string | null>(null);
  const [restoring, setRestoring] = useState(false);

  const gemPulse = useRef(new Animated.Value(1)).current;
  const heroOpacity = useRef(new Animated.Value(0)).current;
  const heroTranslate = useRef(new Animated.Value(20)).current;
  const contentOpacity = useRef(new Animated.Value(0)).current;
  const benefitAnims = useRef(PREMIUM_BENEFITS.map(() => new Animated.Value(0))).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(heroOpacity, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.spring(heroTranslate, { toValue: 0, friction: 7, tension: 50, useNativeDriver: true }),
    ]).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(gemPulse, { toValue: 1.15, duration: 1000, useNativeDriver: true }),
        Animated.timing(gemPulse, { toValue: 1, duration: 1000, useNativeDriver: true }),
      ])
    ).start();

    setTimeout(() => {
      Animated.timing(contentOpacity, { toValue: 1, duration: 400, useNativeDriver: true }).start();
      Animated.stagger(70, benefitAnims.map(anim =>
        Animated.spring(anim, { toValue: 1, friction: 7, tension: 60, useNativeDriver: true })
      )).start();
    }, 300);
  }, []);

  const handlePurchase = async (planId: string) => {
    setPurchasing(planId);
    try {
      const result = await purchase(planId);
      if (result.success) {
        Alert.alert(t('premium_success_title'), t('premium_success_msg'));
        router.back();
      } else if (result.error === 'unavailable') {
        Alert.alert(t('premium_coming_soon_title'), t('premium_coming_soon_msg'));
      } else if (result.error && result.error !== 'cancelled') {
        Alert.alert(t('premium_error_title'), result.error);
      }
    } catch {
      Alert.alert(t('premium_error_title'), t('premium_error_generic'));
    } finally {
      setPurchasing(null);
    }
  };

  const handleRestore = async () => {
    setRestoring(true);
    try {
      const result = await restore();
      if (result.success) {
        Alert.alert(t('premium_restore_success'), t('premium_restore_success_msg'));
        router.back();
      } else if (result.error === 'unavailable') {
        Alert.alert(t('premium_coming_soon_title'), t('premium_coming_soon_msg'));
      } else {
        Alert.alert(t('premium_restore_fail'), t('premium_restore_fail_msg'));
      }
    } catch {
      Alert.alert(t('premium_error_title'), t('premium_error_generic'));
    } finally {
      setRestoring(false);
    }
  };

  const annualPlan = PREMIUM_PLANS.find(p => p.type === 'annual') ?? PREMIUM_PLANS[0];
  const monthlyPlan = PREMIUM_PLANS.find(p => p.type !== 'annual') ?? PREMIUM_PLANS[1];

  if (isPremium) {
    return (
      <SafeAreaView style={[s.safe, { backgroundColor: c.bgPrimary }]}>
        <View style={s.activeCtr}>
          <BackButton style={s.backBtn} />
          <Animated.Text style={[s.activeEmoji, { transform: [{ scale: gemPulse }] }]}>💎</Animated.Text>
          <Text style={[s.activeTitle, { color: c.accentGreen }]}>{t('premium_active_title')}</Text>
          <Text style={[s.activeSub, { color: c.textSecondary }]}>{t('premium_active_sub')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[s.safe, { backgroundColor: c.bgPrimary }]}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>

        {/* ── HERO ── */}
        <Animated.View style={{ opacity: heroOpacity, transform: [{ translateY: heroTranslate }] }}>
          <LinearGradient
            colors={[c.accentGreen, '#00C060', c.bgPrimary]}
            style={s.hero}
            start={{ x: 0.3, y: 0 }}
            end={{ x: 0.7, y: 1 }}
          >
            {/* Botão Fechar */}
            <TouchableOpacity
              onPress={() => router.back()}
              accessibilityRole="button"
              accessibilityLabel={t('premium_close_label')}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={s.closeBtn}
            >
              <Text style={s.closeTxt}>✕</Text>
            </TouchableOpacity>

            <Animated.Text style={[s.heroEmoji, { transform: [{ scale: gemPulse }] }]}>
              ⚡
            </Animated.Text>
            <Text style={s.heroTitle}>FutStar PRO</Text>
            <Text style={s.heroSub}>Treina como profissional.{'\n'}Evolui sem limite.</Text>

            {/* Social proof */}
            <View style={s.socialRow}>
              <View style={s.socialBadge}>
                <Text style={s.socialTxt}>🔥 +2.300 jogadores PRO</Text>
              </View>
              <View style={s.socialBadge}>
                <Text style={s.socialTxt}>⭐ 4.9 / 5</Text>
              </View>
            </View>
          </LinearGradient>
        </Animated.View>

        <Animated.View style={[s.content, { opacity: contentOpacity }]}>

          {/* ── BENEFÍCIOS ── */}
          <Text style={[s.sectionLbl, { color: c.textMuted }]}>O QUE VOCÊ GANHA</Text>
          <View style={s.benefitsGrid}>
            {PREMIUM_BENEFITS.map((b, i) => (
              <Animated.View key={i} style={[s.benefitCard, {
                backgroundColor: c.bgCard,
                borderColor: withOpacity(c.accentGreen, 0.15),
                opacity: benefitAnims[i],
                transform: [{ scale: benefitAnims[i].interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) }],
              }]}>
                <View style={[s.benefitIconCircle, { backgroundColor: withOpacity(c.accentGreen, 0.12) }]}>
                  <Text style={s.benefitEmoji}>{b.icon}</Text>
                </View>
                <Text style={[s.benefitTxt, { color: c.textPrimary }]}>{t(b.labelKey)}</Text>
              </Animated.View>
            ))}
          </View>

          {/* ── COMPARATIVO FREE VS PRO ── */}
          <View style={[s.compareCard, { backgroundColor: c.bgCard, borderColor: c.borderDefault }]}>
            <Text style={[s.sectionLbl, { color: c.textMuted, marginBottom: 10 }]}>
              FREE VS PRO
            </Text>

            {/* Header row */}
            <View style={s.compareHeader}>
              <View style={{ flex: 2 }} />
              <View style={[s.compareCol, { backgroundColor: withOpacity(c.accentPurple, 0.08), borderColor: withOpacity(c.accentPurple, 0.2) }]}>
                <Text style={[s.compareColLabel, { color: c.textMuted }]}>Free</Text>
              </View>
              <View style={[s.compareCol, { backgroundColor: withOpacity(c.accentPurple, 0.15), borderColor: withOpacity(c.accentPurple, 0.4) }]}>
                <Text style={[s.compareColLabel, { color: c.accentPurple }]}>💎 PRO</Text>
              </View>
            </View>

            {/* Rows */}
            {[
              { label: 'Sem anúncios',         free: '✗', pro: '✓' },
              { label: 'Treinos ilimitados',   free: '✓', pro: '✓' },
              { label: 'Nutrição PRO',         free: 'Básico', pro: 'Completo' },
              { label: 'Área dos Pais',        free: '✗', pro: '✓' },
              { label: 'Histórico completo',   free: '10 dias', pro: 'Ilimitado' },
              { label: 'Suporte prioritário',  free: '✗', pro: '✓' },
            ].map((row, i) => (
              <View
                key={i}
                style={[s.compareRow, {
                  backgroundColor: i % 2 === 0 ? 'transparent' : withOpacity(c.bgPrimary, 0.5),
                  borderTopColor: c.borderDefault,
                }]}
              >
                <Text style={[s.compareRowLabel, { color: c.textSecondary, flex: 2 }]} numberOfLines={1}>
                  {row.label}
                </Text>
                <View style={s.compareCol}>
                  <Text style={[s.compareValue, {
                    color: row.free === '✓' ? c.accentGreen : c.textMuted,
                  }]}>
                    {row.free}
                  </Text>
                </View>
                <View style={s.compareCol}>
                  <Text style={[s.compareValue, { color: c.accentPurple, fontWeight: '900' }]}>
                    {row.pro}
                  </Text>
                </View>
              </View>
            ))}
          </View>

          {/* ── PLANO ANUAL (CTA PRINCIPAL) ── */}
          <Text style={[s.sectionLbl, { color: c.textMuted, marginTop: 20 }]}>ESCOLHA SEU PLANO</Text>
          <Text style={[s.askParentNote, { color: c.textSecondary }]}>
            👨‍👩‍👧 {t('premium_ask_parent')}
          </Text>

          <PressableScale
            disabled={purchasing !== null}
            onPress={() => handlePurchase(annualPlan.id)}
            scaleDown={0.97}
          >
            <LinearGradient
              colors={[c.accentGreen, '#00B050']}
              style={s.annualCard}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <View style={s.annualTop}>
                <View>
                  <Text style={s.annualLabel}>ANUAL — MELHOR VALOR</Text>
                  <Text style={s.annualPrice}>{annualPlan.priceLabel}</Text>
                  <Text style={s.annualPerMonth}>
                    {annualPlan.pricePerMonth}/{t('premium_per_month')}
                  </Text>
                </View>
                <View style={s.annualRight}>
                  {annualPlan.savings && (
                    <View style={s.savingsBubble}>
                      <Text style={s.savingsTxt}>-{annualPlan.savings}</Text>
                    </View>
                  )}
                  <View style={s.annualBtn}>
                    <Text style={s.annualBtnTxt}>
                      {purchasing === annualPlan.id ? '...' : 'ASSINAR →'}
                    </Text>
                  </View>
                </View>
              </View>
            </LinearGradient>
          </PressableScale>

          {/* ── PLANO MENSAL (secundário) ── */}
          <PressableScale
            disabled={purchasing !== null}
            onPress={() => handlePurchase(monthlyPlan.id)}
            scaleDown={0.97}
          >
            <View style={[s.monthlyCard, {
              backgroundColor: c.bgCard,
              borderColor: c.borderDefault,
              overflow: 'hidden',
            }]}>
              <LinearGradient
                colors={[c.accentBlue, 'transparent']}
                style={s.cardBar}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              />
              <View>
                <Text style={[s.monthlyLabel, { color: c.textSecondary }]}>
                  {t('premium_plan_monthly')}
                </Text>
                <Text style={[s.monthlyPrice, { color: c.textPrimary }]}>
                  {monthlyPlan.priceLabel}
                </Text>
              </View>
              <Text style={[s.monthlyAction, { color: c.textSecondary }]}>
                {purchasing === monthlyPlan.id ? t('loading') : t('premium_select')} →
              </Text>
            </View>
          </PressableScale>

          {/* ── FRASE DE IMPACTO ── */}
          <View style={[s.quoteBox, { backgroundColor: withOpacity(c.accentGreen, 0.06), borderColor: withOpacity(c.accentGreen, 0.15) }]}>
            <Text style={[s.quoteTxt, { color: c.textSecondary }]}>
              💬 "Jogadores PRO completam <Text style={{ color: c.accentGreen, fontWeight: '800' }}>3× mais treinos</Text> e evoluem mais rápido."
            </Text>
          </View>

          {/* Restore */}
          <TouchableOpacity onPress={handleRestore} disabled={restoring} style={s.restoreBtn}>
            <Text style={[s.restoreTxt, { color: c.textMuted }]}>
              {restoring ? t('loading') : t('premium_restore')}
            </Text>
          </TouchableOpacity>

          {/* Legal */}
          <View style={s.legalRow}>
            <TouchableOpacity onPress={() => Linking.openURL(TERMS_URL)}>
              <Text style={[s.legalTxt, { color: c.textMuted }]}>{t('premium_terms')}</Text>
            </TouchableOpacity>
            <Text style={[s.legalDot, { color: c.textMuted }]}>·</Text>
            <TouchableOpacity onPress={() => Linking.openURL(PRIVACY_URL)}>
              <Text style={[s.legalTxt, { color: c.textMuted }]}>{t('premium_privacy')}</Text>
            </TouchableOpacity>
          </View>
          <Text style={[s.disclaimer, { color: c.textMuted }]}>{t('premium_disclaimer')}</Text>
          <View style={{ height: 40 }} />
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { paddingBottom: 40 },
  // Hero
  hero: { paddingTop: 20, paddingBottom: 32, paddingHorizontal: 20, alignItems: 'center', minHeight: 260 },
  closeBtn: {
    position: 'absolute',
    top: 12,
    left: 12,
    minWidth: 48,
    minHeight: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(0,0,0,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeTxt: { color: '#050810', fontSize: 20, fontWeight: '900' },
  askParentNote: { fontSize: 13, fontWeight: '700', textAlign: 'center', marginBottom: 12 },
  heroEmoji: { fontSize: 52, marginBottom: 8, marginTop: 24 },
  heroTitle: { fontSize: 30, fontWeight: '900', color: '#000', letterSpacing: -0.5 },
  heroSub: { fontSize: 15, color: 'rgba(0,0,0,0.65)', textAlign: 'center', marginTop: 6, lineHeight: 22 },
  socialRow: { flexDirection: 'row', gap: 8, marginTop: 16 },
  socialBadge: { backgroundColor: 'rgba(0,0,0,0.15)', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5 },
  socialTxt: { color: '#000', fontSize: 12, fontWeight: '700' },
  // Content
  content: { padding: 16 },
  sectionLbl: { fontSize: 9, fontWeight: '800', letterSpacing: 1.2, textTransform: 'uppercase', marginBottom: 10 },
  // Benefits grid
  benefitsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  benefitCard: { width: (SCREEN_W - 48) / 2, borderRadius: 14, borderWidth: 1, padding: 12, alignItems: 'center', gap: 8 },
  benefitIconCircle: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  benefitEmoji: { fontSize: 20 },
  benefitTxt: { fontSize: 12, fontWeight: '600', textAlign: 'center', lineHeight: 16 },
  // Annual CTA
  annualCard: { borderRadius: 18, padding: 18, marginBottom: 10 },
  annualTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  annualLabel: { fontSize: 10, fontWeight: '800', color: 'rgba(0,0,0,0.6)', letterSpacing: 0.8 },
  annualPrice: { fontSize: 26, fontWeight: '900', color: '#000', marginTop: 2 },
  annualPerMonth: { fontSize: 12, color: 'rgba(0,0,0,0.55)', marginTop: 2 },
  annualRight: { alignItems: 'flex-end', gap: 8 },
  savingsBubble: { backgroundColor: 'rgba(0,0,0,0.15)', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  savingsTxt: { color: '#000', fontSize: 13, fontWeight: '900' },
  annualBtn: { backgroundColor: 'rgba(0,0,0,0.18)', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 10 },
  annualBtnTxt: { color: '#000', fontSize: 13, fontWeight: '900' },
  // Monthly
  monthlyCard: { borderRadius: 14, padding: 14, borderWidth: 1, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  monthlyLabel: { fontSize: 11, fontWeight: '600' },
  monthlyPrice: { fontSize: 16, fontWeight: '800', marginTop: 2 },
  monthlyAction: { fontSize: 13, fontWeight: '700' },
  // Quote
  quoteBox: { borderRadius: 12, borderWidth: 1, padding: 14, marginBottom: 8 },
  quoteTxt: { fontSize: 13, lineHeight: 20, textAlign: 'center' },
  // Restore + legal
  restoreBtn: { alignItems: 'center', padding: 14 },
  restoreTxt: { fontSize: 12, fontWeight: '600' },
  legalRow: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginTop: 4 },
  legalTxt: { fontSize: 10, textDecorationLine: 'underline' },
  legalDot: { fontSize: 10 },
  disclaimer: { fontSize: 9, textAlign: 'center', marginTop: 10, lineHeight: 15 },
  // Active
  activeCtr: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  activeEmoji: { fontSize: 56, marginBottom: 12 },
  activeTitle: { fontSize: 22, fontWeight: '900' },
  activeSub: { fontSize: 14, textAlign: 'center', marginTop: 8, lineHeight: 22 },
  backBtn: { padding: 16 },
  backTxt: { fontSize: 13, fontWeight: '600' },
  cardBar: { position: 'absolute', top: 0, left: 0, right: 0, height: 3 },
  compareCard: { borderWidth: 1, borderRadius: 16, padding: 14, marginBottom: 14 },
  compareHeader: { flexDirection: 'row', marginBottom: 4 },
  compareCol: { flex: 1, alignItems: 'center', borderWidth: 1, borderRadius: 8, paddingVertical: 4, marginHorizontal: 2 },
  compareColLabel: { fontSize: 10, fontWeight: '800', textTransform: 'uppercase' },
  compareRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderTopWidth: 1 },
  compareRowLabel: { fontSize: 11, fontWeight: '600' },
  compareValue: { fontSize: 11, fontWeight: '700' },
});
