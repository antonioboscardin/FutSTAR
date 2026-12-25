// FutStar — Guided Tour Step Definitions

export type TourTargetKey = 'treinos' | 'progresso' | 'ranking' | 'perfil';

export interface TourStepData {
  id: string;
  target: TourTargetKey | null;
  tabIndex: number | null;
  route: string | null;
  icon: string;
  title: string;
  description: string;
  ctaLabel?: string;
}

export const TOUR_STORAGE_KEY = 'hasSeenTour';

export const TOUR_STEPS: TourStepData[] = [
  {
    id: 'treinos',
    target: 'treinos',
    tabIndex: 0,
    route: '/(tabs)/treinos',
    icon: '⚽',
    title: 'Os teus Treinos',
    description:
      'Tens treinos diários personalizados para a tua posição. Completa-os para ganhar XP e evoluir como jogador!',
  },
  {
    id: 'progresso',
    target: 'progresso',
    tabIndex: 1,
    route: '/(tabs)/progresso',
    icon: '📈',
    title: 'A tua Evolução',
    description:
      'Acompanha o teu nível, XP total e streak de treinos. Quanto mais consistente fores, mais rápido evoluís!',
  },
  {
    id: 'ranking',
    target: 'ranking',
    tabIndex: 2,
    route: '/(tabs)/ranking',
    icon: '🏆',
    title: 'Compete com o Mundo',
    description:
      'Vê onde te encontras no ranking global. Treina todos os dias para subir na tabela e alcançar o topo da Liga!',
  },
  {
    id: 'perfil',
    target: 'perfil',
    tabIndex: 3,
    route: '/(tabs)/perfil',
    icon: '👤',
    title: 'O teu Perfil',
    description:
      'Personaliza o teu perfil, acompanha as tuas estatísticas e conhece o FutStar PRO: sem anúncios e com treino físico!',
  },
  {
    id: 'ready',
    target: null,
    tabIndex: null,
    route: '/(tabs)/treinos',
    icon: '🌟',
    title: 'Estás Pronto!',
    description:
      'A tua jornada para se tornar um jogador de elite começa agora. Treina todos os dias e alcança o topo!',
    ctaLabel: 'Vamos Jogar! ⚽',
  },
];
