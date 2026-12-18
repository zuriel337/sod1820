// "What entered the system" rows, built from the EXISTING world discovery stream (worldDiscoveryStream.js):
// public source posts, source-group arrivals, approved convergences. Pure helpers, no network.
// Updates are chronological. Gold/Diamond is a distinct curated signal shown
// on a row; it must not conceal a newer, directly relevant source update.
// Time is shown as relative time (relative_time_display_law); "new" = recent and not yet seen on this browser.
import { markSeen, isRecent, recentSource, recentConvergence } from "./homeMotion2029.js";
import { NUMBER_PAGE_BASE } from "./research/numberPageAddress.js";

const DAY = 86400000;

export function feedKindLabel(item) {
  if (item?.kind === "convergence") return "התכנסות";
  if (item?.kind === "finding") return "ממצא";
  if (item?.kind === "source") return item.sourceKind === "group_message" ? "מקור · טרם נבדק"
    : item.sourceKind === "community_thread" ? "דיון בקהילה"
    : item.sourceKind === "channel_update" ? "עדכון ערוץ" : item.sourceKind === "gallery_update" ? "תמונה בזרם המציאות" : item.sourceKind === "public_cipher" ? "צופן" : "פוסט";
  return "עדכון";
}

export function feedHref(item) {
  if (item?.kind === "source") return item.href || (item.sourceKind === "group_message" ? "/world#world-sources" : null);
  if (item?.kind === "convergence" && item.slug) return `/topic/${encodeURIComponent(item.slug)}`;
  if (item?.kind === "finding") return item.value != null ? `${NUMBER_PAGE_BASE}/${item.value}` : "/world";
  return null;
}

export function isNewItem(item, now = Date.now()) {
  if (item?.kind === "convergence") return recentConvergence(item.approvedAt || item.at, now);
  if (item?.kind === "source" && item.sourceKind !== "group_message") return isRecent(item.at, 2 * DAY, now);
  return recentSource(item?.arrivalAt || item?.at, now);
}

// A second meaningful revision of the same source fragment is NEW again.
export const feedSeenKey = (item) => `feed:${item?.sourceUpdate?.eventKey || item?.id}`;

/** Rows for the panel: newest authorized activity first, across fair source-type caps. */
export const FEED_CAPS = Object.freeze({ group: 4, post: 4, convergence: 3, finding: 1 });
// ZURIEL 25.11.2026 (D2, approved): the PUBLIC stream has no pin priority. A pin (the owner's 72-hour pin, a writer's 24-hour pin) is neither held
// past a bucket cap nor carried to the rows; order is time only. The pin mechanisms themselves (featuredFeedItem, GROUP_WRITER_PINS_2029,
// the pin fields of a row) are untouched and still serve other domains: only this stream stops honouring them.
const withoutPin = (item) => item && (item.pinned || item.pinKind || item.pinUntil) ? { ...item, pinned: false, pinKind: null, pinUntil: null } : item;
export function feedRows(items = [], { now = Date.now(), seen = {}, strongIds = {}, limit = 8, caps = FEED_CAPS } = {}) {
  const rows = (Array.isArray(items) ? items : []).map(withoutPin).filter((item) => item && item.id && item.label).map((item, index) => ({
    id: item.id, item, index, kind: item.kind,
    typeLabel: item.sourceUpdate ? "פוסט · עדכון מקור" : feedKindLabel(item),
    title: item.sourceUpdate?.label || item.label,
    sourceTitle: item.sourceUpdate ? item.label : null,
    at: item.at || null,
    href: feedHref(item),
    sourceUpdate: item.sourceUpdate || null,
    strong: Boolean(strongIds[item.id]),
    isNew: isNewItem(item, now) && !seen[feedSeenKey(item)],
  }));
  // One kind must not drown the others (source-group messages arrive in bursts): cap each bucket by newest first.
  // An item with an approved series identity is bucketed by series, so a series is represented even when the shared recent window is full.
  const bucket = (row) => row.item?.seriesKey ? `series:${row.item.seriesKey}` : (row.kind === "source" ? (row.item.sourceKind === "group_message" ? "group" : ["channel_update", "community_thread"].includes(row.item.sourceKind) ? `channel:${row.item.channel}` : row.item.sourceKind === "gallery_update" ? "gallery" : "post") : row.kind);
  // A pinned item (the owner's pin, or a writer pin while its pinUntil is ahead) is never dropped by a bucket cap or the limit:
  // it takes its place first and the other rows fill what is left. The output order stays chronological.
  // A writer holds ONE pin at a time — his newest arrival in the pin window. His older arrivals stay regular rows (under the same caps)
  // and are shown without a pin, so a burst of messages never fills "עכשיו" with pins.
  const taken = {};
  const newestFirst = [...rows].sort((a, b) => (Date.parse(b.at || 0) - Date.parse(a.at || 0)) || a.index - b.index);
  const writers = new Set();
  const held = new Set(newestFirst.filter((row) => {
    if (row.item?.pinned !== true || (row.item.pinUntil && !(now < Date.parse(row.item.pinUntil)))) return false;
    if (row.item.pinKind !== "writer") return true;
    const writer = String(row.item.creatorSlug || "");
    if (!writer || writers.has(writer)) return false;
    writers.add(writer);
    return true;
  }));
  const pinned = (row) => held.has(row);
  const kept = newestFirst.filter((row) => {
    if (pinned(row)) return true;
    const key = bucket(row); taken[key] = (taken[key] || 0) + 1;
    return !caps || taken[key] <= (caps[key] ?? (key.startsWith("series:") ? 12 : 2));
  });
  kept.sort((a, b) => (Date.parse(b.at || 0) - Date.parse(a.at || 0)) || a.index - b.index);
  const pins = kept.filter(pinned);
  const chosen = pins.length ? new Set([...pins.slice(0, limit), ...kept.filter((row) => !pinned(row)).slice(0, Math.max(0, limit - pins.length))]) : null;
  const out = chosen ? kept.filter((row) => chosen.has(row)) : kept.slice(0, limit);
  // A writer pin that is not held (an older arrival of the same writer, or a window that ended) leaves the row as a regular one.
  return out.map((row) => row.item?.pinKind === "writer" && row.item.pinned === true && !pinned(row)
    ? { ...row, item: { ...row.item, pinned: false, pinKind: null, pinUntil: null } } : row);
}

