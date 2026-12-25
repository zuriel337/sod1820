// The smart bottom bar (the one Command Island) offers, by context, four actions around a place: comment · save · share · continue exploring.
// ZURIEL 24.12.2026 (337, one comment system for the whole palace). This module is PURE: it only decides WHICH canonical action the bar offers for WHICH place and in what order.
// It owns no button, no save, no share and no route:
//   comment    → focus the place's room composer (the one inline composer, like the chat; the room draws NO second "write a comment" button where the bar is present)
//   save       → the canonical personal-save indicator (usePersonalSave2029 / PersonalSaveButton2029; the in-page copy of it is hidden by its owner while the bar offers it)
//   share      → openBarShare (the one share window of the bar)
//   continue   → the next step the place itself knows (next station, the number, the books, the community); never a new mechanism
// One id per action, one slot per id: a context can never list the same action twice (test/community-comment-actions-337.test.mjs).
import { PLACE_TYPES } from "./communityDiscussion2029.js";

export const ACTION_IDS = Object.freeze(["comment", "save", "share", "continue"]);
export const CANONICAL_OWNER = Object.freeze({
  comment: "the place's unified comment room (communityDiscussion2029)",
  save: "usePersonalSave2029",
  share: "openBarShare (barShare2029)",
  continue: "the place's own next step",
});
const ICON = Object.freeze({ comment: "conversation", save: "save", share: "share", continue: "discovery" });
const LABEL = Object.freeze({ comment: "תגובה", save: "שמירה", share: "שיתוף", continue: "המשך" });

// The kinds of place that have a room: the five site places plus the cipher («צופן», the els work; its source-message meaning stays in communityDiscussion2029 `kinds`).
export const COMMENT_PLACES = Object.freeze([...PLACE_TYPES, "els"]);
export const PLACE_LABEL = Object.freeze({ post: "פוסט", journey: "מסע", station: "תחנה", els: "צופן", number: "מספר", book: "ספר", topic: "נושא", community: "קהילה" });

// What «המשך» means in each context, by the place's own words (never a new feature).
const CONTINUE_LABEL = Object.freeze({
  post: "עוד בנושא", journey: "לתחנה הראשונה", station: "לתחנה הבאה", els: "לחקור במספר", number: "לספרים", book: "לקהילה", topic: "עוד בנושא", community: "חזרה למסלול",
});

/** The kind of place a stored subject is: a journey id with `#station` is a station. */
export const placeKind = (type, id) => type === "journey" && String(id).includes("#") ? "station" : type;

/**
 * The four actions the bar offers for one place, in the bar's fixed order (two on each side of Raziel).
 * @param {{type:string,id:string}} place  a stored subject (placeSubject output)
 * @param {{saved?:boolean,canContinue?:boolean}} state
 * @returns {{id,label,shortLabel,icon,owner,kind}[]} ready for the bar's registration (callers add onSelect)
 */
export function commentContextActions(place, state = {}) {
  const kind = placeKind(place?.type, place?.id);
  if (!place || !(COMMENT_PLACES.includes(place.type) || kind === "community")) return [];
  const ids = state.canContinue === false ? ["comment", "save", "share"] : ACTION_IDS;
  return ids.map(id => ({
    id, kind,
    label: id === "continue" ? CONTINUE_LABEL[kind] || LABEL.continue : id === "save" && state.saved ? "נשמר" : LABEL[id],
    shortLabel: id === "continue" ? "המשך" : id === "save" && state.saved ? "נשמר" : LABEL[id],
    icon: ICON[id], owner: CANONICAL_OWNER[id],
  }));
}
