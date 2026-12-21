// FutStar — Deduplicação de chamadas assíncronas simultâneas por chave (sem cache de resultado)

export interface SharedAsync<T> {
  run: (key: string, fn: () => Promise<T>) => Promise<T>;
  invalidate: (key?: string) => void;
}

/**
 * Agrupa chamadas simultâneas com a mesma `key` enquanto houver uma promessa em andamento.
 * Não guarda resultado nem erro após terminar; `invalidate` esquece promessas em andamento.
 */
export function createSharedAsync<T>(): SharedAsync<T> {
  const inflight = new Map<string, Promise<T>>();

  return {
    run(key: string, fn: () => Promise<T>): Promise<T> {
      const existing = inflight.get(key);
      if (existing) {
        return existing;
      }

      let base: Promise<T>;
      try {
        base = fn();
      } catch (err) {
        base = Promise.reject(err);
      }

      const promise = base.finally(() => {
        if (inflight.get(key) === promise) {
          inflight.delete(key);
        }
      });

      inflight.set(key, promise);
      return promise;
    },

    invalidate(key?: string): void {
      if (key !== undefined) {
        inflight.delete(key);
      } else {
        inflight.clear();
      }
    },
  };
}
