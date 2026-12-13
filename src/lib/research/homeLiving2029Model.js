// "הבית החי" (ZURIEL 4.12.2026, round 5): pure presentation models for the living Home. No reader, no request, no store, no ranking of its own:
// every function here only shapes rows that the existing public readers already admitted (the gallery's marked treasures, the published gematria
// phrases, the processed Or HaGeula items, the Posts' own tags, the system pulse). Hebrew + Gregorian dates are rendered by the callers (recordTimeLabel).
import { numberExpressionFocusHref } from "./numberExpressionFocus.js";
import { NUMBER_PAGE_BASE } from "./numberPageAddress.js";

const HEB = "\\u0590-\\u05FF";
const WORD = `[${HEB}"׳״']+`;
const clean = value => (value == null ? "" : String(value)).replace(/\s+/g, " ").trim();

export const numberHref = value => (Number.isSafeInteger(Number(value)) && Number(value) > 0 ? `${NUMBER_PAGE_BASE}/${Number(value)}` : null);

/**
 * The numbers a treasure note marks. A mark is `<phrase> = <number>` or `<number> = <phrase>` exactly as the curator wrote it, plus the image's own
 * primary value when the note names no phrase for it. Nothing is invented: a number that is not written in the note (or set on the image) is not a mark.
 */
export function treasureMarks({ description, primaryValue = null } = {}) {
  const text = clean(description);
  const marks = [];
  const push = (number, phrase, methodNote = null) => {
    const n = Number(number);
    if (!Number.isSafeInteger(n) || n < 10) return;
    if (marks.some(mark => mark.number === n && mark.phrase === (phrase || null))) return;
    marks.push({ number: n, phrase: phrase || null, methodNote: methodNote || null });
  };
  // phrase = number [במשולש]
  const before = new RegExp(`(${WORD}(?:\\s${WORD}){0,3}?)\\s*=\\s*(\\d{2,5})(?!\\d)(?:\\s+(ב${WORD}))?`, "gu");
  // number = phrase (up to three words)
  const after = new RegExp(`(\\d{2,5})\\s*=\\s*(${WORD}(?:\\s${WORD}){0,2})`, "gu");
  const spans = [];
  for (const match of text.matchAll(before)) spans.push({ at: match.index, number: match[2], phrase: clean(match[1]), note: match[3] || null });
  for (const match of text.matchAll(after)) spans.push({ at: match.index, number: match[1], phrase: clean(match[2]), note: null });
  spans.sort((a, b) => a.at - b.at);
  for (const span of spans) push(span.number, span.phrase, span.note);
  if (Number.isSafeInteger(Number(primaryValue)) && Number(primaryValue) > 0 && !marks.some(mark => mark.number === Number(primaryValue))) push(primaryValue, null);
  return marks;
}

/** A short title for a treasure image: its own name, else the first clause of the curator's note. */
export function treasureTitle(name, description) {
  const named = clean(name);
  if (named) return named;
  const first = clean(description).split(/[.…?!\n]|\.\.\./u)[0] || "";
  const words = first.split(" ").filter(Boolean).slice(0, 7).join(" ");
  return words || "אוצר";
}

/**
 * Verification against the existing calculator engine (the nine methods): `compute(phrase)` returns `[{ displayLabel, computedValue }]`.
 * "verified" only when the phrase's own value in one of the nine methods equals the marked number; a phrase the engine does not hit (e.g. a method outside
 * the nine) and a mark without any phrase stay "unverified" with their reason - never silently counted as true.
 */
export function verifyMark(mark, compute) {
  if (!mark?.phrase) return { state: "unverified", reason: "ההערה אינה מציינת ביטוי לאימות" };
  const methods = typeof compute === "function" ? compute(mark.phrase) || [] : [];
  const hit = methods.find(method => Number(method?.computedValue) === mark.number);
  if (hit) return { state: "verified", method: hit.displayLabel || null, reason: `${mark.phrase} = ${mark.number}${hit.displayLabel ? ` (${hit.displayLabel})` : ""}` };
  const product = productOfWords(mark, compute);
  if (product) return product;
  return { state: "unverified", reason: `${mark.phrase} אינו מגיע ל־${mark.number} באחת מתשע השיטות` };
}

/** The sacred name is written with its geresh marks on the front; every other word is shown exactly as the curator wrote it. */
const wordLabel = word => (word === "הויה" ? "הוי״ה" : word);

