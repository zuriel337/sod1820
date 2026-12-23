// Build-time projection only. One decorative picture outside #root survives React routes/account remounts.
// No client module, fetch script, new theme store or per-page background owner.
import { readFileSync } from 'node:fs';
import { ROYAL_CONNECTED_ATMOSPHERE_2029 as art } from '../../src/lib/brandAssets2029.js';
import { resolve2029Palette } from '../../src/lib/paletteTokens2029.js';
import { POST_ARTICLE_THEME_SCRIPT } from '../../src/lib/research/postArticleFrame2029.js';
// The decorative picture is the Largest Contentful Paint element of the phone's first screen on every page type measured (29.11.2026, 25 of 25 direct entries: post, number, world):
// with the low fetch priority it finished 65-85 ms later than at the browser's own priority (lab, same artifact, Slow 4G, n=5 per page and variant), so no priority attribute is written (the browser decides).
// The palace's own ground, per light. It is the --q-base (and its ink, key and tile) of royalHome337.css, which arrives with the lazy
// frame; the document needs it before any script runs. test/royal-first-frame-337.test.mjs keeps the two equal.
export const ROYAL_FIRST_FRAME_2029 = Object.freeze({
  dark: { base: '#080f20', tile: '#101c31', fg: '#f2f5ff', key: '#f0d397' },
  light: { base: '#f2f5fa', tile: '#ffffffc4', fg: '#122747', key: '#805a14' },
  parchment: { base: '#f7f1e4', tile: '#fffaf0', fg: '#27273b', key: '#745013' },
});
// The opening bar takes the palace bar's height, crown and ground, so neither the old brown page nor the old hanging arch is painted first.
export function royalFirstFrameStyle2029() {
  const tokens = Object.entries(ROYAL_FIRST_FRAME_2029).map(([preset, t]) =>
    `${preset === 'dark' ? 'html' : `html[data-theme-2029="${preset}"]`}{--rf-base:${t.base};--rf-tile:${t.tile};--rf-fg:${t.fg};--rf-key:${t.key}}`).join('');
  const opening = ':is(html,html[data-theme-2029]) body .sod29-opening';
  return `<style data-royal-first-frame>${tokens}
html,html body,html .r29-site-backdrop.r29-site-backdrop{background:var(--rf-base)}
${opening}{--o-bar:var(--reading-bar);--o-crown:var(--reading-crown);--o-reserve:calc(var(--reading-reserve) - var(--reading-bar));--o-glass:transparent;color:var(--rf-fg)}
${opening}-bar{box-shadow:none}${opening}-bar::after,${opening}-dip{display:none}
html body .sod29-opening-actions{color:var(--rf-fg)}html body .sod29-opening-actions summary{color:var(--rf-key)}
html body .sod29-opening-actions :is(nav,form){background:var(--rf-base);border-color:var(--rf-key)}html body .sod29-opening-actions input{background:var(--rf-tile);border-color:var(--rf-key)}
</style>`;
}
// Applied to the finished default document. The palace paints its own room over the backdrop layer, so the old connected picture is not
// downloaded there at all.
export function royalPalaceDocument2029(document) {
  return document.replace(/(<div id="sod29-royal-backdrop"[^>]*>)[\s\S]*?<\/picture>/, '$1')
    .replace(/(<meta name="theme-color" content=")[^"]*/, `$1${ROYAL_FIRST_FRAME_2029.dark.base}`)
    .replace('</head>', `${royalFirstFrameStyle2029()}</head>`);
}
// The palace is the only official build. The mark above is what the built document and the served document are checked for.
export const isRoyalPalaceDocument2029 = document => /<style data-royal-first-frame>/.test(document);
export function assertRoyalPalaceDocument2029(document) {
  if (!isRoyalPalaceDocument2029(document)) throw new Error('royal_palace_document_missing: the built document is not the palace');
}
export function royalBackdropDocument2029(html) {
  if (!html.includes('id="root"') || html.includes('id="sod29-royal-backdrop"')) return html;
  const palette = ['dark', 'light', 'parchment'].map(preset => {
    const p = resolve2029Palette(preset);
    const selector = preset === 'dark' ? '.r29-site-backdrop' : `html[data-theme-2029="${preset}"] .r29-site-backdrop`;
    return `${selector}{--s29-page:${p.pageBg};--s29-frame:${p.frame || p.card}}`;
  }).join('');
  const css = readFileSync(new URL('../../src/components/experience2029/royalBackdrop2029.css', import.meta.url), 'utf8');
  const picture = `<div id="sod29-royal-backdrop" class="r29-site-backdrop" aria-hidden="true"><picture class="r29-connected-art"><source media="(min-width:650px)" type="image/avif" srcset="${art.desktop.avif}"><source media="(min-width:650px)" type="image/webp" srcset="${art.desktop.webp}"><source type="image/avif" srcset="${art.mobile.avif}"><img src="${art.mobile.webp}" width="500" height="547" alt="" decoding="async"></picture></div>`;
  return html.replace('</head>', `${POST_ARTICLE_THEME_SCRIPT}<style data-royal-backdrop>${palette}${css}</style></head>`)
    .replace(/<body([^>]*)>/, `<body$1>${picture}`);
}
