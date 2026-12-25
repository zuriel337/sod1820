// "עולם הגילויים והתרומות": the one public reader pair behind the Home section and the /stats block (ZURIEL 26.11.2026).
// It does not count anything itself: two server readers (discovery_center_feed_v1: fast, the featured discovery, the new discoveries and contributions and the
// active writers; discovery_center_stats_v1: the totals by type) are read once and shared by both surfaces through the same client cache. A reader that is not
// available yet (or fails) yields null and the surface draws nothing: no zero is ever invented and no old wall is used as a fallback.
// Counts are by type and never summed; a writer appears (name, link, credit) only when the server says the profile is public.
import { supabase } from "../supabase.js";
import { isOwnerName, publicCreditName, publicSpeakerName } from "../publicIdentity.js";
// A writer's name and link travel together; the owner's discovery stays the system's, without a name (publicIdentity.js).
const publicCredit = (name, slug) => ({ creditName: publicCreditName(name) || null, creditSlug: isOwnerName(name) ? null : slug || null });

export const DISCOVERY_FEED_TTL_MS = 60 * 1000;
export const DISCOVERY_STATS_TTL_MS = 10 * 60 * 1000;

// Known types have their own Hebrew word. A type the producer adds later (any lower_snake token the server admits) is shown with the generic word
// "ממצא מחקר" and needs no change here (ZURIEL 2.12.2026: future researchers and research types arrive on their own).
const ACTIVITY_TYPES = Object.freeze({
  gematria: "גימטריה", anagram: "אנגרמה", symmetry: "סימטריה", language: "קשר שפות", cipher: "צופן", convergence: "התכנסות", research: "ממצא מחקר",
});
const ACTIVITY_TYPE_TOKEN = /^[a-z][a-z0-9_]{0,31}$/;
const ACTIVITY_KINDS = Object.freeze({ discovery: "גילוי חדש", attachment: "חומר היסטורי שחובר לעץ" });
export const WORLD_ACTIVITY_PERIODS = Object.freeze({ day: "היום", week: "השבוע", month: "החודש", total: "מצטבר" });
const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const ACTIVITY_TIME = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d(?::?\d\d)?)$/;

// Content sources are labelled as sources, never as people (ZURIEL 26.11.2026): a source name has no writer page.
export const CONTENT_SOURCES_2029 = Object.freeze({
  "בדרך לנצח": "מקור תוכן",
  "אור הגאולה": "מקור תוכן",
  "SOD1820": "תוכן האתר",
});

const entries = new Map();

/**
 * One reader call, settled. A reader that is not applied yet answers PGRST202 / HTTP 404 ("function not found"): that is the expected state until the SQL is applied
 * (deploy-order contract: the code may ship first), so it is not an error: the surface draws nothing. Any other failure also yields null; nothing is ever invented.
 */
export async function readThrough(load) {
  try {
    const { data, error } = await load();
    if (error) return null;   // includes error.code === "PGRST202" (function not found) and status 404
    return data && typeof data === "object" ? data : null;
  } catch { return null; }
}

function cached(key, ttl, load, now = Date.now()) {
  const hit = entries.get(key);
  if (hit && now - hit.at < ttl) return hit.promise;
  const promise = readThrough(load).then((data) => { if (data == null && entries.get(key)?.promise === promise) entries.delete(key); return data; });
  entries.set(key, { at: now, promise });
  return promise;
}

export function readDiscoveryFeed() { return cached("feed", DISCOVERY_FEED_TTL_MS, () => supabase.rpc("discovery_center_feed_v1")); }
export function readDiscoveryStats() { return cached("stats", DISCOVERY_STATS_TTL_MS, () => supabase.rpc("discovery_center_stats_v1")); }
export function forgetDiscoveryReads() { entries.clear(); }

const count = value => Number.isSafeInteger(Number(value)) && Number(value) > 0 ? Number(value) : null;

const activityCounts = row => Object.keys(ACTIVITY_KINDS).every(key => Number.isSafeInteger(row?.[key]) && row[key] >= 0)
  ? { discovery: row.discovery, attachment: row.attachment } : null;
const activityTime = value => typeof value === "string" && ACTIVITY_TIME.test(value) && Number.isFinite(Date.parse(value)) ? value : null;

