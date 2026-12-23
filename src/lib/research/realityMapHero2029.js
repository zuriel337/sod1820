// The opening (Hero) of a reality-map Post (ZURIEL 3.12.2026 rounds 6 and 7; Design V2 §10 Hero projection; §14.14).
//
// A projection of the existing Post header, not a new system, store or media owner (V2 §10). It decides only HOW the one existing header is drawn. Round 7: the choice
// follows the STORY the Post tells (the numbers the Post itself declares, its own cover) and not a number spotted in the title; a Post is not turned into a number page.
// It changes no stored word, number, date or credit, computes nothing, and consumes no new media. Title, dates and credit stay live text; any large numeral is decorative
// CSS content, never a second copy, and a numeral that already stands in the title is never repeated behind it.
//
//   media        the Post has its own cover: the one existing cover IS the opening, large, centred, shown once (final decision of 3.12.2026)
//   video        the Post's video (or its poster) takes the stage in the body; the opening is a compact title above it
//   numeric      no image, and the Post declares a central number the title does not already show: it is the opening's identity, as a large figure behind the title,
//                or, when the title is long, a small coin
//   typographic  no image and no such number: the live title itself, large, with a quiet light
//
// The medallion above the title is optional and used only when it adds value (a long title's number coin); the cover is never repeated as a medallion.
// Size varies with the content: a short number is larger than a long one, a short title is larger than a long one.

export const HERO_KINDS_2029 = Object.freeze(["numeric", "media", "typographic", "video"]);
export const HERO_MEDALS_2029 = Object.freeze(["image", "icon", "number", "none"]);

const clean = (value) => String(value ?? "").replace(/\s+/g, " ").trim();
const wordsOf = (title) => clean(title).split(" ").filter(Boolean).length;

// every number the title already shows, so the opening never repeats it
function numbersInTitle(title) {
  return new Set((clean(title).match(/\d[\d,.]*/g) || []).map((token) => token.replace(/[,.]/g, "")));
}

// a number is an identity from two digits up, and only if the Post declared it and the title does not already show it
function storyNumber(numbers, title) {
  const shown = numbersInTitle(title);
  for (const value of Array.isArray(numbers) ? numbers : []) {
    const digits = String(value ?? "").replace(/[,.\s]/g, "");
    if (/^\d{2,}$/.test(digits) && !shown.has(digits)) return digits;
  }
  return null;
}

function scaleFor(kind, focal, title) {
  if (kind === "numeric") {
    const length = String(focal).length;
    return length <= 2 ? "l" : length <= 4 ? "m" : "s";
  }
  const words = wordsOf(title);
  return words <= 3 ? "l" : words <= 7 ? "m" : "s";
}

export function realityMapHeroFor({ title = "", hasCover = false, hasVideo = false, numbers = [] } = {}) {
  // FINAL DECISION (ZURIEL 3.12.2026, round 7): the Post's own cover image IS its central opening, whatever numbers the Post declares. No medallion and no second copy of it.
  if (hasCover) return { kind: "media", focal: null, scale: scaleFor("media", null, title), focalAs: null, medal: "none" };
  // a video Post: the video (or its poster) already stands at the head of the body and takes the stage; the opening stays a compact title so the video is not pushed down
  if (hasVideo) return { kind: "video", focal: null, scale: scaleFor("video", null, title), focalAs: null, medal: "none" };
  // no image: a typographic opening, led by the story's number when the Post declares one the title does not already show
  const focal = storyNumber(numbers, title);
  if (focal) {
    // a long title leaves no room behind it: the number becomes a small coin instead of a figure behind the words
    const asMedal = wordsOf(title) > 9;
    return { kind: "numeric", focal, scale: scaleFor("numeric", focal, title), focalAs: asMedal ? "medal" : "ghost", medal: asMedal ? "number" : "none" };
  }
  return { kind: "typographic", focal: null, scale: scaleFor("typographic", null, title), focalAs: null, medal: "none" };
}

// The numbers a Post keeps returning to: those it declares itself (data-gem / data-result) at least `minCount` times, most frequent first, ties by first appearance.
// Read from the Post's own stored markup; nothing is computed and no number is invented.
export function declaredNumbersFromHtml2029(html, minCount = 3) {
  const counts = new Map();
  const order = [];
  for (const match of String(html ?? "").matchAll(/data-(?:gem|result)="(\d{2,})"/g)) {
    const value = match[1];
    if (!counts.has(value)) { counts.set(value, 0); order.push(value); }
    counts.set(value, counts.get(value) + 1);
  }
  return order.filter((value) => counts.get(value) >= minCount).sort((a, b) => counts.get(b) - counts.get(a) || order.indexOf(a) - order.indexOf(b));
}

// Editorial titles do not use dashes as separators (ZURIEL 3.12.2026 round 8): the part before a spaced dash ("A — B", "A – B", "A - B") or bar ("A | B") is the title,
// every part after it is a subtitle line set by size, colour, line and spacing. Original spelling, quotes, identifiers and in-word hyphens ("י-הוה", "FZ1073") stay.
export const TITLE_SEPARATOR_2029 = /\s+[\u2014\u2013]\s+|\s+-\s+|\s+\|\s+/;
export function titleParts2029(title) {
  const pieces = String(title ?? "").split(new RegExp(`(${TITLE_SEPARATOR_2029.source})`, "g"));
  const parts = [], separators = [];
  pieces.forEach((piece, index) => { (index % 2 ? separators : parts).push(piece); });
  return parts.length > 1 && parts.every((part) => part.trim()) ? { parts: parts.map((part) => part.trim()), separators } : { parts: [clean(title)], separators: [] };
}

