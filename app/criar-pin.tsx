// FutStar — Criação opcional do PIN parental logo após o cadastro

import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAppContext } from '../store/progress';
import { getParentSettings } from '../services/parentSettings';
import { t } from '../i18n';
import PinSetupView from '../components/PinSetupView';

export default function CriarPinScreen() {
  const router = useRouter();
  const { profile, theme } = useAppContext();
  const c = theme.colors;
  const isParent = profile?.userType === 'parent';
  const [checkingPin, setCheckingPin] = useState(true);

  const continueNext = useCallback(() => {
    router.replace((isParent ? '/(tabs)/treinos' : '/quiz-posicao') as any);
  }, [isParent, router]);

  useEffect(() => {
    let active = true;
    getParentSettings()
      .then((settings) => {
        if (!active) return;
        if (settings.pin) {
          continueNext();
        } else {
          setCheckingPin(false);
        }
      })
      .catch(() => {
        if (active) setCheckingPin(false);
      });
    return () => {
      active = false;
    };
  }, [continueNext]);

  if (checkingPin) {
    return (
      <SafeAreaView
        style={[
          styles.safe,
          styles.loading,
          { backgroundColor: c.bgPrimary },
        ]}
      >
        <ActivityIndicator size="large" color={c.accentGreen} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: c.bgPrimary }]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <PinSetupView
          title={t('criar_pin_title')}
          subtitle={t('criar_pin_subtitle')}
          completeLabel={t('pais_recovery_continue')}
          skipLabel={t('criar_pin_skip')}
          onSkip={continueNext}
          onComplete={continueNext}
          colors={c}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  loading: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  scroll: {
    flexGrow: 1,
    padding: 20,
    justifyContent: 'center',
  },
});
