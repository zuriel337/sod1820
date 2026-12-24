// Royal Community stream — the "new since you looked" marks of the two community areas (337, 24.12.2026). Pure over a storage handed in.
// Two areas, as in the community menu: the community chat (messages written in the chat) and the Remez community (everything else that flows into the stream:
// mail, group and channel messages, site activity). A mark counts only messages newer than the moment the reader last looked at that area.
// Only two timestamps are kept, in the device's own storage; nothing personal, nothing sent anywhere. The first visit marks nothing (there is no "before").
export const SEEN_KEY = "sod1820:t6:seen";
export const AREAS = Object.freeze(["chat", "remez"]);
export const MARK_CAP = 99;
const SKEW = 5 * 60 * 1000;   // a message stamped later than this from now is a clock oddity, never "new"

// The device's own storage for the two "last looked" times (nothing else); null where it is refused.
export const seenStore = () => { try { return typeof window !== "undefined" ? window.localStorage : null; } catch { return null; } };

export const areaOf = msg => (msg && msg.source === "chat" ? "chat" : "remez");
const stamp = (msg, now) => { const t = Date.parse(msg && msg.at); return Number.isFinite(t) && t <= now + SKEW ? t : null; };

// The newest message time of each area in what is loaded (null where the area has no message).
export function newestByArea(messages, now = Date.now()) {
  const out = { chat: null, remez: null };
  for (const m of messages || []) { const t = stamp(m, now); if (t == null) continue; const a = areaOf(m); if (out[a] == null || t > out[a]) out[a] = t; }
  return out;
}
export function readSeen(storage) {
  try {
    const v = JSON.parse(storage.getItem(SEEN_KEY));
    const ok = x => (Number.isFinite(x) && x > 0 ? x : null);
    return v && typeof v === "object" ? { chat: ok(v.chat), remez: ok(v.remez) } : null;
  } catch { return null; }
}
export function writeSeen(storage, seen) {
  try { if (!storage) return false; storage.setItem(SEEN_KEY, JSON.stringify({ chat: seen.chat ?? null, remez: seen.remez ?? null })); return true; } catch { return false; }
}
// What is new in each area. `seen` null/missing for an area = never looked: nothing is new there. `capped` = every loaded message of the area is new, so more may wait beyond the page.
export function unseenCounts(messages, seen, { hasMore = false, now = Date.now() } = {}) {
  const out = { chat: { n: 0, capped: false }, remez: { n: 0, capped: false } };
  const total = { chat: 0, remez: 0 };
  for (const m of messages || []) {
    const t = stamp(m, now); if (t == null) continue;
    const a = areaOf(m); total[a] += 1;
    if (seen && seen[a] != null && t > seen[a]) out[a].n += 1;
  }
  for (const a of AREAS) out[a].capped = Boolean(hasMore) && out[a].n > 0 && out[a].n === total[a];
  return out;
}
// What a mark says: "9", "99+", or "12+" when the loaded page is all new and more may wait.
export const markText = ({ n, capped }) => (n > MARK_CAP ? MARK_CAP + "+" : capped ? n + "+" : String(n));
// The seen times to keep after the reader looked at the given areas now: those areas move up to their newest loaded message; the others stay.
export function markSeen(seen, newest, areas) {
  const next = { chat: seen?.chat ?? null, remez: seen?.remez ?? null };
  for (const a of areas) if (newest[a] != null && (next[a] == null || newest[a] > next[a])) next[a] = newest[a];
  return next;
}
// The first visit: both areas start at their newest message, so nothing is new yet.
export const firstVisit = newest => ({ chat: newest.chat, remez: newest.remez });
