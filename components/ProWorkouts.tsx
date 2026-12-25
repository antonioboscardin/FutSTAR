// FutStar — ProWorkouts component
// Treinos PRO por posição (Guarda-Redes, Defesa, Lateral, Médio, Extremo, Avançado)

import { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import { withOpacity } from '../constants/theme';
import { t } from '../i18n';
import ExerciseDemoModal from './ExerciseDemoModal';

// ── Data ─────────────────────────────────────────────────────────────────────
interface Drill {
  title: string;
  dur: string;
  url: string | null;
}

interface Position {
  id: string;
  emoji: string;
  label: string;
  color: string;
  drills: Drill[];
}

const PRO_POSITIONS: Position[] = [
  { id: 'gr', emoji: '🥅', label: 'Guarda-Redes', color: '#FF6B6B',
    drills: [
      { title: 'Mergulho Lateral',     dur: '3:45', url: null },
      { title: 'Saída pelo Chão',      dur: '4:20', url: null },
      { title: 'Defesa de Cruzamento', dur: '5:10', url: null },
    ]},
  { id: 'dc', emoji: '🛡️', label: 'Defesa Central', color: '#60B4FF',
    drills: [
      { title: 'Corte de Cabeça', dur: '4:00', url: null },
      { title: 'Marcação 1vs1',   dur: '3:30', url: null },
      { title: 'Saída a Jogar',   dur: '5:00', url: null },
    ]},
  { id: 'lat', emoji: '↔️', label: 'Lateral', color: '#5ECFFF',
    drills: [
      { title: 'Sobreposição Ofensiva', dur: '4:15', url: null },
      { title: 'Cobertura Defensiva',   dur: '3:50', url: null },
      { title: 'Cruzamento Rasteiro',   dur: '4:30', url: null },
    ]},
  { id: 'med', emoji: '⚙️', label: 'Médio', color: '#00C9A7',
    drills: [
      { title: 'Passe de Ruptura', dur: '3:20', url: null },
      { title: 'Pressing Alto',    dur: '4:00', url: null },
      { title: 'Jogo de Apoio',    dur: '5:30', url: null },
    ]},
  { id: 'ala', emoji: '⚡', label: 'Extremo', color: '#7CFF6B',
    drills: [
      { title: 'Drible em Velocidade',  dur: '3:45', url: null },
      { title: 'Corte Interior',        dur: '4:10', url: null },
      { title: 'Finalização em Ângulo', dur: '5:00', url: null },
    ]},
  { id: 'av', emoji: '⚽', label: 'Avançado', color: '#00FF87',
    drills: [
      { title: 'Movimento de Ruptura', dur: '4:00', url: null },
      { title: 'Finalização em Área',  dur: '3:30', url: null },
      { title: 'Cabecear Ofensivo',    dur: '4:45', url: null },
    ]},
];

/** Desabilitado até os vídeos por posição estarem prontos. */
export const PRO_VIDEOS_ENABLED = false;

// ── ProWorkouts ──────────────────────────────────────────────────────────────
export function ProWorkouts({ isPro, c }: { isPro: boolean; c: any }) {
  const router = useRouter();
  const [selectedPos, setSelectedPos] = useState(0);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoTitle, setVideoTitle] = useState<string>('');

  if (!PRO_VIDEOS_ENABLED) return null;

  const position = PRO_POSITIONS[selectedPos];

  return (
    <View style={s.wrap}>
      {/* Header */}
      <View style={s.header}>
        <Text style={[s.headerTitle, { color: c.textPrimary }]}>🎬 {t('pro_workouts_title')}</Text>
        <View style={s.proBadge}>
          <Text style={s.proBadgeText}>PRO</Text>
        </View>
      </View>

      {!isPro ? (
        // ── Free state ─────────────────────────────────────────────────────
        <View style={s.freeCard}>
          <Text style={s.lockIcon}>🔒</Text>
          <Text style={[s.freeText, { color: c.textPrimary }]}>{t('pro_workouts_unlock')}</Text>
          <TouchableOpacity
            style={s.upgradeBtn}
            onPress={() => router.push('/premium' as any)}
            activeOpacity={0.85}
          >
            <Text style={s.upgradeBtnText}>{t('pro_workouts_upgrade')}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        // ── Pro state ──────────────────────────────────────────────────────
        <>
          {/* Position chips */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={s.chipRow}
          >
            {PRO_POSITIONS.map((pos, idx) => {
              const isSelected = idx === selectedPos;
              return (
                <TouchableOpacity
                  key={pos.id}
                  style={[
                    s.chip,
                    isSelected
                      ? { backgroundColor: pos.color + '30', borderColor: pos.color, borderWidth: 1 }
                      : { backgroundColor: c.bgElevated, borderColor: c.borderDefault, borderWidth: 1 },
                  ]}
                  onPress={() => setSelectedPos(idx)}
                  activeOpacity={0.75}
                >
                  <Text style={{ fontSize: 14 }}>{pos.emoji} </Text>
                  <Text style={[s.chipText, { color: isSelected ? pos.color : c.textPrimary }]}>
                    {pos.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Drill list */}
          {position.drills.map((drill, dIdx) => {
            const hasVideo = Boolean(drill.url && drill.url.startsWith('https://'));
            return (
              <TouchableOpacity
                key={dIdx}
                style={[s.drillCard, { backgroundColor: c.bgCard, borderColor: c.borderDefault }]}
                disabled={!hasVideo}
                onPress={() => {
                  if (hasVideo && drill.url) {
                    setVideoUrl(drill.url);
                    setVideoTitle(drill.title);
                  }
                }}
                activeOpacity={0.8}
              >
                {/* Play circle */}
                <View style={[s.playCircle, { backgroundColor: position.color + '30' }]}>
                  <Text style={[s.playIcon, { color: position.color }]}>▶</Text>
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={[s.drillTitle, { color: c.textPrimary }]}>{drill.title}</Text>
                  <Text style={[s.drillDur, { color: c.textMuted }]}>{drill.dur}</Text>
                </View>
                {!hasVideo && (
                  <View
                    style={[
                      s.soonBadge,
                      {
                        backgroundColor: withOpacity(c.textMuted, 0.12),
                        borderColor: c.borderDefault,
                      },
                    ]}
                  >
                    <Text style={[s.soonBadgeText, { color: c.textMuted }]}>
                      {t('demo_soon')}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </>
      )}

      {/* Video modal */}
      <ExerciseDemoModal
        visible={Boolean(videoUrl)}
        uri={videoUrl}
        title={videoTitle}
        onClose={() => setVideoUrl(null)}
      />
    </View>
  );
}

// ── StyleSheet ───────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  wrap: { marginBottom: 24 },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  headerTitle: { fontSize: 18, fontWeight: 'bold' },
  proBadge: {
    backgroundColor: '#F59E0B', borderRadius: 4, paddingVertical: 2, paddingHorizontal: 8, marginLeft: 8,
  },
  proBadgeText: { color: '#050810', fontSize: 11, fontWeight: '900' },

  freeCard: {
    borderStyle: 'dashed', borderWidth: 1, borderColor: '#F59E0B50',
    borderRadius: 14, backgroundColor: '#0D1529',
    padding: 24, alignItems: 'center',
  },
  lockIcon: { fontSize: 36, marginBottom: 8 },
  freeText: { fontSize: 15, textAlign: 'center' },
  upgradeBtn: {
    backgroundColor: '#F59E0B', borderRadius: 12,
    paddingVertical: 14, paddingHorizontal: 32, marginTop: 16,
  },
  upgradeBtnText: { color: '#050810', fontWeight: 'bold', fontSize: 15 },

  chipRow: { flexDirection: 'row', gap: 8, paddingBottom: 12, paddingHorizontal: 2 },
  chip: { flexDirection: 'row', alignItems: 'center', borderRadius: 20, paddingVertical: 8, paddingHorizontal: 16 },
  chipText: { fontSize: 13, fontWeight: '600' },

  drillCard: {
    borderWidth: 1, borderRadius: 12, padding: 14,
    flexDirection: 'row', alignItems: 'center', marginBottom: 8,
  },
  playCircle: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  playIcon: { fontSize: 16, textAlign: 'center' },
  drillTitle: { fontSize: 14, fontWeight: 'bold' },
  drillDur: { fontSize: 12, marginTop: 2 },
  soonBadge: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginLeft: 8,
  },
  soonBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
});

