// FutStar — Verificação de paridade entre traduções (pt, en, es)
// Garante que pt.ts, en.ts e es.ts tenham exatamente as mesmas chaves
// e os mesmos marcadores de interpolação (%{...} e {{...}}).
// Rodar: npx --yes tsx scripts/i18n.check.ts

import pt from '../i18n/translations/pt';
import en from '../i18n/translations/en';
import es from '../i18n/translations/es';

type Dict = Record<string, string>;

const LANGS: Record<'pt' | 'en' | 'es', Dict> = {
  pt: pt as Dict,
  en: en as Dict,
  es: es as Dict,
};

function extractPlaceholders(value: string): string[] {
  const regex = /%\{[^}]+\}|\{\{[^}]+\}\}/g;
  const found: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = regex.exec(value)) !== null) {
    found.push(match[0]);
  }
  return found.sort();
}

const ptKeys = Object.keys(LANGS.pt);
const enKeys = Object.keys(LANGS.en);
const esKeys = Object.keys(LANGS.es);

const allKeys = Array.from(new Set([...ptKeys, ...enKeys, ...esKeys])).sort();

const missingIssues: string[] = [];
const placeholderIssues: string[] = [];

for (const key of allKeys) {
  const missingIn: string[] = [];
  for (const lang of ['pt', 'en', 'es'] as const) {
    if (!Object.prototype.hasOwnProperty.call(LANGS[lang], key)) {
      missingIn.push(lang);
    }
  }
  if (missingIn.length > 0) {
    missingIssues.push(`MISSING ${key} (absent in: ${missingIn.join(', ')})`);
    continue;
  }

  const ptPh = extractPlaceholders(LANGS.pt[key]).join('|');
  const enPh = extractPlaceholders(LANGS.en[key]).join('|');
  const esPh = extractPlaceholders(LANGS.es[key]).join('|');

  if (ptPh !== enPh || ptPh !== esPh) {
    placeholderIssues.push(
      `PLACEHOLDER ${key} -> pt:[${ptPh}] en:[${enPh}] es:[${esPh}]`,
    );
  }
}

console.log(
  `Keys count -> pt: ${ptKeys.length}, en: ${enKeys.length}, es: ${esKeys.length} (union: ${allKeys.length})`,
);

if (missingIssues.length > 0) {
  console.error(`Missing key issues (${missingIssues.length}):`);
  for (const issue of missingIssues) console.error('  ' + issue);
}

if (placeholderIssues.length > 0) {
  console.error(`Placeholder mismatch issues (${placeholderIssues.length}):`);
  for (const issue of placeholderIssues) console.error('  ' + issue);
}

if (missingIssues.length > 0) {
  throw new Error(`Found ${missingIssues.length} missing translation keys`);
}
if (placeholderIssues.length > 0) {
  throw new Error(`Found ${placeholderIssues.length} placeholder mismatches`);
}

console.log('ALL_I18N_CHECKS_PASSED');
