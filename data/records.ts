// FutStar — Definição dos Desafios de Recordes Pessoais

export type RecordChallengeId =
  | 'embaixadinhas'
  | 'toques_30s'
  | 'passes_parede_30s'
  | 'slalom_5_cones'
  | 'chute_alvo';

export type RecordUnit = 'count' | 'seconds';
export type RecordBetter = 'higher' | 'lower';

export interface RecordChallenge {
  id: RecordChallengeId;
  nameKey: string;
  hintKey: string;
  unit: RecordUnit;
  better: RecordBetter;
  min?: number;
  max: number;
}

export const RECORD_CHALLENGES: readonly RecordChallenge[] = [
  {
    id: 'embaixadinhas',
    nameKey: 'records_challenge_embaixadinhas',
    hintKey: 'records_hint_embaixadinhas',
    unit: 'count',
    better: 'higher',
    max: 2000,
  },
  {
    id: 'toques_30s',
    nameKey: 'records_challenge_toques_30s',
    hintKey: 'records_hint_toques_30s',
    unit: 'count',
    better: 'higher',
    max: 200,
  },
  {
    id: 'passes_parede_30s',
    nameKey: 'records_challenge_passes_parede_30s',
    hintKey: 'records_hint_passes_parede_30s',
    unit: 'count',
    better: 'higher',
    max: 80,
  },
  {
    id: 'slalom_5_cones',
    nameKey: 'records_challenge_slalom_5_cones',
    hintKey: 'records_hint_slalom_5_cones',
    unit: 'seconds',
    better: 'lower',
    min: 3,
    max: 120,
  },
  {
    id: 'chute_alvo',
    nameKey: 'records_challenge_chute_alvo',
    hintKey: 'records_hint_chute_alvo',
    unit: 'count',
    better: 'higher',
    max: 10,
  },
];

export function getRecordChallenge(id: RecordChallengeId): RecordChallenge | undefined {
  return RECORD_CHALLENGES.find(c => c.id === id);
}
