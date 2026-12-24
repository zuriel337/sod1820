// Royal Community tour v6 — one stream, two looks, real threads (337, 24.12.2026, ZURIEL: "שילוב של חלופת הצ׳אט והזרם המלכותי"). PREVIEW ONLY.
// Pure functions over rows that the EXISTING public readers already return (community_mail_arrivals_v1, community_feed_page_v2 / community_replies_page,
// and the "now" sources of the earlier tours). It defines no reader, store, like or reply mechanism, and it never writes.
// A thread is built ONLY from a proven link: a mail's server thread key / parent id (in_reply_to), a community message's parent_id.
// A WhatsApp group message has no stored reply link in the database (channel_updates has no parent column), so none is ever drawn for it.
// Every message passes its own admission first; a message that does not pass is absent from the thread, never replaced and never counted.
import { mailRowToHubRaw, hubItem, mailPublicPath, MAIL_BASIS_LABELS } from "./communityHub2029.js";
import { publicAuthorName } from "../publicIdentity.js";
import { messageRow } from "./communityRoyalTour5.js";

export const MODES6 = Object.freeze([
  Object.freeze({ id: "stream", label: "זרם מלכותי" }),
  Object.freeze({ id: "chat", label: "תצוגת צ׳אט" }),
]);
export const DEFAULT_MODE6 = "stream";
export const isMode6 = id => MODES6.some(m => m.id === id);
export const ROOMS6 = Object.freeze([["front", "הזרם"], ["square", "כיכר החוקרים"], ["depth", "העמקה"]]);
export const isRoom6 = id => ROOMS6.some(r => r[0] === id);
export const PAGE6 = 12;

const COMMUNITY_ORIGINS = Object.freeze(["openweb", "community_2029"]);
const clean = v => (v == null ? "" : String(v).trim());

// ── a mail as a chat message: the quoted history of a reply is the thread itself, not part of the message ──────────────────────────────────────
// Cut at the attribution line of a mail client («בתאריך … מאת …:», «On … wrote:») and drop quoted («>») lines. If nothing is left, the text stays as it was.
const ATTRIBUTION = /^\s*(?:בתאריך|ב־?\s*\d|On\s.+\d{4}|בתאריך\s).*(?:מאת|wrote:|כתב|כתבה).*:?\s*$/i;
export function stripQuotedReply(text) {
  const lines = String(text || "").replace(/\r/g, "").split("\n");
  const cut = lines.findIndex((l, i) => ATTRIBUTION.test(l) && lines.slice(i + 1).some(x => /^\s*>/.test(x)));
  const kept = (cut >= 0 ? lines.slice(0, cut) : lines).filter(l => !/^\s*>/.test(l));
  const out = kept.join("\n").replace(/\n{3,}/g, "\n\n").trim();
  return out || String(text || "").trim();
}

// ── admission, one message at a time ────────────────────────────────────────────────────────────────────────────────────────────────────────
// «Re: / Fwd: / השב:» is mail-client plumbing, not part of the conversation's name.
export const cleanSubject = t => clean(t).replace(/^(?:\s*(?:re|fw|fwd|השב|תשובה|הועבר)\s*:\s*)+/i, "").trim();
export function admitMail(row) {
  const raw = mailRowToHubRaw(row);
  const item = raw && hubItem(raw);
  if (!item || item.visibility !== "public" || mailPublicPath(item).length) return null;
  return Object.freeze({
    id: item.sourceRef, source: "mail", kind: "community", sourceRef: item.sourceRef, parentRef: item.parentRef, threadKey: item.threadKey,
    at: item.arrivalAt, subject: clean(raw.title) && raw.title !== raw.text ? cleanSubject(raw.title) : "", writer: item.credit, slug: raw.creatorSlug || null,
    voice: item.source || "מייל", basis: MAIL_BASIS_LABELS[item.proofBasis] || "מייל", forwardedBy: item.forwardedBy,
    body: stripQuotedReply(item.text),
  });
}
export function admitChat(row, normalize) {
  const r = normalize(row);
  if (!r || r.isDeleted || !clean(r.body) || !COMMUNITY_ORIGINS.includes(r.origin) || !Number.isFinite(Date.parse(r.createdAt))) return null;
  return Object.freeze({
    id: r.id, source: "chat", kind: "community", sourceRef: r.id, parentRef: r.parentId || null, threadKey: null, at: new Date(r.createdAt).toISOString(),
    subject: "", writer: publicAuthorName(r.authorName), slug: null, voice: "הקהילה באתר", basis: "", forwardedBy: null, body: r.body,
    chatRow: Object.freeze({ ...r, authorName: publicAuthorName(r.authorName) }),
  });
}

