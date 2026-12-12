// FutStar — Serviço de Anúncios Rewarded (AdMob)
// - Rewarded ads opt-in: utilizador escolhe ver → ganha XP
// - PRO users: nunca vêem anúncios (getIsPremium())
// - Limite: 3 rewarded ads/dia (AsyncStorage)
// - Reward: 25 XP por anúncio completo
// - Requer dev build — não funciona no Expo Go
// - App infantil (6–16 anos): configureAdsForChildren() aplica classificação G + tratamento
//   para crianças ANTES de qualquer pedido de anúncio, e todos os pedidos são NÃO personalizados

import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import mobileAds, {
  RewardedAd,
  RewardedAdEventType,
  AdEventType,
  TestIds,
  MaxAdContentRating,
  AgeRestrictedTreatment,
} from 'react-native-google-mobile-ads';
import { getIsPremium, PRO_TEST_ENABLED } from './premium';

// ---- Constantes públicas ----

export const REWARD_XP_AMOUNT = 25;
export const SEQUENTIAL_REWARD_XP = 50;
export const MAX_DAILY_REWARDED = 3;
export const REWARDED_AD_COUNT = 3;

const STORAGE_KEY = 'futstar_ads_daily_v1';

// Build de teste (__DEV__ ou perfis "development"/"preview" do EAS) NUNCA usa anúncio real:
// clicar no próprio anúncio real pode fazer o AdMob suspender a conta. Ver PRO_TEST_ENABLED.
export const USE_TEST_ADS: boolean = PRO_TEST_ENABLED;

// Ad Unit IDs — TestIds em build de teste, IDs reais (via .env) em produção
// Adicionar ao .env:
//   EXPO_PUBLIC_ADMOB_REWARDED_IOS=ca-app-pub-XXXX/YYYY
//   EXPO_PUBLIC_ADMOB_REWARDED_ANDROID=ca-app-pub-XXXX/YYYY
const AD_UNIT_ID: string = USE_TEST_ADS
  ? TestIds.REWARDED
  : Platform.select({
      ios: process.env.EXPO_PUBLIC_ADMOB_REWARDED_IOS ?? TestIds.REWARDED,
      android: process.env.EXPO_PUBLIC_ADMOB_REWARDED_ANDROID ?? TestIds.REWARDED,
      default: TestIds.REWARDED,
    })!;

export const BANNER_AD_UNIT_ID: string = USE_TEST_ADS
  ? TestIds.BANNER
  : Platform.select({
      ios: process.env.EXPO_PUBLIC_ADMOB_BANNER_IOS ?? TestIds.BANNER,
      android: process.env.EXPO_PUBLIC_ADMOB_BANNER_ANDROID ?? TestIds.BANNER,
      default: TestIds.BANNER,
    })!;

// ---- Estado interno ----

let _initialized = false;
let _childConfig: Promise<boolean> | null = null;

// ---- Tipos ----

export interface AdsUsageToday {
  count: number;
  remaining: number;
  canShow: boolean;
}

interface DailyRecord {
  date: string; // 'YYYY-MM-DD'
  count: number;
}

// ---- Utilitários privados ----

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

async function getDailyRecord(): Promise<DailyRecord> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw) {
      const record: DailyRecord = JSON.parse(raw);
      if (record.date === todayISO()) return record;
    }
  } catch {}
  return { date: todayISO(), count: 0 };
}

async function incrementDailyCount(): Promise<void> {
  const record = await getDailyRecord();
  await AsyncStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ date: todayISO(), count: record.count + 1 })
  );
}

// ---- API pública ----

/**
 * App infantil (6–16 anos): configura o AdMob para crianças — classificação máxima G e
 * tratamento de conteúdo para crianças. Tem de rodar ANTES de qualquer pedido de anúncio
 * e antes do initialize(). Pode ser chamada várias vezes: só configura uma vez por execução.
 * Nunca lança erro. Resolve false se falhar — nesse caso NÃO mostrar anúncio.
 */
export function configureAdsForChildren(): Promise<boolean> {
  if (_childConfig) return _childConfig;
  const attempt = (async () => {
    try {
      await mobileAds().setRequestConfiguration({
        maxAdContentRating: MaxAdContentRating.G,
        ageRestrictedTreatment: AgeRestrictedTreatment.CHILD,
      });
      return true;
    } catch (e) {
      console.warn('[Ads] configuração infantil falhou:', e);
      return false;
    }
  })();
  _childConfig = attempt;
  // Se falhou, a próxima chamada tenta de novo
  attempt.then((ok) => {
    if (!ok && _childConfig === attempt) _childConfig = null;
  });
  return attempt;
}

/**
 * Inicializar o SDK AdMob — chamar uma vez no App startup (_layout.tsx ou AppProvider).
 */
export async function initAds(): Promise<void> {
  if (_initialized) return;
  // Crianças: a configuração infantil vem antes do initialize()
  if (!(await configureAdsForChildren())) return;
  try {
    await mobileAds().initialize();
    _initialized = true;
  } catch (e) {
    console.warn('[Ads] initAds falhou:', e);
  }
}

/**
 * Quantos rewarded ads o utilizador ainda pode ver hoje.
 * PRO → sempre { canShow: false }.
 */
