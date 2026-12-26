// Royal Journeys · one way to open a station of a public journey from anywhere on the site, and to return exactly (337).
// The number page, the Heichal, the books, the World, the community, a topic, a post and a cipher all link the same way.
// The address is the journey's public one with the station's existing anchor (the reading gives every chamber
// id="station-<key>"). Where the reader came from travels in the router state through the site's existing continuity
// (worldReturnLinkState, historyEntryMemory2029), never in the address or in telemetry: a shared link carries no
// one's path. Back to an entry that is directly behind restores the reader's place there (useReturnPlace); otherwise
// the return is a plain link to the same address. Private areas are never a return target.
import { worldReturnLinkState } from "../historyEntryMemory2029.js";
import { isStationKey, journeyHref } from "./journeyModel2029.js";

export const STATION_ANCHOR = "station-";
const RETURN_MAX = 600, LABEL_MAX = 80;

// The public address of one station. Without a valid key, the journey itself.
export function journeyStationHref(slug, stationKey = null) {
  if (typeof slug !== "string" || !slug.trim()) return null;
  const base = journeyHref(slug.trim());
  return isStationKey(stationKey) ? `${base}#${STATION_ANCHOR}${encodeURIComponent(stationKey)}` : base;
}

// The station named by an address's hash ("#station-<key>"), or null.
export function stationFromHash(hash) {
  const raw = String(hash || "").replace(/^#/, "");
  if (!raw.startsWith(STATION_ANCHOR)) return null;
  let key = raw.slice(STATION_ANCHOR.length);
  try { key = decodeURIComponent(key); } catch { return null; }
  return isStationKey(key) ? key : null;
}

// The surfaces a reader may come from, and the words for going back. Anything else (my area, the studio, admin, an
// outside address) is not a return target and gets no return row.
const ORIGINS = [
  { kind: "number", label: "לדף המספר", test: /^\/(?:2029\/)?number\/\d{1,7}(?:[?#].*)?$/ },
  { kind: "heichal", label: "להיכל", test: /^\/heichal(?:[/?#].*)?$/ },
  { kind: "book", label: "לספר", test: /^\/books?(?:\/[^/?#]+)*(?:[?#].*)?$/ },
  { kind: "world", label: "לעולם", test: /^\/world(?:[?#].*)?$/ },
  { kind: "community", label: "לקהילה", test: /^\/community(?:\/(?!researcher\/me(?:[/?#]|$))[^?#]*)?(?:[?#].*)?$/ },
  { kind: "topic", label: "לנושא", test: /^\/topic\/[^/?#]+(?:[?#].*)?$/ },
  { kind: "post", label: "לפוסט", test: /^\/post\/[^/?#]+(?:[?#].*)?$/ },
  { kind: "cipher", label: "לצופן", test: /^\/codes\/[^/?#]+(?:[?#].*)?$/ },
];
export function journeyReturnOrigin(href) {
  const h = typeof href === "string" ? href : "";
  if (!h || h.length > RETURN_MAX || h.startsWith("//") || /[\\\s\u0000-\u001f]|\.\.|%2f|%5c/i.test(h)) return null;
  return ORIGINS.find((o) => o.test.test(h)) || null;
}

const cleanLabel = (value) => (typeof value === "string" ? value.replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g, "").replace(/\s+/g, " ").trim().slice(0, LABEL_MAX) : "");

// What a surface passes when it opens a station: { to, state } for <Link to={to} state={state}> or navigate(to, { state }).
// `from` is the surface's own current address (pathname + search + hash, as the reader sees it); `label` an optional
// short name of the place ("1237", the book's title). An origin that is not a public surface is dropped, not stored.
export function journeyStationLink(slug, stationKey, { from = null, label = "" } = {}) {
  const to = journeyStationHref(slug, stationKey);
  if (!to) return null;
  const origin = journeyReturnOrigin(from);
  if (!origin) return { to, state: null };
  return { to, state: { ...worldReturnLinkState(from), journeyReturnLabel: cleanLabel(label) || null } };
}

// On the journey page: the return row, from the router state only. `historyIdx` is history.state.idx now.
export function journeyReturnFromState(state, historyIdx = globalThis.window?.history?.state?.idx) {
  const href = state?.returnTo;
  const origin = journeyReturnOrigin(href);
  if (!origin) return null;
  const label = cleanLabel(state?.journeyReturnLabel);
  const index = state?.worldReturnIndex;
  return { href, kind: origin.kind, text: label ? `חזרה ${origin.label} · ${label}` : `חזרה ${origin.label}`,
    canPop: Number.isInteger(index) && historyIdx === index + 1 };
}
