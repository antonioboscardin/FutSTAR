// FutStar — PhysicalWorkouts component
// Treino Físico: Força, Resistência, Velocidade, Agilidade (exclusivo PRO)

import { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { withOpacity } from '../constants/theme';
import { t } from '../i18n';
import {
  getPhysicalDone,
  isPhysicalDoneToday,
  markPhysicalDone,
  subscribePhysicalLog,
  type PhysicalDone,
} from '../services/physicalLog';

// ── Data ─────────────────────────────────────────────────────────────────────
interface Exercise {
  nameKey: string;
  sets: string;
  reps?: string;
  repsKey?: string;
  rest?: string;
  restKey?: string;
}

interface PhysicalCategory {
  id: string;
  emoji: string;
  labelKey: string;
  color: string;
  descKey: string;
  exercises: Exercise[];
}

const PHYSICAL_CATEGORIES: PhysicalCategory[] = [
  {
    id: 'forca',
    emoji: '💪',
    labelKey: 'physical_cat_forca',
    color: '#FF6B6B',
    descKey: 'physical_cat_forca_desc',
    exercises: [
      { nameKey: 'physical_ex_agachamento',     sets: '3', reps: '12',                         rest: '60s' },
      { nameKey: 'physical_ex_afundo_dinamico', sets: '3', repsKey: 'physical_reps_10_perna',  rest: '45s' },
      { nameKey: 'physical_ex_flexao_braco',    sets: '3', reps: '15',                         rest: '45s' },
      { nameKey: 'physical_ex_prancha_lateral', sets: '3', reps: '30s',                        rest: '30s' },
    ],
  },
  {
    id: 'resistencia',
    emoji: '🏃',
    labelKey: 'physical_cat_resistencia',
    color: '#60B4FF',
    descKey: 'physical_cat_resistencia_desc',
    exercises: [
      { nameKey: 'physical_ex_corrida_continua',  sets: '1', repsKey: 'physical_reps_20_min', rest: '—' },
      { nameKey: 'physical_ex_trote_intervalado', sets: '5', repsKey: 'physical_reps_3_min',  restKey: 'physical_rest_1_min' },
      { nameKey: 'physical_ex_pular_corda',       sets: '4', repsKey: 'physical_reps_2_min',  rest: '30s' },
      { nameKey: 'physical_ex_burpee',            sets: '3', reps: '10',                      rest: '60s' },
    ],
  },
  {
    id: 'velocidade',
    emoji: '⚡',
    labelKey: 'physical_cat_velocidade',
    color: '#FFD700',
    descKey: 'physical_cat_velocidade_desc',
    exercises: [
      { nameKey: 'physical_ex_sprint_20m',       sets: '6', reps: '20m',                        rest: '90s' },
      { nameKey: 'physical_ex_saida_explosiva',  sets: '5', reps: '10m',                        rest: '60s' },
      { nameKey: 'physical_ex_escada_agilidade', sets: '4', repsKey: 'physical_reps_1_passagem', rest: '45s' },
      { nameKey: 'physical_ex_corrida_skipping', sets: '3', reps: '30m',                        rest: '45s' },
    ],
  },
  {
    id: 'agilidade',
    emoji: '🤸',
    labelKey: 'physical_cat_agilidade',
    color: '#00C9A7',
    descKey: 'physical_cat_agilidade_desc',
    exercises: [
      { nameKey: 'physical_ex_cone_slalom',     sets: '4', repsKey: 'physical_reps_1_passagem', rest: '45s' },
      { nameKey: 'physical_ex_t_test',          sets: '4', repsKey: 'physical_reps_1_passagem', rest: '60s' },
      { nameKey: 'physical_ex_lateral_shuffle', sets: '3', reps: '10m',                         rest: '30s' },
      { nameKey: 'physical_ex_salto_unipodal',  sets: '3', repsKey: 'physical_reps_8_perna',    rest: '30s' },
    ],
  },
];

// ── PhysicalWorkouts ─────────────────────────────────────────────────────────
export function PhysicalWorkouts({ c, isPro = false }: { c: any; isPro?: boolean }) {
  const router = useRouter();
  const [selectedCat, setSelectedCat] = useState(0);
  const [doneList, setDoneList] = useState<PhysicalDone[]>([]);
  const category = PHYSICAL_CATEGORIES[selectedCat];

  useEffect(() => {
    let active = true;
    getPhysicalDone()
      .then((list) => {
        if (active) setDoneList(list);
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
          {/* Category chips */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={s.chipRow}
          >
            {PHYSICAL_CATEGORIES.map((cat, idx) => {
              const isSelected = idx === selectedCat;
              return (
                <TouchableOpacity
                  key={cat.id}
                  style={[
                    s.chip,
                    isSelected
                      ? { backgroundColor: cat.color + '30', borderColor: cat.color, borderWidth: 1 }
                      : { backgroundColor: '#1A2340', borderColor: '#FFFFFF15', borderWidth: 1 },
                  ]}
                  onPress={() => setSelectedCat(idx)}
                  activeOpacity={0.75}
                >
                  <Text style={{ fontSize: 14 }}>{cat.emoji} </Text>
                  <Text style={[s.chipText, { color: isSelected ? cat.color : c.textPrimary }]}>
                    {t(cat.labelKey)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Description */}
          <Text style={[s.catDescription, { color: c.textMuted }]}>{t(category.descKey)}</Text>

          {/* Exercise list */}
          {category.exercises.map((ex, idx) => (
            <View key={idx} style={s.exCard}>
              {/* Number circle */}
              <View style={[s.numCircle, { backgroundColor: category.color + '25' }]}>
                <Text style={[s.numText, { color: category.color }]}>{idx + 1}</Text>
              </View>

              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={[s.exName, { color: c.textPrimary }]}>{t(ex.nameKey)}</Text>
                <View style={s.exMeta}>
                  <Text style={[s.exMetaTag, { color: c.textMuted }]}>
                    {ex.sets} {t('physical_sets_label')}
                  </Text>
                  <Text style={[s.exMetaDot, { color: c.textMuted }]}> · </Text>
                  <Text style={[s.exMetaTag, { color: c.textMuted }]}>
                    {ex.repsKey ? t(ex.repsKey) : ex.reps}
                  </Text>
                  <Text style={[s.exMetaDot, { color: c.textMuted }]}> · </Text>
                  <Text style={[s.exMetaTag, { color: c.textMuted }]}>
                    {t('physical_rest_label')} {ex.restKey ? t(ex.restKey) : ex.rest}
                  </Text>
                </View>
              </View>
            </View>
          ))}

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
