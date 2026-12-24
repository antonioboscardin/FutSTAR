// FutStar — Plano de Treino Físico adaptado por faixa etária e foco (funções puras)
// Sem React, sem AsyncStorage e sem Firebase.

export type PhysicalCategoryId = 'forca' | 'resistencia' | 'velocidade' | 'agilidade';

export type PhysicalAgeBand = '6-9' | '10-12' | '13-16';

export type PhysicalRepsUnit =
  | 'count'
  | 'per_leg'
  | 's'
  | 'm'
  | 'min'
  | 'pass';

export interface PhysicalExerciseSpec {
  nameKey: string;
  sets: number;
  repsValue: number;
  repsUnit: PhysicalRepsUnit;
  restSeconds: number | null; // null = sem descanso (ex: corrida contínua)
  restKey?: string;
}

export interface AdaptedPhysicalExercise {
  nameKey: string;
  sets: number;
  repsValue: number;
  repsUnit: PhysicalRepsUnit;
  restSeconds: number | null;
  restKey?: string;
}

export interface WeeklyPhysicalSession {
  /** 0 = segunda, 1 = terça, 2 = quarta, 3 = quinta, 4 = sexta, 5 = sábado, 6 = domingo */
  dayIndex: number;
  dayKey: string;
  categoryId: PhysicalCategoryId;
}

export const PHYSICAL_CATEGORY_IDS: readonly PhysicalCategoryId[] = [
  'forca',
  'resistencia',
  'velocidade',
  'agilidade',
] as const;

export interface PhysicalCategorySpec {
  id: PhysicalCategoryId;
  emoji: string;
  labelKey: string;
  descKey: string;
  exercises: readonly PhysicalExerciseSpec[];
}

export const PHYSICAL_CATEGORY_SPECS: readonly PhysicalCategorySpec[] = [
  {
    id: 'forca',
    emoji: '💪',
    labelKey: 'physical_cat_forca',
    descKey: 'physical_cat_forca_desc',
    exercises: [
      { nameKey: 'physical_ex_agachamento',     sets: 3, repsValue: 12, repsUnit: 'count',   restSeconds: 60 },
      { nameKey: 'physical_ex_afundo_dinamico', sets: 3, repsValue: 10, repsUnit: 'per_leg', restSeconds: 45 },
      { nameKey: 'physical_ex_flexao_braco',    sets: 3, repsValue: 15, repsUnit: 'count',   restSeconds: 45 },
      { nameKey: 'physical_ex_prancha_lateral', sets: 3, repsValue: 30, repsUnit: 's',       restSeconds: 30 },
    ],
  },
  {
    id: 'resistencia',
    emoji: '🏃',
    labelKey: 'physical_cat_resistencia',
    descKey: 'physical_cat_resistencia_desc',
    exercises: [
      { nameKey: 'physical_ex_corrida_continua',  sets: 1, repsValue: 20, repsUnit: 'min',   restSeconds: null },
      { nameKey: 'physical_ex_trote_intervalado', sets: 5, repsValue: 3,  repsUnit: 'min',   restSeconds: 60, restKey: 'physical_rest_1_min' },
      { nameKey: 'physical_ex_pular_corda',       sets: 4, repsValue: 2,  repsUnit: 'min',   restSeconds: 30 },
      { nameKey: 'physical_ex_burpee',            sets: 3, repsValue: 10, repsUnit: 'count', restSeconds: 60 },
    ],
  },
  {
    id: 'velocidade',
    emoji: '⚡',
    labelKey: 'physical_cat_velocidade',
    descKey: 'physical_cat_velocidade_desc',
    exercises: [
      { nameKey: 'physical_ex_sprint_20m',       sets: 6, repsValue: 20, repsUnit: 'm',    restSeconds: 90 },
      { nameKey: 'physical_ex_saida_explosiva',  sets: 5, repsValue: 10, repsUnit: 'm',    restSeconds: 60 },
      { nameKey: 'physical_ex_escada_agilidade', sets: 4, repsValue: 1,  repsUnit: 'pass', restSeconds: 45 },
      { nameKey: 'physical_ex_corrida_skipping', sets: 3, repsValue: 30, repsUnit: 'm',    restSeconds: 45 },
    ],
  },
  {
    id: 'agilidade',
    emoji: '🤸',
    labelKey: 'physical_cat_agilidade',
    descKey: 'physical_cat_agilidade_desc',
    exercises: [
      { nameKey: 'physical_ex_cone_slalom',     sets: 4, repsValue: 1,  repsUnit: 'pass',    restSeconds: 45 },
      { nameKey: 'physical_ex_t_test',          sets: 4, repsValue: 1,  repsUnit: 'pass',    restSeconds: 60 },
      { nameKey: 'physical_ex_lateral_shuffle', sets: 3, repsValue: 10, repsUnit: 'm',       restSeconds: 30 },
      { nameKey: 'physical_ex_salto_unipodal',  sets: 3, repsValue: 8,  repsUnit: 'per_leg', restSeconds: 30 },
    ],
  },
];

