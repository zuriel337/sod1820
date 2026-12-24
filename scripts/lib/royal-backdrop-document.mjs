// Build-time projection only. One decorative picture outside #root survives React routes/account remounts.
// No client module, fetch script, new theme store or per-page background owner.
import { readFileSync } from 'node:fs';
import { ROYAL_CONNECTED_ATMOSPHERE_2029 as art } from '../../src/lib/brandAssets2029.js';
import { resolve2029Palette } from '../../src/lib/paletteTokens2029.js';
import { POST_ARTICLE_THEME_SCRIPT } from '../../src/lib/research/postArticleFrame2029.js';
import { ROYAL_FIRST_FRAME_2029, ROYAL_FIRST_FRAME_MARKUP_2029, ROYAL_FIRST_FRAME_ADDRESS_2029, royalFirstFrameStyle2029 } from './royal-first-frame.mjs';
export { ROYAL_FIRST_FRAME_2029, royalFirstFrameStyle2029 };
// The decorative picture is the Largest Contentful Paint element of the phone's first screen on every page type measured (29.11.2026, 25 of 25 direct entries: post, number, world):
// with the low fetch priority it finished 65-85 ms later than at the browser's own priority (lab, same artifact, Slow 4G, n=5 per page and variant), so no priority attribute is written (the browser decides).
// Applied to the finished default document. The palace paints its own room over the backdrop layer, so the old connected picture is not
// downloaded there at all.
export function royalPalaceDocument2029(document) {
  return document.replace(/(<div id="sod29-royal-backdrop"[^>]*>)[\s\S]*?<\/picture>/, '$1')
    .replace(/(<meta name="theme-color" content=")[^"]*/, `$1${ROYAL_FIRST_FRAME_2029.dark.base}`)
    .replace('</head>', `${royalFirstFrameStyle2029()}</head>`)
    // Before the root, so the frame is parsed with the first bytes of the body and is there at the first paint.
    .replace('<div id="root">', root => ROYAL_FIRST_FRAME_MARKUP_2029 + root)
    .replace(/<div class="sod29-opening"[^>]*>/, shell => shell + ROYAL_FIRST_FRAME_ADDRESS_2029);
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
