// The inner spaces of the one community (ZURIEL 29.12.2026, 337): one gate, and inside it: all, chat, discussions, groups and channels, discoveries.
// A space is a VIEW over the one stream, decided only by where a message comes from; nothing is copied and no thread store is created here. A thread belongs to the space
// of its root, so a reply written in the chat under a comment of a post stays inside the discussion it answers. The chat itself (/community/chat), its history and its publishing
// rules are untouched. What arrives by itself (groups, authorised channels, mail) has its own space and never mixes into the chat.
// Pure rules: no reader, no request, no store. The readers are the stream's own (communityRoyalTour6Live) and communityRecent2029.readPlaceRows.
import { PLACE_TYPES } from "./communityDiscussion2029.js";

export const SPACES = Object.freeze([
  Object.freeze({ id: "all", name: "הכול", hint: "כל מה שנאמר בקהילה, בסדר הזמן" }),
  Object.freeze({ id: "chat", name: "צ׳אט", hint: "הצ׳אט הראשי של הקהילה, עם כל ההיסטוריה שלו" }),
  Object.freeze({ id: "discussions", name: "דיונים מכל האתר", hint: "תגובות מכל האתר, עם קישור למקום שבו נכתבו" }),
  Object.freeze({ id: "groups", name: "קבוצות וערוצים", hint: "מה שמגיע אוטומטית מקבוצות, ערוצים ומיילים מורשים" }),
  Object.freeze({ id: "discoveries", name: "גילויים", hint: "גימטריות וממצאים שחברים הוסיפו" }),
]);
export const DEFAULT_SPACE = "all";
export const SPACE_PARAM = "space";
export const isSpace = id => typeof id === "string" && SPACES.some(space => space.id === id);

export function spaceOfMessage(msg) {
  if (!msg) return "chat";
  if (msg.source === "gematria") return "discoveries";
  if (msg.source === "chat") return PLACE_TYPES.includes(msg.chatRow?.targetType) ? "discussions" : "chat";
  return "groups";
}

export const spaceOfUnit = unit => spaceOfMessage(unit?.msgs?.[0]?.msg);

export function filterUnits(units, space) {
  return isSpace(space) && space !== "all" ? units.filter(unit => spaceOfUnit(unit) === space) : units;
}

export function countBySpace(units) {
  const counts = { all: units.length, chat: 0, discussions: 0, groups: 0, discoveries: 0 };
  for (const unit of units) counts[spaceOfUnit(unit)] += 1;
  return counts;
}

// The address of a space: one parameter, "all" leaves it out, and the open thread and the page size do not follow the reader into another space.
export function spaceHref(search, space) {
  const next = new URLSearchParams(search);
  next.delete(SPACE_PARAM); next.delete("thread"); next.delete("n");
  if (isSpace(space) && space !== DEFAULT_SPACE) next.set(SPACE_PARAM, space);
  const text = next.toString();
  return text ? "?" + text : "";
}

// Where a space is opened. The chat IS the community's main chat (one entry, no second "to the old chat" button); every other space is the stream's own view.
export const spaceLink = id => (id === "chat" ? "/community" : id === DEFAULT_SPACE ? "/community?view=stream" : `/community?view=stream&${SPACE_PARAM}=${id}`);