// שער המלכות · the royal gate (ZURIEL 23.12.2026: "שער המלכות לפוסטים"; Design V2 §14.14 item 9, §14.17). One opening for every Post: the Post's own cover stands whole
// inside a golden gate, and the title in gold stands under it. A Post whose body opens with its own video has the video in the gate (its cover is the poster and the player
// starts only on request). A Post without a cover has a gate of light over its title. The document article and the page read the same answer, so nothing moves between them.
export const POST_GATE_KINDS_2029 = Object.freeze(["image", "video", "title"]);
const GATE_RATIO_MIN = 0.56, GATE_RATIO_MAX = 2, GATE_RATIO_DEFAULT = 1.5;

// size: [width, height] of the original cover when it is known (article-image-facts.json). Unknown: the default window, the whole image inside it.
export function postGate2029({ hasCover = false, hasLeadVideo = false, size = null } = {}) {
  if (!hasCover) return { kind: "title", ratio: null, shape: null, fit: null, natural: null };
  const width = Number(size?.[0]), height = Number(size?.[1]);
  const known = width > 0 && height > 0;
  const raw = known ? width / height : GATE_RATIO_DEFAULT;
  const ratio = Math.round(Math.min(GATE_RATIO_MAX, Math.max(GATE_RATIO_MIN, raw)) * 1000) / 1000;
  return { kind: hasLeadVideo ? "video" : "image", ratio, shape: ratio < 0.9 ? "tall" : ratio < 1.2 ? "square" : "wide",
    fit: known && Math.abs(ratio - raw) < 0.01 ? "exact" : "within", natural: known ? Math.round(width) : null };
}
// The gate's own custom properties and the image width it is really drawn at (the heights are those of post2029-royal-gate.css).
export const postGateStyle2029 = (gate, title = "", items = []) => ({ ...(gate.ratio ? { "--gate-ratio": String(gate.ratio) } : {}), ...(gate.natural ? { "--gate-natural": `${gate.natural}px` } : {}), ...titleRoom(title), ...kindsRoom(items) });
// A phone draws 2.6 to 3 pixels in each px, and 2.2 are all the eye takes from a picture: it asks for 0.74 of the width, a copy lighter by a third.
export const postGateSizes2029 = (gate) => `(max-width: 760px) min(calc(74vw - 32px), ${Math.round(222 * gate.ratio)}px), ${Math.round(Math.min(860, 360 * gate.ratio))}px`;

// How large the title can stand: by the length of its first part, the part drawn large; one that needs too many lines with its subtitles steps down.
// Characters that fit on a line of each size, measured on the site's 1,325 titles: [large part, subtitle] on a desktop and on a phone, and the size itself in pixels.
const TITLE_SIZES = { xl: { to: 24, wide: [16, 40, 68], narrow: [17, 36, 40] }, l: { to: 46, wide: [18.8, 46, 60], narrow: [18, 36, 34] }, m: { to: 80, wide: [23.6, 58, 48], narrow: [20, 38, 29] },
  s: { to: 130, wide: [29.6, 66, 38], narrow: [21, 38, 25] }, xs: { to: Infinity, wide: [42, 66, 31], narrow: [29, 38, 22] } };
const TITLE_ROOM = { wide: 250, narrow: 215 };
function titleLines([first, ...subtitles], [perLine, perSubtitleLine, size]) {
  const lines = Math.max(1, Math.ceil(first.length / perLine));
  const under = Math.round(subtitles.reduce((sum, part) => sum + Math.ceil(part.length / perSubtitleLine) * 1.4 + 0.36, 0) * 100) / 100;
  return { lines, under, height: size * (lines * 1.12 + 0.14) + Math.max(size * 0.46, 18) * under };
}
export function postTitleScale2029(title) {
  const { parts } = titleParts2029(title), scales = Object.keys(TITLE_SIZES);
  const natural = scales.findIndex((scale) => parts[0].length <= TITLE_SIZES[scale].to);
  return scales.slice(natural).find((scale) => ["wide", "narrow"].every((screen) => titleLines(parts, TITLE_SIZES[scale][screen]).height <= TITLE_ROOM[screen])) || "xs";
}
// The room the title takes, so the gate can leave it (post2029-royal-gate.css): on a low screen, or over a long title, the gate is lower and the row of controls stays above
// the fixed bar. Known from the title alone, so the document and the page stand the same gate and nothing moves when the details open.
function titleRoom(title) {
  const { parts } = titleParts2029(title), size = TITLE_SIZES[postTitleScale2029(title)], wide = titleLines(parts, size.wide), narrow = titleLines(parts, size.narrow);
  return { "--gate-lines": String(wide.lines), "--gate-under": String(wide.under), "--gate-lines-s": String(narrow.lines), "--gate-under-s": String(narrow.under) };
}
// The thin line of series and kinds can take a second row of 44px: 7.6px a letter, "category" written once, in the 632px of the desktop column or the 338px of a phone.
// A line that breaks drops its gems, so no row starts with one.
function kindsRoom(items) {
  let said = false;
  const widths = items.filter((item) => item.role !== "legacy-media-label").map((item) => {
    const label = item.role === "series" || !said ? `${item.prefix}: ${item.name}` : item.name;
    if (item.role !== "series") said = true;
    return label.length * 7.6;
  });
  const more = (room, gap) => {
    let rows = 0, used = 0;
    for (const width of widths) { if (used && used + gap + width > room) { rows += 1; used = width; } else used += (used ? gap : 0) + width; }
    return rows * 44;
  };
  const wide = more(632, 35), narrow = more(338, 26);
  return { ...(wide ? { "--gate-kinds": `${wide}px`, "--gate-gem": "none" } : {}), ...(narrow ? { "--gate-kinds-s": `${narrow}px` } : {}) };
}
