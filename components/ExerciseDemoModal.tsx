// FutStar — Modal de Demonstração de Exercício dentro do App (expo-video)
// Tela cheia, controles nativos, sem autoplay, estado de carregamento e erro

import { useEffect, useState, useCallback } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useVideoPlayer, VideoView, type VideoPlayerStatus } from 'expo-video';
import { useAppContext } from '../store/progress';
import { withOpacity } from '../constants/theme';
import { t } from '../i18n';

interface ExerciseDemoModalProps {
  visible: boolean;
  uri: string | null;
  title?: string;
  onClose: () => void;
}

function DemoVideoPlayerContent({
  uri,
  title,
  onClose,
}: {
  uri: string;
  title?: string;
  onClose: () => void;
}) {
  const { theme } = useAppContext();
  const c = theme.colors;

  const player = useVideoPlayer(uri, (p) => {
    p.loop = false;
    // Sem autoplay: o usuário inicia pelos controles nativos
  });

  const [status, setStatus] = useState<VideoPlayerStatus>(player.status);

  useEffect(() => {
    setStatus(player.status);
    const sub = player.addListener('statusChange', (payload) => {
      setStatus(payload.status);
    });
    return () => {
      sub.remove();
      try {
        player.pause();
      } catch {}
    };
  }, [player]);

  const handleClose = useCallback(() => {
    try {
      player.pause();
    } catch {}
    onClose();
  }, [player, onClose]);

  const isLoading = status === 'idle' || status === 'loading';
  const hasError = status === 'error';

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: c.bgPrimary }]}>
      <View style={styles.topBar}>
        <Text
          style={[styles.title, { color: c.textPrimary }]}
          numberOfLines={1}
        >
          {title || ''}
        </Text>
        <TouchableOpacity
          onPress={handleClose}
          activeOpacity={0.75}
          accessibilityRole="button"
          accessibilityLabel={t('demo_close')}
          style={[
            styles.closeButton,
            {
              backgroundColor: withOpacity(c.bgCard, 0.9),
              borderColor: c.borderDefault,
            },
          ]}
        >
          <Text style={[styles.closeButtonText, { color: c.textPrimary }]}>✕</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.stage}>
        {!hasError && (
          <VideoView
            player={player}
            style={styles.video}
            nativeControls
            contentFit="contain"
          />
        )}

        {isLoading && (
          <View
            pointerEvents="none"
            style={[styles.overlayState, { backgroundColor: withOpacity(c.bgPrimary, 0.65) }]}
          >
            <ActivityIndicator size="large" color={c.accentGreen} />
          </View>
        )}

        {hasError && (
          <View
            style={[
              styles.errorBox,
              {
                backgroundColor: c.bgCard,
                borderColor: withOpacity(c.accentRed, 0.35),
              },
            ]}
          >
            <Text style={styles.errorEmoji}>⚠️</Text>
            <Text style={[styles.errorText, { color: c.textSecondary }]}>
              {t('demo_error')}
            </Text>
            <TouchableOpacity
              onPress={handleClose}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={t('demo_close')}
              style={[styles.errorCloseBtn, { backgroundColor: c.accentGreen }]}
            >
              <Text style={[styles.errorCloseBtnText, { color: c.textInverse }]}>
                {t('demo_close')}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

export default function ExerciseDemoModal({
  visible,
  uri,
  title,
  onClose,
}: ExerciseDemoModalProps) {
  const safeUri = visible && uri && uri.startsWith('https://') ? uri : null;

  return (
    <Modal
      visible={Boolean(safeUri)}
      transparent={false}
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      {safeUri ? (
        <DemoVideoPlayerContent uri={safeUri} title={title} onClose={onClose} />
      ) : null}
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  title: {
    flex: 1,
    fontSize: 16,
    fontWeight: '800',
  },
  closeButton: {
    minWidth: 48,
    minHeight: 48,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonText: {
    fontSize: 22,
    fontWeight: '700',
  },
  stage: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 12,
  },
  video: {
    width: '100%',
    height: '100%',
  },
  overlayState: {
    ...(StyleSheet.absoluteFill as object),
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorBox: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    gap: 12,
    maxWidth: 340,
  },
  errorEmoji: {
    fontSize: 32,
  },
  errorText: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  errorCloseBtn: {
    minHeight: 48,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  errorCloseBtnText: {
    fontSize: 14,
    fontWeight: '800',
  },
});
