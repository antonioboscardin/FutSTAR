// FutStar — Banner AdMob seguro para crianças (6–16 anos)
// TODOS os banners do app passam por aqui. Nunca usar <BannerAd> direto nas telas.
// - Só monta o BannerAd depois que a configuração infantil foi aplicada
//   (classificação máxima G + tratamento para crianças): ver configureAdsForChildren().
// - Sempre pede anúncios NÃO personalizados.
// - Se a configuração falhar, não mostra anúncio nenhum (melhor sem banner do que fora da regra).

import { useEffect, useState } from 'react';
import { BannerAd, BannerAdSize } from 'react-native-google-mobile-ads';
import { BANNER_AD_UNIT_ID, configureAdsForChildren } from '../services/ads';

// Objeto fixo (mesma referência em toda renderização) para o banner não recarregar à toa
const REQUEST_OPTIONS = { requestNonPersonalizedAdsOnly: true };

interface ChildSafeBannerProps {
  /** ID do bloco de anúncio. Padrão: BANNER_AD_UNIT_ID (TestIds em __DEV__) */
  unitId?: string;
}

export default function ChildSafeBanner({ unitId = BANNER_AD_UNIT_ID }: ChildSafeBannerProps) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    configureAdsForChildren().then((ok) => {
      if (active) setReady(ok);
    });
    return () => {
      active = false;
    };
  }, []);

  if (!ready) return null;

  return (
    <BannerAd unitId={unitId} size={BannerAdSize.BANNER} requestOptions={REQUEST_OPTIONS} />
  );
}
