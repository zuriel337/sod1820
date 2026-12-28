// "עדכונים אחרונים" of the Home answers one question: what is new since I was here (ZURIEL 28.12.2026).
// Pure rules over the rows the Home already has: what counts, what leads, and what is told together. No reader, no model and no server state.
// The last visit is kept in this browser only: two times, with no name and nothing about what was opened.
const HOUR = 3600000, DAY = 24 * HOUR;
export const VISIT_KEY = "sod2029:home-visit", VISIT_GAP = HOUR / 2, VISIT_REACH = 14 * DAY;
const LINES = 3;

/** A visit is over after half an hour away. Coming back inside it keeps the same boundary, so the news do not vanish on Back or on a refresh. */
export function nextVisit(saved, now = Date.now()) {
  const at = Number(saved?.at), since = Number(saved?.since);
  if (!(at > 0) || at > now) return { since: null, at: now };
  return { since: now - at > VISIT_GAP ? at : since > 0 && since <= at ? since : null, at: now };
}
export function readVisit(now = Date.now()) {
  try { return nextVisit(JSON.parse(window.localStorage.getItem(VISIT_KEY)), now); } catch { return { since: null, at: now }; }
}
export function keepVisit(visit, now = Date.now()) {
  try { window.localStorage.setItem(VISIT_KEY, JSON.stringify({ since: visit.since, at: now })); } catch { /* no storage: every visit is a first one */ }
}

const time = value => Date.parse(value) || 0;
/** A Post that was published in the window and touched up later is a new Post, not an edit. */
function told(model, from) {
  const published = model.item.sourcePublishedAt, kind = model.item.sourceKind;
  const again = Boolean(model.row?.edited || model.updated);
  if (again && time(published) > from) return { model, kind, at: published };
  return { model, kind: again ? "edited" : kind, at: model.at };
}
const RANK = { post: 0, public_cipher: 0, gallery_update: 1, edited: 2 };
const ORDER = ["post", "public_cipher", "gallery_update", "edited"];

/** mode: since (there is news) · seen (nothing new, so the week is shown) · week (a first visit, or a long time away) · latest (a quiet week). */
export function homeNews(models = [], since = null, now = Date.now()) {
  const known = since && now - since <= VISIT_REACH ? since : null, week = now - 7 * DAY;
  const after = from => models.map(model => told(model, from)).filter(x => time(x.at) > from && time(x.at) <= now);
  let mode = known ? "since" : "week", from = known ?? week, list = after(from);
  if (known && !list.length) { mode = "seen"; from = week; list = after(week); }
  if (!list.length) { if (mode === "week") mode = "latest"; from = null; list = models.slice(0, LINES + 1).map(model => told(model, now)); }
  list.sort((a, b) => time(b.at) - time(a.at));
  const lead = [...list].sort((a, b) => (RANK[a.kind] ?? 1) - (RANK[b.kind] ?? 1) || time(b.at) - time(a.at))[0] || null;
  const lines = ORDER.map(kind => ({ kind, items: list.filter(x => x !== lead && x.kind === kind) })).filter(line => line.items.length).slice(0, LINES);
  return { mode, from, since: known, count: list.length, lead, lines };
}

/** Messages of the open research groups in the same window, exactly the ones their public reader already answered. A full page may have more behind it. */
export function groupNews(arrivals, from, now = Date.now(), page = 40) {
  if (!Array.isArray(arrivals) || !from) return null;
  const list = arrivals.filter(x => x?.sourceKind === "group_message" && x.sourceGroup?.key && time(x.at) > from && time(x.at) <= now);
  if (!list.length) return null;
  return { count: list.length, more: arrivals.length >= page && list.length === arrivals.length, names: [...new Set(list.map(x => x.sourceGroup.label))] };
}

const WORDS = { post: ["פוסט חדש", "פוסטים חדשים"], public_cipher: ["צופן חדש בספרייה", "צפנים חדשים בספרייה"], gallery_update: ["תיעוד חדש בזרם המציאות", "תיעודים חדשים בזרם המציאות"], edited: ["פוסט שעודכן", "פוסטים שעודכנו"] };
export const kindWords = (kind, n = 1) => (WORDS[kind] || ["עדכון", "עדכונים"])[n === 1 ? 0 : 1];
/** The short name of one line: on a phone it leaves room for the full date in both calendars. */
export const kindName = kind => ({ post: "פוסט", public_cipher: "צופן", gallery_update: "תיעוד", edited: "נערך" })[kind] || "עדכון";
