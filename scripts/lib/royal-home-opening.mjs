// The Home's own opening in the document of "/" (package 5, owner recording from a real phone, 26.12.2026).
//
// Before: the document drew the first words in a layout of their own, the application then added the curtains, removed the words, showed an
// empty place while the Home's opening was still downloading, and only then the real opening came. Now the same opening, at the same place,
// is in the first paint, and the application's own opening replaces it where it stands.
//
// EXTENDS the drawn first frame (royal-first-frame.mjs) and the route-only comment of route-preload.js. No waiting screen, no invented progress
// and no second Home: a title, the two gates and the three open rooms, all real links. It is a copy, so test/home-opening-continuity-337.browser.mjs
// measures it against the settled page (place, size, colour, words, addresses) and it cannot drift silently.
// The approved words of the document (first-words.js) are not touched: the same text, heading and links for every reader. They stand below the
// opening, where the Home continues, instead of on top of it. The title here is therefore not a second heading.
import { readFileSync } from 'node:fs';
import { HOME_LIVING_COPY_HE as T } from '../../src/lib/homeLivingCopy2029.js';
import { ALEF_ICON_PATH, ALEF_ICON_TRANSFORM } from '../../src/components/experience2029/hebrewIconPaths.js';
import { HOME_OPENING_MARK } from '../../public-reading-deploy/route-preload.js';

const css = readFileSync(new URL('../../src/components/experience2029/royalHome337.css', import.meta.url), 'utf8');
// The curtain, the edge of the bar and its golden line are read from the Home's own stylesheet, never copied.
const drawing = name => {
  const found = new RegExp(`html\\[data-palace337\\] \\{[^}]*?--pc-${name}:(url\\("data:image/svg\\+xml;base64,[A-Za-z0-9+/=]+"\\))`).exec(css)?.[1];
  if (!found) throw new Error(`missing_home_drawing:${name}`);
  // The same picture as plain text: base64 hides its repetition from the transfer's compression.
  const svg = Buffer.from(found.slice(found.indexOf('base64,') + 7, -2), 'base64').toString('utf8');
  return `url("data:image/svg+xml,${svg.replace(/\s+/g, ' ').replace(/%/g, '%25').replace(/#/g, '%23').replace(/"/g, "'")}")`;
};
const waiting = 'html body:has(#root>.sod29-opening[data-at="/"])';
const words = 'html body .sod29-first-words[data-first-words^=home]';
const after = 'padding-top:360px';

