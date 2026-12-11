// FutStar — Serviço de Anúncios Rewarded (AdMob)
// - Rewarded ads opt-in: utilizador escolhe ver → ganha XP
// - PRO users: nunca vêem anúncios (getIsPremium())
// - Limite: 3 rewarded ads/dia (AsyncStorage)
// - Reward: 25 XP por anúncio completo
// - Requer dev build — não funciona no Expo Go

import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  RewardedAd,
  RewardedAdEventType,
  AdEventType,
  TestIds,
  mobileAds,
} from 'react-native-google-mobile-ads';
import { getIsPremium } from './premium';

// ---- Constantes públicas ----

export const REWARD_XP_AMOUNT = 25;
export const SEQUENTIAL_REWARD_XP = 50;
export const MAX_DAILY_REWARDED = 3;
export const REWARDED_AD_COUNT = 3;

const STORAGE_KEY = 'futstar_ads_daily_v1';

// Ad Unit IDs — TestIds em __DEV__, IDs reais (via .env) em produção
// Adicionar ao .env:
//   EXPO_PUBLIC_ADMOB_REWARDED_IOS=ca-app-pub-XXXX/YYYY
//   EXPO_PUBLIC_ADMOB_REWARDED_ANDROID=ca-app-pub-XXXX/YYYY
const AD_UNIT_ID: string = __DEV__
  ? TestIds.REWARDED
  : Platform.select({
      ios: process.env.EXPO_PUBLIC_ADMOB_REWARDED_IOS ?? TestIds.REWARDED,
      android: process.env.EXPO_PUBLIC_ADMOB_REWARDED_ANDROID ?? TestIds.REWARDED,
      default: TestIds.REWARDED,
    })!;

export const BANNER_AD_UNIT_ID: string = __DEV__
  ? TestIds.BANNER
  : Platform.select({
      ios: process.env.EXPO_PUBLIC_ADMOB_BANNER_IOS ?? TestIds.BANNER,
      android: process.env.EXPO_PUBLIC_ADMOB_BANNER_ANDROID ?? TestIds.BANNER,
      default: TestIds.BANNER,
    })!;

// ---- Estado interno ----

let _initialized = false;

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
 * Inicializar o SDK AdMob — chamar uma vez no App startup (_layout.tsx ou AppProvider).
 */
export async function initAds(): Promise<void> {
  if (_initialized) return;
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

  return new Promise<{ rewarded: boolean; xp: number }>((resolve) => {
    let earned = false;

    const ad = RewardedAd.createForAdRequest(AD_UNIT_ID, {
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
        requestNonPersonalizedAdsOnly: false,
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