export async function getAdsUsageToday(): Promise<AdsUsageToday> {
  if (getIsPremium()) {
    return { count: 0, remaining: 0, canShow: false };
  }
  const record = await getDailyRecord();
  const remaining = Math.max(0, MAX_DAILY_REWARDED - record.count);
  return {
    count: record.count,
    remaining,
    canShow: remaining > 0,
  };
}

/**
 * Mostra um rewarded ad (opt-in pelo utilizador).
 * Resolve com { rewarded: true, xp } se o utilizador completou o anúncio.
 * Resolve com { rewarded: false, xp: 0 } se fechou antes ou deu erro.
 * Nunca rejeita — erros são tratados internamente.
 */
export async function showRewardedAd(): Promise<{ rewarded: boolean; xp: number }> {
  if (getIsPremium()) return { rewarded: false, xp: 0 };

  const usage = await getAdsUsageToday();
  if (!usage.canShow) return { rewarded: false, xp: 0 };

  // Crianças: sem a configuração infantil aplicada, não pede anúncio
  if (!(await configureAdsForChildren())) return { rewarded: false, xp: 0 };

  return new Promise<{ rewarded: boolean; xp: number }>((resolve) => {
    let earned = false;

    const ad = RewardedAd.createForAdRequest(AD_UNIT_ID, {
      requestNonPersonalizedAdsOnly: true,
      keywords: ['sport', 'football', 'fitness', 'game', 'kids'],
    });

    const unsubLoaded = ad.addAdEventListener(RewardedAdEventType.LOADED, () => {
      ad.show();
    });

    const unsubEarned = ad.addAdEventListener(RewardedAdEventType.EARNED_REWARD, () => {
      earned = true;
    });

    const unsubClosed = ad.addAdEventListener(AdEventType.CLOSED, async () => {
      cleanup();
      if (earned) {
        await incrementDailyCount();
        resolve({ rewarded: true, xp: REWARD_XP_AMOUNT });
      } else {
        resolve({ rewarded: false, xp: 0 });
      }
    });

    const unsubError = ad.addAdEventListener(AdEventType.ERROR, (error) => {
      cleanup();
      console.warn('[Ads] Erro rewarded:', error);
      resolve({ rewarded: false, xp: 0 });
    });

    function cleanup() {
      unsubLoaded();
      unsubEarned();
      unsubClosed();
      unsubError();
    }

    ad.load();
  });
}

/**
 * Mostra REWARDED_AD_COUNT anúncios em sequência.
 * Chama onComplete() apenas se o utilizador assistiu a TODOS.
 * Chama onSkipped() se cancelar algum no meio ou ocorrer erro.
 */
export async function showSequentialRewardedAds(
  onComplete: () => void,
  onSkipped: () => void,
  onProgress?: (current: number, total: number) => void,
): Promise<void> {
  if (getIsPremium()) {
    onSkipped();
    return;
  }

  // Crianças: sem a configuração infantil aplicada, não pede anúncio
  if (!(await configureAdsForChildren())) {
    onSkipped();
    return;
  }

  let adsWatched = 0;

  const showNext = async (): Promise<void> => {
    if (adsWatched >= REWARDED_AD_COUNT) {
      await incrementDailyCount();
      onComplete();
      return;
    }

    onProgress?.(adsWatched + 1, REWARDED_AD_COUNT);

    try {
      const rewarded = RewardedAd.createForAdRequest(AD_UNIT_ID, {
        requestNonPersonalizedAdsOnly: true,
        keywords: ['sport', 'football', 'fitness', 'game', 'kids'],
      });

      await new Promise<void>((resolve, reject) => {
        let earnedThisAd = false;
        let settled = false;

        const finish = (err?: Error) => {
          if (settled) return;
          settled = true;
          unsubLoaded();
          unsubEarned();
          unsubClosed();
          unsubError();
          if (err) reject(err);
          else resolve();
        };

        const unsubLoaded = rewarded.addAdEventListener(
          RewardedAdEventType.LOADED,
          () => {
            rewarded.show();
          },
        );

        const unsubEarned = rewarded.addAdEventListener(
          RewardedAdEventType.EARNED_REWARD,
          () => {
            earnedThisAd = true;
          },
        );

        const unsubClosed = rewarded.addAdEventListener(
          AdEventType.CLOSED,
          () => {
            if (earnedThisAd) {
              adsWatched++;
              finish();
            } else {
              finish(new Error('skipped'));
            }
          },
        );

        const unsubError = rewarded.addAdEventListener(
          AdEventType.ERROR,
          (error) => {
            console.warn('[Ads] Erro sequential rewarded:', error);
            finish(new Error('ad_error'));
          },
        );

        rewarded.load();
      });

      // Pequena pausa entre anúncios (500ms)
      if (adsWatched < REWARDED_AD_COUNT) {
        await new Promise((r) => setTimeout(r, 500));
      }
      await showNext();
    } catch {
      onSkipped();
    }
  };

  await showNext();
}

/** Alias de compatibilidade (não necessário com RevenueCat) */
export const markAdsRemoved = async (): Promise<void> => {};

/** @deprecated — usar showRewardedAd() */
export const showInterstitial = async (): Promise<void> => {};

/** @deprecated — usar showRewardedAd() */
export const onTrainingCompleted = async (): Promise<void> => {};
