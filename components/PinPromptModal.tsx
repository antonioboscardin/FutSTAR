// FutStar — Modal de confirmação de PIN dos pais (reutiliza verifyPin e bloqueio de 5 erros)

import { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  StyleSheet,
} from 'react-native';
import { type ThemeColors } from '../constants/theme';
import { t } from '../i18n';
import {
  getParentAuthLockout,
  recordParentAuthFailure,
  resetParentAuthLockout,
  verifyPin,
  PIN_MAX_ATTEMPTS,
} from '../services/parentSettings';

interface PinPromptModalProps {
  visible: boolean;
  subtitle: string;
  colors: ThemeColors;
  onVerified: () => void;
  onCancel: () => void;
}

export default function PinPromptModal({
  visible,
  subtitle,
  colors: c,
  onVerified,
  onCancel,
}: PinPromptModalProps) {
  const [enteredPin, setEnteredPin] = useState('');
  const [lockoutUntilMs, setLockoutUntilMs] = useState(0);
  const [lockoutSec, setLockoutSec] = useState(0);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (!visible) {
      setEnteredPin('');
      return;
    }
    let active = true;
    getParentAuthLockout().then((lock) => {
      if (active) setLockoutUntilMs(lock.lockedUntilMs);
    });
    return () => {
      active = false;
    };
  }, [visible]);

  useEffect(() => {
    if (!visible || lockoutUntilMs <= Date.now()) {
      setLockoutSec(0);
      return;
    }
    const tick = () => {
      const left = Math.max(0, Math.ceil((lockoutUntilMs - Date.now()) / 1000));
      setLockoutSec(left);
      if (left === 0) setLockoutUntilMs(0);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [visible, lockoutUntilMs]);

  const isLockedOut = lockoutSec > 0;
  const canConfirm = enteredPin.length === 4 && !isLockedOut && !checking;

  const handleConfirm = async () => {
    if (!canConfirm) return;
    setChecking(true);
    try {
      const valid = await verifyPin(enteredPin);
      if (valid) {
        await resetParentAuthLockout();
        setLockoutUntilMs(0);
        setEnteredPin('');
        onVerified();
      } else {
        setEnteredPin('');
        const nextLock = await recordParentAuthFailure();
        if (nextLock.lockedUntilMs > Date.now()) {
          setLockoutUntilMs(nextLock.lockedUntilMs);
          const secs = Math.max(1, Math.ceil((nextLock.lockedUntilMs - Date.now()) / 1000));
          Alert.alert(t('pais_lockout_title'), t('pais_lockout_msg', { seconds: secs }));
        } else {
          const remaining = Math.max(1, PIN_MAX_ATTEMPTS - nextLock.failedAttempts);
          Alert.alert(
            t('pais_wrong_pin'),
            `${t('pais_wrong_pin_msg')}\n${t('pais_attempts_left', { count: remaining })}`,
          );
        }
      }
    } finally {
      setChecking(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <View style={[styles.overlay, { backgroundColor: c.bgOverlay }]}>
        <View
          style={[
            styles.card,
            { backgroundColor: c.bgCard, borderColor: c.borderDefault },
          ]}
        >
          <Text style={styles.emoji}>🔐</Text>
          <Text style={[styles.title, { color: c.textPrimary }]}>
            {t('pais_pin_title')}
          </Text>
          <Text style={[styles.subtitle, { color: c.textSecondary }]}>
            {subtitle}
          </Text>

          <View style={styles.dotsRow}>
            {[0, 1, 2, 3].map((i) => (
              <View
                key={i}
                style={[
                  styles.dot,
                  {
                    backgroundColor:
                      i < enteredPin.length ? c.accentPurple : 'transparent',
                    borderColor:
                      i < enteredPin.length ? c.accentPurple : c.borderDefault,
                  },
                ]}
              />
            ))}
          </View>

          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: c.bgInput,
                color: c.textPrimary,
                borderColor: c.borderDefault,
              },
            ]}
            placeholder="••••"
            placeholderTextColor={c.textMuted}
            value={enteredPin}
            onChangeText={(txt) => setEnteredPin(txt.replace(/\D/g, '').slice(0, 4))}
            keyboardType="number-pad"
            maxLength={4}
            secureTextEntry
            textAlign="center"
            editable={!isLockedOut}
            autoFocus
          />

          {isLockedOut && (
            <Text style={[styles.lockoutText, { color: c.accentRed }]}>
              {t('pais_lockout_msg', { seconds: lockoutSec })}
            </Text>
          )}

          <View style={styles.btnRow}>
            <TouchableOpacity
              onPress={onCancel}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel={t('cancel')}
              style={[
                styles.btn,
                {
                  backgroundColor: c.bgElevated,
                  borderColor: c.borderDefault,
                },
              ]}
            >
              <Text style={[styles.btnText, { color: c.textPrimary }]}>
                {t('cancel')}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleConfirm}
              disabled={!canConfirm}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel={t('confirm')}
              style={[
                styles.btn,
                {
                  backgroundColor: canConfirm ? c.accentPurple : c.bgElevated,
                  borderColor: canConfirm ? c.accentPurple : c.borderDefault,
                  opacity: canConfirm ? 1 : 0.45,
                },
              ]}
            >
              <Text
                style={[
                  styles.btnText,
                  { color: canConfirm ? '#fff' : c.textMuted },
                ]}
              >
                {t('confirm')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    borderWidth: 1,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
  },
  emoji: {
    fontSize: 34,
    marginBottom: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: '900',
    marginBottom: 6,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 18,
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    marginBottom: 16,
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
  },
  input: {
    width: '100%',
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: 12,
    marginBottom: 14,
  },
  lockoutText: {
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 12,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  btn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  btnText: {
    fontSize: 14,
    fontWeight: '800',
  },
});
