// The five rooms of "מימד חמש" (ZURIEL 29.12.2026, 337): the letters ה מ ש י ח are entrances to five rooms over the SAME public Posts of the category.
// ONE owner of the rule "every video stands in one main room": the entrance page, the gate, the counters, the management list and the tests all ask here.
// The room is computed on every load from what the Post already carries (tags, title, excerpt); no list of Posts, table, column or copy is kept.
// A room is not a category, a series, a publisher or a medium: membership in the SERIES stays with contentSeries2029Identity.js.
import { publicPostHref } from "../publicPostUrls.js";
import { publicCreditName } from "../publicIdentity.js";
import { stripHtml } from "../format.js";
import { contentSeriesByKey } from "./contentSeries2029Identity.js";
import { hasSuppressedPublicPostTag, publicPostOnlyFilter } from "./publicPostBoundary.js";

const SERIES = "dimension-five";
const spec = contentSeriesByKey(SERIES);
const CATEGORY = spec.membership.find(rule => rule.field === "categories").value;
export const DIMENSION_FIVE_CHAPTERS = Object.freeze({ label: spec.subSeries[0].label, tag: spec.subSeries[0].membership[0].value });

// words: what a room speaks about. A word is matched whole (with the Hebrew letters that may stand before it), never as a part of another word.
const room = (key, letter, name, about, words) => Object.freeze({ key, letter, name, about, words });
export const DIMENSION_FIVE_ROOMS = Object.freeze([
  room("awakening", "ה", "התעוררות", "הניצוץ הפנימי, גילוי עצמי ואור",
    "התעוררות|מתעורר(?:ים|ת)?|ניצוץ|אור|נשמ(?:ה|ת|ות)|זהות|עבודה פנימית|נבחר|שליחות|השגחה|תזמון|ברכ(?:ה|ות)|עלי(?:ה|יה)|ארעיות"),
  room("mind", "מ", "מחשבה", "בחירה, דמיון ותודעה",
    "מחשב(?:ה|ות)|תוד?ע(?:ה|ת)|תת.?המודע|דמיון|בחירה|מוח|מציאות|אשליה|סימולציה|מטריקס|חוק ההנחה"),
  room("language", "ש", "שפה", "מילים, אותיות, מספרים, סמלים ותדרים",
    "שפה|מיל(?:ה|ים)|אותיות|מספר(?:ים)?|סמל(?:ים)?|תדר(?:ים)?|צליל(?:ים)?|קול|מאמרות|ספיר(?:ות|ת)|גימטריה|אל[הו]+ים"),
  room("universe", "י", "יקום", "כוכבים, עולמות וממדים",
    "יקום|כוכב(?:ים|י)?|עולמות|רב.?ממדית?|חלל|קוסמ(?:וס|י|ית)|ירח|טלסקופ|נאס\"א|כדור הארץ|ארץ (?:חדשה|5D)|אנושות"),
  room("connection", "ח", "חיבור", "אהבה, סליחה, רגשות, גוף ונפש, אחדות",
    "אהבה|סליחה|רגש(?:ות|י)?|גוף|נפש|תאים|הורמונים|אחדות|ריפוי|חרדה|כעס|עצב|שתיקה|ענווה|אגו|מידות|שליטה עצמית|גומלין"),
]);
export const dimensionFiveRoom = key => DIMENSION_FIVE_ROOMS.find(item => item.key === key) || null;

// The manual decision is a mark in the Post's own tags. A tag that begins with "2029-" is an internal mark of the site and is never shown to a reader
// (postTagItems2029). It wins over the computed room, and an edit of the title or of the other tags leaves it in place.
const MARK = "2029-dim5-room-";
export const dimensionFiveRoomMark = key => (dimensionFiveRoom(key) ? MARK + key : null);
/** The Post's tags with this manual room, or without one (key null: back to the computed room). */
export function withDimensionFiveRoomMark(tags, key = null) {
  const own = (Array.isArray(tags) ? tags : []).filter(tag => !String(tag).startsWith(MARK));
  return dimensionFiveRoom(key) ? [...own, MARK + key] : own;
}