/**
 * A MULTIPLICATION, not a direct gematria: when the phrase is 2-3 words and the product of their own regular (רגיל) values - each computed by the engine,
 * never typed here - equals the mark, the card shows `word (value) × word (value) = number`. It is a separate state from "verified" on purpose: the phrase as
 * a whole did not reach the number in any of the nine methods, so it is never counted as a direct engine verification.
 */
function productOfWords(mark, compute) {
  const words = clean(mark?.phrase).split(" ").filter(Boolean);
  if (typeof compute !== "function" || words.length < 2 || words.length > 3) return null;
  const factors = [];
  for (const word of words) {
    const regular = (compute(word) || []).find(method => method?.displayLabel === "רגיל");
    const value = Number(regular?.computedValue);
    if (!Number.isSafeInteger(value) || value < 1) return null;
    factors.push({ word: wordLabel(word), value });
  }
  if (factors.reduce((total, factor) => total * factor.value, 1) !== mark.number) return null;
  return {
    state: "product", factors,
    equation: `${factors.map(factor => `${factor.word} (${factor.value})`).join(" × ")} = ${mark.number}`,
    reason: `${mark.phrase} אינו מגיע ל־${mark.number} כגימטריה ישירה; ${mark.number} הוא מכפלת הערכים הרגילים של המילים`,
  };
}

/** The treasure rows (already admitted by the reader) as cards, newest finding first; month-level date only (the gallery keeps no exact day). */
export function treasureCards(rows, { compute = null } = {}) {
  return (Array.isArray(rows) ? rows : []).map(row => {
    const marks = treasureMarks({ description: row.description, primaryValue: row.primary_value }).map(mark => ({ ...mark, verification: verifyMark(mark, compute), href: numberHref(mark.number) }));
    if (!marks.length) return null;
    return {
      id: row.id, title: treasureTitle(row.name, row.description), note: clean(row.description), imageUrl: row.thumb_url || row.image_url || null,
      href: row.href, month: row.occurred_at || row.created_at || null, marks,
    };
  }).filter(Boolean);
}

/** The headline number of the treasure: the most-marked one and how many treasures carry it. */
export function treasureHeadline(cards) {
  const counts = new Map();
  for (const card of cards || []) for (const n of new Set(card.marks.map(mark => mark.number))) counts.set(n, (counts.get(n) || 0) + 1);
  const ranked = [...counts].sort((a, b) => b[1] - a[1] || a[0] - b[0]);
  return ranked.length ? { number: ranked[0][0], count: ranked[0][1], total: (cards || []).length, href: numberHref(ranked[0][0]) } : null;
}

const jerusalemDay = value => {
  const time = Date.parse(value);
  if (!Number.isFinite(time)) return null;
  return new Date(time).toLocaleDateString("sv-SE", { timeZone: "Asia/Jerusalem" });
};

/** The verified calculation method the row itself records (other_method/other_value, written with the canonical engine); never computed or inferred here. */
function verifiedMethod(row, ragil) {
  const method = clean(row?.other_method), value = Number(row?.other_value);
  if (!method || method === "רגיל" || !Number.isSafeInteger(value) || value < 1 || value === ragil) return null;
  return { label: method, value };
}

/** Latest published gematria phrases grouped by the day they entered the table (one "intake" card per day), newest first. */
export function gematriaIntakes(rows, { groups = 6, perGroup = 6, maxPerGroup = 40 } = {}) {
  const byDay = new Map();
  for (const row of Array.isArray(rows) ? rows : []) {
    const phrase = clean(row?.phrase), value = Number(row?.ragil), day = jerusalemDay(row?.created_at);
    if (!phrase || !Number.isSafeInteger(value) || value < 1 || !day) continue;
    if (!byDay.has(day)) byDay.set(day, { id: `gem:${day}`, at: row.created_at, count: 0, items: [], rest: [] });
    const group = byDay.get(day);
    if (Date.parse(row.created_at) > Date.parse(group.at)) group.at = row.created_at;
    if (group.items.some(item => item.phrase === phrase)) continue;
    group.count += 1;
    // `items` is the collapsed card (perGroup), `rest` the on-demand expansion of the SAME day (all writers alike); neither is a second query.
    const item = { phrase, value, href: numberExpressionFocusHref(value, { expression: phrase }) || numberHref(value), method: verifiedMethod(row, value) };
    if (group.items.length < perGroup) group.items.push(item);
    else if (group.rest.length < maxPerGroup - perGroup) group.rest.push(item);
  }
  return [...byDay.values()].sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, groups);
}

