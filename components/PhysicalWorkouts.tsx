// FutStar — PhysicalWorkouts component
// Treino Físico: Força, Resistência, Velocidade, Agilidade (exclusivo PRO)
// Volume adaptado por faixa etária e sugestão semanal por foco (local em AsyncStorage)

import { useState, useEffect, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { withOpacity } from '../constants/theme';
import { t } from '../i18n';
import { useAppContext } from '../store/progress';
import {
  getPhysicalDone,
  getPhysicalFocus,
  isPhysicalDoneToday,
  markPhysicalDone,
  setPhysicalFocus,
  subscribePhysicalLog,
  type PhysicalDone,
} from '../services/physicalLog';
import {
  PHYSICAL_CATEGORY_SPECS,
  adaptPhysicalExercise,
  formatPhysicalReps,
  getWeeklyPhysicalSuggestion,
  resolvePhysicalAgeBand,
  type PhysicalCategoryId,
} from '../services/physicalPlan';

const CATEGORY_COLORS: Record<PhysicalCategoryId, string> = {
  forca: '#FF6B6B',
  resistencia: '#60B4FF',
  velocidade: '#FFD700',
  agilidade: '#00C9A7',
};

const CATEGORY_INDEX_BY_ID: Record<PhysicalCategoryId, number> = {
  forca: 0,
  resistencia: 1,
  velocidade: 2,
  agilidade: 3,
};

// ── PhysicalWorkouts ─────────────────────────────────────────────────────────
export function PhysicalWorkouts({ c, isPro = false }: { c: any; isPro?: boolean }) {
  const router = useRouter();
  const { profile } = useAppContext();
  const [selectedCat, setSelectedCat] = useState(0);
  const [doneList, setDoneList] = useState<PhysicalDone[]>([]);
  const [focus, setFocus] = useState<PhysicalCategoryId | null>(null);

  const ageBand = useMemo(
    () => resolvePhysicalAgeBand(profile?.age, profile?.faixaEtaria),
    [profile?.age, profile?.faixaEtaria],
  );

  const category = PHYSICAL_CATEGORY_SPECS[selectedCat];
  const categoryColor = CATEGORY_COLORS[category.id];

  useEffect(() => {
    let active = true;
    getPhysicalDone()
      .then((list) => {
        if (active) setDoneList(list);
      })
      .catch(() => {});
    getPhysicalFocus()
      .then((savedFocus) => {
        if (active && savedFocus) setFocus(savedFocus);
      })
      .catch(() => {});
    const unsub = subscribePhysicalLog((list) => {
      if (active) setDoneList(list);
    });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  const doneToday = isPhysicalDoneToday(doneList, category.id);

  const handleMarkDone = useCallback(async () => {
    if (doneToday) return;
    const updated = await markPhysicalDone(category.id);
    if (updated.length > 0) {
      setDoneList(updated);
    }
  }, [doneToday, category.id]);

  const handleSelectFocus = useCallback(async (categoryId: PhysicalCategoryId) => {
    setFocus(categoryId);
    await setPhysicalFocus(categoryId);
  }, []);

  const adaptedExercises = useMemo(
    () => category.exercises.map((ex) => adaptPhysicalExercise(ex, ageBand)),
    [category.exercises, ageBand],
  );

  const weeklySuggestion = useMemo(
    () => (focus ? getWeeklyPhysicalSuggestion(focus) : null),
    [focus],
  );

  return (
    <View style={s.wrap}>
      {/* Header */}
      <View style={s.header}>
        <Text style={[s.headerTitle, { color: c.textPrimary }]}>🏋️ {t('physical_title')}</Text>
        <View
          style={[
            s.proBadge,
            {
              backgroundColor: withOpacity(c.accentGreen, 0.14),
              borderColor: withOpacity(c.accentGreen, 0.45),
            },
          ]}
        >
          <Text style={[s.proBadgeText, { color: c.accentGreen }]}>
            {t('physical_pro_badge')}
          </Text>
        </View>
      </View>

      {!isPro ? (
        <View
          style={[
            s.lockedCard,
            {
              backgroundColor: c.bgCard,
              borderColor: withOpacity(c.accentGreen, 0.28),
            },
          ]}
        >
          <Text style={s.lockedIcon}>🔒</Text>
          <Text style={[s.lockedDesc, { color: c.textPrimary }]}>
            {t('physical_locked_desc')}
          </Text>
          <TouchableOpacity
            onPress={() => router.push('/premium' as any)}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel={t('physical_locked_cta')}
            style={[s.lockedBtn, { backgroundColor: c.accentGreen }]}
          >
            <Text style={[s.lockedBtnText, { color: c.textInverse }]}>
              {t('physical_locked_cta')}
            </Text>
          </TouchableOpacity>
          <Text style={[s.lockedParentHint, { color: c.textMuted }]}>
            {t('physical_locked_parent_hint')}
          </Text>
        </View>
      ) : (
        <>
          {/* Aviso de segurança + faixa etária */}
          <View
            style={[
              s.safetyCard,
              {
                backgroundColor: c.bgCard,
                borderColor: withOpacity(c.accentYellow, 0.35),
              },
            ]}
          >
            <Text style={[s.safetyText, { color: c.textPrimary }]}>
              ⚠️ {t('physical_safety_notice')}
            </Text>
            <Text style={[s.ageBandText, { color: c.textSecondary }]}>
              {t('physical_age_band_label', { band: ageBand })}
            </Text>
          </View>

          {/* Seletor "Meu foco" (salvo só no aparelho) */}
          <View
            style={[
              s.focusCard,
              {
                backgroundColor: c.bgCard,
                borderColor: c.borderDefault,
              },
            ]}
          >
            <Text style={[s.focusTitle, { color: c.textPrimary }]}>
              🎯 {t('physical_focus_title')}
            </Text>
            <View style={s.focusGrid}>
              {PHYSICAL_CATEGORY_SPECS.map((cat) => {
                const isSelected = focus === cat.id;
                return (
                  <TouchableOpacity
                    key={cat.id}
                    onPress={() => handleSelectFocus(cat.id)}
                    activeOpacity={0.75}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
                    accessibilityLabel={t(cat.labelKey)}
                    style={[
                      s.focusChip,
                      {
                        backgroundColor: isSelected
                          ? withOpacity(c.accentGreen, 0.16)
                          : c.bgElevated,
                        borderColor: isSelected
                          ? c.accentGreen
                          : c.borderDefault,
                      },
                    ]}
                  >
                    <Text style={s.focusEmoji}>{cat.emoji}</Text>
                    <Text
                      numberOfLines={1}
                      style={[
                        s.focusChipText,
                        { color: isSelected ? c.accentGreen : c.textSecondary },
                      ]}
                    >
                      {t(cat.labelKey)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {weeklySuggestion ? (
              <View style={[s.suggestionBox, { borderTopColor: c.borderDefault }]}>
                <Text style={[s.suggestionTitle, { color: c.textSecondary }]}>
                  {t('physical_focus_suggestion_title')}
                </Text>
                <View style={s.suggestionRow}>
                  {weeklySuggestion.map((session) => {
                    const cat = PHYSICAL_CATEGORY_SPECS[CATEGORY_INDEX_BY_ID[session.categoryId]];
                    return (
                      <TouchableOpacity
                        key={session.dayIndex}
                        onPress={() => setSelectedCat(CATEGORY_INDEX_BY_ID[session.categoryId])}
                        activeOpacity={0.75}
                        accessibilityRole="button"
                        accessibilityLabel={`${t(session.dayKey)}: ${t(cat.labelKey)}`}
                        style={[
                          s.suggestionItem,
                          {
                            backgroundColor: c.bgElevated,
                            borderColor: c.borderDefault,
                          },
                        ]}
                      >
                        <Text style={[s.suggestionDay, { color: c.textMuted }]}>
                          {t(session.dayKey)}
                        </Text>
                        <Text
                          numberOfLines={1}
                          style={[s.suggestionCat, { color: c.textPrimary }]}
                        >
                          {cat.emoji} {t(cat.labelKey)}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
                <Text style={[s.suggestionNote, { color: c.textMuted }]}>
                  {t('physical_focus_suggestion_note')}
                </Text>
              </View>
            ) : (
              <Text style={[s.suggestionNote, { color: c.textMuted, marginTop: 8 }]}>
                {t('physical_focus_pick_hint')}
              </Text>
            )}
          </View>

          {/* Category chips */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={s.chipRow}
          >
            {PHYSICAL_CATEGORY_SPECS.map((cat, idx) => {
              const isSelected = idx === selectedCat;
              const chipColor = CATEGORY_COLORS[cat.id];
              return (
                <TouchableOpacity
                  key={cat.id}
                  style={[
                    s.chip,
                    isSelected
                      ? { backgroundColor: chipColor + '30', borderColor: chipColor, borderWidth: 1 }
                      : { backgroundColor: '#1A2340', borderColor: '#FFFFFF15', borderWidth: 1 },
                  ]}
                  onPress={() => setSelectedCat(idx)}
                  activeOpacity={0.75}
                >
                  <Text style={{ fontSize: 14 }}>{cat.emoji} </Text>
                  <Text style={[s.chipText, { color: isSelected ? chipColor : c.textPrimary }]}>
                    {t(cat.labelKey)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Description */}
          <Text style={[s.catDescription, { color: c.textMuted }]}>{t(category.descKey)}</Text>

          {/* Exercise list (adaptado por faixa etária) */}
          {adaptedExercises.map((ex, idx) => {
            const restLabel = ex.restKey
              ? t(ex.restKey)
              : ex.restSeconds === null
                ? '—'
                : `${ex.restSeconds}s`;

            return (
              <View key={ex.nameKey} style={s.exCard}>
                {/* Number circle */}
                <View style={[s.numCircle, { backgroundColor: categoryColor + '25' }]}>
                  <Text style={[s.numText, { color: categoryColor }]}>{idx + 1}</Text>
                </View>

                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={[s.exName, { color: c.textPrimary }]}>{t(ex.nameKey)}</Text>
                  <View style={s.exMeta}>
                    <Text style={[s.exMetaTag, { color: c.textMuted }]}>
                      {ex.sets} {t('physical_sets_label')}
                    </Text>
                    <Text style={[s.exMetaDot, { color: c.textMuted }]}> · </Text>
                    <Text style={[s.exMetaTag, { color: c.textMuted }]}>
                      {formatPhysicalReps(ex, t)}
                    </Text>
                    <Text style={[s.exMetaDot, { color: c.textMuted }]}> · </Text>
                    <Text style={[s.exMetaTag, { color: c.textMuted }]}>
                      {t('physical_rest_label')} {restLabel}
                    </Text>
                  </View>
                </View>
              </View>
            );
          })}

          {/* Botão marcar treino físico como feito */}
          <TouchableOpacity
            onPress={handleMarkDone}
            disabled={doneToday}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={doneToday ? t('physical_marked_today') : t('physical_mark_done')}
            style={[
              s.doneBtn,
              {
                backgroundColor: doneToday ? c.bgCard : withOpacity(c.accentGreen, 0.14),
                borderColor: doneToday ? c.borderDefault : withOpacity(c.accentGreen, 0.35),
              },
            ]}
          >
            <Text
              style={[
                s.doneBtnText,
                { color: doneToday ? c.textMuted : c.accentGreen },
              ]}
            >
              {doneToday ? t('physical_marked_today') : t('physical_mark_done')}
            </Text>
          </TouchableOpacity>
        </>
      )}
    </View>
  );
}

// ── StyleSheet ───────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  wrap: { marginBottom: 24 },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  headerTitle: { fontSize: 18, fontWeight: 'bold' },
  proBadge: {
    borderRadius: 4, paddingVertical: 2,
    paddingHorizontal: 8, marginLeft: 8, borderWidth: 1,
  },
  proBadgeText: { fontSize: 11, fontWeight: '900' },

  lockedCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    gap: 10,
  },
  lockedIcon: { fontSize: 28 },
  lockedDesc: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    fontWeight: '600',
  },
  lockedBtn: {
    minHeight: 48,
    borderRadius: 12,
    paddingHorizontal: 22,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  lockedBtnText: {
    fontSize: 14,
    fontWeight: '900',
  },
  lockedParentHint: {
    fontSize: 12,
    textAlign: 'center',
  },

  safetyCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    gap: 4,
  },
  safetyText: {
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 18,
  },
  ageBandText: {
    fontSize: 11,
    fontWeight: '600',
  },

  focusCard: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    marginBottom: 14,
  },
  focusTitle: {
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 10,
  },
  focusGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  focusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 44,
    flexBasis: '48%',
    flexGrow: 1,
  },
  focusEmoji: {
    fontSize: 14,
  },
  focusChipText: {
    fontSize: 13,
    fontWeight: '700',
  },
  suggestionBox: {
    borderTopWidth: 1,
    marginTop: 12,
    paddingTop: 10,
    gap: 8,
  },
  suggestionTitle: {
    fontSize: 11,
    fontWeight: '700',
  },
  suggestionRow: {
    flexDirection: 'row',
    gap: 6,
  },
  suggestionItem: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 6,
    alignItems: 'center',
    gap: 2,
  },
  suggestionDay: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  suggestionCat: {
    fontSize: 11,
    fontWeight: '700',
  },
  suggestionNote: {
    fontSize: 11,
    lineHeight: 16,
  },

  chipRow: { flexDirection: 'row', gap: 8, paddingBottom: 12, paddingHorizontal: 2 },
  chip: {
    flexDirection: 'row', alignItems: 'center',
    borderRadius: 20, paddingVertical: 8, paddingHorizontal: 16,
  },
  chipText: { fontSize: 13, fontWeight: '600' },

  catDescription: {
    fontSize: 13, marginBottom: 12, lineHeight: 18, paddingHorizontal: 2,
  },

  exCard: {
    backgroundColor: '#0D1529', borderRadius: 12, padding: 14,
    flexDirection: 'row', alignItems: 'center', marginBottom: 8,
  },
  numCircle: {
    width: 32, height: 32, borderRadius: 16,
    alignItems: 'center', justifyContent: 'center',
  },
  numText: { fontSize: 14, fontWeight: 'bold' },
  exName: { fontSize: 14, fontWeight: 'bold' },
  exMeta: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 3 },
  exMetaTag: { fontSize: 12 },
  exMetaDot: { fontSize: 12 },
  doneBtn: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginTop: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneBtnText: {
    fontSize: 14,
    fontWeight: '800',
  },
});