const LETTER = "א-ת";
const finders = DIMENSION_FIVE_ROOMS.map(item => new RegExp(`(?<![${LETTER}])[ושהבלמכ]{0,3}(${item.words})(?:ך|ו|נו)?(?![${LETTER}])`, "g"));
// Tags the publisher puts on most of the category's videos: they say little about one video, so they count once like a word of the excerpt.
const WIDE = new Set(["תודעה", "התעוררות", "רוחניות", "קוד המציאות", "בינה מלאכותית"]);
const plain = value => stripHtml(String(value || "")).normalize("NFD").replace(/[\u0591-\u05c7]/g, "").replace(/[״“”]/g, '"')
  .replace(/"(?![א-ת]+)|(?<![א-ת])"/g, " ").replace(/מימד חמש|מימד 5/g, " ");
const TITLE = 3, TAG = 2, TEXT = 1, ENOUGH = 3, CLEAR = 2;

/** The one main room of a Post's video, and why.
    by: "manual" (a decision that was kept) | "chapters" (the sub-series of the stars) | "words" (the words that were found) | "unclear" (room null: it waits
    for a person, and stands in no room). Pure: the same Post always gives the same answer. */
export function dimensionFiveRoomOf(post) {
  const tags = (Array.isArray(post?.tags) ? post.tags : []).map(String);
  const kept = tags.filter(tag => tag.startsWith(MARK)).map(tag => tag.slice(MARK.length)).filter(dimensionFiveRoom);
  if (kept.length === 1) return { room: kept[0], by: "manual", words: [] };
  if (!kept.length && tags.includes(DIMENSION_FIVE_CHAPTERS.tag)) return { room: "universe", by: "chapters", words: [DIMENSION_FIVE_CHAPTERS.label] };
  const texts = [[plain(post?.title), TITLE], [plain(tags.filter(tag => !WIDE.has(tag) && !tag.startsWith(MARK)).join(" , ")), TAG],
    [plain(tags.filter(tag => WIDE.has(tag)).join(" , ")), TEXT], [plain(post?.excerpt), TEXT]];
  const found = DIMENSION_FIVE_ROOMS.map((item, index) => {
    const words = new Set();
    let score = 0;
    for (const [text, weight] of texts) {
      const here = new Set([...text.matchAll(finders[index])].map(match => match[1]));
      score += here.size * weight;
      here.forEach(word => words.add(word));
    }
    return { key: item.key, score, words: [...words] };
  }).sort((a, b) => b.score - a.score);   // equal scores never decide: they are "unclear" below
  const [first, second] = found;
  const clear = !kept.length && first.score >= ENOUGH && first.score - second.score >= CLEAR;
  return clear ? { room: first.key, by: "words", words: first.words }
    : { room: null, by: "unclear", words: [], near: found.filter(item => item.score).slice(0, 2).map(item => item.key) };
}

