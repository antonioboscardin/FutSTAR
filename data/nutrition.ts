// FutStar — Dados de Nutrição
// Guia nutricional para jovens atletas

export interface NutritionBlock {
  titleKey: string;
  color: string;
  icon: string;
  recommendedKeys: string[];
  avoidKeys: string[];
}

export const NUTRITION_BLOCKS: NutritionBlock[] = [
  {
    titleKey: 'nutrition_pre_title',
    color: '#4ade80',
    icon: '⚡',
    recommendedKeys: [
      'nutrition_pre_rec_1',
      'nutrition_pre_rec_2',
      'nutrition_pre_rec_3',
    ],
    avoidKeys: [
      'nutrition_pre_avoid_1',
      'nutrition_pre_avoid_2',
      'nutrition_pre_avoid_3',
    ],
  },
  {
    titleKey: 'nutrition_during_title',
    color: '#60a5fa',
    icon: '💧',
    recommendedKeys: [
      'nutrition_during_rec_1',
      'nutrition_during_rec_2',
    ],
    avoidKeys: [
      'nutrition_during_avoid_1',
      'nutrition_during_avoid_2',
      'nutrition_during_avoid_3',
    ],
  },
  {
    titleKey: 'nutrition_post_title',
    color: '#fb923c',
    icon: '💪',
    recommendedKeys: [
      'nutrition_post_rec_1',
      'nutrition_post_rec_2',
      'nutrition_post_rec_3',
    ],
    avoidKeys: [
      'nutrition_post_avoid_1',
      'nutrition_post_avoid_2',
    ],
  },
  {
    titleKey: 'nutrition_daily_title',
    color: '#c084fc',
    icon: '📅',
    recommendedKeys: [
      'nutrition_daily_rec_1',
      'nutrition_daily_rec_2',
      'nutrition_daily_rec_3',
    ],
    avoidKeys: [
      'nutrition_daily_avoid_1',
      'nutrition_daily_avoid_2',
    ],
  },
];

export const NUTRITION_GOLDEN_RULE_KEY = 'nutrition_golden_rule';
