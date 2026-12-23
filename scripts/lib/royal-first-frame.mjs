// The first frame of every page: the palace's closed frame, drawn by the document itself before any script runs.
//
// It stands outside #root, beside the document's own controls, and is shown only while the opening shell is the content of the root. So the
// bar, the crown, the discovery strip and the five entries are in their final place from the first paint, and the real System Frame replaces
// them without a jump. Nothing here enters the application's code: it is markup and CSS of the document (test/royal-first-frame-337.browser.mjs
// compares it with the real frame, so the copy cannot drift silently).
//
// An entry is a real link where a page answers it, and a plain drawing where only the application can (the two rooms that are being built and
// the display centre).

// The palace's own colours, per light. base/tile/fg/key are the ground of royalHome337.css; the rest is what the closed frame paints
// (royalContinuity2029.css): frame = --bg of the bars, ink = --fg, gold = --gold, tool = the calculator's blue, line, brow = the gold hairline.
export const ROYAL_FIRST_FRAME_2029 = Object.freeze({
  dark: { base: '#080f20', tile: '#101c31', fg: '#f2f5ff', key: '#f0d397', frame: '#041325', ink: '#faf9f4', gold: '#ffdc99', tool: '#a8c7ff', line: '#68edf73d', brow: '249 186 63', strip: '#111d37,#10141d 55%,#252320', glow: '55 81 138', chat: '#07040e', hall: '#0a0e28' },
  light: { base: '#f2f5fa', tile: '#ffffffc4', fg: '#122747', key: '#805a14', frame: '#f6f9ff', ink: '#122546', gold: '#764717', tool: '#2454b8', line: '#17366733', brow: '135 94 19', strip: '#dfe7fa,#fff 55%,#f4f1ea', glow: '197 215 243', chat: '#f2f5fa', hall: '#f6f9ff' },
  parchment: { base: '#f7f1e4', tile: '#fffaf0', fg: '#27273b', key: '#745013', frame: '#f7e9ce', ink: '#122546', gold: '#744411', tool: '#284e9f', line: '#7548123d', brow: '128 87 14', strip: '#dfe2eb,#fff9ee 55%,#f4eada', glow: '235 218 188', chat: '#f7f1e4', hall: '#f7e9ce' },
});

// The four skies of the rooms (public/royal337/<name>-tall.webp) reduced to 12 by 20 points: about 150 bytes each, in the document itself. A room
// opens on the light of its own picture and the picture sharpens over it when it arrives, instead of appearing out of a flat ground. Order = the
// frame's own data-illumination. Only the dark palace: the day grounds are light by themselves.
const SKIES = Object.freeze([
  'UklGRpIAAABXRUJQVlA4WAoAAAAQAAAACwAAEwAAQUxQSCQAAAARJyAQSPEkCxUR0YBCRpKYUziFV3iF96fqBSCi/2lv1ImjwxBWUDggSAAAAFADAJ0BKgwAFAA/EXCwUCwmJKKwCAGAIgliAJ0ygAL4BuAAAP7c4/Qy54S13So704GIwcdYyrk2vOmxwvPLMHM8Ok+2vT+gAA==', // palace
  'UklGRq4AAABXRUJQVlA4WAoAAAAQAAAACwAAEwAAQUxQSCQAAAARJyAQSPEkCxUR0YBCRpKYUziFV3iF96fqBSCi/2lv1ImjwxBWUDggZAAAANADAJ0BKgwAFAA/EXKwUCwmpKKwCAGAIglkAAvgAX+vpsvSOLd7AAD+69Fvqu1z9c1g02wJ39ypQtTgBGjqLM6f9WksD05f4l+pY1aGSTwJJur2QZ4GvihAIHmUNW1lSRYAAAA=', // hall
  'UklGRooAAABXRUJQVlA4WAoAAAAQAAAACwAAEwAAQUxQSCQAAAARJyAQSPEkCxUR0YBCRpKYUziFV3iF96fqBSCi/2lv1ImjwxBWUDggQAAAAHADAJ0BKgwAFAA/EXKwUCwmpKKwCAGAIglAE6ZQAGmsDYgYAAD+4yVs6jvTXC97ktCFMoP3tuGufIDBfWDwAAA=', // soul
  'UklGRooAAABXRUJQVlA4WAoAAAAQAAAACwAAEwAAQUxQSCQAAAARJyAQSPEkCxUR0YBCRpKYUziFV3iF96fqBSCi/2lv1ImjwxBWUDggQAAAABADAJ0BKgwAFAA/EXKwUKwmpKKwCAGAIgljAJ0ygARqAAD+7dT/76ggeY0PmIkbNZjFIJeGNZ59yvMkNk8AAAA=', // atlas
]);

