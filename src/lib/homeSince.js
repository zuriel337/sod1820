// "עדכונים אחרונים" of the Home: the newest Post and the newest unit added to a Post are always there, then what this reader has not opened, then the other rooms
// in one line each (ZURIEL 29.12.2026: nobody comes in and misses a Post; books, groups and the rest are second to the Posts).
// Pure rules over the rows the Home already has: what counts, what leads, why, and what is told together. No reader, no model and no server state.
// The follows come from the one follow engine (postFollowShared2029.js) and the awakening from its one rule (recordNumbers2029.js).
import { includesFollowSubject } from "./followIdentity.js";
import { publicCreditName } from "./publicIdentity.js";
import { awakeNumbers2029, ownNumbers2029, recordCenter2029 } from "./research/recordNumbers2029.js";

const HOUR = 3600000, DAY = 24 * HOUR;
export const VISIT_KEY = "sod2029:home-visit", VISIT_GAP = HOUR / 2, VISIT_REACH = 14 * DAY;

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

// ── What was read: which Posts this reader opened and when, in this browser only and apart for every account, like the visit. Private research has none.
export const READ_KEY = "sod2029:home-read", READ_KEPT = 80;
const readKey = userId => userId ? `${READ_KEY}:${mark(userId)}` : READ_KEY;
export function readPosts(userId = null) {
  try { const saved = JSON.parse(window.localStorage.getItem(readKey(userId))); return saved && typeof saved === "object" ? saved : {}; } catch { return {}; }
}
export function keepRead(id, userId = null, now = Date.now()) {
  if (!/^post:[1-9]\d*$/.test(id || "")) return;
  const next = Object.entries({ ...readPosts(userId), [id]: now }).sort((a, b) => b[1] - a[1]).slice(0, READ_KEPT);
  try { window.localStorage.setItem(readKey(userId), JSON.stringify(Object.fromEntries(next))); } catch { /* no storage: nothing is remembered as read */ }
}

