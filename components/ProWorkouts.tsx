// FutStar — ProWorkouts component
// Treinos PRO por posição (Guarda-Redes, Defesa, Lateral, Médio, Extremo, Avançado)

import { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal,
} from 'react-native';
import { useRouter } from 'expo-router';
import { t } from '../i18n';

// ── Data ─────────────────────────────────────────────────────────────────────
interface Drill {
  title: string;
  dur: string;
  url: string;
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
      { title: 'Mergulho Lateral',     dur: '3:45', url: 'https://www.youtube.com/embed/dQw4w9WgXcQ' },
      { title: 'Saída pelo Chão',      dur: '4:20', url: 'https://www.youtube.com/embed/dQw4w9WgXcQ' },
      { title: 'Defesa de Cruzamento', dur: '5:10', url: 'https://www.youtube.com/embed/dQw4w9WgXcQ' },
    ]},
  { id: 'dc', emoji: '🛡️', label: 'Defesa Central', color: '#60B4FF',
    drills: [
      { title: 'Corte de Cabeça', dur: '4:00', url: 'https://www.youtube.com/embed/dQw4w9WgXcQ' },
      { title: 'Marcação 1vs1',   dur: '3:30', url: 'https://www.youtube.com/embed/dQw4w9WgXcQ' },
      { title: 'Saída a Jogar',   dur: '5:00', url: 'https://www.youtube.com/embed/dQw4w9WgXcQ' },
    ]},
  { id: 'lat', emoji: '↔️', label: 'Lateral', color: '#5ECFFF',
    drills: [
      { title: 'Sobreposição Ofensiva', dur: '4:15', url: 'https://www.youtube.com/embed/dQw4w9WgXcQ' },
      { title: 'Cobertura Defensiva',   dur: '3:50', url: 'https://www.youtube.com/embed/dQw4w9WgXcQ' },
      { title: 'Cruzamento Rasteiro',   dur: '4:30', url: 'https://www.youtube.com/embed/dQw4w9WgXcQ' },
    ]},
  { id: 'med', emoji: '⚙️', label: 'Médio', color: '#00C9A7',
    drills: [
      { title: 'Passe de Ruptura', dur: '3:20', url: 'https://www.youtube.com/embed/dQw4w9WgXcQ' },
      { title: 'Pressing Alto',    dur: '4:00', url: 'https://www.youtube.com/embed/dQw4w9WgXcQ' },
      { title: 'Jogo de Apoio',    dur: '5:30', url: 'https://www.youtube.com/embed/dQw4w9WgXcQ' },
    ]},
  { id: 'ala', emoji: '⚡', label: 'Extremo', color: '#7CFF6B',
    drills: [
      { title: 'Drible em Velocidade',  dur: '3:45', url: 'https://www.youtube.com/embed/dQw4w9WgXcQ' },
      { title: 'Corte Interior',        dur: '4:10', url: 'https://www.youtube.com/embed/dQw4w9WgXcQ' },
      { title: 'Finalização em Ângulo', dur: '5:00', url: 'https://www.youtube.com/embed/dQw4w9WgXcQ' },
    ]},
  { id: 'av', emoji: '⚽', label: 'Avançado', color: '#00FF87',
    drills: [
      { title: 'Movimento de Ruptura', dur: '4:00', url: 'https://www.youtube.com/embed/dQw4w9WgXcQ' },
      { title: 'Finalização em Área',  dur: '3:30', url: 'https://www.youtube.com/embed/dQw4w9WgXcQ' },
      { title: 'Cabecear Ofensivo',    dur: '4:45', url: 'https://www.youtube.com/embed/dQw4w9WgXcQ' },
    ]},
];

// ── VideoModal ───────────────────────────────────────────────────────────────
// expo-video / expo-av / react-native-webview not installed → placeholder
function VideoModal({ visible, url, onClose }: { visible: boolean; url: string; onClose: () => void }) {
  return (
    <Modal visible={visible} transparent={false} animationType="slide" statusBarTranslucent>
      <View style={s.videoModalBg}>
        <View style={s.videoPlaceholder}>
          <Text style={s.videoPlaceholderIcon}>🎬</Text>
          <Text style={s.videoPlaceholderText}>
            {'Instala expo-video para\nver o vídeo aqui.'}
          </Text>
          <Text style={s.videoPlaceholderUrl} numberOfLines={1}>{url}</Text>
        </View>
        <TouchableOpacity style={s.videoClose} onPress={onClose} activeOpacity={0.8}>
          <Text style={s.videoCloseText}>✕</Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

// ── ProWorkouts ──────────────────────────────────────────────────────────────
export function ProWorkouts({ isPro, c }: { isPro: boolean; c: any }) {
  const router = useRouter();
  const [selectedPos, setSelectedPos] = useState(0);
  const [videoUrl, setVideoUrl] = useState('');
  const [showVideo, setShowVideo] = useState(false);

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
                      : { backgroundColor: '#1A2340', borderColor: '#FFFFFF15', borderWidth: 1 },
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
          {position.drills.map((drill, dIdx) => (
            <TouchableOpacity
              key={dIdx}
              style={s.drillCard}
              onPress={() => { setVideoUrl(drill.url); setShowVideo(true); }}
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
            </TouchableOpacity>
          ))}
        </>
      )}

      {/* Video modal */}
      <VideoModal
        visible={showVideo}
        url={videoUrl}
        onClose={() => setShowVideo(false)}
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
    backgroundColor: '#0D1529', borderRadius: 12, padding: 14,
    flexDirection: 'row', alignItems: 'center', marginBottom: 8,
  },
  playCircle: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  playIcon: { fontSize: 16, textAlign: 'center' },
  drillTitle: { fontSize: 14, fontWeight: 'bold' },
  drillDur: { fontSize: 12, marginTop: 2 },

  // Video modal
  videoModalBg: { flex: 1, backgroundColor: '#000000', justifyContent: 'center', alignItems: 'center' },
  videoPlaceholder: { alignItems: 'center', paddingHorizontal: 32 },
  videoPlaceholderIcon: { fontSize: 48, marginBottom: 16 },
  videoPlaceholderText: { color: '#FFFFFF', fontSize: 15, textAlign: 'center', marginBottom: 12 },
  videoPlaceholderUrl: { color: '#888888', fontSize: 11, textAlign: 'center' },
  videoClose: {
    position: 'absolute', top: 56, right: 20,
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: '#FFFFFF22', alignItems: 'center', justifyContent: 'center',
  },
  videoCloseText: { color: '#FFFFFF', fontSize: 24, fontWeight: '300' },
});