// Pages whose bar is not the common one: the entrance pages carry the large crown, and the cipher brings its own tool bar.
const TALL = ':is([data-at="/"],[data-at="/2029"],[data-at="/start"])';
const OWN_BAR = '[data-at="/code"]';
// Pages whose sky is not the atlas (useRoyalMotion: 1 the hall, 2 the soul), and the pages that have a ground of their own and no picture.
const from = (...paths) => `:is(${paths.map(path => `[data-at^="${path}"]`).join(',')})`;
const HALL = from('/heichal', '/2029/heichal'), SOUL = from('/books', '/login', '/map', '/community', '/study', '/2029/community', '/2029/books');
const QUIET = ':is([data-at="/"],[data-at="/2029"],[data-at="/gematria"],[data-at="/community/chat"])';
const HOME = ':is([data-at="/"],[data-at="/2029"])';
const waiting = at => `body:has(#root>.sod29-opening${at || ''})`;

export function royalFirstFrameStyle2029() {
  const tokens = Object.entries(ROYAL_FIRST_FRAME_2029).map(([preset, t]) =>
    `${preset === 'dark' ? 'html' : `html[data-theme-2029="${preset}"]`}{${Object.entries(t).map(([name, value]) => `--rf-${name}:${value}`).join(';')};${SKIES.map((sky, i) => `--rf-sky${i}:${preset === 'dark' ? `url(data:image/webp;base64,${sky})` : 'linear-gradient(transparent,transparent)'}`).join(';')}}`).join('');
  const opening = ':is(html,html[data-theme-2029]) body .sod29-opening';
  const f = '.sod29-first-frame', a = 'html body .sod29-opening-actions';
  return `<style data-royal-first-frame>${tokens}
html,html body,html .r29-site-backdrop.r29-site-backdrop{background:var(--rf-base)}
${opening}{--o-bar:var(--reading-bar);--o-crown:var(--reading-crown);--o-reserve:calc(var(--reading-reserve) - var(--reading-bar));--o-glass:transparent;color:var(--rf-fg)}
${opening}${TALL}{--o-bar:106px;--o-crown:92px}
${opening}-bar{box-shadow:none;background:linear-gradient(var(--rf-frame),color-mix(in srgb,var(--rf-frame) 82%,transparent))}${opening}-bar::after,${opening}-dip{display:none}
${opening}-crown img{inset-block-start:calc((var(--o-bar) - var(--o-crown))/2);filter:drop-shadow(0 2px 5px #09042d80)}
html body .sod29-header-crown>img{background:url(/brand/2029/canonical-lockup-128.webp) center/contain no-repeat}
${SKIES.map((_, i) => `html .sod29-root.royal-shell[data-illumination="${i}"] .wings{background:var(--rf-sky${i}) center top/100% 100% no-repeat}`).join('')}
${waiting()}{--ff-shade:linear-gradient(transparent,transparent);--ff-sky:var(--rf-sky3);--ff-ground:var(--rf-frame);--ff-h:var(--reading-bar);--ff-top:calc((var(--ff-h) - 44px)/2);--ff-rail:0px}
${waiting()}>.r29-site-backdrop::before{content:"";position:absolute;inset:0;background:var(--ff-shade),var(--ff-sky) center top/100% 100% no-repeat,var(--ff-ground)}
${f}{display:none;color:var(--rf-ink);font:500 13px/15px Rubik,'Sod Rubik Fallback',Arial,sans-serif;-webkit-tap-highlight-color:transparent}
${waiting()}>${f}{display:block}
${waiting(TALL)}{--ff-h:106px;--ff-sky:var(--rf-sky0);--ff-shade:radial-gradient(ellipse 35% 59% at 50% 38%,color-mix(in srgb,var(--rf-frame) 82%,transparent) 30%,transparent 92%)}${waiting(HOME)}{--ff-top:6px}
${waiting(HALL)}{--ff-sky:var(--rf-sky1);--ff-ground:var(--rf-hall);--ff-shade:radial-gradient(ellipse 42% 67% at 50% 61%,var(--rf-hall) 25%,transparent 100%)}${waiting(SOUL)}{--ff-sky:var(--rf-sky2)}
${waiting(QUIET)}{--ff-sky:linear-gradient(transparent,transparent);--ff-shade:linear-gradient(transparent,transparent);--ff-ground:radial-gradient(ellipse 74% 460px at 50% 0,rgb(var(--rf-glow)/.55),transparent),var(--rf-base)}
${waiting('[data-at="/community/chat"]')}{--ff-ground:var(--rf-chat)}
${waiting(OWN_BAR)}>${f} .ff-dock{display:none}
${f} :is(a,span){color:inherit;text-decoration:none}
${f} svg{display:block;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
${f} :is(.ff-strip,.ff-end,.ff-rail,.ff-dock){position:absolute;z-index:50}
.ff-strip{inset-block-start:var(--ff-h);left:calc((100% - var(--ff-rail))/2);width:min(100% - var(--ff-rail),760px);height:46px;transform:translateX(-50%);background:linear-gradient(105deg,var(--rf-strip));border-block:1px solid rgb(var(--rf-brow)/.56);box-shadow:0 5px 12px #0001}
.ff-end{left:5px;inset-block-start:var(--ff-top);display:flex;direction:ltr}
.ff-end>*{display:grid;place-items:center;width:44px;height:44px;font-size:15px}
.ff-end .ff-g{color:var(--rf-gold)}
.ff-end .ff-find{display:none;font-size:26px;line-height:26px;margin-inline-start:2px}
.ff-face{display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:#0a142c;border:1px solid #f4b93ed3;color:#a8c7ff!important}
.ff-rail{display:none;position:fixed!important;right:8px;top:78px;bottom:10px;width:62px;border-radius:22px;border:1px solid var(--rf-line);background:linear-gradient(155deg,#68edf71c,transparent 36%),var(--rf-frame);box-shadow:0 0 24px #01052129}
.ff-dock{position:fixed!important;bottom:0;left:50%;transform:translateX(-50%);display:grid;grid-template-columns:repeat(5,minmax(0,1fr));direction:ltr;width:min(100%,554px);height:calc(68px + env(safe-area-inset-bottom));padding:5px 6px env(safe-area-inset-bottom);border-radius:26px 26px 0 0;background:radial-gradient(ellipse at bottom,#68edf71c,transparent 70%),var(--rf-frame);box-shadow:0 -10px 35px #03042633,inset 0 1px var(--rf-line)}
.ff-dock::before{content:"";position:absolute;inset:-1px 24% auto;height:1px;background:linear-gradient(90deg,transparent,rgb(var(--rf-brow)/.85),transparent)}
.ff-dock>*{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;height:61px}
.ff-dock .ff-tool svg{color:var(--rf-tool)}
.ff-dock .ff-here{opacity:.84}.ff-here svg{color:var(--rf-gold);stroke-width:2.5}
.ff-here i{position:absolute;inset:0 0 auto auto;font:500 9px/10px Rubik;opacity:.86}
.ff-orb b{position:absolute;top:-19px;display:grid;place-items:center;width:53px;height:53px;border-radius:50%;border:1px solid #e5adff;color:#ffe5ff;background:radial-gradient(circle,#fffaff,#ac56d9 15%,#532873 48%,#231137 70%);box-shadow:0 0 0 4px var(--rf-frame),0 0 0 5px color-mix(in srgb,var(--rf-gold) 38%,transparent),0 0 26px #ac5ff083}
.ff-orb svg{width:51px;height:51px;stroke-width:.85}
.ff-orb span{margin-top:35px;font-size:min(12px,2.8vw);letter-spacing:-.1px;white-space:nowrap;direction:rtl}.ff-orb small{font:inherit;color:var(--rf-gold)}
${f} a:focus-visible,${a} :focus-visible{outline:2px solid var(--rf-gold);outline-offset:-2px;border-radius:14px}
@media(min-width:981px){${opening}-bar{background-repeat:no-repeat;background-size:calc(100% - 72px) 100%}}
${a}{inset:0 0 auto;color:var(--rf-ink)}
${a} details{position:absolute;right:5px;top:var(--ff-top)}
${a} summary{padding:0;color:inherit}${a} summary svg{fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round}
${a} .ff-panel{position:absolute;right:0;top:48px;width:min(300px,calc(100vw - 20px));padding:10px;border:1px solid var(--rf-line);border-radius:18px;background:var(--rf-frame);box-shadow:0 18px 44px #0006}
${a} .ff-panel :is(nav,form){position:static;inline-size:auto;padding:0;border:0;background:none}
${a} .ff-panel nav{display:grid;grid-template-columns:1fr 1fr;margin-block-end:8px}
${a} input{background:var(--rf-tile);border-color:var(--rf-line)}${a} button{border:1px solid rgb(var(--rf-brow)/.56);border-radius:12px;padding-inline:14px;background:none;color:var(--rf-gold);font:inherit;cursor:pointer}
@media(min-width:621px){.ff-end .ff-find{display:grid}}
@media(min-width:981px){${waiting()}{--ff-rail:72px}.ff-rail{display:block}${a} details{top:4px!important;right:11px}${a} summary{min-inline-size:56px;min-block-size:56px;border:1px solid var(--rf-line);border-radius:50%;color:rgb(var(--rf-brow))}}
@media(min-width:1051px){${waiting(HOME)}{--ff-top:11px}.ff-strip{left:50%}.ff-end{left:12px;gap:4px}.ff-end .ff-login{width:131px;border-radius:99px;border:1px solid #d4af3761;background:#f9ba3f1f;justify-items:start;padding-inline-start:77px}.ff-login .ff-face{width:38px;height:38px;border-color:#d4af3761}.ff-end .ff-find{margin-inline-start:2px}}
@media(min-width:1251px){.ff-end .ff-show{display:flex;align-items:center;gap:6px;width:auto}.ff-show em{display:inline!important}}
.ff-show em{display:none;font-style:normal}
</style>`;
}

