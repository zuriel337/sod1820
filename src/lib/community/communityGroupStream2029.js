import { GROUP_SOURCE_CHANNELS } from "../research/worldGroupSource.js";
import { channelUpdateOccurrenceId } from "../research/worldContributorSourceLocator.js";

// The HTTP return URL from Vercel cannot carry the original fragment by itself.
// Keep the preview selection in the query, yielding to all chat-specific targets.
export const GROUP_REVIEW_ENTRY = "?review=groups#groups";
export function groupReviewLocation({search, hash}) {
  const params = new URLSearchParams(search);
  const reviews = params.getAll("review");
  const requested = reviews.length === 1 && reviews[0] === "groups";
  const chatQuery = [...params.keys()].some(key =>
    key !== "review" && !/^(?:utm_|_+vercel_)/i.test(key));
  const groupHash = hash === "#groups" || hash.startsWith("#groups/");
  const groups = !chatQuery && (!reviews.length || requested) && (groupHash || (!hash && requested));
  const showTabs = !hash && !["thread","reply","path","member","memberCard","claim"].some(key => params.has(key));
  return {groups, showTabs, restoreHash: groups && !hash};
}

// Render only an existing public, redacted occurrence. Never turn an arrival into a chat root.
// writer_material_home_law v7 §45 narrows Torat HaRemez further than World's public list.
export function groupRowEligible(item) {
  const group = item?.sourceGroup?.key;
  const id = channelUpdateOccurrenceId(item?.sourceRef);
  if (!id || item.sourceRef !== "channel_updates:" + id || item.sourceKind !== "group_message"
    || item.publicState !== "group_source_message_unverified" || !Object.hasOwn(GROUP_SOURCE_CHANNELS, group)
    || !Number.isFinite(Date.parse(item.arrivalAt))) return false;
  return group !== "torat-haremez" || (["shimon-haimov","sod1820"].includes(item.creatorSlug)
    && Date.parse(item.arrivalAt) >= Date.parse("2026-11-24T18:52:39Z"));
}

export function selectGroupRows(rows, group = "", query = "", oldest = false) {
  const unique = new Map();
  const term = query.trim().toLowerCase();
  for (const row of rows) {
    if (!groupRowEligible(row) || (group && row.sourceGroup.key !== group)) continue;
    if (term && ![row.fullText, row.creator, row.sourceGroupLabel].some(s => s?.toLowerCase().includes(term))) continue;
    unique.set(row.sourceRef, row);
  }
  return [...unique.values()].sort((a,b) => (oldest ? 1 : -1) * (Date.parse(a.arrivalAt) - Date.parse(b.arrivalAt))
    || a.sourceRef.localeCompare(b.sourceRef));
}

export function groupFocus(hash) {
  if (!hash.startsWith("#groups/")) return null;
  const [,id,ms,extra] = hash.split("/");
  if (extra !== undefined || !channelUpdateOccurrenceId("channel_updates:" + id) || !/^\d{13}$/.test(ms)) return null;
  return {sourceRef:"channel_updates:"+id, at:new Date(Number(ms)).toISOString()};
}

// The cursor is strict (<). Repeat the boundary timestamp so ties split between pages survive.
// A full page of identical times cannot be paged safely with this reader.
export function groupCursor(page, previous) {
  if (page.length < 40) return null;
  const next = Date.parse(page.at(-1).created_at) + 1;
  if (!Number.isFinite(next) || (previous && next >= Date.parse(previous))) return "blocked";
  return new Date(next).toISOString();
}