// One address for the entrance, and one per room: a part of the same page (a hash), so no second page is added to the search engines.
export const DIMENSION_FIVE_HREF = `/2029/posts?series=${SERIES}`;
export const dimensionFiveRoomId = key => `dim5-${key}`;
export const dimensionFiveRoomHref = key => `${DIMENSION_FIVE_HREF}#${dimensionFiveRoomId(key)}`;
// "-chapters" after the universe room opens the sub-series in it, so Back and a shared address keep that choice too.
export const DIMENSION_FIVE_CHAPTERS_HREF = `${dimensionFiveRoomHref("universe")}-chapters`;
export const dimensionFiveRoomFromHash = hash => dimensionFiveRoom(String(hash || "").replace(/^#dim5-/, "").replace(/^universe-chapters$/, "universe"));
export const dimensionFiveChaptersFromHash = hash => DIMENSION_FIVE_CHAPTERS_HREF.endsWith(String(hash || "#"));

export const DIMENSION_FIVE_LINE = Object.freeze(["לראות את המשיח שבתוכך.", "להחיות אותו."]);
// The flag film and its own royal melody (one file: the sound is part of the film and starts only when the reader presses play).
// Empty until the original is in the site's media storage: then no control for it is drawn anywhere.
export const DIMENSION_FIVE_FILM = Object.freeze({ src: "", poster: "" });

const titleOf = value => stripHtml(value || "").replace(/\s*(?:[|·]\s*מימד חמש|-\s*מימד 5)\s*$/, "").trim();
const VIDEO = /<video\b[\s\S]*?<\/video>/gi;
/** The further videos of a body that holds more than one: [{ key, title, poster }], without the first (which carries the Post's own title and picture).
    key is the video's folder in the media storage, so it stays the same when the text around it is edited. */
export function furtherVideos(body) {
  const html = String(body || "");
  return [...html.matchAll(VIDEO)].slice(1).map((match, index) => {
    const src = /<source\b[^>]*\bsrc="([^"]+)"/i.exec(match[0])?.[1] || /<video\b[^>]*\bsrc="([^"]+)"/i.exec(match[0])?.[1] || "";
    const key = /([0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})/i.exec(src)?.[1] || src.split("/").slice(-1)[0] || `video-${index + 2}`;
    const heads = [...html.slice(0, match.index).matchAll(/<h[23]\b[^>]*>([\s\S]*?)<\/h[23]>/gi)];
    return { key, title: titleOf(heads.at(-1)?.[1]), poster: /\bposter="([^"]+)"/i.exec(match[0])?.[1] || "" };
  });
}

const newestFirst = (a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0) || Number(a.postId) - Number(b.postId) || a.part - b.part;
/** Every public video of the category, newest first, each with its one room. bodies: Map(post id -> body), only for Posts that hold more than one video. */
export function dimensionFiveVideos(rows, bodies = new Map()) {
  const items = [];
  const seen = new Set();
  for (const row of Array.isArray(rows) ? rows : []) {
    const href = publicPostHref(row);
    if (!href || seen.has(String(row.id)) || hasSuppressedPublicPostTag(row) || !(row.categories || []).includes(CATEGORY)) continue;
    seen.add(String(row.id));
    const { room: key, by, words, near = [] } = dimensionFiveRoomOf(row);
    const item = { id: String(row.id), postId: String(row.id), part: 0, href, date: row.date, title: titleOf(row.title), author: publicCreditName(row.author) || "",
      image: row.image_url || row.thumb_url || "", small: row.thumb_url || row.image_url || "", room: key, by, words, near, chapter: (row.tags || []).includes(DIMENSION_FIVE_CHAPTERS.tag), offHome: row.home_hidden === true };
    items.push(item, ...furtherVideos(bodies.get(String(row.id))).map((video, index) => ({ ...item, id: `${item.id}:${video.key}`, part: index + 1, href: `${href}#video-${video.key}`,
      title: video.title || item.title, image: video.poster || item.image, small: video.poster || item.small })));
  }
  return items.sort(newestFirst);
}
export const dimensionFiveCounts = items => Object.fromEntries(DIMENSION_FIVE_ROOMS.map(item => [item.key, items.filter(video => video.room === item.key).length]));
/** What stands on the page now: the newest one leads, and the list below goes on without it. With a room, the room's own newest leads.
    A Post that was taken off the Home does not lead the whole entrance; it stays in its room. */
export function dimensionFiveShelf(items, { room: key = null, limit = Infinity } = {}) {
  const [lead = null, ...rest] = items.filter(video => (key ? video.room === key : !video.offHome));
  return { lead, rest: rest.slice(0, limit) };
}
/** The chapters of the sub-series in the order they were published. */
export const dimensionFiveChapters = items => items.filter(video => video.chapter).reverse();

const COLUMNS = "id,slug,title,excerpt,author,categories,tags,image_url,thumb_url,date,source,link,wp_id,home_hidden";
const PLAYABLE = "content.ilike.*<video*,content.ilike.*tiktok.com/embed*,content.ilike.*youtube*/embed/*,content.ilike.*player.vimeo.com*";
/** The public videos of the category as they are now. A body is asked about and not sent, except for a Post that holds more than one video. */
export async function fetchDimensionFiveVideos({ signal = null, client = null } = {}) {
  const reader = client || (await import("./researchViewMode.js")).getPublicResearchClient();
  const ask = (columns, shape) => {
    const query = shape(reader.from("posts").select(columns).contains("categories", [CATEGORY]).or(publicPostOnlyFilter()))
      .order("date", { ascending: false, nullsFirst: false }).order("id", { ascending: true }).limit(500);
    return signal ? query.abortSignal(signal) : query;
  };
  const [cards, several] = await Promise.all([ask(COLUMNS, query => query.or(PLAYABLE)), ask("id,content", query => query.ilike("content", "%<video%<video%"))]);
  if (cards.error || several.error) throw cards.error || several.error;
  return dimensionFiveVideos(cards.data, new Map((several.data || []).map(row => [String(row.id), row.content])));
}
