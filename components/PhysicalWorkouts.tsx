// FutStar — PhysicalWorkouts component
// Treino Físico: Força, Resistência, Velocidade, Agilidade (disponível para todos)

import { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';

// ── Data ─────────────────────────────────────────────────────────────────────
interface Exercise {
  name: string;
  sets: string;
  reps: string;
  rest: string;
}

interface PhysicalCategory {
  id: string;
  emoji: string;
  label: string;
  color: string;
  description: string;
  exercises: Exercise[];
}

const PHYSICAL_CATEGORIES: PhysicalCategory[] = [
  {
    id: 'forca',
    emoji: '💪',
    label: 'Força',
    color: '#FF6B6B',
    description: 'Desenvolve potência muscular para duelos e disputas de bola',
    exercises: [
      { name: 'Agachamento',       sets: '3', reps: '12',    rest: '60s' },
      { name: 'Afundo Dinâmico',   sets: '3', reps: '10/perna', rest: '45s' },
      { name: 'Flexão de Braço',   sets: '3', reps: '15',    rest: '45s' },
      { name: 'Prancha Lateral',   sets: '3', reps: '30s',   rest: '30s' },
    ],
  },
  {
    id: 'resistencia',
    emoji: '🏃',
    label: 'Resistência',
    color: '#60B4FF',
    description: 'Melhora a capacidade aeróbica para manter o ritmo por 90 min',
    exercises: [
      { name: 'Corrida Contínua',  sets: '1', reps: '20 min',  rest: '—' },
      { name: 'Trote Intervalado', sets: '5', reps: '3 min',   rest: '1 min' },
      { name: 'Pular Corda',       sets: '4', reps: '2 min',   rest: '30s' },
      { name: 'Burpee',            sets: '3', reps: '10',      rest: '60s' },
    ],
  },
  {
    id: 'velocidade',
    emoji: '⚡',
    label: 'Velocidade',
    color: '#FFD700',
    description: 'Trabalha a aceleração e sprint para criar vantagem sobre o adversário',
    exercises: [
      { name: 'Sprint 20m',         sets: '6', reps: '20m',   rest: '90s' },
      { name: 'Saída Explosiva',    sets: '5', reps: '10m',   rest: '60s' },
      { name: 'Escada de Agilidade',sets: '4', reps: '1 passagem', rest: '45s' },
      { name: 'Corrida com Skipping',sets: '3',reps: '30m',   rest: '45s' },
    ],
  },
  {
    id: 'agilidade',
    emoji: '🤸',
    label: 'Agilidade',
    color: '#00C9A7',
    description: 'Treina mudança de direção e coordenação para driblar e defender',
    exercises: [
      { name: 'Cone Slalom',        sets: '4', reps: '1 passagem', rest: '45s' },
      { name: 'T-Test',             sets: '4', reps: '1 passagem', rest: '60s' },
      { name: 'Lateral Shuffle',    sets: '3', reps: '10m',   rest: '30s' },
      { name: 'Salto Unipodal',     sets: '3', reps: '8/perna',rest: '30s' },
    ],
  },
];

// ── PhysicalWorkouts ─────────────────────────────────────────────────────────
export function PhysicalWorkouts({ c }: { c: any }) {
  const [selectedCat, setSelectedCat] = useState(0);
  const category = PHYSICAL_CATEGORIES[selectedCat];

  return (
    <View style={s.wrap}>
      {/* Header */}
      <View style={s.header}>
        <Text style={[s.headerTitle, { color: c.textPrimary }]}>🏋️ Treino Físico</Text>
        <View style={s.freeBadge}>
          <Text style={s.freeBadgeText}>GRÁTIS</Text>
        </View>
      </View>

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
                {cat.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Description */}
      <Text style={[s.catDescription, { color: c.textMuted }]}>{category.description}</Text>

      {/* Exercise list */}
      {category.exercises.map((ex, idx) => (
        <View key={idx} style={s.exCard}>
          {/* Number circle */}
          <View style={[s.numCircle, { backgroundColor: category.color + '25' }]}>
            <Text style={[s.numText, { color: category.color }]}>{idx + 1}</Text>
          </View>

          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={[s.exName, { color: c.textPrimary }]}>{ex.name}</Text>
            <View style={s.exMeta}>
              <Text style={[s.exMetaTag, { color: c.textMuted }]}>
                {ex.sets} séries
              </Text>
              <Text style={[s.exMetaDot, { color: c.textMuted }]}> · </Text>
              <Text style={[s.exMetaTag, { color: c.textMuted }]}>
                {ex.reps}
              </Text>
              <Text style={[s.exMetaDot, { color: c.textMuted }]}> · </Text>
              <Text style={[s.exMetaTag, { color: c.textMuted }]}>
                descanso {ex.rest}
              </Text>
            </View>
          </View>
        </View>
      ))}
    </View>
  );
}

// ── StyleSheet ───────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  wrap: { marginBottom: 24 },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  headerTitle: { fontSize: 18, fontWeight: 'bold' },
  freeBadge: {
    backgroundColor: '#00C9A730', borderRadius: 4, paddingVertical: 2,
    paddingHorizontal: 8, marginLeft: 8, borderWidth: 1, borderColor: '#00C9A760',
  },
  freeBadgeText: { color: '#00C9A7', fontSize: 11, fontWeight: '900' },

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
});
