// Royal Community stream — gematria that a member of the community added to the library, as lines of the Remez community (337, 24.12.2026).
// It is the SAME reading as the Home row "גימטריות חדשות": the existing discovery reader (`readDiscoveryFeed`, one shared, cached request with the Home and /stats) and the same
// reading of its groups (`discoveryGroups`). Every gematria is a line of its own, newest first by the record's own date, with the method the reader states (never assumed).
// Nothing is read from the table here and nothing is published or decided: only what the reader already shows the public, and only where it names a person of the
// community (the reader sends a credit only for a public writer; the owner is the system byline and is never shown by name).
import { discoveryGroups, readDiscoveryFeed } from "../research/discoveryCenter2029.js";
import { SYSTEM_BYLINE } from "../publicIdentity.js";

export const GEMATRIA_SHOWN = 12;
const time = value => { const at = Date.parse(value); return Number.isFinite(at) ? at : 0; };

// One discovery of the reader → one message of the stream, or null where it is not a person's.
export function gematriaMessage(item) {
  if (!item || !item.id || !item.phrase || !Number.isSafeInteger(item.value) || item.value <= 0 || !time(item.createdAt)) return null;
  if (!item.creditName || item.creditName === SYSTEM_BYLINE) return null;
  return Object.freeze({
    id: "gematria:" + item.id, source: "gematria", kind: "community", sourceRef: "gematria_words:" + item.id, parentRef: null, threadKey: null, at: new Date(item.createdAt).toISOString(),
    subject: "", writer: item.creditName, slug: item.creditSlug || null, voice: "גימטריה", basis: "", forwardedBy: null, body: item.phrase, numbers: [item.value],
    gem: Object.freeze({ value: item.value, phrase: item.phrase, method: item.method || "רגיל", methodLabel: item.methodLabel || item.method || "רגיל" }),
  });
}

// The messages of the stream from the feed the reader returned (null/empty feed: none).
export function gematriaMessages(feed) {
  const members = (discoveryGroups(feed?.latest_groups) || []).flatMap(group => group.members);
  // One line per record, and one per identity: the same phrase, method and value is one discovery (the newest record stands), as the Home reads it.
  const sorted = members.map(gematriaMessage).filter(Boolean).sort((a, b) => time(b.at) - time(a.at) || a.id.localeCompare(b.id));
  const ids = new Set(), identities = new Set();
  return sorted.filter(m => {
    const identity = JSON.stringify([m.gem.phrase.trim(), m.gem.method, m.gem.value]);
    if (ids.has(m.id) || identities.has(identity)) return false;
    ids.add(m.id); identities.add(identity); return true;
  }).slice(0, GEMATRIA_SHOWN);
}

// The one read: the shared discovery reader. A failure is the caller's to swallow; gematria is an addition to the stream, never a reason for it to fail.
export async function readGematria() {
  const feed = await readDiscoveryFeed();
  if (!feed) throw new Error("gematria unavailable");
  return feed;
}
