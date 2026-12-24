// FutStar — Banner AdMob seguro para crianças (6–16 anos)
// TODOS os banners do app passam por aqui. Nunca usar <BannerAd> direto nas telas.
// - Usuários PRO nunca veem anúncios (nem na Área dos Pais).
// - Só monta o BannerAd depois que a configuração infantil foi aplicada
//   (classificação máxima G + tratamento para crianças): ver configureAdsForChildren().
// - Sempre pede anúncios NÃO personalizados.
// - Se a configuração falhar, não mostra anúncio nenhum (melhor sem banner do que fora da regra).

import { useEffect, useState } from 'react';
import { BannerAd, BannerAdSize } from 'react-native-google-mobile-ads';
import { BANNER_AD_UNIT_ID, configureAdsForChildren } from '../services/ads';
import { usePremium } from '../hooks/usePremium';

// Objeto fixo (mesma referência em toda renderização) para o banner não recarregar à toa
const REQUEST_OPTIONS = { requestNonPersonalizedAdsOnly: true };

interface ChildSafeBannerProps {
  /** ID do bloco de anúncio. Padrão: BANNER_AD_UNIT_ID (TestIds em __DEV__) */
  unitId?: string;
}

export default function ChildSafeBanner({ unitId = BANNER_AD_UNIT_ID }: ChildSafeBannerProps) {
  const { isPremium } = usePremium();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (isPremium || !unitId) {
      setReady(false);
      return;
    }
    let active = true;
    configureAdsForChildren().then((ok) => {
      if (active) setReady(ok);
    });
    return () => {
      active = false;
    };
  }, [isPremium, unitId]);

  if (isPremium || !unitId || !ready) return null;

  return (
    <BannerAd unitId={unitId} size={BannerAdSize.BANNER} requestOptions={REQUEST_OPTIONS} />
  );
}
