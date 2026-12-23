// Addresses of the community stream only (no readers, no markup), so the chat page and Now can link to it without loading it.
import { channelUpdateOccurrenceId } from "../research/worldContributorSourceLocator.js";

export const REALITY = "reality-code";
// The HTTP return URL from Vercel cannot carry the original fragment by itself.
// Keep the preview selection in the query, yielding to all chat-specific targets.
export const GROUP_REVIEW_ENTRY = "?review=groups#groups";

// writer_material_home_law v7 §45 narrows Torat HaRemez further than World's public list.
export function communityGroupAdmits(group, creatorSlug, arrivalAt) {
  return group !== "torat-haremez" || (["shimon-haimov","sod1820"].includes(creatorSlug)
    && Date.parse(arrivalAt) >= Date.parse("2026-11-24T18:52:39Z"));
}

export function groupReviewLocation({search, hash}) {
  const params = new URLSearchParams(search);
  const reviews = params.getAll("review");
  const requested = reviews.length === 1 && reviews[0] === "groups";
  const paths = params.getAll("occurrence");
  const exact = requested && paths.length===1 && groupFocus("#groups/"+paths[0]) ? "#groups/"+paths[0] : null;
  const chatQuery = [...params.keys()].some(key =>
    key !== "review" && !(key==="occurrence" && exact) && !/^(?:utm_|_+vercel_)/i.test(key));
  const groupHash = hash === "#groups" || hash.startsWith("#groups/");
  const groups = !chatQuery && (!exact || !hash || hash===exact) && (!reviews.length || requested) && (groupHash || (!hash && requested));
  const showTabs = !hash && !["thread","reply","path","member","memberCard","claim"].some(key => params.has(key));
  return {groups, showTabs, restoreHash: groups && !hash, streamHash:hash || exact || "#groups"};
}
export function groupFocus(hash) {
  if (!hash.startsWith("#groups/")) return null;
  const channel = hash.startsWith("#groups/"+REALITY+"/");
  const [id,ms,extra] = hash.split("/").slice(channel ? 2 : 1);
  if (extra !== undefined || channelUpdateOccurrenceId("channel_updates:" + id) !== id || !/^\d{13}$/.test(ms)) return null;
  return {...(channel ? {channel:REALITY} : {}), sourceRef:"channel_updates:"+id, at:new Date(Number(ms)).toISOString()};
}

// Where a Now row opens inside the community, or null when the stream does not hold it (the row keeps its own link).
// A channel item that links to a publication keeps that link.
export function communityStreamHref(item) {
  const id = channelUpdateOccurrenceId(item?.sourceRef);
  const stamp = Date.parse(item?.arrivalAt);
  if (!id || item.sourceRef !== "channel_updates:" + id || !Number.isFinite(stamp)) return null;
  if (item.sourceKind === "channel_update" && item.channel === REALITY && !item.href) return "/community/chat#groups/" + REALITY + "/" + id + "/" + stamp;
  if (item.sourceKind === "group_message" && item.sourceGroup?.key
    && communityGroupAdmits(item.sourceGroup.key, item.creatorSlug, item.arrivalAt)) return "/community/chat#groups/" + id + "/" + stamp;
  return null;
}
