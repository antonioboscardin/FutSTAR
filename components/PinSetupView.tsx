// FutStar — Fluxo compartilhado de criação de PIN + exibição única do código de recuperação

import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  StyleSheet,
} from 'react-native';
import { withOpacity, type ThemeColors } from '../constants/theme';
import { t } from '../i18n';
import { getOrCreateParentCode } from '../services/parentAccess';
import {
  isValidParentPin,
  resetParentAuthLockout,
  setPin,
} from '../services/parentSettings';

interface PinSetupViewProps {
  title: string;
  subtitle: string;
  completeLabel: string;
  skipLabel?: string;
  onSkip?: () => void;
  onComplete: () => void;
  colors: ThemeColors;
}

export default function PinSetupView({
  title,
  subtitle,
  completeLabel,
  skipLabel,
  onSkip,
  onComplete,
  colors: c,
}: PinSetupViewProps) {
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [saving, setSaving] = useState(false);
  const [recoveryCode, setRecoveryCode] = useState<string | null>(null);

  const canSubmit =
    isValidParentPin(newPin) &&
    isValidParentPin(confirmPin) &&
    !saving;

  const handleSave = async () => {
    if (!isValidParentPin(newPin)) {
      Alert.alert(t('pais_pin_error'), t('pais_pin_4_digits'));
      return;
    }
    if (newPin !== confirmPin) {
      Alert.alert(t('pais_pin_error'), t('pais_pin_mismatch'));
      return;
    }
    setSaving(true);
    try {
      await setPin(newPin);
      await resetParentAuthLockout();
      const access = await getOrCreateParentCode();
      setNewPin('');
      setConfirmPin('');
      setRecoveryCode(access.code);
    } finally {
      setSaving(false);
    }
  };

  if (recoveryCode !== null) {
    return (
      <View style={styles.wrap}>
        <View style={styles.header}>
          <Text style={styles.headerEmoji}>🔑</Text>
          <Text style={[styles.headerTitle, { color: c.textPrimary }]}>
            {t('pais_recovery_save_title')}
          </Text>
          <Text style={[styles.headerSub, { color: c.textSecondary }]}>
            {t('pais_recovery_save_sub')}
          </Text>
        </View>

        <View
          style={[
            styles.codeCard,
            {
              backgroundColor: c.bgCard,
              borderColor: withOpacity(c.accentGreen, 0.35),
            },
          ]}
        >
          <Text style={[styles.codeLabel, { color: c.textMuted }]}>
            {t('pais_recovery_code_label')}
          </Text>
          <Text style={[styles.codeNumber, { color: c.accentGreen }]}>
            {recoveryCode}
          </Text>
        </View>

        <TouchableOpacity
          onPress={onComplete}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel={completeLabel}
          style={[styles.primaryBtn, { backgroundColor: c.accentGreen }]}
        >
          <Text style={[styles.primaryBtnText, { color: c.textInverse }]}>
            {completeLabel}
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        <Text style={styles.headerEmoji}>🔐</Text>
        <Text style={[styles.headerTitle, { color: c.textPrimary }]}>
          {title}
        </Text>
        <Text style={[styles.headerSub, { color: c.textSecondary }]}>
          {subtitle}
        </Text>
      </View>

      <Text style={[styles.fieldLabel, { color: c.textMuted }]}>
        {t('pais_pin_new')}
      </Text>
      <TextInput
        style={[
          styles.pinInput,
          {
            backgroundColor: c.bgInput,
            color: c.textPrimary,
            borderColor: c.borderDefault,
          },
        ]}
        placeholder="••••"
        placeholderTextColor={c.textMuted}
        value={newPin}
        onChangeText={(txt) => setNewPin(txt.replace(/\D/g, '').slice(0, 4))}
        keyboardType="number-pad"
        maxLength={4}
        secureTextEntry
        textAlign="center"
      />

      <Text style={[styles.fieldLabel, { color: c.textMuted }]}>
        {t('pais_pin_confirm')}
      </Text>
      <TextInput
        style={[
          styles.pinInput,
          {
            backgroundColor: c.bgInput,
            color: c.textPrimary,
            borderColor: c.borderDefault,
          },
        ]}
        placeholder="••••"
        placeholderTextColor={c.textMuted}
        value={confirmPin}
        onChangeText={(txt) => setConfirmPin(txt.replace(/\D/g, '').slice(0, 4))}
        keyboardType="number-pad"
        maxLength={4}
        secureTextEntry
        textAlign="center"
      />

      <TouchableOpacity
        onPress={handleSave}
        disabled={!canSubmit}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel={t('pais_pin_save')}
        style={[
          styles.primaryBtn,
          {
            backgroundColor: canSubmit ? c.accentPurple : c.bgCard,
            opacity: canSubmit ? 1 : 0.45,
            marginTop: 18,
          },
        ]}
      >
        <Text
          style={[
            styles.primaryBtnText,
            { color: canSubmit ? '#fff' : c.textMuted },
          ]}
        >
          {t('pais_pin_save')}
        </Text>
      </TouchableOpacity>

      {onSkip && skipLabel && (
        <TouchableOpacity
          onPress={onSkip}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel={skipLabel}
          style={styles.skipBtn}
        >
          <Text style={[styles.skipText, { color: c.textMuted }]}>
            {skipLabel}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
  },
  header: {
    alignItems: 'center',
    marginBottom: 22,
  },
  headerEmoji: {
    fontSize: 34,
    marginBottom: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '900',
    textAlign: 'center',
  },
  headerSub: {
    fontSize: 13,
    marginTop: 6,
    textAlign: 'center',
    lineHeight: 19,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: 6,
    marginTop: 12,
  },
  pinInput: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 16,
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: 12,
  },
  primaryBtn: {
    borderRadius: 14,
    minHeight: 50,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: '900',
  },
  skipBtn: {
    minHeight: 48,
    marginTop: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  codeCard: {
    borderWidth: 1.5,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    marginBottom: 18,
  },
  codeLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  codeNumber: {
    fontSize: 36,
    fontWeight: '900',
    letterSpacing: 8,
  },
});
