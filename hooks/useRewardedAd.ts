// FutStar — Hook para rewarded ads
// Encapsula: estado de disponibilidade, loading, e integração com addBonusXP

import { useState, useCallback, useEffect } from 'react';
import {
  getAdsUsageToday,
  showRewardedAd,
  AdsUsageToday,
  MAX_DAILY_REWARDED,
  REWARD_XP_AMOUNT,
} from '../services/ads';
import { useAppContext } from '../store/progress';

export interface UseRewardedAdReturn {
  /** Pode mostrar um ad agora (não PRO, dentro do limite diário) */
  canShow: boolean;
  /** Ads restantes hoje */
  remaining: number;
  /** Ad a carregar/mostrar */
  isLoading: boolean;
  /** Mostra o ad; retorna true se o utilizador ganhou XP */
  watchAd: () => Promise<boolean>;
  /** Limite diário (3) */
  maxDaily: number;
  /** XP por anúncio completo (25) */
  rewardXP: number;
}

export function useRewardedAd(): UseRewardedAdReturn {
  const { addBonusXP } = useAppContext();
  const [usage, setUsage] = useState<AdsUsageToday>({
    count: 0,
    remaining: MAX_DAILY_REWARDED,
    canShow: true,
  });
  const [isLoading, setIsLoading] = useState(false);

  // Carrega estado inicial
  useEffect(() => {
    getAdsUsageToday().then(setUsage).catch(() => {});
  }, []);

  const watchAd = useCallback(async (): Promise<boolean> => {
    if (isLoading || !usage.canShow) return false;
    setIsLoading(true);
    try {
      const result = await showRewardedAd();
      if (result.rewarded) {
        await addBonusXP(result.xp);
        // Actualiza contagem
        const updated = await getAdsUsageToday();
        setUsage(updated);
        return true;
      }
      return false;
    } catch {
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [isLoading, usage.canShow, addBonusXP]);

  return {
    canShow: usage.canShow,
    remaining: usage.remaining,
    isLoading,
    watchAd,
    maxDaily: MAX_DAILY_REWARDED,
    rewardXP: REWARD_XP_AMOUNT,
  };
}

// Re-export para conveniência nos ecrãs
export { REWARD_XP_AMOUNT } from '../services/ads';

