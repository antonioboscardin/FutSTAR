// FutStar — Helpers puros de data local para registros de sono
// Fuso local do aparelho (sem React, AsyncStorage ou Firebase)

/**
 * Formata uma Data como YYYY-MM-DD no fuso horário local do aparelho.
 */
export function toLocalDateString(d: Date): string {
  const safe =
    d instanceof Date && Number.isFinite(d.getTime()) ? d : new Date();
  const y = safe.getFullYear();
  const m = String(safe.getMonth() + 1).padStart(2, '0');
  const day = String(safe.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Recalcula o campo `date` de cada registro a partir de `createdAt` no fuso local,
 * deduplicando registros que caírem no mesmo dia (mantendo o de `createdAt` mais recente)
 * e preservando a ordem original dos sobreviventes.
 */
export function normalizeSleepRecords<
  T extends { date: string; createdAt?: string },
>(records: T[]): T[] {
  try {
    if (!Array.isArray(records)) return [];

    const normalized: { item: T; date: string; createdMs: number }[] = [];
    const winnerByDate = new Map<string, { index: number; createdMs: number }>();

    for (let i = 0; i < records.length; i++) {
      const rec = records[i];
      if (!rec || typeof rec !== 'object' || typeof rec.date !== 'string') {
        continue;
      }

      let resolvedDate = rec.date;
      let createdMs = Number.NEGATIVE_INFINITY;

      if (typeof rec.createdAt === 'string' && rec.createdAt.length > 0) {
        const parsed = new Date(rec.createdAt);
        const ms = parsed.getTime();
        if (Number.isFinite(ms)) {
          resolvedDate = toLocalDateString(parsed);
          createdMs = ms;
        }
      }

      const idx = normalized.length;
      normalized.push({
        item: resolvedDate === rec.date ? rec : { ...rec, date: resolvedDate },
        date: resolvedDate,
        createdMs,
      });

      const prevWinner = winnerByDate.get(resolvedDate);
      if (!prevWinner || createdMs >= prevWinner.createdMs) {
        winnerByDate.set(resolvedDate, { index: idx, createdMs });
      }
    }

    const result: T[] = [];
    for (let i = 0; i < normalized.length; i++) {
      const entry = normalized[i];
      if (winnerByDate.get(entry.date)?.index === i) {
        result.push(entry.item);
      }
    }
    return result;
  } catch {
    return [];
  }
}
