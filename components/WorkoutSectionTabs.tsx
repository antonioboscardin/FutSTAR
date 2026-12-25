// FutStar — Seletor de seções da aba Treinos (Bola, Físico, Pro)

import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { withOpacity, type ThemeColors } from '../constants/theme';
import { t } from '../i18n';
import { PRO_VIDEOS_ENABLED } from './ProWorkouts';

export type WorkoutSection = 'ball' | 'physical' | 'pro';

interface WorkoutSectionTabsProps {
  value: WorkoutSection;
  onChange: (section: WorkoutSection) => void;
  colors: ThemeColors;
}

const SECTIONS: { id: WorkoutSection; emoji: string; labelKey: string }[] = [
  { id: 'ball', emoji: '⚽', labelKey: 'treinos_tab_ball' },
  { id: 'physical', emoji: '🏋️', labelKey: 'treinos_tab_physical' },
  { id: 'pro', emoji: '🎬', labelKey: 'treinos_tab_pro' },
];

const VISIBLE_SECTIONS = SECTIONS.filter(
  (sec) => PRO_VIDEOS_ENABLED || sec.id !== 'pro',
);

export default function WorkoutSectionTabs({
  value,
  onChange,
  colors: c,
}: WorkoutSectionTabsProps) {
  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.container,
        {
          backgroundColor: c.bgCard,
          borderColor: c.borderDefault,
        },
      ]}
    >
      {VISIBLE_SECTIONS.map((sec) => {
        const selected = value === sec.id;
        const label = t(sec.labelKey);
        return (
          <TouchableOpacity
            key={sec.id}
            onPress={() => onChange(sec.id)}
            activeOpacity={0.8}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={label}
            style={[
              styles.tab,
              selected && {
                backgroundColor: withOpacity(c.accentGreen, 0.16),
                borderColor: withOpacity(c.accentGreen, 0.45),
              },
            ]}
          >
            <Text style={styles.emoji}>{sec.emoji}</Text>
            <Text
              numberOfLines={1}
              style={[
                styles.label,
                { color: selected ? c.accentGreen : c.textSecondary },
              ]}
            >
              {label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 14,
    padding: 4,
    gap: 6,
    marginBottom: 14,
  },
  tab: {
    flex: 1,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'transparent',
    paddingHorizontal: 8,
  },
  emoji: {
    fontSize: 15,
  },
  label: {
    fontSize: 13,
    fontWeight: '800',
  },
});
