// FutStar — Individual Guided Tour Tooltip / Final Hero Card

import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  Text,
  TouchableOpacity,
  useColorScheme,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { TourStepData } from './tourSteps';
import { SPOTLIGHT_SIZE } from './TourOverlay';
import { t } from '../../i18n';

const NEON_GREEN = '#00ff88';

interface TourStepProps {
  step: TourStepData;
  stepIndex: number;
  totalSteps: number;
  spotlightCenter: { x: number; y: number } | null;
  containerSize: { width: number; height: number };
  cardAnim: Animated.Value;
  onNext: () => void;
  onSkip: () => void;
  onComplete: () => void;
}

export default function TourStep({
  step,
  stepIndex,
  totalSteps,
  spotlightCenter,
  containerSize,
  cardAnim,
  onNext,
  onSkip,
  onComplete,
}: TourStepProps) {
  const colorScheme = useColorScheme();
  const isLight = colorScheme === 'light';
  const isFinal = step.target === null;

  const progressAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: (stepIndex + 1) / totalSteps,
      duration: 280,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [stepIndex, totalSteps, progressAnim]);

  useEffect(() => {
    if (!isFinal) {
      pulseAnim.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 850,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 850,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [isFinal, pulseAnim]);

  const cardOpacity = cardAnim;
  const cardTranslateY = cardAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [20, 0],
  });

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  const iconScale = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.15],
  });
  const ctaScale = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.04],
  });

  const horizontalMargin = 16;
  const cardWidth = Math.max(260, containerSize.width - horizontalMargin * 2);

  // Align pointer arrow directly above the highlighted tab icon
  const arrowSize = 14;
  const rawArrowLeft = spotlightCenter
    ? spotlightCenter.x - horizontalMargin - arrowSize / 2
    : cardWidth / 2 - arrowSize / 2;
  const clampedArrowLeft = Math.max(
    18,
    Math.min(cardWidth - 18 - arrowSize, rawArrowLeft),
  );

  // Bottom position places the card cleanly above the spotlight circle
  const cardBottomOffset = spotlightCenter
    ? Math.max(
        96,
        containerSize.height - (spotlightCenter.y - SPOTLIGHT_SIZE / 2) + 18,
      )
    : undefined;

  if (isFinal) {
    return (
      <View pointerEvents="box-none" style={styles.finalCenterWrap}>
        <Animated.View
          style={[
            styles.finalCardWrapper,
            {
              opacity: cardOpacity,
              transform: [{ translateY: cardTranslateY }],
            },
          ]}
        >
          <LinearGradient
            colors={['#1a1a2e', '#16213e']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[
              styles.card,
              styles.finalCard,
              { shadowColor: isLight ? '#000000' : NEON_GREEN },
            ]}
          >
            <View style={styles.finalBadgeRow}>
              <View style={styles.stepPill}>
                <Text style={styles.stepPillText}>
                  {stepIndex + 1}/{totalSteps}
                </Text>
              </View>
            </View>

            <Animated.View
              style={[
                styles.heroIconHalo,
                { transform: [{ scale: iconScale }] },
              ]}
            >
              <Text style={styles.heroIcon}>{step.icon}</Text>
            </Animated.View>

            <Text style={[styles.title, styles.finalTitle]}>{t(step.titleKey)}</Text>
            <Text style={[styles.description, styles.finalDescription]}>
              {t(step.descriptionKey)}
            </Text>

            <View style={styles.progressTrack}>
              <Animated.View
                style={[styles.progressFill, { width: progressWidth }]}
              />
            </View>

            <Animated.View
              style={{ width: '100%', transform: [{ scale: ctaScale }] }}
            >
              <TouchableOpacity
                onPress={onComplete}
                activeOpacity={0.85}
                style={styles.finalCtaBtn}
              >
                <Text style={styles.finalCtaText}>
                  {t(step.ctaLabelKey ?? 'tour_cta_play')}
                </Text>
              </TouchableOpacity>
            </Animated.View>
          </LinearGradient>
        </Animated.View>
      </View>
    );
  }

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.tooltipWrapper,
        {
          left: horizontalMargin,
          right: horizontalMargin,
          bottom: cardBottomOffset,
          opacity: cardOpacity,
          transform: [{ translateY: cardTranslateY }],
        },
      ]}
    >
      <LinearGradient
        colors={['#1a1a2e', '#16213e']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.card,
          { shadowColor: isLight ? '#000000' : NEON_GREEN },
        ]}
      >
        {/* Header: large icon + step indicator */}
        <View style={styles.headerRow}>
          <View style={styles.iconBadge}>
            <Text style={styles.stepIcon}>{step.icon}</Text>
          </View>
          <View style={styles.stepPill}>
            <Text style={styles.stepPillText}>
              {stepIndex + 1}/{totalSteps}
            </Text>
          </View>
        </View>

        <Text style={styles.title}>{t(step.titleKey)}</Text>
        <Text style={styles.description} numberOfLines={3}>
          {t(step.descriptionKey)}
        </Text>

        {/* Bottom progress bar */}
        <View style={styles.progressTrack}>
          <Animated.View
            style={[styles.progressFill, { width: progressWidth }]}
          />
        </View>

        {/* Footer actions */}
        <View style={styles.actionsRow}>
          <TouchableOpacity
            onPress={onSkip}
            activeOpacity={0.7}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Text style={styles.skipText}>{t('onboarding_skip')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={onNext}
            activeOpacity={0.85}
            style={styles.nextBtn}
          >
            <Text style={styles.nextBtnText}>{t('onboarding_next')}</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {/* Downward arrow pointing at the spotlighted tab icon */}
      {spotlightCenter && (
        <View
          pointerEvents="none"
          style={[
            styles.arrowDown,
            {
              left: clampedArrowLeft,
              width: arrowSize,
              height: arrowSize,
            },
          ]}
        />
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  tooltipWrapper: {
    position: 'absolute',
    zIndex: 10,
  },
  finalCenterWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    zIndex: 10,
  },
  finalCardWrapper: {
    width: '100%',
    maxWidth: 380,
  },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: NEON_GREEN,
    padding: 18,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 16,
    elevation: 12,
  },
  finalCard: {
    alignItems: 'center',
    paddingVertical: 26,
    paddingHorizontal: 22,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  iconBadge: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(0, 255, 136, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(0, 255, 136, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepIcon: {
    fontSize: 26,
  },
  stepPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: 'rgba(0, 255, 136, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(0, 255, 136, 0.4)',
  },
  stepPillText: {
    color: NEON_GREEN,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 6,
  },
  description: {
    color: '#CBD5E1',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 16,
  },
  progressTrack: {
    width: '100%',
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    overflow: 'hidden',
    marginBottom: 16,
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
    backgroundColor: NEON_GREEN,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  skipText: {
    color: '#94A3B8',
    fontSize: 14,
    fontWeight: '600',
  },
  nextBtn: {
    backgroundColor: NEON_GREEN,
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 12,
  },
  nextBtnText: {
    color: '#05100a',
    fontSize: 14,
    fontWeight: '800',
  },
  arrowDown: {
    position: 'absolute',
    bottom: -7,
    backgroundColor: '#16213e',
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderColor: NEON_GREEN,
    transform: [{ rotate: '45deg' }],
  },
  finalBadgeRow: {
    alignSelf: 'flex-end',
    marginBottom: 6,
  },
  heroIconHalo: {
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: 'rgba(0, 255, 136, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(0, 255, 136, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  heroIcon: {
    fontSize: 48,
  },
  finalTitle: {
    fontSize: 22,
    textAlign: 'center',
    marginBottom: 8,
  },
  finalDescription: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 21,
    marginBottom: 20,
  },
  finalCtaBtn: {
    width: '100%',
    backgroundColor: NEON_GREEN,
    paddingVertical: 15,
    borderRadius: 14,
    alignItems: 'center',
  },
  finalCtaText: {
    color: '#05100a',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
});
