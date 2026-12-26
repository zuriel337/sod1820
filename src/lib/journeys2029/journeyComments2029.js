// Royal Journeys · comments on a public journey, in the community's one comment system (337).
// No new table and no new writer: a comment is the community message that already exists (research_contributions through
// add_contribution, origin community_2029, so the community feed shows it), with target_type "journey" and target_id the
// journey's public slug, or "<slug>#<station_key>" for a comment on one station. The room and the composer are the
// community's own (the Post's room, extended to a target by its owner); this module only names the target and decides how
// a comment is placed against the journey as it reads now. Nothing here deletes or rewrites a record.
import { isStationKey } from "./journeyModel2029.js";
import { journeyStationHref } from "./journeyLinks2029.js";

export const JOURNEY_COMMENT_TARGET = "journey";
const SLUG_MAX = 160;
const okSlug = (slug) => typeof slug === "string" && slug.length > 0 && slug.length <= SLUG_MAX && !/[#\s\\/%\u0000-\u001f]/.test(slug);

// The target a new comment is written with.
export function journeyCommentTarget(slug, stationKey = null) {
  if (!okSlug(slug)) return null;
  if (stationKey == null) return { targetType: JOURNEY_COMMENT_TARGET, targetId: slug };
  return isStationKey(stationKey) ? { targetType: JOURNEY_COMMENT_TARGET, targetId: `${slug}#${stationKey}` } : null;
}

export function parseJourneyCommentTarget(targetId) {
  const raw = typeof targetId === "string" ? targetId : "";
  const cut = raw.indexOf("#");
  const slug = cut < 0 ? raw : raw.slice(0, cut), key = cut < 0 ? null : raw.slice(cut + 1);
  if (!okSlug(slug) || (key !== null && !isStationKey(key))) return null;
  return { slug, stationKey: key };
}

// Whether the journey's discussion is shown at all. A journey that is hidden, withdrawn or never existed answers 404,
// and its discussion leaves the public view with it; the records stay as they are (the community's own hide marks and
// moderation are untouched).
export const journeyDiscussionVisible = (journey) => Boolean(journey?.ok && okSlug(journey.slug));

// One comment against the journey as the public reads it now:
//   about "journey"  · on the journey itself;
//   about "station"  · on a station the public reading still holds: its label and its exact address;
//   about "gone"     · on a station that was removed or whose source became private: the discussion stays, with no label,
//                      no link and nothing of the station's content (it may now be private).
export function placeJourneyComment(comment, { slug, stations = [] } = {}) {
  const target = parseJourneyCommentTarget(comment?.targetId);
  if (!target || target.slug !== slug) return null;
  if (!target.stationKey) return { ...comment, about: "journey" };
  const station = stations.find((s) => s?.station_key === target.stationKey);
  if (!station) return { ...comment, about: "gone", stationKey: undefined };
  return { ...comment, about: "station", stationKey: station.station_key, stationLabel: station.label_key,
    stationHref: journeyStationHref(slug, station.station_key) };
}
export const placeJourneyComments = (rows, journey) => (rows || []).map((row) => placeJourneyComment(row, journey)).filter(Boolean);

// For the community feed: where a journey comment points. Only to a public journey, and to its station only while the
// public reading holds it; otherwise null (the message stays in the feed's own rules, with no broken link).
export function journeyCommentHref(targetId, journey) {
  const target = parseJourneyCommentTarget(targetId);
  if (!target || !journeyDiscussionVisible(journey) || journey.slug !== target.slug) return null;
  if (!target.stationKey) return journeyStationHref(target.slug);
  return (journey.stations || []).some((s) => s?.station_key === target.stationKey) ? journeyStationHref(target.slug, target.stationKey) : journeyStationHref(target.slug);
}
