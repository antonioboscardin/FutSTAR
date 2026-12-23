# FutStar — guia para o Claude Code

App de treino de futebol para crianças e adolescentes (6–16 anos), em PT-BR, ES e EN. Android primeiro.

## Stack (confira o package.json antes de assumir versões)
Expo SDK 58 · React Native 0.88 · TypeScript · Expo Router (rotas em `app/`) · Firebase (Auth anônimo + Firestore) · AdMob (`react-native-google-mobile-ads`) · RevenueCat (Premium) · Sentry · i18n-js.

## Comandos
- `npx expo start` — desenvolvimento (AdMob e RevenueCat não rodam no Expo Go; use dev build).
- `npm run build:preview` — APK de teste (EAS, perfil `preview`).
- `npm run build:android` — AAB de produção (perfil `production`).
- `npx tsc --noEmit` — typecheck. Referência medida em 08/12/2026 (TypeScript 6.0.3): 12 erros antigos em 6 arquivos, `app/edit-perfil.tsx` (2), `app/onboarding.tsx` (3), `components/DaySelector.tsx` (2), `components/SleepLogger.tsx` (2), `components/Themed.tsx` (2) e `services/usageTracking.ts` (1). Não bloqueie por eles e não crie erros novos.

## Segurança (inegociável)
- Nunca versionar `.env*` (exceto `.env.example`), keystores, `play-store-key.json` nem chaves secretas (RevenueCat, Sentry, conta de serviço da Play). Elas ficam em `.env`/`.env.production` (ignorados pelo git) e nas variáveis do EAS.
- Nunca escrever chave real em código, comentário, commit, doc ou resposta.
- Não adicionar novos arquivos de credencial ao repositório. A situação do `google-services.json` está no plano de gestão.
- App infantil: sem anúncios personalizados, sem coletar dados pessoais além do necessário, sem dados pessoais no Sentry.
- Anúncios (AdMob): todo banner usa `components/ChildSafeBanner.tsx` e todo vídeo premiado passa por `services/ads.ts`. Os dois aplicam `configureAdsForChildren()` (classificação G + tratamento infantil) e pedem só anúncios NÃO personalizados. Nunca usar `<BannerAd>` direto nas telas nem `requestNonPersonalizedAdsOnly: false`. (`components/AdBanner.tsx` é um stub vazio antigo, não é o banner real.)
- Build de teste nunca mostra anúncio real: `USE_TEST_ADS` (= `PRO_TEST_ENABLED`, em `services/ads.ts`) força os `TestIds` em `__DEV__` e nos perfis `development` e `preview`. Todo ID de anúncio novo passa por ele. Clicar no próprio anúncio real pode suspender a conta do AdMob.

## Convenções de código
- Todo texto de interface usa `t('chave')`, e a chave existe em `i18n/translations/pt.ts`, `en.ts` e `es.ts`. Conteúdo de treino (JSON) sempre com pt, es e en.
- Cores: só tokens de `constants/theme.ts` (`bgPrimary`, `bgCard`, `bgElevated`, `bgInput`, `textPrimary`, `textSecondary`, `textMuted`, `borderDefault`, `accentGreen`, `accentRed`...). Não existem `bgSecondary` nem `bgTertiary`.
- ID do usuário: `auth.currentUser.uid`. Não existe `profile.uid`.
- Armazenamento local: AsyncStorage com chaves `futstar_*`.
- Modo Pro de teste: o botão do Perfil só existe com `PRO_TEST_ENABLED` (`services/premium.ts`). Vale em `__DEV__` ou com `EXPO_PUBLIC_PRO_TEST_TOGGLE=1`, definido só nos perfis `development` e `preview` do `eas.json`. Nunca definir no perfil `production`.
- Arquivos com acentos: preserve UTF-8 ao editar.
- Telas grandes (`treinos.tsx` tem 1300+ linhas): novos blocos viram componentes em `components/`.

## Firestore (coleções em uso)
`leaderboard/{uid}` · `challenge_completions/{uid_data}` · `weekly_goals/{uid}`. Regras versionadas em `firestore.rules` (referenciadas por `firebase.json`; deploy feito separadamente). As coleções `users` e `sleep_logs` não são mais usadas; nascimento (`birthDate`) e sono ficam só no aparelho.

## Como trabalhamos
- Pedidos numerados P### e citados no commit (`feat(P113): ...`).
- Pronto significa: sem erro novo de typecheck, testado em APK `preview`, textos nos 3 idiomas e nenhum segredo no diff.
- Plano de gestão, roadmap e decisões: projeto FUTSTAR no claude.ai.
