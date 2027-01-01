// The first frame of every page: the palace's closed frame, drawn by the document itself before any script runs.
//
// It stands outside #root, beside the document's own controls, and is shown only while the opening shell is the content of the root. So the
// bar, the crown, the discovery strip and the five entries are in their final place from the first paint, and the real System Frame replaces
// them without a jump. Nothing here enters the application's code: it is markup and CSS of the document (test/home-first-words-2029.browser.mjs
// compares it with the real frame, so the copy cannot drift silently).
//
// An entry is a real link where a page answers it, and a plain drawing where only the application can (the two rooms that are being built and
// the display centre).

// The palace's own colours, per light. base/tile/fg/key are the ground of royalHome337.css; the rest is what the closed frame paints
// (royalContinuity2029.css): frame = --bg of the bars, ink = --fg, gold = --gold, tool = the display control's blue, bar = the bottom bar, line, brow = the gold hairline.
export const ROYAL_FIRST_FRAME_2029 = Object.freeze({
  dark: { base: '#080f20', tile: '#101c31', fg: '#f2f5ff', key: '#f0d397', frame: '#041325', ink: '#faf9f4', gold: '#ffdc99', line: '#68edf73d', brow: '249 186 63', strip: '#0a1c41,#081228 55%,#0a1c41', bar: '#0f2045,#050b1d', glow: '55 81 138', chat: '#07040e' },
  light: { base: '#f2f5fa', tile: '#ffffffc4', fg: '#122747', key: '#805a14', frame: '#f6f9ff', ink: '#122546', gold: '#764717', line: '#17366733', brow: '135 94 19', strip: '#dfe7fa,#fff 55%,#f4f1ea', bar: '#eaf0f9,#f4f7fc', glow: '197 215 243', chat: '#f2f5fa' },
  parchment: { base: '#f7f1e4', tile: '#fffaf0', fg: '#27273b', key: '#745013', frame: '#f7e9ce', ink: '#122546', gold: '#744411', line: '#7548123d', brow: '128 87 14', strip: '#dfe2eb,#fff9ee 55%,#f4eada', bar: '#eee3cf,#f4edde', glow: '235 218 188', chat: '#f7f1e4' },
});