const icon = (size, box, body) => `<svg width="${size}" height="${size}" viewBox="${box}" aria-hidden="true">${body}</svg>`;
const turned = (angles, body, about = '') => angles.map(angle => body.replace('@', `transform="rotate(${angle}${about})"`)).join('');
// The shapes are the frame's own (NavigationIcon2029, RoyalMotion2029 Compass/RazielSeal/GateMark, RoyalShellBar2029).
const PERSON = icon(24, '0 0 24 24', '<circle cx="12" cy="7" r="4"/><path d="M4 21v-3a8 8 0 0 1 16 0v3Z"/>');
const DISPLAY = icon(30, '0 0 32 32', '<g class="ff-g"><path d="M15 5a11 11 0 0 0 0 22M12 1.8l.3 1.3M5.8 5.5l1 1M2.1 12l1.4.4M2.1 20l1.4-.4M5.8 26.5l1-1M12 30.2l.3-1.3"/><path d="M19 5.4a11 11 0 0 1 0 21.2 16.6 16.6 0 0 0 0-21.2Z" stroke-width="1.4"/></g><circle cx="14.8" cy="10" r="2" fill="currentColor" stroke="none"/><path d="M9.4 13.4q5.4 1.8 10.8 0M14.8 14.4v3.5m-3 4.6 3-4.6 3 4.6" stroke-width="2.1"/>');
const COMPASS = icon(26, '-50 -50 100 100', `<circle r="41"/><circle r="37" stroke-dasharray="1 4.81"/>${turned([0, 90, 180, 270], '<path @ d="M0-46 2-40 0-33-2-40Z" fill="currentColor"/>')}<g transform="rotate(32)"><path d="M0-30 8 0 0 30-8 0Z"/><path fill="currentColor" d="M0-30V0H-8ZM0 30V0H8Z"/></g><circle r="3"/>`);
const CALCULATOR = icon(24, '0 0 24 24', '<rect x="5" y="2.5" width="14" height="19" rx="2.5"/><rect x="8" y="6" width="8" height="3.5" rx="1"/><path d="M8.5 13.5h.01M12 13.5h.01M15.5 13.5h.01M8.5 17.5h.01M12 17.5h.01M15.5 17.5h.01"/>');
const SEAL = icon(51, '0 0 72 72', `<circle cx="36" cy="36" r="27"/><circle cx="36" cy="36" r="32" stroke-dasharray="1 4"/>${turned([0, 45, 90, 135], '<ellipse cx="36" cy="36" rx="12" ry="33" @/>', ' 36 36')}<path fill="currentColor" stroke="none" d="M36 13Q38 34 59 36Q38 38 36 59Q34 38 13 36Q34 34 36 13"/>`);
const NOW = icon(24, '0 0 24 24', '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 3"/>');
const MORE = icon(24, '0 0 24 24', [[3, 3], [14, 3], [3, 14], [14, 14]].map(([x, y]) => `<rect x="${x}" y="${y}" width="7" height="7" rx="1.5"/>`).join(''));