// Dedupe actual source occurrences, never a number, wording or inferred topic.
// A grouped source retains all its occurrences when its raw channel row also arrives.
export function mergeSystemFeedItems(items = [], additional = []) {
  const seen = new Set(), ids = new Set(), out = [];
  for (const item of [...items, ...additional]) {
    if (!item?.id || ids.has(item.id)) continue;
    const refs = item.sourceRefs?.length ? item.sourceRefs : item.sourceRef ? [item.sourceRef] : [item.id];
    if (refs.every(ref => seen.has(ref))) continue;
    out.push(item);ids.add(item.id);refs.forEach(ref => seen.add(ref));
  }
  return out;
}

/** A published discussion replaces its imported occurrences in Now. */
export function mergeNowDiscussionItems(streamItems, detailItems) {
  const discussions = detailItems.filter(item => item.sourceKind === "community_thread");
  if (!discussions.length) return mergeSystemFeedItems(streamItems, detailItems);

  const groups = new Set(discussions.map(item => item.sourceGroup.key));
  const imported = new Set(discussions.flatMap(item => item.sourceRefs));
  const publicStream = streamItems.flatMap(item => {
    const refs = item.sourceRefs?.length ? item.sourceRefs : [item.sourceRef];
    if (refs.every(ref => imported.has(ref))) return [];
    // Grouped arrivals can also contain a message that was never imported.
    if (item.sourceKind !== "group_message" || !groups.has(item.sourceGroup?.key)) return [item];
    return [{ ...item, pinned: false, pinKind: null, pinUntil: null }];
  });
  const otherDetails = detailItems.filter(item => item.sourceKind !== "community_thread" && !imported.has(item.sourceRef));
  // Apply the normal merge to unrelated items first. A multi-occurrence group
  // keeps its unimported content even when it shares one source with the discussion.
  return [...discussions, ...mergeSystemFeedItems(publicStream, otherDetails)];
}

// Keep feed projections in the existing lazy module. The frame never needs
// channel caps or arrival normalization until its public data is available.
export function publicStreamState(result) {
  return {
    loading: false,
    items: Array.isArray(result?.items) ? result.items : [],
    // Keep the existing public arrivals window for Home only. Old edited Posts
    // can fall outside the mixed publication window used by Now and its counter.
    postArrivals: Array.isArray(result?.arrivals) ? result.arrivals.filter(item => item.sourceKind === "post") : [],
    error: false,
    unavailableSources: Array.isArray(result?.unavailableSources) ? result.unavailableSources : [],
    groupArrivals: result?.groupArrivals || null,
  };
}

export function systemFeedRows(items, siteUpdateItems, details, seen, strongIds) {
  const rows = feedRows(details.length ? items : siteUpdateItems, { seen, strongIds });
  const expandedRows = feedRows(items, { seen, strongIds, limit: 160,
    caps: { group: 40, post: 40, convergence: 40, finding: 12, gallery: 10,
      ...Object.fromEntries(details.filter(item => item.channel).map(item => [`channel:${item.channel}`, 12])) },
  });
  const fresh = rows.filter(row => row.isNew);
  const newest = fresh.map(row => row.at).filter(Boolean).sort().reverse()[0] || null;
  return { rows, expandedRows, newCount: fresh.length, newest };
}

// Only a loaded stream can provide convergence rows. Keep the nested imports
// behind the open panel, including when only the public strip is visible.
export function requestVisibleTiers(items, asked, setStrongIds) {
  const pending = items.filter((item) => item.kind === "convergence").slice(0, 3).filter((item) => !asked.has(item.id));
  if (!pending.length) return;
  // the tier readers load only when a convergence row is there to rate
  Promise.all([import("./ratings2029.js"), import("./research/numberTierSignals.js")])
    .then(([{ tierLookupNumbers }, { fetchNumberTierSignals }]) => pending.forEach((item) => {
      if (asked.has(item.id)) return;
      asked.add(item.id);
      const numbers = tierLookupNumbers(item.numbers, item.numbers);
      if (!numbers.length) return;
      fetchNumberTierSignals(numbers).then((tiers) => {
        if (tiers?.loaded) setStrongIds((current) => ({ ...current, [item.id]: (tiers.diamond || 0) > 0 || (tiers.gold || 0) > 0 }));
      });
    }))
    .catch(() => {});
}

// A row can only be entered after this module has loaded. The publications
// model stays behind that interaction and the browser retains its own keys.
export function markFeedRowSeen(row, setSeen) {
  const remember = key => setSeen(current => current[key] ? current : markSeen(key, current));
  const key = feedSeenKey(row.item);
  if (key) remember(key);
  if (row.id) import("./nowPublications2029.js")
    .then(({ seriesLatestSeenKey }) => remember(seriesLatestSeenKey(row.id)))
    .catch(() => {});
}