// The grounds of the rooms before their pictures arrive, in the document itself. Order = the frame's own data-illumination.
// SKIES: the settled ground of a room (picture, veils and light together) in each theme, 12 by 20 points, about 90 bytes each. One small image
// instead of the frame's five full-screen layers: the first paint is not delayed by drawing them (docs/reviews/royal-first-frame-337-20261223).
// PICTURES: the same reduction of the picture alone, under the frame's own layers, so the real picture sharpens over its own light.
const PICTURES = Object.freeze([
  'UklGRlgAAABXRUJQVlA4IEwAAABQAwCdASoMABQAPu1iqU2ppaQiMAgBMB2JYgCdACB9bdVngAD+5fbzJUzPks07NDYDVN9UNtXRFbPwJKyfY6wj6fLVAQeRG63yCAAA', // palace
  'UklGRnQAAABXRUJQVlA4IGgAAADwAwCdASoMABQAPu1kqU2ppaQiMAgBMB2JYgAAW/EEZOPFjAUra04AAP7yqTshO9uhzqBT+XmYuo5lKYQrgcg7xr9w4Rymn8GW2qRl/mUV9a94BKX/cbEjt0MwmY47yCwpmtFSURAAAA==', // hall
  'UklGRk4AAABXRUJQVlA4IEIAAABwAwCdASoMABQAPu1iqU2ppaQiMAgBMB2JQBOmUI7gBTaPheAA/uxvqgt1ZZ9+opFSuaWch3Pxg7P+OQKKbtwoAAA=', // soul
  'UklGRk4AAABXRUJQVlA4IEIAAAAQAwCdASoMABQAPu1iqU2ppaQiMAgBMB2JYwCdMoAEccAA/u9WU/+pyzY2RnjxSJX3XVvTMhjIwhTSqnYYKyAmQAA=', // atlas
]);
const SKIES = Object.freeze({
  dark: ['UklGRlIAAABXRUJQVlA4IEYAAACQAwCdASoMABQAPrVInkmnJCKhMAgA4BaJYwCdMoAC/MLVVaFoAP7xGzPqb5nqZxA2cINnQYCay7G1/6T+wpfXhsHp4yAA', 'UklGRkAAAABXRUJQVlA4IDQAAADwAgCdASoMABQAPrVInkmnJCKhMAgA4BaJYwC2yDBsAAD+8ijkPEOjuv7o5/DCjnfpQ8AA', 'UklGRlIAAABXRUJQVlA4IEYAAABwAwCdASoMABQAPrVInkmnJCKhMAgA4BaJZQCdMoAC9A25VAAA/u8mfUip4R++l76hr49nGAgX0Mo2yMyNXV4flyXfAAAA', 'UklGRlIAAABXRUJQVlA4IEYAAABQAwCdASoMABQAPrVInkmnJCKhMAgA4BaJYwC7ABuFx9B+AAD+8RKad7FZTMINX7pvb5BB80eALq0li2OfkdvH/t5M/gAA'],
  light: ['UklGRk4AAABXRUJQVlA4IEIAAACwAwCdASoMABQAPrVInkmnJCKhMAgA4BaJZwDG9CFrtTcKD9nD6AD+6H+MX+1b4KUOteofx4XHJIJYG07/0CwgQAA=', 'UklGRk4AAABXRUJQVlA4IEIAAACwAwCdASoMABQAPrVKnkonJCKhsAgA4BaJZwDE2Bu0vQhlUa1IAAD+1rGsEZzYHqk59PHJnq+Z6DxsrhF0ZfQAAAA=', 'UklGRkgAAABXRUJQVlA4IDwAAACQAwCdASoMABQAPrVKnkonJCKhsAgA4BaJZwC7ACFsn0bVdT2AAP7oRP0S/CIst/Rj3rkeTO/+XRhsAAA=', 'UklGRkwAAABXRUJQVlA4IEAAAABQAwCdASoMABQAPrVInkmnJCKhMAgA4BaJZwC7ACFeWtsMAAD+4TxNnRlrRF8JTl4oUh1a/9CXcs8sdF59QAAA'],
  parchment: ['UklGRlIAAABXRUJQVlA4IEYAAADwAwCdASoMABQAPrVInkmnJCKhMAgA4BaJYwCdACFSlnLKkFtiL+QAAP7XFS7XFTMnbjDrBVdiNepkClqaEFAKkvELzoAA', 'UklGRlIAAABXRUJQVlA4IEYAAADQAwCdASoMABQAPrVInkmnJCKhMAgA4BaJYwCdACFsldD6MjLIywAA/rUVAse+qC6YQ3TN0a+GJZcEWr1c6m21bgddAAAA', 'UklGRk4AAABXRUJQVlA4IEIAAADwAwCdASoMABQAPrVKnkonJCKhsAgA4BaJYwCw7CHfz3auKTp+Ot4AAP7XDuK7Y1cQraRqeABrp1JI2AuDFUQAAAA=', 'UklGRk4AAABXRUJQVlA4IEIAAADwAwCdASoMABQAPrVInkmnJCKhMAgA4BaJYwCdMoADTt0KZordmUsAAP7IJ1iOvi/y5I1ixmJFGp9DYsSk+8xAAAA='],
});

// Pages whose bar is not the common one: the entrance pages carry the large crown, and the cipher brings its own tool bar.
const TALL = ':is([data-at="/"],[data-at="/2029"],[data-at="/start"])';
const OWN_BAR = '[data-at="/code"]';
// Pages whose sky is not the atlas (useRoyalMotion: 1 the hall, 2 the soul), and the pages that have a ground of their own and no picture.
const from = (...paths) => `:is(${paths.map(path => `[data-at^="${path}"]`).join(',')})`;
const HALL = from('/heichal', '/2029/heichal'), SOUL = from('/books', '/login', '/map', '/community', '/study', '/2029/community', '/2029/books');
const QUIET = ':is([data-at="/"],[data-at="/2029"],[data-at="/gematria"],[data-at="/community/chat"])';
const HOME = ':is([data-at="/"],[data-at="/2029"])';
// The frame waits for the page's address: a paint that falls between the opening shell and its address used to draw the common bar first and
// then move the strip to the tall one (measured 0.0079 at 320). Without scripts no address ever comes, and the common bar is drawn at once.
const waiting = at => `body:has(#root>.sod29-opening${at || '[data-at]'})`;

