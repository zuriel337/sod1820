import { channelUpdateOccurrenceId, worldChannelOccurrenceHref } from "./worldContributorSourceLocator.js";
import { worldExactSourceHref } from "./worldExactSource2029.js";
import { worldFindingPublicShare } from "./worldFindingShare.js";
import { researchPathHref } from "./researchPathRuntime.js";

// Only project the public reader's result. Never put an admin row, source body,
// permission, or return URL into the personal library or a journey.
export function findingTarget(finding) {
  if (!worldFindingPublicShare(finding)) return null;
  const calc = finding.recordedCalculation;
  return { type: "research_object", id: finding.sourceId, label: finding.statement || "ממצא מחקר",
    href: finding.canonicalFindingHref, findingId: finding.sourceId, sourceRef: finding.sourceRef,
    expression: calc?.expression, method: calc?.method, methodVersion: calc?.methodVersion,
    resultValue: calc?.value, verification: finding.verification };
}

export function messageTarget(sourceRef, { at = null, readingKind, state, source } = {}) {
  const id = channelUpdateOccurrenceId(sourceRef);
  if (!id || sourceRef !== "channel_updates:" + id) return null;
  let href;
  if (readingKind === "group" && typeof at === "string" && Number.isFinite(Date.parse(at))) {
    href = worldChannelOccurrenceHref(sourceRef, { at });
  } else if (readingKind === "published" || (!readingKind && state === "ready")) {
    href = worldExactSourceHref(sourceRef);
  }
  if (!href) return null;
  const time = Date.parse(at || source?.createdAt);
  const date = Number.isFinite(time) ? new Date(time).toLocaleDateString("he-IL", { timeZone: "Asia/Jerusalem" }) : "";
  return { type: "source_message", id: sourceRef, sourceRef, href,
    label: date ? "הודעת מקור · " + date : "הודעת מקור" };
}

// A study may contain a private, expired or unpublished source. A permalink
// is issued only after independent re-reading by the anonymous reader.
export async function admittedOccurrence(ref, source, read, now = Date.now()) {
  if (!source?.id || ref?.split("#")[0] !== "channel_updates:" + source.id ||
      !channelUpdateOccurrenceId(ref) || !["intake", "live"].includes(source.status) ||
      (source.expires_at && !(Date.parse(source.expires_at) > now))) return null;
  const group = source.status === "intake";
  const at = group ? source.created_at : null;
  if (group && (!source.contributor_id || !Number.isFinite(Date.parse(at)))) return null;
  const base = "channel_updates:" + source.id;
  const item = await read(base, { at });
  if (item?.sourceRef !== base || item.readingKind !== (group ? "group" : "published")) return null;
  if (group && (!item.creatorSlug || item.sourceGroup?.key !== source.channel ||
    Date.parse(item.at) !== Date.parse(at))) return null;
  return worldChannelOccurrenceHref(base, { at });
}

export function worldStation(target) {
  const { id, type, label, expression, method, resultValue, sourceRef, findingId } = target || {};
  const href = researchPathHref(target?.href);
  if (!id || !href || !/^\/world(?:[?#]|$)/.test(href)) return null;
  const url = new URL(href, "https://sod1820.co.il");
  if (["admin", "study", "returnTo"].some(key => url.searchParams.has(key))) return null;
  const exact = type === "research_object" || type === "source_message";
  if (!exact && !["number", "phrase"].includes(type)) return null;
  const selection = { entityType: type, entityId: id, expression, method, methodVersion: target.methodVersion, resultValue,
    sourceRef, findingId, locator: url.hash || null };
  return { href, surface: "world", kind: "general_research", reason: "selected_" + type,
    // Text selections retain their address. Identified public records can be
    // opened through multiple routes and still name the same station.
    ...(exact ? { stationKey: type + ":" + id } : {}),
    ...(target.verification ? { representation: { verification: target.verification } } : {}),
    context: { subject: { id, type, label, href }, selection, lens: "world", returnTo: null } };
}
