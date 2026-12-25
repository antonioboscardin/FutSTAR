// FutStar — Aba Nutrição

import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppContext } from '../../store/progress';
import { NUTRITION_BLOCKS, NUTRITION_GOLDEN_RULE_KEY } from '../../data/nutrition';
import { withOpacity } from '../../constants/theme';
import { LinearGradient } from 'expo-linear-gradient';
import { t } from '../../i18n';

export default function NutricaoScreen() {
  const { theme } = useAppContext();
  const c = theme.colors;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: c.bgPrimary }]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          <View style={styles.header}>
            <Text style={styles.headerEmoji}>🥗</Text>
            <Text style={[styles.headerTitle, { color: c.textPrimary }]}>{t('nutricao_title')}</Text>
            <Text style={[styles.headerSub, { color: c.textSecondary }]}>{t('nutricao_sub')}</Text>
          </View>

          {NUTRITION_BLOCKS.map((block, i) => (
            <View key={i} style={[styles.blockCard, {
              backgroundColor: c.bgCard,
              borderColor: withOpacity(block.color, 0.15),
              shadowColor: block.color,
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.08,
              shadowRadius: 8,
              elevation: 3,
            }]}>
              <LinearGradient
                colors={[block.color, withOpacity(block.color, 0.4)]}
                style={{ height: 3, borderRadius: 2, marginBottom: 10, marginHorizontal: -12, marginTop: -12 }}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              />
              <Text style={[styles.blockTitle, { color: block.color }]}>{block.icon} {t(block.titleKey)}</Text>
              <View style={styles.recList}>
                {block.recommendedKeys.map((itemKey, j) => (
                  <View key={j} style={styles.recRow}>
                    <Text style={[styles.recCheck, { color: block.color }]}>✓</Text>
                    <Text style={[styles.recText, { color: c.textSecondary }]}>{t(itemKey)}</Text>
                  </View>
                ))}
              </View>
              <View style={[styles.avoidBox, {
                backgroundColor: c.bgElevated,
                borderColor: withOpacity(c.accentRed, 0.09),
                shadowColor: c.accentRed,
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.08,
                shadowRadius: 8,
                elevation: 3,
              }]}>
                <LinearGradient
                  colors={[c.accentYellow, '#FF4D4D']}
                  style={{ height: 3, borderRadius: 2, marginBottom: 10, marginHorizontal: -10, marginTop: -10 }}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                />
                <Text style={[styles.avoidLabel, { color: c.accentRed }]}>{t('nutricao_avoid')}</Text>
                {block.avoidKeys.map((itemKey, j) => (
                  <Text key={j} style={[styles.avoidText, { color: withOpacity(c.accentRed, 0.7) }]}>• {t(itemKey)}</Text>
                ))}
              </View>
            </View>
          ))}

          <LinearGradient colors={c.successGradient} style={[styles.goldenCard, { borderColor: withOpacity(c.accentGreen, 0.13) }]}>
            <Text style={[styles.goldenTitle, { color: c.accentGreen }]}>{t('nutricao_golden')}</Text>
            <Text style={[styles.goldenText, { color: c.textSecondary }]}>
              {t(NUTRITION_GOLDEN_RULE_KEY)}
            </Text>
          </LinearGradient>
          <View style={{ height: 20 }} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { paddingBottom: 100 },
  content: { padding: 14 },
  header: { alignItems: 'center', marginBottom: 14 },
  headerEmoji: { fontSize: 44, marginBottom: 4 },
  headerTitle: { fontSize: 22, fontWeight: '700' },
  headerSub: { fontSize: 11, marginTop: 2 },
  blockCard: { borderWidth: 1, borderRadius: 12, padding: 12, marginBottom: 10, overflow: 'hidden' },
  blockTitle: { fontSize: 13, fontWeight: '800', marginBottom: 8 },
  recList: { marginBottom: 8 },
  recRow: { flexDirection: 'row', gap: 6, paddingVertical: 3 },
  recCheck: { fontSize: 11, flexShrink: 0 },
  recText: { fontSize: 13, lineHeight: 20 },
  avoidBox: { borderWidth: 1, borderRadius: 8, padding: 10 },
  avoidLabel: { fontSize: 9, fontWeight: '700', marginBottom: 4 },
  avoidText: { fontSize: 13, lineHeight: 20, paddingVertical: 1 },
  goldenCard: { borderWidth: 1, borderRadius: 12, padding: 13 },
  goldenTitle: { fontSize: 11, fontWeight: '800', marginBottom: 7 },
  goldenText: { fontSize: 11, lineHeight: 20 },
});