export const ROYAL_FIRST_FRAME_MARKUP_2029 = `<div class="sod29-first-frame" dir="rtl">`
  + `<span class="ff-strip" aria-hidden="true"></span><span class="ff-rail" aria-hidden="true"></span>`
  + `<div class="ff-end"><a class="ff-login" href="/login" aria-label="התחברות לאזור האישי"><span class="ff-face">${PERSON}</span></a>`
  + `<span class="ff-show" aria-hidden="true">${DISPLAY}<em>תצוגה ונגישות</em></span><a class="ff-find" href="/2029/posts" aria-label="חיפוש באתר">⌕</a></div>`
  + `<nav class="ff-dock" aria-label="כניסות מהירות">`
  + `<span class="ff-here">${COMPASS}<span>כאן</span><i>בבנייה</i></span>`
  + `<a class="ff-tool" href="/gematria">${CALCULATOR}<span>גימטריה</span></a>`
  + `<span class="ff-orb"><b aria-hidden="true">${SEAL}</b><span>רזיאל <small>בבנייה</small></span></span>`
  + `<a href="/2029/posts">${NOW}<span>עכשיו</span></a><a href="/map">${MORE}<span>עוד</span></a>`
  + `</nav></div>`
  // The shell learns which page it opens, for the two pages whose bar differs. Without scripts the common bar is drawn.
  + `<script>(function(o){if(o)o.setAttribute("data-at",location.pathname.replace(/(.)\\/$/,"$1"))})(document.querySelector("#root>.sod29-opening"))</script>`;
