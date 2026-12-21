// Script de verificação de utils/sharedAsync.ts
// Executar com: npx --yes tsx scripts/sharedAsync.check.ts

import { createSharedAsync } from '../utils/sharedAsync';

function assertEqual<T>(actual: T, expected: T, label: string): void {
  if (actual !== expected) {
    throw new Error(`${label}: esperado ${String(expected)}, recebido ${String(actual)}`);
  }
}

async function main(): Promise<void> {
  // 1. 3 chamadas ao mesmo tempo com a mesma key rodam fn uma vez e todas recebem o mesmo valor
  {
    const shared = createSharedAsync<number>();
    let calls = 0;
    let resolveFn!: (v: number) => void;
    const fn = () => {
      calls++;
      return new Promise<number>((res) => {
        resolveFn = res;
      });
    };

    const p1 = shared.run('u1', fn);
    const p2 = shared.run('u1', fn);
    const p3 = shared.run('u1', fn);
    assertEqual(calls, 1, 'same key calls once');
    assertEqual(p1 === p2 && p2 === p3, true, 'same promise returned');

    resolveFn(42);
    const [r1, r2, r3] = await Promise.all([p1, p2, p3]);
    assertEqual(r1, 42, 'r1=42');
    assertEqual(r2, 42, 'r2=42');
    assertEqual(r3, 42, 'r3=42');
    console.log('PASS 1: 3 chamadas simultaneas com mesma key rodam fn 1x');
  }

  // 2. Keys diferentes rodam fn separadas
  {
    const shared = createSharedAsync<string>();
    let calls = 0;
    const [a, b] = await Promise.all([
      shared.run('k1', async () => {
        calls++;
        return 'v1';
      }),
      shared.run('k2', async () => {
        calls++;
        return 'v2';
      }),
    ]);
    assertEqual(calls, 2, 'different keys run separately');
    assertEqual(a, 'v1', 'k1 -> v1');
    assertEqual(b, 'v2', 'k2 -> v2');
    console.log('PASS 2: keys diferentes rodam fn separadas');
  }

  // 3. Depois de terminar, nova chamada roda fn de novo (sem cache de resultado)
  {
    const shared = createSharedAsync<number>();
    let calls = 0;
    const v1 = await shared.run('u1', async () => ++calls);
    const v2 = await shared.run('u1', async () => ++calls);
    assertEqual(v1, 1, 'first run = 1');
    assertEqual(v2, 2, 'second run after finish = 2');
    assertEqual(calls, 2, 'runs again after completion');
    console.log('PASS 3: apos terminar, nova chamada roda fn novamente');
  }

  // 4. Erro não fica guardado: chamada seguinte tenta de novo
  {
    const shared = createSharedAsync<string>();
    let calls = 0;
    let failed = false;
    try {
      await shared.run('errKey', async () => {
        calls++;
        throw new Error('falha');
      });
    } catch {
      failed = true;
    }
    assertEqual(failed, true, 'first call failed');
    const ok = await shared.run('errKey', async () => {
      calls++;
      return 'ok';
    });
    assertEqual(ok, 'ok', 'second call succeeded');
    assertEqual(calls, 2, 'error not cached');
    console.log('PASS 4: erro nao fica guardado e proxima chamada tenta de novo');
  }

  // 5. invalidate(key) faz a chamada seguinte rodar fn mesmo com a primeira em andamento
  {
    const shared = createSharedAsync<string>();
    let calls = 0;
    let resolveFirst!: (v: string) => void;
    let resolveSecond!: (v: string) => void;

    const p1 = shared.run('u1', () => {
      calls++;
      return new Promise<string>((res) => {
        resolveFirst = res;
      });
    });
    assertEqual(calls, 1, 'first started');

    shared.invalidate('u1');

    const p2 = shared.run('u1', () => {
      calls++;
      return new Promise<string>((res) => {
        resolveSecond = res;
      });
    });
    assertEqual(calls, 2, 'second started while first still pending after invalidate');

    resolveFirst('first');
    resolveSecond('second');
    const [r1, r2] = await Promise.all([p1, p2]);
    assertEqual(r1, 'first', 'p1 resolved first');
    assertEqual(r2, 'second', 'p2 resolved second');
    console.log('PASS 5: invalidate(key) permite nova execucao mesmo com primeira em andamento');
  }

  console.log('ALL_SHARED_ASYNC_CHECKS_PASSED');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
