// FutStar — Pure React Native Dimmed Overlay with Circular Animated Spotlight

import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  PixelRatio,
  StyleSheet,
  useColorScheme,
  View,
} from 'react-native';
import type { TargetRect } from '../../context/TourContext';

export const SPOTLIGHT_SIZE = 66;
const CORNER_MASK_BORDER = 28;
const NEON_GREEN = '#00ff88';

interface TourOverlayProps {
  spotlightRect: TargetRect | null;
  overlayOpacity: Animated.Value;
}

export default function TourOverlay({
  spotlightRect,
  overlayOpacity,
}: TourOverlayProps) {
  const colorScheme = useColorScheme();
  const overlayColor =
    colorScheme === 'light' ? 'rgba(0,0,0,0.72)' : 'rgba(0,0,0,0.75)';

  const animLeft = useRef(new Animated.Value(0)).current;
  const animTop = useRef(new Animated.Value(0)).current;
  const ringPulse = useRef(new Animated.Value(0)).current;
  const hasInitializedPos = useRef(false);

  const boxLeft = spotlightRect
    ? Math.max(
        0,
        PixelRatio.roundToNearestPixel(
          spotlightRect.x + spotlightRect.width / 2 - SPOTLIGHT_SIZE / 2,
        ),
      )
    : 0;
  const boxTop = spotlightRect
    ? Math.max(
        0,
        PixelRatio.roundToNearestPixel(
          spotlightRect.y + spotlightRect.height / 2 - SPOTLIGHT_SIZE / 2,
        ),
      )
    : 0;

  useEffect(() => {
    if (!spotlightRect) {
      hasInitializedPos.current = false;
      return;
    }

    if (!hasInitializedPos.current) {
      animLeft.setValue(boxLeft);
      animTop.setValue(boxTop);
      hasInitializedPos.current = true;
      return;
    }

    Animated.parallel([
      Animated.timing(animLeft, {
        toValue: boxLeft,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
      Animated.timing(animTop, {
        toValue: boxTop,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
    ]).start();
  }, [boxLeft, boxTop, spotlightRect, animLeft, animTop]);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(ringPulse, {
          toValue: 1,
          duration: 900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(ringPulse, {
          toValue: 0,
          duration: 900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [ringPulse]);

  const ringScale = ringPulse.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.07],
  });
  const ringOpacity = ringPulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.95, 0.45],
  });

  if (!spotlightRect) {
    return (
      <Animated.View
        pointerEvents="auto"
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: overlayColor, opacity: overlayOpacity },
        ]}
      />
    );
  }

  const maskTotalSize = SPOTLIGHT_SIZE + CORNER_MASK_BORDER * 2;

  return (
    <Animated.View
      pointerEvents="auto"
      style={[styles.container, { opacity: overlayOpacity }]}
    >
      {/* Top backdrop */}
      <Animated.View
        style={{
          width: '100%',
          height: animTop,
          backgroundColor: overlayColor,
        }}
      />

      {/* Middle row containing left backdrop, circular spotlight hole, right backdrop */}
      <View style={styles.middleRow}>
        <Animated.View
          style={{
            width: animLeft,
            height: '100%',
            backgroundColor: overlayColor,
          }}
        />

        <View style={styles.spotlightCell}>
          {/* Circular corner mask inside the square cell */}
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: -CORNER_MASK_BORDER,
              top: -CORNER_MASK_BORDER,
              width: maskTotalSize,
              height: maskTotalSize,
              borderRadius: maskTotalSize / 2,
              borderWidth: CORNER_MASK_BORDER,
              borderColor: overlayColor,
            }}
          />

          {/* Pulsing neon highlight ring */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.neonRing,
              {
                opacity: ringOpacity,
                transform: [{ scale: ringScale }],
              },
            ]}
          />
        </View>

        <View
          style={{
            flex: 1,
            height: '100%',
            backgroundColor: overlayColor,
          }}
        />
      </View>

      {/* Bottom backdrop */}
      <View style={{ flex: 1, backgroundColor: overlayColor }} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'column',
  },
  middleRow: {
    width: '100%',
    height: SPOTLIGHT_SIZE,
    flexDirection: 'row',
  },
  spotlightCell: {
    width: SPOTLIGHT_SIZE,
    height: SPOTLIGHT_SIZE,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  neonRing: {
    width: SPOTLIGHT_SIZE - 2,
    height: SPOTLIGHT_SIZE - 2,
    borderRadius: (SPOTLIGHT_SIZE - 2) / 2,
    borderWidth: 2,
    borderColor: NEON_GREEN,
  },
});
