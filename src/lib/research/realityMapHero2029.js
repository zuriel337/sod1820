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

// A long title (8 words or more, the "s" size class above) adds lines to ANY opening, map or classic. The entry layout uses this one marker (data-title-long)
// to decide, from the shared stylesheets, when the controls under the title cannot end above the fixed command island (Run 58, ZURIEL 9.12.2026).
export const titleIsLong2029 = (title) => wordsOf(title) >= 8;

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
