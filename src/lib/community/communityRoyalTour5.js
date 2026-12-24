// Royal Community tour v5 — the community shows what comes in, as messages (337, 24.12.2026, ZURIEL: "הקהילה מציגה את החומר כפי שהוא נכנס, ללא דרישת אימות מחקרי").
// PREVIEW ONLY. Pure functions: a tour entry becomes the row shape the EXISTING chat message component (LiveThread / LiveMessage in CommunityLive2029.jsx) already renders.
// No new message system, no store, no write. A message in the community is not a finding in the tree: nothing here carries a research state, a seal of calculation, an approval or a place in the tree.
// Gematria and hints are shown as the researcher gave them. The mechanism that approves material and moves it to the tree stays separate (the gateway, the world, package 20A).
import { publicAuthorName } from "../publicIdentity.js";
import { sourceOf } from "./communityRoyalSources2029.js";
import { dayKey } from "./communityRoyal2029.js";

export const ALTS5 = Object.freeze([
  Object.freeze({ id: "chat", label: "סגנון הצ׳אט הקיים", ask: "אותן הודעות כמו בצ׳אט הקהילה, בלי שינוי בסגנון." }),
  Object.freeze({ id: "stream", label: "זרם קהילתי מלכותי", ask: "אותם רכיבי הודעות, בשפה המלכותית: ציר ימים, תמונות שלמות, מסנן חוקרים." }),
]);
export const isAlt5 = id => ALTS5.some(a => a.id === id);
export const DEFAULT_ALT5 = "chat";
export const PAGE5 = 10;

// The text as it arrived. A group message carries its first line as the title; a post or a mail has its own title that is not part of the text.
export function chatText(e) {
  const text = String(e.text || "").trim(), title = String(e.rawTitle || "").trim();
  if (!title) return text;
  if (!text) return title;
  return text.startsWith(title) ? text : title + "\n\n" + text;
}
// The picture or the video the message itself carries. A video keeps its picture as the poster; nothing is replaced by a letter or an icon.
export function mediaOf(e) {
  if (e.video) return Object.freeze({ kind: "video", url: e.video, thumbUrl: e.image || null });
  if (e.image) return Object.freeze({ kind: "image", url: e.image, thumbUrl: null });
  return null;
}
export function messageRow(e) {
  const voice = sourceOf(e.source).label;
  const media = mediaOf(e);
  return Object.freeze({
    id: e.id, createdAt: e.at, body: chatText(e),
    authorName: publicAuthorName(e.credit || voice),   // an owner's private name is never shown: the shared public identity decides
    authorKey: null, origin: e.kind === "site" ? "site" : "group", reactions: {}, isDeleted: false,
    sourceLabel: voice, media, shareHref: shareHrefOf(e),
    postLink: e.kind === "site" && e.source === "post" && e.link && e.link.startsWith("/") ? Object.freeze({ href: e.link, title: e.rawTitle || voice }) : null,
  });
}
// A public address on this site, or nothing: a group message has no page of its own yet, so it offers no share.
export function shareHrefOf(e) {
  const link = String(e.link || "");
  if (/^\/(?!\/)/.test(link)) return link;
  const m = /^https:\/\/(?:www\.)?sod1820\.co\.il(\/[^\s]*)?$/.exec(link);
  return m ? (m[1] || "/") : null;
}
export const sortNewest = entries => [...entries].sort((a, b) => Date.parse(b.at) - Date.parse(a.at) || a.id.localeCompare(b.id));

// Day separators, as a chat shows them. The label is computed by the caller (it needs the clock); here only the grouping.
export function byDay5(entries) {
  const out = [];
  for (const e of entries) {
    const key = dayKey(e.at), last = out[out.length - 1];
    if (last && last.key === key) last.list.push(e); else out.push({ key, list: [e] });
  }
  return out;
}
// A voice heading appears only when the voice changes from the message before it, like a group name in a chat.
export function voiceChanges(list) {
  return list.map((e, i) => i === 0 || list[i - 1].source !== e.source);
}
// The researcher filter lists only people who wrote in the shown messages; the count is of THESE messages, never a research measure.
export function writersOf(entries) {
  const m = new Map();
  for (const e of entries) if (e.slug) { const r = m.get(e.slug) || { slug: e.slug, name: e.credit, n: 0 }; r.n += 1; m.set(e.slug, r); }
  return [...m.values()].sort((a, b) => b.n - a.n || a.name.localeCompare(b.name, "he"));
}
