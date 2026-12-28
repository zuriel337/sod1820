// The hierarchy of the two communities (ZURIEL 26.12.2026, 337). One thread infrastructure, two doors. Pure rules, no store, no reader, no request.
//
//   צ׳אט הקהילה (classic)  The long-standing chat: its history, its rules and its publishing mechanism stay exactly as they are (/community/chat).
//   קהילת הרמז (remez)     Looks and works like the chat, over the SAME research_contributions threads, replies, likes and shares. It gathers what the groups and the
//                          authorised channels bring and every discussion held across the site: a comment on a cipher, a book, a number, a post or a public journey
//                          appears in it, in the same thread and under the same identity. Nothing is copied into a second record.
//
// The two are NOT merged here and nothing competes with the thread machinery of communityDiscussion2029.js: this file only decides WHICH DOOR a given thread is opened
// through, and what that door is called. The public search wall and the reality pulse belong to the statistics session; they are not a community.
//
// Until the owner opens קהילת הרמז (REMEZ_OPEN stays false), every thread opens in the classic chat, at the exact thread, and the link says so: no label may promise a door that
// does not lead there. Opening it is one reviewed commit, together with the exact approval of the owner (CLAUDE.md §0.4).
import { PLACE_TYPES } from "./communityDiscussion2029.js";

export const REMEZ_OPEN = false;
export const COMMUNITIES = Object.freeze({
  classic: Object.freeze({ id: "classic", name: "צ׳אט הקהילה", path: "/community/chat" }),
  remez: Object.freeze({ id: "remez", name: "קהילת הרמז", path: "/community?view=stream" }),
});

// What belongs to קהילת הרמז: every place of the site, and the subjects of the discussion layer (a source message of a channel, a research object, a cipher, a mail),
// and every source the stream gathers (groups, authorised channels, mail, world findings). The ONE table of places is PLACE_TYPES of communityDiscussion2029.js.
const SUBJECT_TYPES = Object.freeze(["channel_update", "research_object", "els", "inbound_email"]);
const SOURCE_KINDS = Object.freeze(["group_message", "channel_update", "mail_message", "world_finding"]);

// subject: a research_contributions row ({target_type}), a place or discussion subject ({type}), or a stream item ({sourceKind}).
export function communityOf(subject) {
  const type = subject?.target_type ?? subject?.type ?? null;
  if (typeof type === "string" && (PLACE_TYPES.includes(type) || SUBJECT_TYPES.includes(type))) return "remez";
  if (typeof subject?.sourceKind === "string" && SOURCE_KINDS.includes(subject.sourceKind)) return "remez";
  return "classic";
}

// The door a thread opens through right now. open=false is the shipped state.
export const doorOf = (subject, { open = REMEZ_OPEN } = {}) => COMMUNITIES[communityOf(subject) === "remez" && open ? "remez" : "classic"];
export const communityEntry = ({ open = REMEZ_OPEN } = {}) => COMMUNITIES[open ? "remez" : "classic"];

// The exact thread: the thread parameter is the message UUID, in either door (the royal stream reads the same parameter as the chat).
export function discussionHref(id, subject, options) {
  const door = doorOf(subject, options);
  return door.path + (door.path.includes("?") ? "&" : "?") + "thread=" + encodeURIComponent(id);
}
