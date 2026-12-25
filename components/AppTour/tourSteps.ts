// FutStar — Guided Tour Step Definitions

export type TourTargetKey = 'treinos' | 'progresso' | 'ranking' | 'perfil';

export interface TourStepData {
  id: string;
  target: TourTargetKey | null;
  tabIndex: number | null;
  route: string | null;
  icon: string;
  titleKey: string;
  descriptionKey: string;
  ctaLabelKey?: string;
}

export const TOUR_STORAGE_KEY = 'hasSeenTour';

export const TOUR_STEPS: TourStepData[] = [
  {
    id: 'treinos',
    target: 'treinos',
    tabIndex: 0,
    route: '/(tabs)/treinos',
    icon: '⚽',
    titleKey: 'tour_step_treinos_title',
    descriptionKey: 'tour_step_treinos_desc',
  },
  {
    id: 'progresso',
    target: 'progresso',
    tabIndex: 1,
    route: '/(tabs)/progresso',
    icon: '📈',
    titleKey: 'tour_step_progresso_title',
    descriptionKey: 'tour_step_progresso_desc',
  },
  {
    id: 'ranking',
    target: 'ranking',
    tabIndex: 2,
    route: '/(tabs)/ranking',
    icon: '🏆',
    titleKey: 'tour_step_ranking_title',
    descriptionKey: 'tour_step_ranking_desc',
  },
  {
    id: 'perfil',
    target: 'perfil',
    tabIndex: 3,
    route: '/(tabs)/perfil',
    icon: '👤',
    titleKey: 'tour_step_perfil_title',
    descriptionKey: 'tour_step_perfil_desc',
  },
  {
    id: 'ready',
    target: null,
    tabIndex: null,
    route: '/(tabs)/treinos',
    icon: '🌟',
    titleKey: 'tour_step_ready_title',
    descriptionKey: 'tour_step_ready_desc',
    ctaLabelKey: 'tour_cta_play',
  },
];