// ── The last place (ZURIEL 29.12.2026): one line that brings a reader back to exactly where the reading or the research stopped. It keeps nothing of its own:
// it only reads the research context every room already writes, and going there opens the same address, with that context, as the old "continue" did.
const PLACE_KEPT = 30 * DAY, pathOf = href => String(href || "").split(/[?#]/)[0].replace(/\/+$/, "") || "/";
const inSite = href => typeof href === "string" && /^\/(?![/\\])/.test(href) && pathOf(href) !== "/" && !/^\/(2029\/(me|control|journey)|admin|login|auth|life-journey)(\/|$)/.test(pathOf(href));
const PLACES = { post: "פוסט", number: "דף המספר", topic: "נושא", world: "העולם", researcher: "כותב", book: "ספר", cipher: "צופן", gallery: "גלריה" };
/** { href, name, kind } or null. An address of the same page that holds more (a phrase, a method, a tab) is preferred over the bare one.
    Another page's address is never borrowed: the surface of an earlier room can still stand in the context. */
export function lastPlace(context, now = Date.now()) {
  const subject = context?.subject, here = context?.dimensions?.surfaceContextHref, at = Date.parse(context?.updatedAt);
  if (!subject || !(now - at < PLACE_KEPT)) return null;
  const own = inSite(subject.href) ? subject.href : null, open = inSite(here) ? here : null;
  const href = own && open && pathOf(own) === pathOf(open) && !own.includes("?") && open.includes("?") ? open + (/#.+$/.exec(own)?.[0] || "") : own || open;
  if (!href) return null;
  const label = String(subject.label || subject.id || "").trim(), words = new URLSearchParams(href.split("#")[0].split("?")[1] || "").get("focus")?.trim();
  if (!label) return null;
  const phrase = subject.type === "number" && words && !/^\d+$/.test(words) ? words : null;
  return { href, name: phrase || label, kind: subject.type === "number" ? phrase ? `דף המספר ${label}` : "דף המספר" : PLACES[subject.type] || null };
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

const ORDER = ["series", "book", "book_gate", "journey", "gallery_update", "public_cipher"], UNREAD = 3;
const newest = (a, b) => time(b.at) - time(a.at), followed = (a, b) => Boolean(b.follow) - Boolean(a.follow) || newest(a, b);
/** The newest unit of a Post, by the registry's proof, whenever it was added. */
const unitOf = model => {
  const grown = model.item.sourceKind === "post" && (model.item.sourceUpdate || model.row?.proven);
  return grown && time(grown.at) ? { model, kind: "grown", at: grown.at, href: grown.entryHref || grown.targetHref, added: grown.label || null, unitId: grown.targetId || null } : null;
};

/** The unit the Post itself shows as its last one takes the place of an older registered one, so the count, the order and the block tell the same.
    The same unit keeps its registered row. A day with no hour is told as a day. */
export function withUnit(models, glance) {
  if (!glance) return models;
  return models.map(model => {
    if (model.id !== `post:${glance.postId}` || model.item.sourceKind !== "post") return model;
    const known = model.item.sourceUpdate || model.row?.proven;
    if (known && (known.targetId === glance.id || time(known.at) > time(glance.at))) return model;
    const first = glance.equations[0], proven = { at: glance.at, targetId: glance.id, targetHref: glance.href, label: glance.title || (first ? `${first.phrase} = ${first.value}` : null) };
    return { ...model, item: { ...model.item, sourceUpdate: null }, row: { ...model.row, proven } };
  });
}
/** What a Post is about, without saying its name again when the summary opens with it. */
export function aboutOf({ summary, label } = {}) {
  const about = String(summary || "").trim(), name = String(label || "").split("|")[0].trim();
  const rest = name.length > 7 && about.startsWith(name) ? about.slice(name.length).replace(/^[\s.,:;|–—-]+/, "") : about;
  return rest.length > 11 ? rest : about || null;
}

/** post, second and unit: the two newest Posts and the newest unit, always, for everyone and whatever was read (ZURIEL 2.1.2027: two updates of one day are
    both met with their picture). front: these in time order. A unit older than both Posts does not hold a place among them for weeks: it is `foot`, at the
    end of the updates, and is not dropped. unread: up to three Posts and units of the last two weeks this reader has not
    opened, the follows first; a unit is unread also when the Post was opened before it was added. before: when all were read, or nothing is remembered.
    woke: a documentation whose number woke up. others: the other rooms, one line for a kind.
    mode counts what is new: since (the last visit) · seen (nothing new, so the week is told) · week (a first visit, or a long time away) · latest (a quiet week). */
export function homeNews(models = [], { since = null, awake = null, now = Date.now(), read = null } = {}) {
  const known = since && now - since <= VISIT_REACH ? since : null, week = now - 7 * DAY;
  const reason = x => ({ ...x, follow: x.model.follow || null, proof: proofOf(x.model.item, awake) });
  const after = from => models.map(model => told(model, from)).filter(x => x && time(x.at) > from && time(x.at) <= now).map(reason);
  let mode = known ? "since" : "week", from = known ?? week, list = after(from);
  if (known && !list.length) { mode = "seen"; from = week; list = after(week); }
  if (!list.length) { if (mode === "week") mode = "latest"; from = null; }
  const past = x => x && time(x.at) <= now, near = x => time(x.at) > now - VISIT_REACH;
  // A series with its own shelf (Dimension Five): its follower has the newest one among what was not read, and everyone has the rest in one line of the other rooms.
  const here = models.filter(model => !model.shelf || model.follow);
  const posts = here.filter(model => model.item.sourceKind === "post").map(plain).filter(past).map(reason).sort(newest);
  const units = here.map(unitOf).filter(past).map(reason).sort(newest);
  // A Post of a series with its own shelf is here only for its follower, and waits among what was not read: a follow never moves the newest Post for anyone.
  const [post = null, second = null] = posts.filter(x => !x.model.shelf), unit = units.find(x => !x.model.shelf) || null, opened = x => Number(read?.[x.model.id]) || 0;
  // One Post stands once: as itself while it is recent and was never opened, otherwise by its new unit.
  const taken = new Set([unit?.model.id, post?.model.id, second?.model.id]);
  const foot = unit && second && time(unit.at) < time(second.at) ? unit : null;
  const front = [post, second, foot ? null : unit].filter(Boolean).sort(newest);
  const left = [...posts.filter(x => !opened(x)), ...units.filter(x => opened(x) < time(x.at))]
    .filter(x => near(x) && !taken.has(x.model.id) && taken.add(x.model.id));
  // One place of the three for a followed series, so several videos of one day never hide the Posts. The others wait in its line.
  const first = left.sort(followed).find(x => x.model.shelf), unread = read ? left.filter(x => !x.model.shelf || x === first).slice(0, UNREAD) : [];
  const before = unread.length ? [] : posts.filter(x => !x.model.shelf && x !== post && x !== second && x.model.id !== unit?.model.id).slice(0, UNREAD - 1);
  const rooms = after(Math.min(from ?? week, week)).filter(x => ORDER.includes(x.kind)), woke = rooms.filter(x => x.kind === "gallery_update" && x.proof).sort(newest)[0] || null;
  // The line of the series stays two weeks, until it was opened. Where nothing is remembered as read it tells the week.
  const series = models.filter(model => model.shelf && model.item.sourceKind === "post" && !unread.some(x => x.model.id === model.id)).map(plain)
    .filter(x => past(x) && (read ? near(x) && !opened(x) : time(x.at) > week)).map(x => reason({ ...x, kind: "series" })).sort(newest);
  const others = ORDER.map(kind => ({ kind, items: kind === "series" ? series : rooms.filter(x => x.kind === kind && x !== woke).sort(followed) })).filter(line => line.items.length)
    .sort((a, b) => Boolean(b.items[0].follow) - Boolean(a.items[0].follow));
  return { mode, from, since: known, count: list.length, post, second, unit, front, foot, unread, before, woke, others };
}

// The reality map under the updates (ZURIEL 29.12.2026): the category of its Posts, inside the series "מפת המציאות". One rule, here only.
export const MAP_CATEGORY = "תיעוד אירועים";
const addressOf = href => String(href || "").split(/[?#]/)[0];
/** The newest of these Posts that the updates no longer show. undefined = not known yet, null = there is none. shown: the rows of the updates, as they stand. */
export function mapPost337(documents, shown) {
  if (!documents || !shown) return undefined;
  const ids = new Set(shown.map(model => model.id)), links = new Set(shown.flatMap(model => [model.item?.postHref, model.href]).map(addressOf).filter(Boolean));
  return documents.filter(post => post.categories?.includes(MAP_CATEGORY) && !ids.has(`post:${post.id}`) && !links.has(addressOf(post.href)))
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))[0] || null;
}

/** Messages of the open research groups in the same window, exactly the ones their public reader already answered. A full page may have more behind it. */
export function groupNews(arrivals, from, now = Date.now(), page = 40) {
  if (!Array.isArray(arrivals) || !from) return null;
  const list = arrivals.filter(x => x?.sourceKind === "group_message" && x.sourceGroup?.key && time(x.at) > from && time(x.at) <= now);
  if (!list.length) return null;
  return { count: list.length, more: arrivals.length >= page && list.length === arrivals.length, names: [...new Set(list.map(x => x.sourceGroup.label))] };
}

const WORDS = { series: ["פרסום חדש במימד חמש", "פרסומים חדשים במימד חמש"], book: ["ספר חדש בספרייה", "ספרים חדשים בספרייה"], book_gate: ["שער חדש בספר", "שערים חדשים בספרים"], journey: ["מסע גילוי חדש", "מסעות גילוי חדשים"], post: ["פוסט חדש", "פוסטים חדשים"], public_cipher: ["צופן חדש בספרייה", "צפנים חדשים בספרייה"], gallery_update: ["תיעוד חדש בזרם המציאות", "תיעודים חדשים בזרם המציאות"], grown: ["פוסט שנוספה בו תחנה", "פוסטים שנוספו בהם תחנות"] };
export const kindWords = (kind, n = 1) => (WORDS[kind] || ["עדכון", "עדכונים"])[n === 1 ? 0 : 1];
/** The short name of one line: on a phone it leaves room for the full date in both calendars. */
export const kindName = kind => ({ series: "מימד חמש", book: "ספר", book_gate: "שער בספר", journey: "מסע גילוי", post: "פוסט", public_cipher: "צופן", gallery_update: "תיעוד", grown: "תוספת" })[kind] || "עדכון";