// The page's own first words (public-reading-deploy/first-words.js), dressed as the head of a room. The words themselves, their markup and their
// links are the server's and are not touched here: the same text is read by a person and by a search engine, only drawn like the room it opens.
// The selectors use ^= on purpose: a document that contains data-first-words= already has its words, and the server would add none.
// Rows keep one fixed height and the grid its columns, so a font that arrives later moves nothing. The emblem is a mask over the theme's gold.
const EMBLEM = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 300 64' fill='none' stroke='%23000'%3E%3Ccircle cx='150' cy='34' r='27'/%3E%3Ccircle cx='150' cy='34' r='22.5' stroke-dasharray='1 3.7' opacity='.6'/%3E%3Cpath d='M112 34H20M188 34H280' opacity='.35'/%3E%3Cpath fill='%23000' stroke='none' d='M150 0l2.4 4.6L157 7l-4.6 2.4L150 14l-2.4-4.6L143 7l4.6-2.4ZM150 20q1.6 12.4 14 14-12.4 1.6-14 14-1.6-12.4-14-14 12.4-1.6 14-14Z'/%3E%3C/svg%3E")`;
const wordsStyle = w => `${w}{--ff-emblem:${EMBLEM} center/300px 64px no-repeat;max-width:46rem;padding:0 18px 128px;text-align:center;font-size:16px;line-height:1.7}
${w}::before{content:"";display:block;height:64px;margin:9px auto 24px;background:var(--rf-gold);-webkit-mask:var(--ff-emblem);mask:var(--ff-emblem)}
${w} h1{margin:0 auto 14px;font:700 clamp(27px,7.4vw,36px)/1.25 Rubik,'Sod Rubik Fallback',Arial,sans-serif;color:var(--rf-ink)}
${w} h2{display:flex;align-items:center;gap:14px;margin:26px 0 10px;font:600 17px/1.4 Rubik,'Sod Rubik Fallback',Arial,sans-serif;color:var(--rf-gold)}
${w} h2::before,${w} h2::after{content:"";flex:1;height:1px;background:linear-gradient(to left,rgb(var(--rf-brow)/.6),transparent)}${w} h2::before{transform:scaleX(-1)}
${w} h3{color:var(--rf-gold)}
${w}>p{max-width:36rem;margin:0 auto 12px}
${w} a{color:var(--rf-gold);text-decoration-color:rgb(var(--rf-brow)/.45);text-underline-offset:5px}
${w} ul{gap:0 14px;margin-bottom:18px;grid-template-columns:repeat(auto-fit,minmax(9.6rem,1fr))}${w} ul.w{grid-template-columns:1fr}
${w} li{padding:0;background:linear-gradient(90deg,transparent,var(--rf-line) 30% 70%,transparent) bottom/100% 1px no-repeat}
${w} li a{display:inline-block;padding:9px 4px;color:var(--rf-ink);text-decoration:none}
${w}:is([data-first-words^=number],[data-first-words^=phrase]) h1{color:var(--rf-gold);font-weight:800}${w}[data-first-words^=number] h1{font-size:clamp(34px,9.4vw,52px)}
${w}:is([data-first-words^=home],[data-first-words^=gematria])::before{display:none}
${w}[data-first-words^=home] h1{padding-top:8px}${w}[data-first-words^=gematria] h1{padding-top:34px;font-size:clamp(22px,5.6vw,26px)}
@media(max-width:980px){${w}[data-first-words^=community-chat]{padding-top:168px}}`;

