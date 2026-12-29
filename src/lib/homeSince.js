// "עדכונים אחרונים" of the Home answers one question: what is new since I was here (ZURIEL 28.12.2026).
// Pure rules over the rows the Home already has: what counts, what leads, why, and what is told together. No reader, no model and no server state.
// The follows come from the one follow engine (postFollowShared2029.js) and the awakening from its one rule (recordNumbers2029.js).
import { includesFollowSubject } from "./followIdentity.js";
import { publicCreditName } from "./publicIdentity.js";
import { awakeNumbers2029, ownNumbers2029, recordCenter2029 } from "./research/recordNumbers2029.js";

const HOUR = 3600000, DAY = 24 * HOUR;
export const VISIT_KEY = "sod2029:home-visit", VISIT_GAP = HOUR / 2, VISIT_REACH = 14 * DAY;
const LINES = 2;

// ── The last visit. In this browser only: two times, with no name and nothing about what was opened. Every account has its own, so on a shared device
// one person never reads another's; the key carries a short mark that cannot be turned back into the account. Private research neither reads nor writes it.
const mark = text => { let h = 2166136261; for (const c of String(text)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0).toString(36); };
export const visitKey = userId => userId ? `${VISIT_KEY}:${mark(userId)}` : VISIT_KEY;
/** A visit is over after half an hour away. Coming back inside it keeps the same boundary, so the news do not vanish on Back or on a refresh. */
export function nextVisit(saved, now = Date.now()) {
  const at = Number(saved?.at), since = Number(saved?.since);
  if (!(at > 0) || at > now) return { since: null, at: now, known: false };
  return { since: now - at > VISIT_GAP ? at : since > 0 && since <= at ? since : null, at: now, known: true };
}
export function readVisit(userId = null, now = Date.now()) {
  try { return nextVisit(JSON.parse(window.localStorage.getItem(visitKey(userId))), now); } catch { return { since: null, at: now, known: false }; }
}
export function keepVisit(visit, userId = null, now = Date.now()) {
  try { window.localStorage.setItem(visitKey(userId), JSON.stringify({ since: visit.since, at: now })); } catch { /* no storage: every visit is a first one */ }
}

const time = value => Date.parse(value) || 0;
/** new: published in the window, also when it was touched up later. grown: a unit was added, with the registry's proof of what and when.
    Any other change of an old Post has no proof that something was added, so it is not news: null, and the Post keeps the date it was published. */
function told(model, from) {
  const { item, row } = model, kind = item.sourceKind, grown = item.sourceUpdate || row?.proven;
  if (kind !== "post") return { model, kind, at: model.at };
  if (time(item.sourcePublishedAt) > from) return { model, kind, at: item.sourcePublishedAt };
  return grown && time(grown.at) > from ? { model, kind: "grown", at: grown.at, href: grown.entryHref || grown.targetHref, added: grown.label || null } : null;
}
/** The writer of a Post, by the public credit. The site's own credit is not repeated on every row. */
export function writerOf(item) {
  const name = item.sourceKind === "post" ? String(item.author || "").trim() : "";
  return name && publicCreditName(name) === name ? name : null;
}
export const plain = model => ({ model, kind: model.item.sourceKind, at: model.item.sourceKind === "post" ? model.item.sourcePublishedAt || model.at : model.at });

// ── Why: a true reason or none.
const israelDay = iso => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(new Date(iso));
const numbersOf = item => item.sourceKind === "gallery_update" && Array.isArray(item.relatedValues)
  ? ownNumbers2029({ name: item.label, description: item.fullText, primary: item.primaryValue, numbers: item.relatedValues })
  : (item.tags || []).filter(tag => /^\d{2,6}$/.test(tag)).map(Number);
/** Numbers that woke up, by the approved rule: different days of documentation, at the centre of at least one. From the pictures of the stream the Home already read. */
export function awakeOf(pictures = [], now = Date.now()) {
  const marks = pictures.flatMap(item => {
    const at = item.occurredAt || item.streamAddedAt; if (!time(at)) return [];
    const center = recordCenter2029({ name: item.label, description: item.fullText, primaries: [item.primaryValue].filter(Number.isSafeInteger) });
    return numbersOf(item).map(value => ({ value, day: israelDay(at), source: item.id, central: center.includes(value) }));
  });
  const month = israelDay(now - 30 * DAY);
  return new Map(awakeNumbers2029(marks, { now }).map(one => { const near = one.days.filter(day => day > month).length;
    return [one.value, near > 1 ? { n: one.value, days: near, span: 30 } : { n: one.value, days: one.days.length, span: 90 }]; }));
}
const proofOf = (item, awake) => {
  const list = numbersOf(item).filter(n => awake?.has(n));
  if (item.sourceKind === "gallery_update" && list.includes(item.primaryValue)) return awake.get(item.primaryValue);
  return list.map(n => awake.get(n)).sort((a, b) => b.days - a.days)[0] || null;
};
/** The follow subjects of one row, the nearest first: [topic, the name a reader knows]. `series` = [{key,label}] of the series owner. */
export function subjectsOf(item, series = []) {
  if (item.sourceKind === "public_cipher") return [["codes:new", "צפנים חדשים"]];
  const numbers = numbersOf(item).map(n => [`number:${n}`, `המספר ${n}`]);
  if (item.sourceKind === "gallery_update") return [...numbers, ["stream:reality", "זרם המציאות"]];
  const author = writerOf(item);
  return [...series.map(one => [`series:${one.key}`, one.label]), ...(author ? [[`author:${author}`, author]] : []), ...numbers, ...(item.categories || []).map(name => [`cat:${name}`, name])];
}
export const followedAs = (topics, subjects = []) => topics?.length ? subjects.find(([topic]) => includesFollowSubject(topics, topic))?.[1] || null : null;

