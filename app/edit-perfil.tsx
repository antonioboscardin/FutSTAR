// FutStar — Tela de Edição de Perfil
// Permite editar nome, posição, time do coração

import { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TextInput, TouchableOpacity, Alert, Image,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAppContext } from '../store/progress';
import { POSITIONS, type PositionKey } from '../data/positions';
import { withOpacity } from '../constants/theme';
import { t } from '../i18n';
import { syncUserProfileToFirestore, uploadMyScore } from '../services/onlineRanking';
import BackButton from '../components/BackButton';

const POSITION_KEYS = Object.keys(POSITIONS) as PositionKey[];

export default function EditPerfilScreen() {
  const router = useRouter();
  const { theme, profile, updateProfileField, xp, streak } = useAppContext();
  const c = theme.colors;
  const isKids = theme.mode === 'kids';
  const isParent = profile?.userType === 'parent';

  const [name, setName] = useState(profile?.name || '');
  const [position, setPosition] = useState<PositionKey>(profile?.position || 'centroavante');
  const [favoriteTeam, setFavoriteTeam] = useState(profile?.favoriteTeam || '');
  const [saving, setSaving] = useState(false);
  const [gender, setGender] = useState<'M' | 'F' | null>(profile?.gender ?? null);
  const [photoUri, setPhotoUri] = useState<string | undefined>(profile?.photoUri);

  const handlePickPhoto = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (!result.canceled && result.assets[0]?.uri) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert(t('perfil_edit_error'), t('perfil_edit_name_required'));
      return;
    }
    setSaving(true);
    try {
      if (name !== profile?.name) await updateProfileField('name', name.trim());
      if (!isParent && position !== profile?.position) await updateProfileField('position', position);
      if (favoriteTeam !== (profile?.favoriteTeam || '')) {
        await updateProfileField('favoriteTeam', favoriteTeam.trim() || undefined);
      }
      if (photoUri !== profile?.photoUri) await updateProfileField('photoUri', photoUri);
      if (!isParent && gender !== (profile?.gender ?? null)) {
        await updateProfileField('gender', gender);
      }
      const trimmedName = name.trim();
      const posLabel = POSITIONS[position]?.label || position;
      if (isParent) {
        syncUserProfileToFirestore({ name: trimmedName, userType: 'parent' }).catch(() => {});
      } else {
        syncUserProfileToFirestore({ name: trimmedName, position: posLabel, userType: 'player' }).catch(() => {});
        uploadMyScore({ nickname: trimmedName, position: posLabel, xp, streak }).catch(() => {});
      }
      router.back();
    } catch (e) {
      console.warn('Failed to save profile', e);
    }
    setSaving(false);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: c.bgPrimary }]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          {/* Header */}
          <BackButton style={styles.backBtn} />

          <View style={styles.header}>
            <Text style={styles.headerEmoji}>✏️</Text>
            <TouchableOpacity onPress={handlePickPhoto} activeOpacity={0.8} style={styles.avatarWrapper}>
              {photoUri ? (
                <Image source={{ uri: photoUri }} style={styles.avatar} />
              ) : (
                <View style={[styles.avatarPlaceholder, { backgroundColor: c.bgCard, borderColor: c.borderDefault }]}>
                  <Text style={styles.avatarEmoji}>📷</Text>
                </View>
              )}
              <View style={[styles.avatarBadge, { backgroundColor: c.accentGreen }]}>
                <Text style={styles.avatarBadgeText}>✎</Text>
              </View>
            </TouchableOpacity>
            <Text style={[styles.headerTitle, { color: c.textPrimary }]}>{t('perfil_edit_title')}</Text>
          </View>

          {/* Name */}
          <Text style={[styles.fieldLabel, { color: c.textMuted }]}>{t('perfil_edit_name')}</Text>
          <TextInput
            style={[styles.textInput, { backgroundColor: c.bgInput, color: c.textPrimary, borderColor: c.borderDefault }]}
            value={name}
            onChangeText={setName}
            placeholder={t('perfil_edit_name')}
            placeholderTextColor={c.textMuted}
            maxLength={30}
          />

          {/* Género (apenas jogador) */}
          {!isParent && (
            <>
              <Text style={[styles.fieldLabel, { color: c.textMuted }]}>⚽ Quem vai treinar?</Text>
              <View style={styles.genderRow}>
                {([
                  { key: 'M' as const, label: 'Menino', emoji: isKids ? '👦' : '🧑' },
                  { key: 'F' as const, label: 'Menina', emoji: isKids ? '👧' : '👩' },
                  { key: null,          label: 'Neutro',  emoji: '🏃' },
                ]).map((opt) => {
                  const isSelected = gender === opt.key;
                  return (
                    <TouchableOpacity
                      key={String(opt.key)}
                      onPress={() => setGender(opt.key)}
                      activeOpacity={0.7}
                      style={[
                        styles.genderBtn,
                        {
                          backgroundColor: isSelected ? withOpacity(c.accentGreen, 0.08) : c.bgCard,
                          borderColor: isSelected ? withOpacity(c.accentGreen, 0.35) : c.borderDefault,
                        },
                      ]}
                    >
                      <Text style={styles.genderEmoji}>{opt.emoji}</Text>
                      <Text style={[
                        styles.genderLabel,
                        { color: isSelected ? c.accentGreen : c.textMuted, fontWeight: isSelected ? '800' : '500' },
                      ]}>
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </>
          )}

          {/* Favorite Team */}
          <Text style={[styles.fieldLabel, { color: c.textMuted }]}>{t('perfil_favorite_team')}</Text>
          <TextInput
            style={[styles.textInput, { backgroundColor: c.bgInput, color: c.textPrimary, borderColor: c.borderDefault }]}
            value={favoriteTeam}
            onChangeText={setFavoriteTeam}
            placeholder={t('perfil_favorite_team_placeholder')}
            placeholderTextColor={c.textMuted}
            maxLength={30}
          />

          {/* Position (apenas jogador) */}
          {!isParent && (
            <>
              <Text style={[styles.fieldLabel, { color: c.textMuted }]}>{t('perfil_edit_position')}</Text>
              <View style={styles.posGrid}>
                {POSITION_KEYS.map(key => {
                  const pos = POSITIONS[key];
                  const isSelected = position === key;
                  return (
                    <TouchableOpacity
                      key={key}
                      onPress={() => setPosition(key)}
                      activeOpacity={0.7}
                      style={[
                        styles.posItem,
                        {
                          backgroundColor: isSelected ? withOpacity(pos.color, 0.12) : c.bgCard,
                          borderColor: isSelected ? withOpacity(pos.color, 0.4) : c.borderDefault,
                        },
                      ]}
                    >
                      <Text style={styles.posIcon}>{pos.icon}</Text>
                      <Text style={[
                        styles.posLabel,
                        {
                          color: isSelected ? pos.color : c.textMuted,
                          fontWeight: isSelected ? '800' : '500',
                        },
                      ]}>
                        {pos.shortLabel}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </>
          )}

          {/* Save button */}
          <TouchableOpacity
            onPress={handleSave}
            disabled={saving}
            activeOpacity={0.7}
            style={[styles.saveBtn, {
              backgroundColor: withOpacity(c.accentGreen, 0.12),
              borderColor: withOpacity(c.accentGreen, 0.3),
              opacity: saving ? 0.5 : 1,
            }]}
          >
            <Text style={[styles.saveBtnText, { color: c.accentGreen }]}>
              {saving ? '...' : t('perfil_edit_save')}
            </Text>
          </TouchableOpacity>

          <View style={{ height: 30 }} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { paddingBottom: 40 },
  content: { padding: 16 },
  backBtn: { marginBottom: 14 },
  backText: { fontSize: 13, fontWeight: '600' },
  header: { alignItems: 'center', marginBottom: 20 },
  headerEmoji: { fontSize: 28, marginBottom: 4 },
  headerTitle: { fontSize: 18, fontWeight: '900' },
  fieldLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: 6,
    marginTop: 12,
  },
  textInput: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    fontWeight: '600',
  },
  posGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  posItem: {
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
    alignItems: 'center',
    flexDirection: 'row',
    gap: 4,
  },
  posIcon: { fontSize: 14 },
  posLabel: { fontSize: 11 },
  saveBtn: {
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 24,
  },
  saveBtnText: {
    fontSize: 16,
    fontWeight: '900',
  },
  avatarWrapper: {
    alignSelf: 'center',
    marginBottom: 8,
    position: 'relative' as const,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
  },
  avatarPlaceholder: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 2,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
  },
  avatarEmoji: { fontSize: 28 },
  avatarBadge: {
    position: 'absolute' as const,
    bottom: 0,
    right: 0,
    width: 22,
    height: 22,
    borderRadius: 11,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
  },
  avatarBadgeText: { color: '#fff', fontSize: 11, fontWeight: '900' as const },
  genderRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 4,
  },
  genderBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    gap: 3,
  },
  genderEmoji: { fontSize: 20 },
  genderLabel: { fontSize: 11 },
});
