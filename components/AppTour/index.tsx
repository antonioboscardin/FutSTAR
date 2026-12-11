// FutStar — AppTour Orchestrator
// Renders dimmed spotlight overlay + animated step tooltip above everything

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  BackHandler,
  Dimensions,
  Easing,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTour, type MeasurableNode, type TargetRect } from '../../context/TourContext';
import TourOverlay from './TourOverlay';
import TourStep from './TourStep';

const TAB_BAR_COUNT = 6;
const TAB_BAR_HEIGHT = 78;

export default function AppTour() {
  const {
    isVisible,
    currentStep,
    currentStepIndex,
    totalSteps,
    nextStep,
    skipTour,
    completeTour,
    measureTarget,
  } = useTour();

  const insets = useSafeAreaInsets();
  const router = useRouter();
  const overlayContainerRef = useRef<React.ComponentRef<typeof View>>(null);

  const [containerSize, setContainerSize] = useState(() => {
    const win = Dimensions.get('window');
    return { width: win.width, height: win.height };
  });
  const [spotlightRect, setSpotlightRect] = useState<TargetRect | null>(null);
  const [renderedVisible, setRenderedVisible] = useState(false);

  const overlayOpacity = useRef(new Animated.Value(0)).current;
  const cardAnim = useRef(new Animated.Value(0)).current;
  const isTransitioning = useRef(false);

  const computeFallbackRect = useCallback(
    (tabIndex: number | null): TargetRect | null => {
      if (tabIndex === null) return null;
      const tabW = containerSize.width / TAB_BAR_COUNT;
      const centerX = tabW * (tabIndex + 0.5);
      const centerY =
        containerSize.height - insets.bottom - TAB_BAR_HEIGHT / 2;
      const w = 54;
      const h = 54;
      return {
        x: centerX - w / 2,
        y: centerY - h / 2,
        width: w,
        height: h,
      };
    },
    [containerSize.width, containerSize.height, insets.bottom],
  );

  // Fade in/out overall overlay visibility
  useEffect(() => {
    if (isVisible) {
      setRenderedVisible(true);
      overlayOpacity.setValue(0);
      Animated.timing(overlayOpacity, {
        toValue: 1,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    } else if (renderedVisible) {
      Animated.parallel([
        Animated.timing(overlayOpacity, {
          toValue: 0,
          duration: 200,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(cardAnim, {
          toValue: 0,
          duration: 180,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setRenderedVisible(false);
        setSpotlightRect(null);
      });
    }
  }, [isVisible, renderedVisible, overlayOpacity, cardAnim]);

  // Sync active tab screen with current tour step
  useEffect(() => {
    if (!isVisible || !currentStep.route) return;
    try {
      router.navigate(currentStep.route as any);
    } catch {}
  }, [isVisible, currentStep.route, router]);

  // Measure target & animate card entrance per step
  useEffect(() => {
    if (!isVisible || !renderedVisible) return;
    let cancelled = false;

    const run = async () => {
      let measured: TargetRect | null = null;
      if (currentStep.target) {
        measured = await measureTarget(
          currentStep.target,
          overlayContainerRef as React.RefObject<MeasurableNode | null>,
        );
        if (!measured) {
          measured = computeFallbackRect(currentStep.tabIndex);
        }
      }
      if (cancelled) return;
      setSpotlightRect(measured);

      cardAnim.setValue(0);
      Animated.timing(cardAnim, {
        toValue: 1,
        duration: 280,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    };

    // Slight delay allows layout measurement on initial mount or tab change
    const t = setTimeout(run, 60);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [
    isVisible,
    renderedVisible,
    currentStep,
    measureTarget,
    computeFallbackRect,
    cardAnim,
    containerSize.width,
    containerSize.height,
  ]);

  const handleAnimatedDismiss = useCallback(
    (action: () => Promise<void>) => {
      if (isTransitioning.current) return;
      isTransitioning.current = true;
      Animated.parallel([
        Animated.timing(cardAnim, {
          toValue: 0,
          duration: 180,
          useNativeDriver: true,
        }),
        Animated.timing(overlayOpacity, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start(() => {
        isTransitioning.current = false;
        action()
          .then(() => {
            try {
              router.navigate('/(tabs)/treinos' as any);
            } catch {}
          })
          .catch(() => {});
      });
    },
    [cardAnim, overlayOpacity, router],
  );

  // Android hardware back closes/skips tour cleanly
  useEffect(() => {
    if (!renderedVisible) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      handleAnimatedDismiss(skipTour);
      return true;
    });
    return () => sub.remove();
  }, [renderedVisible, handleAnimatedDismiss, skipTour]);

  const handleNext = useCallback(() => {
    if (isTransitioning.current) return;
    isTransitioning.current = true;
    Animated.timing(cardAnim, {
      toValue: 0,
      duration: 140,
      useNativeDriver: true,
    }).start(() => {
      isTransitioning.current = false;
      nextStep().catch(() => {});
    });
  }, [cardAnim, nextStep]);

  const handleSkip = useCallback(() => {
    handleAnimatedDismiss(skipTour);
  }, [handleAnimatedDismiss, skipTour]);

  const handleComplete = useCallback(() => {
    handleAnimatedDismiss(completeTour);
  }, [handleAnimatedDismiss, completeTour]);

  if (!renderedVisible) return null;

  const spotlightCenter = spotlightRect
    ? {
        x: spotlightRect.x + spotlightRect.width / 2,
        y: spotlightRect.y + spotlightRect.height / 2,
      }
    : null;

  return (
    <View
      ref={overlayContainerRef}
      collapsable={false}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        if (width > 0 && height > 0) {
          setContainerSize({ width, height });
        }
      }}
      style={styles.root}
    >
      <TourOverlay
        spotlightRect={spotlightRect}
        overlayOpacity={overlayOpacity}
      />
      <TourStep
        step={currentStep}
        stepIndex={currentStepIndex}
        totalSteps={totalSteps}
        spotlightCenter={spotlightCenter}
        containerSize={containerSize}
        cardAnim={cardAnim}
        onNext={handleNext}
        onSkip={handleSkip}
        onComplete={handleComplete}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 9999,
    elevation: 9999,
  },
});