const RANK = { book: -1, post: 0, public_cipher: 0, grown: 0, book_gate: 0, journey: 0, gallery_update: 1 }, ORDER = ["book", "book_gate", "journey", "post", "public_cipher", "gallery_update", "grown"];
const best = (list, value) => [...list].sort((a, b) => value(a) - value(b) || time(b.at) - time(a.at))[0] || null;

/** mode: since (there is news) · seen (nothing new, so the week is shown) · week (a first visit, or a long time away) · latest (a quiet week).
    lead: the news. A book that opened stands in the centre for everyone; otherwise what the reader follows is first. beyond: one discovery outside it, always with room of its own. lines: the rest, one line for a kind. */
export function homeNews(models = [], { since = null, awake = null, now = Date.now() } = {}) {
  const known = since && now - since <= VISIT_REACH ? since : null, week = now - 7 * DAY;
  const reason = x => ({ ...x, follow: x.model.follow || null, proof: proofOf(x.model.item, awake) });
  const after = from => models.map(model => told(model, from)).filter(x => x && time(x.at) > from && time(x.at) <= now).map(reason);
  let mode = known ? "since" : "week", from = known ?? week, list = after(from);
  if (known && !list.length) { mode = "seen"; from = week; list = after(week); }
  if (!list.length) { if (mode === "week") mode = "latest"; from = null; list = models.slice(0, LINES + 2).map(plain).map(reason); }
  list.sort((a, b) => time(b.at) - time(a.at));
  const rank = x => RANK[x.kind] ?? 1, mine = list.filter(x => x.follow);
  const lead = best(list.filter(x => x.kind === "book"), rank) || best(mine, rank) || best(list, rank);
  // The discovery: outside the follows and with a research reason first. A follower whose news are all their own still gets one, from the week.
  const outside = pool => pool.filter(x => x.model.id !== lead?.model.id && !x.follow), found = x => (x.proof ? 0 : 4) + (x.kind === lead?.kind ? 1 : 0) + rank(x);
  const all = after(Math.min(from ?? week, week)), room = pool => lead.follow ? outside(pool) : outside(pool).filter(x => x.proof);
  // Under a book that is not of the follows, the second place is the reader's own news.
  const own = lead && !lead.follow ? best(mine, rank) : null, beyond = own || (lead ? best(room(list), found) || best(room(all), found) : null);
  const grouped = pool => ORDER.map(kind => ({ kind, items: pool.filter(x => x.kind === kind).sort((a, b) => Boolean(b.follow) - Boolean(a.follow) || time(b.at) - time(a.at)) }))
    .filter(line => line.items.length).sort((a, b) => Boolean(b.items[0].follow) - Boolean(a.items[0].follow));
  const seen = new Set([lead?.model.id, beyond?.model.id]), lines = grouped(list.filter(x => !seen.has(x.model.id))).slice(0, LINES), fresh = new Set(list.map(x => x.model.id));
  // A short visit's news leave room: the rest of the week stands under its own name, and is not counted as new.
  const earlier = lines.length < LINES ? grouped(all.filter(x => !seen.has(x.model.id) && !fresh.has(x.model.id))).slice(0, LINES - lines.length) : [];
  // A quiet week: the newest from before it take the room that is left, each with its own date. They are not new and are not counted.
  const shown = new Set([...seen, ...[...lines, ...earlier].flatMap(line => line.items.map(x => x.model.id))]);
  const before = lines.length + earlier.length ? [] : models.filter(model => !shown.has(model.id)).map(plain).filter(x => time(x.at) <= now).sort((a, b) => time(b.at) - time(a.at)).slice(0, beyond ? 2 : 5).map(reason);
  return { mode, from, since: known, count: list.length, mine: mine.length, lead, beyond, lines, earlier, before };
}

/** Messages of the open research groups in the same window, exactly the ones their public reader already answered. A full page may have more behind it. */
export function groupNews(arrivals, from, now = Date.now(), page = 40) {
  if (!Array.isArray(arrivals) || !from) return null;
  const list = arrivals.filter(x => x?.sourceKind === "group_message" && x.sourceGroup?.key && time(x.at) > from && time(x.at) <= now);
  if (!list.length) return null;
  return { count: list.length, more: arrivals.length >= page && list.length === arrivals.length, names: [...new Set(list.map(x => x.sourceGroup.label))] };
}

const WORDS = { book: ["ספר חדש בספרייה", "ספרים חדשים בספרייה"], book_gate: ["שער חדש בספר", "שערים חדשים בספרים"], journey: ["מסע גילוי חדש", "מסעות גילוי חדשים"], post: ["פוסט חדש", "פוסטים חדשים"], public_cipher: ["צופן חדש בספרייה", "צפנים חדשים בספרייה"], gallery_update: ["תיעוד חדש בזרם המציאות", "תיעודים חדשים בזרם המציאות"], grown: ["פוסט שנוספה בו תחנה", "פוסטים שנוספו בהם תחנות"] };
export const kindWords = (kind, n = 1) => (WORDS[kind] || ["עדכון", "עדכונים"])[n === 1 ? 0 : 1];
/** The short name of one line: on a phone it leaves room for the full date in both calendars. */
export const kindName = kind => ({ book: "ספר", book_gate: "שער בספר", journey: "מסע גילוי", post: "פוסט", public_cipher: "צופן", gallery_update: "תיעוד", grown: "תוספת" })[kind] || "עדכון";