const MAX_SETS_BY_BAND: Record<PhysicalAgeBand, number> = {
  '6-9': 2,
  '10-12': 3,
  '13-16': Number.POSITIVE_INFINITY,
};

const VOLUME_FACTOR_BY_BAND: Record<PhysicalAgeBand, number> = {
  '6-9': 2 / 3,
  '10-12': 0.8,
  '13-16': 1,
};

const STEADY_RUN_MINUTES_BY_BAND: Record<PhysicalAgeBand, number> = {
  '6-9': 8,
  '10-12': 12,
  '13-16': 20,
};

const COMPLEMENTARY_CATEGORY: Record<PhysicalCategoryId, PhysicalCategoryId> = {
  forca: 'agilidade',
  resistencia: 'forca',
  velocidade: 'agilidade',
  agilidade: 'velocidade',
};

export function isPhysicalCategoryId(value: unknown): value is PhysicalCategoryId {
  return (
    value === 'forca' ||
    value === 'resistencia' ||
    value === 'velocidade' ||
    value === 'agilidade'
  );
}

/**
 * Resolve a faixa etária do treino físico a partir da idade (ou faixa etária do perfil).
 * Idade desconhecida ou inválida sempre cai na faixa mais leve: '6-9'.
 */
export function resolvePhysicalAgeBand(
  age?: number | null,
  faixaEtaria?: string | null,
): PhysicalAgeBand {
  if (typeof age === 'number' && Number.isFinite(age) && age > 0) {
    if (age <= 9) return '6-9';
    if (age <= 12) return '10-12';
    return '13-16';
  }

  if (typeof faixaEtaria === 'string') {
    if (faixaEtaria === 'Sub-8' || faixaEtaria === 'Sub-10') return '6-9';
    if (faixaEtaria === 'Sub-12') return '10-12';
    if (faixaEtaria === 'Sub-14' || faixaEtaria === 'Sub-16') return '13-16';
  }

  return '6-9';
}

/**
 * Adapta séries, repetições/distâncias e duração de um exercício para a faixa etária.
 * - Séries nunca aumentam acima do valor atual.
 * - Descanso nunca diminui.
 * - Corrida contínua usa 8 min (6–9), 12 min (10–12) ou 20 min (13–16).
 */
export function adaptPhysicalExercise(
  spec: PhysicalExerciseSpec,
  band: PhysicalAgeBand,
): AdaptedPhysicalExercise {
  const maxSets = MAX_SETS_BY_BAND[band];
  const adaptedSets = Math.min(spec.sets, maxSets);

  let adaptedReps = spec.repsValue;
  if (spec.nameKey === 'physical_ex_corrida_continua') {
    adaptedReps = STEADY_RUN_MINUTES_BY_BAND[band];
  } else if (spec.repsUnit !== 'pass' && band !== '13-16') {
    const factor = VOLUME_FACTOR_BY_BAND[band];
    adaptedReps = Math.max(1, Math.round(spec.repsValue * factor));
  }

  return {
    nameKey: spec.nameKey,
    sets: adaptedSets,
    repsValue: adaptedReps,
    repsUnit: spec.repsUnit,
    restSeconds: spec.restSeconds,
    restKey: spec.restKey,
  };
}

/**
 * Formata repetições/distâncias/duração do exercício adaptado usando chaves i18n existentes.
 */
export function formatPhysicalReps(
  ex: Pick<AdaptedPhysicalExercise, 'repsValue' | 'repsUnit'>,
  translate: (key: string, params?: Record<string, string | number>) => string,
): string {
  switch (ex.repsUnit) {
    case 'per_leg':
      return translate('physical_reps_per_leg', { count: ex.repsValue });
    case 'min':
      return `${ex.repsValue} min`;
    case 'm':
      return `${ex.repsValue}m`;
    case 's':
      return `${ex.repsValue}s`;
    case 'pass':
      return translate('physical_reps_1_passagem');
    case 'count':
    default:
      return String(ex.repsValue);
  }
}

/**
 * Sugere 3 treinos físicos na semana: 2 do foco escolhido + 1 complementar diferente,
 * sempre em dias não consecutivos (segunda, quarta e sexta).
 */
export function getWeeklyPhysicalSuggestion(
  focus: PhysicalCategoryId,
): WeeklyPhysicalSession[] {
  const safeFocus: PhysicalCategoryId = isPhysicalCategoryId(focus) ? focus : 'forca';
  const secondary = COMPLEMENTARY_CATEGORY[safeFocus];

  return [
    { dayIndex: 0, dayKey: 'physical_day_mon', categoryId: safeFocus },
    { dayIndex: 2, dayKey: 'physical_day_wed', categoryId: secondary },
    { dayIndex: 4, dayKey: 'physical_day_fri', categoryId: safeFocus },
  ];
}
