// FutStar — Mapa de demonstrações de exercícios dentro do app
// Nenhum vídeo está cadastrado ainda; todas as URIs aceitas precisam usar https://.

export type ExerciseDemo = {
  uri: string;
  poster?: string;
};

export const EXERCISE_DEMOS: Record<string, ExerciseDemo> = {};

/**
 * Converte o nome do exercício para um slug URL-safe (minúsculas, sem acentos, com hífens).
 */
export function slugifyExerciseName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Busca a demonstração pelo slug de exercise.nome.pt.
 * Aceita apenas URIs que comecem com https://.
 */
export function getExerciseDemo(
  exercise: { nome?: { pt?: string } } | null | undefined,
): ExerciseDemo | null {
  const ptName = exercise?.nome?.pt;
  if (!ptName) return null;

  const slug = slugifyExerciseName(ptName);
  if (!slug) return null;

  const demo = EXERCISE_DEMOS[slug];
  if (!demo || typeof demo.uri !== 'string' || !demo.uri.startsWith('https://')) {
    return null;
  }

  return demo;
}