// ── the row the existing message component renders ─────────────────────────────────────────────────────────────────────────────────────────
export function rowOf(msg) {
  if (msg.entry) return messageRow(msg.entry);
  if (msg.chatRow) return msg.chatRow;
  return Object.freeze({
    id: msg.id, createdAt: msg.at, body: msg.body, authorName: msg.writer, authorKey: null, origin: "mail", reactions: {}, isDeleted: false,
    sourceLabel: msg.voice, media: null, shareHref: null, postLink: null,
  });
}
// A tour entry (group, channel, post, cipher …) is a singleton message with no link to another one.
export function fromEntry(e) {
  return Object.freeze({ id: e.id, source: e.source, kind: e.kind, sourceRef: e.id, parentRef: null, threadKey: null, at: e.at, subject: "", writer: e.credit || null,
    slug: e.slug || null, voice: e.source, basis: "", forwardedBy: null, body: "", entry: e, numbers: e.numbers || [] });
}

// ── threads: a link exists only where the source proves it ────────────────────────────────────────────────────────────────────────────────
// The thread of a mail is the server's opaque key (it also holds replies whose parent is outside the public set); without a key only a proven parent in the set links.
// The thread of a community message is its root through parent_id. A reply whose parent is not admitted starts a thread of its own and claims no reply.
export function buildUnits(input) {
  const messages = input.filter(Boolean);   // a message that was not admitted is simply absent
  const byRef = new Map(messages.map(m => [m.sourceRef, m]));
  const rootOf = m => {
    if (m.source === "mail" && m.threadKey) return "mail:" + m.threadKey;
    const seen = new Set();
    let cur = m;
    while (cur.parentRef && byRef.has(cur.parentRef) && !seen.has(cur.sourceRef) && byRef.get(cur.parentRef).source === cur.source) { seen.add(cur.sourceRef); cur = byRef.get(cur.parentRef); }
    return (m.source === "mail" ? "mail:" : m.source === "chat" ? "chat:" : "one:") + cur.sourceRef;
  };
  const groups = new Map();
  for (const m of messages) (groups.get(rootOf(m)) || groups.set(rootOf(m), []).get(rootOf(m))).push(m);
  const units = [...groups.entries()].map(([id, list]) => {
    const msgs = [...list].sort((a, b) => Date.parse(a.at) - Date.parse(b.at) || a.id.localeCompare(b.id));
    const refs = new Set(msgs.map(m => m.sourceRef));
    const named = msgs.map(m => ({ msg: m, replyTo: m.parentRef && refs.has(m.parentRef) && byRef.get(m.parentRef).source === m.source ? byRef.get(m.parentRef) : null }));
    const first = msgs[0], last = msgs[msgs.length - 1];
    const writers = [...new Map(msgs.filter(m => m.writer).map(m => [m.slug || m.writer, m.writer])).values()];
    return Object.freeze({ id, thread: msgs.length > 1, msgs: Object.freeze(named), first, last, lastAt: last.at, count: msgs.length, writers: Object.freeze(writers),
      subject: msgs.map(m => m.subject).find(Boolean) || "", site: msgs.every(m => m.kind === "site"), source: first.source });
  });
  return units.sort((a, b) => Date.parse(b.lastAt) - Date.parse(a.lastAt) || a.id.localeCompare(b.id));
}
export const unitById = (units, id) => units.find(u => u.id === id) || null;
// A one-line trace of the message a reply answers: the writer and the beginning of the text, from the message the source proved.
export function replyTrace(replyTo) {
  if (!replyTo) return null;
  const text = clean(replyTo.body || replyTo.subject).replace(/\s+/g, " ");
  return Object.freeze({ writer: replyTo.writer || "", excerpt: text.length > 84 ? text.slice(0, 83) + "…" : text });
}
// In the stream a thread shows its head and the latest turns; the rest opens in the full thread.
export function streamWindow6(unit, tail = 2) {
  if (!unit.thread) return { head: unit.msgs, gap: 0, tail: [] };
  const head = unit.msgs.slice(0, 1), rest = unit.msgs.slice(1);
  if (rest.length <= tail + 1) return { head, gap: 0, tail: rest };
  return { head, gap: rest.length - tail, tail: rest.slice(-tail) };
}
export function byDay6(units, dayKey) {
  const out = [];
  for (const u of units) {
    const key = dayKey(u.lastAt), last = out[out.length - 1];
    if (last && last.key === key) last.list.push(u); else out.push({ key, list: [u] });
  }
  return out;
}
// The writers rail. Those who write only through the community's other doors (mail, groups, channels: the people who bring us information) come first, by how much
// they wrote; the people who also write in the regular chat follow (ZURIEL, 24.12.2026). `chat` says which group a writer is in.
export const writersOf6 = units => {
  const m = new Map(), chatNames = new Set();
  for (const u of units) for (const x of u.msgs) {
    const w = x.msg; if (!w.writer) continue;
    const k = w.slug || w.writer; const r = m.get(k) || { key: k, name: w.writer, n: 0, chat: false, slug: null };
    if (w.slug && !r.slug) r.slug = w.slug;
    r.n += 1; if (w.source === "chat") { r.chat = true; chatNames.add(w.writer); } m.set(k, r);
  }
  for (const r of m.values()) if (chatNames.has(r.name)) r.chat = true;
  return [...m.values()].sort((a, b) => Number(a.chat) - Number(b.chat) || b.n - a.n || a.name.localeCompare(b.name, "he"));
};