export const STREAM_KINDS = Object.freeze([
  ["all", "הכול"], ["post", "פוסטים"], ["video", "סרטונים"], ["gem", "גימטריות"], ["ext", "מקורות חיצוניים"], ["src", "עדכוני אתר"],
]);

const hasVideoCategory = item => Array.isArray(item?.categories) && item.categories.some(category => /וידאו|סרטון/.test(String(category)));

/** One live stream out of the shared models. `own` = the site's updates (posts, videos, gallery, ciphers), `external` = outside sources, `gem` = intakes, `orGeula` = processed Or HaGeula items. */
export function streamEntries({ own = [], external = [], gem = [], orGeula = [] } = {}) {
  const rows = [];
  for (const model of own) {
    const kind = model?.item?.sourceKind === "post" ? (hasVideoCategory(model.item) ? "video" : "post") : "src";
    rows.push({ id: model.id, kind, title: model.title, href: model.href, at: model.at, label: model.typeLabel, thumb: model.thumb || null, model });
  }
  for (const model of external) rows.push({ id: model.id, kind: "ext", title: model.title, href: model.href, at: model.at, label: model.typeLabel || "מקור חיצוני", thumb: model.thumb || null, model });
  for (const group of gem) rows.push({ id: group.id, kind: "gem", title: group.items.slice(0, 3).map(item => `${item.phrase} = ${item.value}`).join(" · "), href: group.items[0]?.href || null, at: group.at, label: "גימטריות שנכנסו", group });
  for (const item of orGeula) rows.push({ id: `or-geula:${item.id}`, kind: "ext", title: item.title, href: item.href, at: item.at, label: item.processing === "ai" ? "אור הגאולה · עובד ב־AI" : item.processing === "source" ? "אור הגאולה · כותרת מהמקור" : "אור הגאולה", thumb: item.posterHref || null });
  const seen = new Set();
  return rows.filter(row => row.id && row.title && Number.isFinite(Date.parse(row.at)) && !seen.has(row.id) && seen.add(row.id))
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at) || String(a.id).localeCompare(String(b.id)));
}

/** "חוט המספרים": numbers that return in the Posts' own tags (a tag is a hint for a link, not a proof). */
export function numberThread(posts, { min = 2, always = [1820], limit = 12, postsPerNumber = 5, hrefOf = null } = {}) {
  const byNumber = new Map();
  for (const post of Array.isArray(posts) ? posts : []) {
    const slug = clean(post?.slug), title = clean(post?.title);
    if (!slug || !title) continue;
    for (const tag of new Set((Array.isArray(post.tags) ? post.tags : []).map(tag => clean(tag)))) {
      if (!/^\d{1,5}$/.test(tag) || Number(tag) < 2) continue;
      const n = Number(tag);
      if (!byNumber.has(n)) byNumber.set(n, []);
      byNumber.get(n).push({ slug, title, date: post.date || null, href: (hrefOf && hrefOf(post)) || `/post/${encodeURIComponent(slug)}` });
    }
  }
  return [...byNumber].filter(([n, list]) => list.length >= min || always.includes(n))
    .sort((a, b) => b[1].length - a[1].length || a[0] - b[0]).slice(0, limit)
    .map(([n, list]) => ({ number: n, count: list.length, posts: list.slice(0, postsPerNumber), href: numberHref(n) }));
}

/** Orb sizes from rank only (never a count): the first is the largest. */
export function orbRanks(numbers, { max = 6 } = {}) {
  const list = (numbers || []).slice(0, max);
  return list.map((n, rank) => ({ number: n, rank, intensity: Number((1 - rank / (list.length + 1)).toFixed(2)), href: numberHref(n) }));
}

export const REVELATION_LAYERS = Object.freeze([
  { key: "ragil", label: "רגיל" }, { key: "misratar", label: "מסתתר" }, { key: "gadol", label: "גדול" },
]);

/** Rows of gematria_words that reach `value` in one of the layers, grouped by layer; a phrase appears once per layer. */
export function layersOfValue(rows, value, { perLayer = 6 } = {}) {
  return REVELATION_LAYERS.map(layer => {
    const seen = new Set();
    const items = [];
    for (const row of Array.isArray(rows) ? rows : []) {
      const phrase = clean(row?.phrase);
      if (!phrase || Number(row?.[layer.key]) !== Number(value) || seen.has(phrase)) continue;
      seen.add(phrase);
      items.push({ phrase, href: numberExpressionFocusHref(value, { expression: phrase }) || numberHref(value) });
    }
    return { ...layer, total: items.length, items: items.slice(0, perLayer) };
  }).filter(layer => layer.total > 0);
}