function activityGroups(rows, researchers) {
  return Array.isArray(rows) ? rows.flatMap(row => {
    const counts = activityCounts(row);
    if (!counts || !row?.id || (researchers && !row.label)) return [];
    return [{ id: row.id, label: row.label || null, at: activityTime(row.at), ...(researchers && row.slug ? { slug: row.slug } : {}), ...counts }];
  }) : [];
}

export function discoveryWorldActivity(activity) {
  if (!Array.isArray(activity?.items) || !activity?.periods) return null;
  const periods = Object.fromEntries(Object.keys(WORLD_ACTIVITY_PERIODS).flatMap(key => {
    const period = activity.periods[key], counts = activityCounts(period);
    return counts ? [[key, { ...counts, researchers: activityGroups(period.researchers, true), batches: activityGroups(period.batches, false) }]] : [];
  }));
  const entries = activity.items.flatMap(row => {
    const at = activityTime(row?.at);
    if (!at || !UUID.test(row.id) || !UUID.test(row.finding_id) || typeof row.phrase !== "string" || !row.phrase.trim()
        || typeof row.type !== "string" || !ACTIVITY_TYPE_TOKEN.test(row.type) || !Object.hasOwn(ACTIVITY_KINDS, row.kind)) return [];
    const finding = row.finding_id.toLowerCase();
    // A library cipher links to its own page; every other finding to its exact place in the world. Never a search.
    const cipher = row.source === "cipher" && typeof row.slug === "string" && row.slug.length > 0 && row.slug.length <= 200 && !/[/?#\s\u0000-\u001f]/.test(row.slug) ? row.slug : null;
    return [{ id: row.id, finding, at, sourceAt: activityTime(row.source_at), kind: row.kind, kindLabel: ACTIVITY_KINDS[row.kind],
      type: row.type, typeLabel: Object.hasOwn(ACTIVITY_TYPES, row.type) ? ACTIVITY_TYPES[row.type] : ACTIVITY_TYPES.research, source: cipher ? "cipher" : "research", phrase: row.phrase,
      method: typeof row.method === "string" ? row.method : null,
      value: Number.isSafeInteger(row.value) ? row.value : null, ...publicCredit(row.credit_name, row.credit_slug),
      href: cipher ? `/codes/${encodeURIComponent(cipher)}` : `/world?finding=${finding}#finding-${finding}` }];
  }).sort((a, b) => (Date.parse(b.at) - Date.parse(a.at)) || b.at.localeCompare(a.at) || b.id.localeCompare(a.id));
  const identities = new Set();
  const items = entries.filter(row => {
    if (identities.has(row.finding)) return false;
    identities.add(row.finding);
    return true;
  });
  return { items, periods };
}

/** Totals by type, in the order the surfaces draw them. A type without a real number is left out (never drawn as zero). */
export function discoveryTotals(stats) {
  if (!stats) return [];
  return [
    { key: "gematria", label: "גימטריות ציבוריות", value: count(stats.gematria_public), to: "/gematria" },
    { key: "research", label: "רשומות מחקר", value: count(stats.research_public) },
    { key: "contributions", label: "תרומות", value: count(stats.contributions) },
    { key: "replies", label: "תגובות", value: count(stats.replies) },
    { key: "updates", label: "עדכוני מקור", value: count(stats.updates_live) },
    { key: "ciphers", label: "צפנים בספרייה", value: count(stats.ciphers_public), to: "/codes" },
    { key: "writers", label: "כותבים בפרופיל ציבורי עם חומר", value: count(stats.writers_with_public_material), to: "/community/researchers" }   // only public profiles are counted (privacy gate): about 15 of 2,285 identities, not everyone who ever wrote,
  ].filter(item => item.value);
}

const discovery = row => row && row.phrase && Number.isFinite(Number(row.value)) ? {
  id: String(row.id), phrase: String(row.phrase), value: Number(row.value), createdAt: row.created_at || null,
  // The identity of a discovery is phrase + method + value (ZURIEL 26.11.2026): the method and its value come from the engine through the reader, never always "regular".
  method: row.method || "רגיל", methodLabel: row.method_label || row.method || "רגיל",
  ...publicCredit(row.credit_name, row.credit_slug),
} : null;

/** The newest ten discoveries bundled by number + writer, exactly in the server's order (active anchors first, then the rest, each tier
 * newest first; members newest first). null when the server does not send the key yet, so the surfaces keep the flat list. */
export function discoveryGroups(rows) {
  if (!Array.isArray(rows)) return null;
  return rows.map(row => {
    const members = (Array.isArray(row?.members) ? row.members : [])
      .map(member => discovery({ ...member, credit_name: row.credit_name, credit_slug: row.credit_slug })).filter(Boolean);
    if (!members.length || !Number.isSafeInteger(Number(row.value))) return null;
    return { value: Number(row.value), ...publicCredit(row.credit_name, row.credit_slug),
      latestAt: row.latest_at || members[0].createdAt, count: members.length,
      total: Math.max(members.length, count(row.total_count) || 0), anchor: row.is_anchor === true, members };
  }).filter(Boolean);
}

/** The feed as the surfaces use it. Credit is shown only with a public writer (the server sends none otherwise). */
export function discoveryModel(feed) {
  if (!feed) return null;
  const worldActivity = discoveryWorldActivity(feed.world_activity);
  const identity = item => JSON.stringify([item.phrase.trim(), item.method, item.value]);
  const worldIdentities = new Set(worldActivity?.items.filter(item => item.type === "gematria" && item.method).map(identity));
  const distinctFromWorld = item => !worldIdentities.has(identity(item));
  const featured = discovery(feed.featured);
  const featuredWith = (Array.isArray(feed.featured_with) ? feed.featured_with : []).map(discovery).filter(Boolean).slice(0, 2);
  const latest = (Array.isArray(feed.latest_discoveries) ? feed.latest_discoveries : []).map(discovery).filter(Boolean).filter(distinctFromWorld);
  const contributions = (Array.isArray(feed.latest_contributions) ? feed.latest_contributions : []).filter(row => row && row.excerpt).map(row => ({
    id: String(row.id), excerpt: String(row.excerpt), createdAt: row.created_at || null, authorName: publicCreditName(row.author_name) || null, authorSlug: isOwnerName(row.author_name) ? null : row.author_slug || null,
  }));
  const writers = (Array.isArray(feed.active_writers) ? feed.active_writers : []).filter(row => row && row.display_name).map(row => ({
    slug: row.slug || null, name: publicSpeakerName(row.display_name), siteAccount: row.is_site_account === true,
    contributions: count(row.contributions), gematria: count(row.gematria), research: count(row.research),
  }));
  const groups = discoveryGroups(feed.latest_groups)?.flatMap(group => {
    const members = group.members.filter(distinctFromWorld);
    if (members.length === group.members.length) return [group];
    return members.length ? [{ ...group, members, count: members.length, latestAt: members[0].createdAt }] : [];
  }) ?? null;
  if (!featured && !latest.length && !groups?.length && !contributions.length && !writers.length && !worldActivity) return null;
  return { featured, featuredWith, latest, groups, contributions, writers, worldActivity };
}

/** The writer's page, the number's page: exact links, no search. A source or an unnamed credit has no page. */
export const writerHref = slug => slug ? `/community/researcher/${encodeURIComponent(slug)}` : null;
export const numberHref = value => Number.isSafeInteger(Number(value)) && Number(value) > 0 ? `/number/${Number(value)}` : null;

/** One short line for a writer's activity in the window the feed measures (the last 30 days), by type. */
export function writerActivityLine(writer) {
  const parts = [];
  if (writer.research) parts.push(`${writer.research.toLocaleString("he-IL")} רשומות מחקר`);
  if (writer.contributions) parts.push(`${writer.contributions.toLocaleString("he-IL")} תרומות`);
  if (writer.gematria) parts.push(`${writer.gematria.toLocaleString("he-IL")} גימטריות`);
  return parts.join(" · ");
}

/** Admin only (the server refuses anyone else): choose the featured discovery and up to two beside it. Each pick is { id, method }; only a discovery the feed lists can be chosen. */
export async function setFeaturedDiscovery(picks) {
  const { error } = await supabase.rpc("admin_set_home_featured_discovery_v1", { p_picks: picks.slice(0, 3).map(pick => ({ id: pick.id, method: pick.method })) });
  if (error) throw error;
  forgetDiscoveryReads();
}
