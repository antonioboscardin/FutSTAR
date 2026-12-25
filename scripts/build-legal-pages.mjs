// FutStar — Gera páginas legais estáticas públicas (public/privacy.html e public/terms.html)
// Lê as chaves privacy_* e terms_* diretamente de i18n/translations/{pt,en,es}.ts.
// Sem scripts, sem fontes externas e sem rastreadores.
// Rodar: npx --yes tsx scripts/build-legal-pages.mjs

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ptMod from '../i18n/translations/pt.ts';
import enMod from '../i18n/translations/en.ts';
import esMod from '../i18n/translations/es.ts';

function unwrap(mod) {
  return mod && typeof mod === 'object' && 'default' in mod ? mod.default : mod;
}

const pt = unwrap(ptMod);
const en = unwrap(enMod);
const es = unwrap(esMod);

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const publicDir = resolve(rootDir, 'public');

const LANGS = [
  { code: 'pt', label: 'Português (BR)', dict: pt },
  { code: 'en', label: 'English', dict: en },
  { code: 'es', label: 'Español', dict: es },
];

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatBody(text) {
  return escapeHtml(text).replace(/\n/g, '<br>');
}

function buildSectionIndexes(dict, prefix) {
  const regex = new RegExp(`^${prefix}_section_(\\d+)_title$`);
  return Object.keys(dict)
    .map((key) => {
      const m = key.match(regex);
      return m ? Number(m[1]) : null;
    })
    .filter((n) => n !== null)
    .sort((a, b) => a - b);
}

function renderPage({ prefix, pageTitle, otherHref, otherLabel }) {
  const sectionIndexes = buildSectionIndexes(pt, prefix);
  if (sectionIndexes.length === 0) {
    throw new Error(`No ${prefix}_section_*_title keys found`);
  }

  const navLinks = LANGS.map(
    (lang) => `<a href="#${lang.code}">${escapeHtml(lang.label)}</a>`,
  ).join(' · ');

  const langBlocks = LANGS.map(({ code, label, dict }) => {
    const title = dict[`${prefix}_title`];
    const updated = dict[`${prefix}_updated`];
    if (!title || !updated) {
      throw new Error(`Missing ${prefix}_title or ${prefix}_updated for ${code}`);
    }

    const sectionsHtml = sectionIndexes
      .map((n) => {
        const sTitle = dict[`${prefix}_section_${n}_title`];
        const sBody = dict[`${prefix}_section_${n}_body`];
        if (!sTitle || !sBody) return '';
        return `
      <section class="card">
        <h3>${escapeHtml(sTitle)}</h3>
        <p>${formatBody(sBody)}</p>
      </section>`;
      })
      .join('\n');

    return `
    <article id="${code}" lang="${code}">
      <header class="lang-header">
        <span class="lang-badge">${escapeHtml(label)}</span>
        <h2>${escapeHtml(title)}</h2>
        <p class="updated">${escapeHtml(updated)}</p>
      </header>
${sectionsHtml}
    </article>`;
  }).join('\n<hr class="divider">\n');

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(pageTitle)}</title>
  <style>
    :root {
      color-scheme: dark light;
      --bg: #050810;
      --card: #0b1628;
      --border: #1e293b;
      --text: #f1f5f9;
      --muted: #94a3b8;
      --accent: #00ff87;
    }
    @media (prefers-color-scheme: light) {
      :root {
        --bg: #f8fafc;
        --card: #ffffff;
        --border: #e2e8f0;
        --text: #0f172a;
        --muted: #475569;
        --accent: #01875f;
      }
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 24px 16px 48px;
      background: var(--bg);
      color: var(--text);
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      line-height: 1.6;
    }
    main {
      max-width: 720px;
      margin: 0 auto;
    }
    .top {
      margin-bottom: 24px;
      padding-bottom: 16px;
      border-bottom: 1px solid var(--border);
    }
    .brand {
      font-size: 20px;
      font-weight: 800;
      color: var(--accent);
      margin: 0 0 8px;
    }
    nav {
      font-size: 14px;
      color: var(--muted);
    }
    a {
      color: var(--accent);
      text-decoration: none;
    }
    a:hover { text-decoration: underline; }
    .lang-header {
      margin: 24px 0 16px;
    }
    .lang-badge {
      display: inline-block;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--accent);
      border: 1px solid var(--accent);
      border-radius: 999px;
      padding: 2px 10px;
      margin-bottom: 8px;
    }
    h2 {
      font-size: 24px;
      margin: 0 0 4px;
    }
    .updated {
      font-size: 13px;
      color: var(--muted);
      margin: 0;
    }
    .card {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 16px;
      margin-bottom: 12px;
    }
    .card h3 {
      font-size: 16px;
      margin: 0 0 8px;
    }
    .card p {
      font-size: 15px;
      color: var(--muted);
      margin: 0;
    }
    .divider {
      border: 0;
      border-top: 1px solid var(--border);
      margin: 32px 0;
    }
    footer {
      margin-top: 32px;
      padding-top: 16px;
      border-top: 1px solid var(--border);
      font-size: 13px;
      color: var(--muted);
      text-align: center;
    }
  </style>
</head>
<body>
  <main>
    <div class="top">
      <p class="brand">FutStar</p>
      <nav>${navLinks} · <a href="${escapeHtml(otherHref)}">${escapeHtml(otherLabel)}</a></nav>
    </div>
${langBlocks}
    <footer>
      <p>FutStar · <a href="${escapeHtml(otherHref)}">${escapeHtml(otherLabel)}</a></p>
    </footer>
  </main>
</body>
</html>
`;
}

mkdirSync(publicDir, { recursive: true });

writeFileSync(
  resolve(publicDir, 'privacy.html'),
  renderPage({
    prefix: 'privacy',
    pageTitle: 'FutStar — Política de Privacidade / Privacy Policy / Política de Privacidad',
    otherHref: 'terms.html',
    otherLabel: 'Termos / Terms / Términos',
  }),
  'utf8',
);

writeFileSync(
  resolve(publicDir, 'terms.html'),
  renderPage({
    prefix: 'terms',
    pageTitle: 'FutStar — Termos de Uso / Terms of Use / Términos de Uso',
    otherHref: 'privacy.html',
    otherLabel: 'Privacidade / Privacy / Privacidad',
  }),
  'utf8',
);

console.log('Generated public/privacy.html and public/terms.html');