export const homeOpeningStyle = () => `<style data-royal-home-opening>
html{--ho-mid:#c1cde2;--ho-dec:#e8cb8d;--ho-surface:#0a142c;--ho-haze:1;--ho-line:color-mix(in srgb,var(--rf-key) 40%,transparent);--ho-rail:0px}
html[data-theme-2029="light"]{--ho-mid:#364d69;--ho-dec:#a98139;--ho-surface:var(--rf-base);--ho-haze:.45}
html[data-theme-2029="parchment"]{--ho-mid:#4d4953;--ho-dec:#926c34;--ho-surface:var(--rf-base);--ho-haze:.45}
@media(min-width:981px){html{--ho-rail:72px}}#root{--ho-rail:0px;--ho-in:0px}@media(min-width:981px){#root{--ho-in:36px}}
.ho-sky,.ho{display:none;position:absolute;pointer-events:none}
${waiting}>:is(.ho-sky,.ho),#root .ho{display:block}@media(scripting:none){body>:is(.ho-sky,.ho){display:block!important}}
.ho-sky{top:45px;left:calc((100% - var(--ho-rail))/2);translate:-50% 0;width:calc(100% - var(--ho-rail));height:clamp(308px,40vh,410px);opacity:var(--ho-haze);background:linear-gradient(180deg,transparent 24%,color-mix(in srgb,var(--rf-base) 20%,transparent) 48%,var(--rf-base) 86%),radial-gradient(ellipse 37% 72% at 50% 44%,color-mix(in srgb,var(--rf-base) 77%,transparent) 35%,transparent 95%),${drawing('art')} center top/100% 100% no-repeat}
${waiting} .sod29-opening .sod29-opening-bar.sod29-opening-bar{background:linear-gradient(var(--ho-surface) calc(100% - 51px),transparent calc(100% - 51px)) 0 0/100% 100%;isolation:isolate;border:0}
${waiting} .sod29-opening .sod29-opening-bar.sod29-opening-bar::before,${waiting} .sod29-opening .sod29-opening-bar.sod29-opening-bar::after{content:"";display:block;position:absolute;inset:auto 0 -4px;z-index:-1;width:100%;height:56px;border:0;opacity:1;box-shadow:none}
${waiting} .sod29-opening .sod29-opening-bar.sod29-opening-bar::before{background:var(--ho-surface);mask:${drawing('lip')} center/100% 100% no-repeat}
${waiting} .sod29-opening .sod29-opening-bar.sod29-opening-bar::after{background:${drawing('rim')} center/100% 100% no-repeat;mask:none}
${waiting} .sod29-opening-dip{display:none}${waiting}>.sod29-first-frame .ff-strip{left:50%}
#root .ho::before{content:"";position:absolute;box-sizing:border-box;top:-46px;left:50%;translate:-50% 0;width:min(100%,760px);height:46px;background:linear-gradient(105deg,var(--rf-strip));border-block:1px solid rgb(var(--rf-brow)/.56)}
.ho{z-index:1;top:152px;left:calc(50% + var(--ho-in,0px));translate:-50% 0;box-sizing:border-box;width:min(100% - var(--ho-rail),784px);padding:clamp(12px,2vh,24px) 12px 24px;overflow-x:clip;text-align:center;color:var(--rf-fg);font:400 18px/1.72 Rubik,'Sod Rubik Fallback',Arial,sans-serif;-webkit-tap-highlight-color:transparent}
.ho a{pointer-events:auto;color:inherit;text-decoration:none}.ho svg{fill:none;stroke:currentColor;stroke-linecap:round;stroke-linejoin:round}
.ho p{margin:0}.ho.ho :is(.ho-title,.ho-open){font-family:Rubik,'Sod Rubik Fallback',Arial,sans-serif}.ho.ho .ho-title{margin:0 0 18px;font-size:clamp(39px,6vw,62px);font-weight:650;line-height:1.15;letter-spacing:-.045em}
.ho-gates{display:flex;align-items:center;justify-content:center;gap:clamp(10px,4vw,26px)}.ho-gates::after{content:"";width:4px;height:4px;transform:rotate(45deg);background:var(--ho-dec);opacity:.7}
.ho-gates a{display:inline-flex;gap:9px;align-items:center;min-height:44px;color:var(--ho-mid);font-weight:500;font-size:clamp(15px,1.6vw,18px)}.ho-gates a:last-child{order:2}.ho-gates svg{width:22px;height:22px;stroke-width:1.5;color:var(--rf-key)}
.ho-rooms{position:relative;isolation:isolate;max-width:680px;margin:14px auto 0}
.ho-rooms::before{content:"";position:absolute;inset:-8px -20px -16px;z-index:-1;mask-image:radial-gradient(ellipse 55% 52% at center,#000 26%,transparent);background:radial-gradient(ellipse 42% 75% at 25% 54%,#91705133,transparent),radial-gradient(ellipse 52% 80% at 76% 58%,#234d8b70,transparent)}
.ho.ho .ho-open{display:flex;align-items:center;justify-content:center;gap:12px;margin:0 0 6px;font-size:clamp(17px,4.4vw,22px);font-weight:500;color:var(--rf-key)}.ho-open::before,.ho-open::after{content:"";flex:1;height:1px;background:linear-gradient(90deg,transparent,var(--ho-line) 97%,var(--rf-key))}.ho-open::before{transform:rotate(180deg)}
.ho-doors{display:flex;align-items:stretch}
.ho-doors a{position:relative;flex:1 1 0;min-width:0;box-sizing:border-box;padding:4px;display:flex;flex-direction:column;align-items:center;gap:4px;line-height:1.25}
.ho-doors a+a::before{content:"";position:absolute;width:1px;height:94%;top:3%;inset-inline-start:0;background:linear-gradient(transparent,var(--ho-line),transparent)}
.ho-doors em{position:absolute;z-index:1;top:-9px;inset-inline-start:4px;font:600 13px/1.6 Rubik,'Sod Rubik Fallback',Arial,sans-serif;color:var(--rf-base);background:var(--rf-key);border-radius:12px;padding:0 9px}
.ho-doors strong{font-size:clamp(17px,2vw,22px);font-weight:550}.ho-doors .ho-what{font-size:14px;color:var(--ho-mid)}.ho-what b{font-weight:400;color:var(--rf-key)}@media(max-width:350px){.ho-what b{display:none}}
.ho-sign{height:54px;width:min(112px,86%);position:relative;display:grid;place-items:center;isolation:isolate;color:var(--rf-key)}
.ho-sign::before,.ho-sign::after{content:"";position:absolute;inset:6px -4px;z-index:-1;transform:rotate(-12deg);border-radius:50%;border:1px solid var(--ho-line);mask-image:linear-gradient(90deg,#000,transparent 42%,transparent 65%,#000)}.ho-sign::after{transform:rotate(16deg);inset:9px -6px;opacity:.5}
.ho-sign>svg{width:44px;height:44px;stroke-width:1.8}.ho-sign>b{font-size:39px;letter-spacing:-.06em;font-weight:750;line-height:1.1}
html:not([data-theme-2029="light"],[data-theme-2029="parchment"]) .ho-sign>b{background:linear-gradient(#fff5d4 15%,#efbb5b 58%,#bd7b37 64%,#ffe897 88%);background-clip:text;color:transparent;filter:drop-shadow(0 1px 0 #855121)}
.ho a:focus-visible{outline:2px solid var(--rf-key);outline-offset:1px}
${words}{padding-top:100vh;padding-top:100svh}@media(scripting:none){${words}{${after}}}html body:has([data-sod-reading-only]) .sod29-first-words[data-first-words^=home]{${after}}
</style>`;

