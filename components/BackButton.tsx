// FutStar — Styled Back Chevron Button (#00ff88)
// Pure React Native geometric chevron (no extra native vector-icon dependency)

import React from 'react';
import {
  TouchableOpacity,
  View,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useRouter } from 'expo-router';
import { t } from '../i18n';

interface BackButtonProps {
  onPress?: () => void;
  color?: string;
  size?: number;
  style?: StyleProp<ViewStyle>;
}

export default function BackButton({
  onPress,
  color = '#00ff88',
  size = 28,
  style,
}: BackButtonProps) {
  const router = useRouter();
  const chevronBox = Math.round(size * 0.44);

  return (
    <TouchableOpacity
      onPress={onPress ?? (() => router.back())}
      activeOpacity={0.7}
      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      accessibilityRole="button"
      accessibilityLabel={t('pais_back')}
      style={[styles.button, style]}
    >
      <View
        style={{
          width: size,
          height: size,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View
          style={{
            width: chevronBox,
            height: chevronBox,
            borderLeftWidth: 2.5,
            borderBottomWidth: 2.5,
            borderColor: color,
            borderBottomLeftRadius: 2,
            transform: [{ translateX: 2 }, { rotate: '45deg' }],
          }}
        />
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    alignSelf: 'flex-start',
    paddingVertical: 4,
    paddingRight: 8,
  },
});
