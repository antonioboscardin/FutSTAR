// FutStar — ProgressBar v2
// Gradiente animado com react-native-reanimated + expo-linear-gradient

import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useAppContext } from '../store/progress';

interface ProgressBarProps {
  progress: number;     // 0-100
  color: string;
  gradientEnd?: string; // segunda cor do gradiente (opcional)
  height?: number;
  showLabel?: boolean;
  trackColor?: string;
  animated?: boolean;
}

export default function ProgressBar({
  progress,
  color,
  gradientEnd,
  height = 6,
  showLabel = false,
  trackColor,
  animated = true,
}: ProgressBarProps) {
  const { theme } = useAppContext();
  const clampedProgress = Math.max(0, Math.min(100, progress));
  const fillWidth = useSharedValue(0);
  const [trackWidth, setTrackWidth] = useState(0);

  const colorEnd = gradientEnd ?? color;
  const trackBg = trackColor ?? theme.colors.borderDefault;

  useEffect(() => {
    if (trackWidth === 0) return;
    const target = (clampedProgress / 100) * trackWidth;
    if (animated) {
      fillWidth.value = withSpring(target, {
        damping: 22,
        stiffness: 85,
        mass: 0.8,
      });
    } else {
      fillWidth.value = target;
    }
  }, [clampedProgress, trackWidth, animated]);

  const animatedFillStyle = useAnimatedStyle(() => ({
    width: fillWidth.value,
  }));

  return (
    <View style={styles.container}>
      <View
        onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
        style={[
          styles.track,
          { height, borderRadius: height / 2, backgroundColor: trackBg },
        ]}
      >
        <Animated.View
          style={[
            {
              position: 'absolute',
              left: 0,
              top: 0,
              height,
              borderRadius: height / 2,
              overflow: 'hidden',
            },
            animatedFillStyle,
          ]}
        >
          {trackWidth > 0 && (
            <LinearGradient
              colors={[color, colorEnd]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                width: trackWidth,
                height,
              }}
            />
          )}
        </Animated.View>
      </View>

      {showLabel && (
        <Text style={[styles.label, { color: theme.colors.textMuted }]}>
          {Math.round(clampedProgress)}%
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  track: {
    flex: 1,
    overflow: 'hidden',
  },
  label: {
    fontSize: 10,
    fontWeight: '700',
    minWidth: 28,
    textAlign: 'right',
  },
});