const gate = (href, label, path) => `<a href="${href}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>${label}</a>`;
const door = (href, sign, label, copy, fresh = '') => `<a href="${href}">${fresh && `<em>${fresh}</em>`}<span class="ho-sign" aria-hidden="true">${sign}</span><strong>${label}</strong><span class="ho-what">${copy}<b aria-hidden="true"> ←</b></span></a>`;
const icon = body => `<svg viewBox="0 0 24 24">${body}</svg>`;
const CALCULATOR = icon('<rect x="5" y="2.5" width="14" height="19" rx="2.5"/><rect x="8" y="6" width="8" height="3.5" rx="1"/><path d="M8.5 13.5h.01M12 13.5h.01M15.5 13.5h.01M8.5 17.5h.01M12 17.5h.01M15.5 17.5h.01"/>');
const LETTERS = icon(`<path d="${ALEF_ICON_PATH}" transform="${ALEF_ICON_TRANSFORM}" stroke="none" fill="currentColor"/>`);

export const homeOpeningMarkup = () => `<span class="ho-sky" aria-hidden="true"></span><section class="ho" dir="rtl" aria-label="סוד 1820"><p class="ho-title">סוד 1820</p>`
  + `<nav class="ho-gates" aria-label="${T.gates}">${gate('/start', T.gateStart, 'M4 20V9a8 8 0 0 1 16 0v11M2 20h20M8 20V10a4 4 0 0 1 8 0v10M12 2v2')}${gate('/chibur-bein-hasafot-mafteach-lagan', T.gateLanguage, 'M3 5h11M8 2v3M12 5q-1 8-9 12M5 9q2 5 6 6M12 21l5-12 5 12M14 17h6')}</nav>`
  + `<div class="ho-rooms"><p class="ho-open">${T.openRooms}</p><nav class="ho-doors" aria-label="${T.openRooms}">`
  + door('/number/358?focus=משיח&amp;method=רגיל', '<b dir="ltr">358</b>', 'דף המספר', 'לחקירת משיח')
  + door('/gematria', CALCULATOR, 'מחשבון גימטריה', 'לשם או ביטוי')
  + door('/heichal?lab=gematria', LETTERS, 'מעבדת האותיות', 'מילויים וחתכים', T.fresh)
  + '</nav></div></section>';

// The application takes the page in two steps: first its frame, with an empty slot, then the Home. The drawing moves into that slot (and into the
// Home's own waiting place), exactly as the first words do (FIRST_WORDS_KEEPER), so it lies under the real bars and menus. React removes the slot
// with everything in it when the real opening is ready. Two addresses of the slot, no second loader and no timer.
const KEEPER = '<script>(function(){var h=document.querySelector(".ho"),b=document.body;if(!h||!window.MutationObserver)return;var o=new MutationObserver(function(){var r=document.getElementById("root"),c=r&&r.querySelector("[data-first-words-slot]");if(c){if(!c.contains(h))c.prepend(h)}else if(r&&r.firstElementChild&&!r.querySelector(".sod29-opening"))o.disconnect()});o.observe(b,{childList:true,subtree:true})})()</script>';

/** Build side: the inert comments in the shared document. Only the Home's address turns it into markup (withRoutePreloads2029). */
export function withHomeOpening2029(document) {
  const drawing = (homeOpeningStyle() + homeOpeningMarkup() + KEEPER).replace(/\n\s*/g, '');
  if (drawing.includes('-->') || !document.includes('<div id="root">')) throw new Error('home_opening_has_no_place');
  return document.replace('<div id="root">', root => `<!--${HOME_OPENING_MARK} ${drawing} -->${root}`);
}
