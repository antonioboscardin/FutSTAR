// FutStar — Dados de Sono
// Protocolo de sono para jovens atletas

export interface SleepPhase {
  labelKey: string;
  color: string;
  phoneOff: string;
  sleepTime: string;
  descriptionKey: string;
}

export interface SleepRoutineStep {
  time: string;
  actionKey: string;
  icon: string;
}

export const SLEEP_PHASES: SleepPhase[] = [
  {
    labelKey: 'phase_0_label',
    color: '#4ade80',
    phoneOff: '22h30',
    sleepTime: '23h00',
    descriptionKey: 'sleep_phase_0_desc',
  },
  {
    labelKey: 'phase_1_label',
    color: '#60a5fa',
    phoneOff: '22h00',
    sleepTime: '22h30',
    descriptionKey: 'sleep_phase_1_desc',
  },
  {
    labelKey: 'phase_2_label',
    color: '#fb923c',
    phoneOff: '21h30',
    sleepTime: '22h00',
    descriptionKey: 'sleep_phase_2_desc',
  },
  {
    labelKey: 'phase_3_label',
    color: '#f43f5e',
    phoneOff: '21h00',
    sleepTime: '21h30',
    descriptionKey: 'sleep_phase_3_desc',
  },
];

export const SLEEP_ROUTINE: SleepRoutineStep[] = [
  { time: '21h00', actionKey: 'sleep_routine_1', icon: '📵' },
  { time: '21h00-21h30', actionKey: 'sleep_routine_2', icon: '🚿' },
  { time: '21h30', actionKey: 'sleep_routine_3', icon: '📖' },
  { time: '22h00', actionKey: 'sleep_routine_4', icon: '🌙' },
  { time: '7h00', actionKey: 'sleep_routine_5', icon: '☀️' },
];

export const SLEEP_FACT_KEYS: string[] = [
  'sleep_fact_1',
  'sleep_fact_2',
  'sleep_fact_3',
  'sleep_fact_4',
];
