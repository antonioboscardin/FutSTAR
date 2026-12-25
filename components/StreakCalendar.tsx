// FutStar — StreakCalendar
// Grid de 28 dias (4 semanas) com indicação de treinos concluídos

import { View, Text, StyleSheet } from 'react-native';
import { withOpacity } from '../constants/theme';
import { t } from '../i18n';

interface Props {
  workoutHistory: { date: string }[];
  accentColor: string;
  bgElevated: string;
  borderDefault: string;
  textMuted: string;
}

function toLocalDateStr(dateStr: string): string {
  try {
    const d = new Date(dateStr);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  } catch {
    return '';
  }
}

export default function StreakCalendar({
  workoutHistory, accentColor, bgElevated, borderDefault, textMuted,
}: Props) {
  const trainedDates = new Set(workoutHistory.map(h => toLocalDateStr(h.date)));

  const today = new Date();
  const days = Array.from({ length: 28 }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (27 - i));
    return { trained: trainedDates.has(toLocalDateStr(d.toISOString())) };
  });

  return (
    <View>
      {[0, 1, 2, 3].map(row => (
        <View key={row} style={styles.row}>
          {days.slice(row * 7, row * 7 + 7).map((day, col) => (
            <View
              key={col}
              style={[
                styles.dot,
                {
                  backgroundColor: day.trained
                    ? withOpacity(accentColor, 0.85)
                    : bgElevated,
                  borderColor: day.trained
                    ? withOpacity(accentColor, 0.5)
                    : borderDefault,
                },
              ]}
            />
          ))}
        </View>
      ))}
      <View style={styles.legend}>
        <View style={[styles.legendDot, { backgroundColor: withOpacity(accentColor, 0.85) }]} />
        <Text style={[styles.legendText, { color: textMuted }]}>{t('streak_cal_trained')}</Text>
        <View style={[styles.legendDot, { backgroundColor: bgElevated, borderColor: borderDefault, borderWidth: 1 }]} />
        <Text style={[styles.legendText, { color: textMuted }]}>{t('streak_cal_rest')}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  dot: { width: 28, height: 28, borderRadius: 6, borderWidth: 1 },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
  legendDot: { width: 10, height: 10, borderRadius: 3 },
  legendText: { fontSize: 9, fontWeight: '600', marginRight: 8 },
});