// Two rules worth a word (kept here, so the document does not carry it):
// ff-crown: the frame's own crown arrives a moment after the frame. The small one stands behind it until then, and leaves so the settled crown is untouched.
// ff-alive: a waiting page is never frozen (Operation Visibility Law). After a second the strip's lower line breathes, a cue with no invented percentage.
export function royalFirstFrameStyle2029() {
  const tokens = Object.entries(ROYAL_FIRST_FRAME_2029).map(([preset, t]) =>
    `${preset === 'dark' ? 'html' : `html[data-theme-2029="${preset}"]`}{${Object.entries(t).map(([name, value]) => `--rf-${name}:${value}`).join(';')};${SKIES[preset].map((sky, i) => `--rf-sky${i}:url(data:image/webp;base64,${sky})`).join(';')}}`).join('');
  const opening = ':is(html,html[data-theme-2029]) body .sod29-opening';
  const f = '.sod29-first-frame', a = 'html body .sod29-opening-actions';
  const common = page => `${page}{--ff-sky:var(--rf-sky3);--ff-h:var(--reading-bar);--ff-top:calc((var(--ff-h) - 44px)/2);--ff-rail:0px}${page}>.r29-site-backdrop{background:var(--ff-sky) center/100% 100% no-repeat}${page}>${f}{display:block}@media(min-width:981px){${page}{--ff-rail:72px}}`;
  return `<style data-royal-first-frame>${tokens}
html,html body,html .r29-site-backdrop.r29-site-backdrop{background:var(--rf-base)}
${opening}{--o-bar:var(--reading-bar);--o-crown:var(--reading-crown);--o-reserve:calc(var(--reading-reserve) - var(--reading-bar));--o-glass:transparent;color:var(--rf-fg)}
${opening}${TALL}{--o-bar:106px;--o-crown:92px}
${opening}-bar{box-shadow:none;background:linear-gradient(var(--rf-frame),color-mix(in srgb,var(--rf-frame) 82%,transparent))}${opening}-bar::after,${opening}-dip{display:none}
${opening}-crown img{inset-block-start:calc((var(--o-bar) - var(--o-crown))/2);filter:drop-shadow(0 2px 5px #09042d80)}
html body .sod29-header-crown>img{background:url(/brand/2029/canonical-lockup-128.webp) center/contain no-repeat;animation:ff-crown 0s 6s forwards}@keyframes ff-crown{to{background-image:none}}
${PICTURES.map((picture, i) => `html #root .sod29-root.royal-shell[data-illumination="${i}"] .wings .vista{background:var(--sky) center top/100% 100% no-repeat,url(data:image/webp;base64,${picture}) center top/100% 100% no-repeat}`).join('')}
${f}{display:none;color:var(--rf-ink);font:500 13px/15px Rubik,'Sod Rubik Fallback',Arial,sans-serif;-webkit-tap-highlight-color:transparent}
${common(waiting())}@media(scripting:none){${common('body:has(#root>.sod29-opening)')}}
${waiting(TALL)}{--ff-h:106px;--ff-sky:var(--rf-sky0)}${waiting(HOME)}{--ff-top:6px}${waiting(HALL)}{--ff-sky:var(--rf-sky1)}${waiting(SOUL)}{--ff-sky:var(--rf-sky2)}
${waiting(QUIET)}>.r29-site-backdrop{background:radial-gradient(ellipse 74% 460px at 50% 0,rgb(var(--rf-glow)/.55),transparent),var(--rf-base)}
${waiting('[data-at="/community/chat"]')}>.r29-site-backdrop{background:var(--rf-chat)}
${waiting(OWN_BAR)}>${f} .ff-dock{display:none}
${f} :is(a,span){color:inherit;text-decoration:none}
${f} svg{display:block;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
${f} :is(.ff-strip,.ff-end,.ff-rail,.ff-dock){position:absolute;z-index:50}
.ff-strip{inset-block-start:var(--ff-h);left:calc((100% - var(--ff-rail))/2);width:min(100% - var(--ff-rail),760px);height:46px;transform:translateX(-50%);background:linear-gradient(105deg,var(--rf-strip));border-block:1px solid rgb(var(--rf-brow)/.56);box-shadow:0 5px 12px #0001}
.ff-strip::after{content:"";position:absolute;inset:auto 0 -2px;height:3px;background:linear-gradient(90deg,transparent 8%,rgb(var(--rf-brow)),transparent 92%);opacity:0;animation:ff-alive 2.4s ease-in-out 1s infinite}
@keyframes ff-alive{50%{opacity:1}}@media(prefers-reduced-motion:reduce){.ff-strip::after{animation:none;opacity:.6}}
.ff-end{left:5px;inset-block-start:var(--ff-top);display:flex;direction:ltr}
.ff-end>*{display:grid;place-items:center;width:44px;height:44px;font-size:15px}
.ff-end .ff-g{color:var(--rf-gold)}
.ff-end .ff-find{display:none;margin-inline-start:4px}
.ff-end{--see-1:1.4px;--see-2:8px}.ff-show>*{translate:var(--see-1)}.ff-die>svg{translate:var(--see-2)}@media(max-width:1250px){.ff-end{--see-1:.6px;--see-2:1.8px}}@media(max-width:1050px){.ff-end{--see-1:8.6px;--see-2:5.8px}}@media(max-width:620px){.ff-end{--see-1:5.6px;--see-2:0px}}
@media(max-width:350px){${waiting(HOME)} .ff-end .ff-die{display:none}}
.ff-face{display:grid;place-items:center;width:38px;height:38px;border-radius:50%;background:#0a142c;border:1px solid #f4b93ed3;color:#a8c7ff!important}
.ff-rail{display:none;position:fixed!important;right:8px;top:78px;bottom:10px;width:62px;border-radius:22px;border:1px solid var(--rf-line);background:linear-gradient(155deg,#68edf71c,transparent 36%),var(--rf-frame);box-shadow:0 0 24px #01052129}
.ff-dock{position:fixed!important;bottom:0;left:50%;transform:translateX(-50%);display:grid;grid-template-columns:repeat(5,minmax(0,1fr));direction:ltr;width:min(100%,554px);height:calc(68px + env(safe-area-inset-bottom));padding:5px 6px env(safe-area-inset-bottom);border-radius:26px 26px 0 0;background:linear-gradient(var(--rf-bar));box-shadow:0 -10px 35px #03042633,inset 0 1px var(--rf-line)}
.ff-dock::before{content:"";position:absolute;inset:-1px 24% auto;height:1px;background:linear-gradient(90deg,transparent,rgb(var(--rf-brow)/.85),transparent)}
.ff-dock>*{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;height:61px}
.ff-dock>:not(.ff-orb) svg{color:var(--rf-gold)}
.ff-here svg{stroke-width:2.5}
.ff-orb b{position:absolute;top:-19px;display:grid;place-items:center;width:53px;height:53px;border-radius:50%;border:1px solid #e5adff;color:#ffe5ff;background:radial-gradient(circle,#fffaff,#ac56d9 15%,#532873 48%,#231137 70%);box-shadow:0 0 0 4px var(--rf-frame),0 0 0 5px color-mix(in srgb,var(--rf-gold) 38%,transparent),0 0 26px #ac5ff083}
.ff-orb svg{width:51px;height:51px;stroke-width:.85}
.ff-orb span{margin-top:35px;font-size:min(12px,2.8vw);letter-spacing:-.1px;white-space:nowrap;direction:rtl}.ff-orb small{font:inherit;color:var(--rf-gold)}
${f} a:focus-visible,${a} :focus-visible{outline:2px solid var(--rf-gold);outline-offset:-2px;border-radius:14px}
@media(min-width:981px){${opening}-bar{background-repeat:no-repeat;background-size:calc(100% - 72px) 100%}}
${a}{inset:0 0 auto;color:var(--rf-ink)}
${a} details{position:absolute;right:5px;top:var(--ff-top)}
${a} summary{padding:0;color:inherit}${a} summary svg{fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round}
${a} summary path{transform-origin:12px 12px;transition:transform .28s cubic-bezier(.22,.68,.23,1),opacity .2s}${a} details[open] summary path:first-child{transform:rotate(45deg) translateY(7px)}
${a} details[open] summary path:last-child{transform:rotate(-45deg) translateY(-7px)}${a} details[open] summary path:nth-child(2){opacity:0}
@media(min-width:621px){.ff-end .ff-find{display:grid}}
@media(min-width:981px){.ff-rail{display:block}${a} details{top:calc((var(--ff-h,78px) - 56px)/2)!important;right:11px}${a} summary{min-inline-size:56px;min-block-size:56px;border-radius:50%;color:rgb(var(--rf-brow))}html:not([data-theme-2029="light"],[data-theme-2029="parchment"]) body .sod29-opening-actions summary{background:#f5f5f00f;border:1px solid #f5f5f024;box-shadow:inset 0 1px #f5f5f01f,0 18px 48px #050b1d8c}}
@media(min-width:1051px){${waiting(HOME)}{--ff-top:11px}.ff-strip{left:50%}.ff-end{left:12px;gap:4px}.ff-end .ff-login{width:131px;border-radius:99px;border:1px solid #d4af3761;background:#f9ba3f1f;justify-items:start;padding-inline-start:77px}.ff-login .ff-face{border-color:#d4af3761}}
@media(min-width:1251px){.ff-end .ff-show{display:flex;align-items:center;gap:6px;width:auto}.ff-show em{display:inline!important}}
.ff-show em{display:none;font-style:normal}
${wordsStyle('html body .sod29-first-words')}
</style>`;
}

const icon = (size, box, body) => `<svg width="${size}" height="${size}" viewBox="${box}" aria-hidden="true">${body}</svg>`;
const turned = (angles, body, about = '') => angles.map(angle => body.replace('@', `transform="rotate(${angle}${about})"`)).join('');
// The shapes are the frame's own (NavigationIcon2029, RoyalMotion2029 Compass/RazielSeal/GateMark, RoyalShellBar2029).
const PERSON = icon(24, '0 0 24 24', '<circle cx="12" cy="7" r="4"/><path d="M4 21v-3a8 8 0 0 1 16 0v3Z"/>');
const DISPLAY = icon(30, '0 0 32 32', '<g class="ff-g"><path d="M15 5a11 11 0 0 0 0 22M12 1.8l.3 1.3M5.8 5.5l1 1M2.1 12l1.4.4M2.1 20l1.4-.4M5.8 26.5l1-1M12 30.2l.3-1.3"/><path d="M19 5.4a11 11 0 0 1 0 21.2 16.6 16.6 0 0 0 0-21.2Z" stroke-width="1.4"/></g><circle cx="14.8" cy="10" r="2" fill="currentColor" stroke="none"/><path d="M9.4 13.4q5.4 1.8 10.8 0M14.8 14.4v3.5m-3 4.6 3-4.6 3 4.6" stroke-width="2.1"/>');
const DIE = icon(30, '0 0 32 32', `<path class="ff-g" d="M16 3.5 27 9.6v12.8L16 28.5 5 22.4V9.6Z M5 9.6l11 6 11-6M16 15.6v12.9"/><g fill="currentColor" stroke="none"><ellipse cx="16" cy="9.6" rx="2" ry="1.25"/>${[[8.6, 15.6], [12.4, 22.6], [19.4, 18.8], [21.5, 20.2], [23.6, 15.9], [19.4, 24], [23.6, 21.4]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="1.15" ry="1.6"/>`).join('')}</g>`);
const SEARCH = icon(30, '0 0 24 24', '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>');
const COMPASS = icon(26, '-50 -50 100 100', `<circle r="41"/><circle r="37" stroke-dasharray="1 4.81"/>${turned([0, 90, 180, 270], '<path @ d="M0-46 2-40 0-33-2-40Z" fill="currentColor"/>')}<g transform="rotate(32)"><path d="M0-30 8 0 0 30-8 0Z"/><path fill="currentColor" d="M0-30V0H-8ZM0 30V0H8Z"/></g><circle r="3"/>`);
const CALCULATOR = icon(24, '0 0 24 24', '<rect x="5" y="2.5" width="14" height="19" rx="2.5"/><rect x="8" y="6" width="8" height="3.5" rx="1"/><path d="M8.5 13.5h.01M12 13.5h.01M15.5 13.5h.01M8.5 17.5h.01M12 17.5h.01M15.5 17.5h.01"/>');
const SEAL = icon(51, '0 0 72 72', `<circle cx="36" cy="36" r="27"/><circle cx="36" cy="36" r="32" stroke-dasharray="1 4"/>${turned([0, 45, 90, 135], '<ellipse cx="36" cy="36" rx="12" ry="33" @/>', ' 36 36')}<path fill="currentColor" stroke="none" d="M36 13Q38 34 59 36Q38 38 36 59Q34 38 13 36Q34 34 36 13"/>`);
const NOW = icon(24, '0 0 24 24', '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 3"/>');
const MORE = icon(24, '0 0 24 24', [[3, 3], [14, 3], [3, 14], [14, 14]].map(([x, y]) => `<rect x="${x}" y="${y}" width="7" height="7" rx="1.5"/>`).join(''));

export const ROYAL_FIRST_FRAME_MARKUP_2029 = `<div class="sod29-first-frame" dir="rtl">`
  + `<span class="ff-strip" aria-hidden="true"></span><span class="ff-rail" aria-hidden="true"></span>`
  + `<div class="ff-end"><a class="ff-login" href="/login" aria-label="התחברות לאזור האישי"><span class="ff-face">${PERSON}</span></a>`
  + `<span class="ff-show" aria-hidden="true">${DISPLAY}<em>תצוגה ונגישות</em></span><span class="ff-die" aria-hidden="true">${DIE}</span><a class="ff-find" href="/2029/posts" aria-label="חיפוש באתר">${SEARCH}</a></div>`
  + `<nav class="ff-dock" aria-label="כניסות מהירות">`
  + `<span class="ff-here">${COMPASS}<span>כאן</span></span>`
  + `<a class="ff-tool" href="/gematria">${CALCULATOR}<span>גימטריה</span></a>`
  + `<span class="ff-orb"><b aria-hidden="true">${SEAL}</b><span>רזיאל <small>בבנייה</small></span></span>`
  + `<a href="/2029/posts">${NOW}<span>עכשיו</span></a><a href="/map">${MORE}<span>עוד</span></a>`
  + `</nav></div>`;

// The shell learns which page it opens before anything of it is painted. Without scripts the common bar is drawn.
export const ROYAL_FIRST_FRAME_ADDRESS_2029 = `<script>document.currentScript.parentNode.setAttribute("data-at",location.pathname.replace(/(.)\\/$/,"$1"))</script>`;
