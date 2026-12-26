// Royal Community: view-models for the three design alternatives (river / square / network). A PROJECTION over the existing hub model
// (communityHub2029.js): no store, no identity, no like or reply mechanism, no write. Every function is pure and deterministic, so the
// three views can never disagree about what an item is, who wrote it, or whether the viewer may see it.
import { creditFor, hubItem, hubVisible, selectHub, threadMails, mailRowToHubRaw, HUB_KINDS } from "./communityHub2029.js";

export const ROYAL_ALTERNATIVES = Object.freeze([
  { id: "river", label: "נהר הגילויים", lead: "הקהילה כזרימה אחת של גילויים: הזמן הוא הנהר, והשרשורים נקשרים אליו." },
  { id: "square", label: "כיכר החוקרים", lead: "הקהילה כמרחב פתוח של אנשים: מי כאן, מי דיבר עכשיו, ומה אמר." },
  { id: "network", label: "הרשת המלכותית", lead: "הקהילה כקשרים: חוקרים, ערכים שנזכרו ושרשורים שמחברים ביניהם." },
]);
export const ROYAL_DEFAULT_ALTERNATIVE = "river";
export const isRoyalAlternative = id => ROYAL_ALTERNATIVES.some(a => a.id === id);

// The four community entries are kept exactly as in the existing menu (CommunityGroupStream2029 · CommunityEntry): same targets, same order.
export const COMMUNITY_ENTRIES = Object.freeze([
  Object.freeze({ id: "chat", label: "צ׳אט הקהילה", href: "/community/chat", icon: "conversation" }),
  Object.freeze({ id: "remez", label: "קהילת הרמז", href: "/community/chat?group=stream", icon: "layers" }),
  Object.freeze({ id: "ciphers", label: "צפני הקהילה", href: "/codes", icon: "cipher" }),
  Object.freeze({ id: "writers", label: "הכתבים", href: "/community/researchers", icon: "books" }),
]);

// What every item keeps, in every alternative. The preview renders these as inert markers; the real surface keeps its existing owners.
export const PRESERVED_CAPABILITIES = Object.freeze([
  "chat", "sources", "mail", "groups", "media", "threads", "likes", "replies", "credit", "permissions", "exact-return",
]);

// One hue family per kind, expressed as the existing royal roles (royal2029.css · data-r29-kind). No colour is defined here.
export const KIND_HUE = Object.freeze({
  group_message: "group", channel_update: "channel", mail_message: "series", recording: "hint", transcript: "hint",
  owner_material: "update", finding: "post", cipher: "channel", post: "post",
});

const DAY = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem", year: "numeric", month: "2-digit", day: "2-digit" });
export const dayKey = iso => (Number.isFinite(Date.parse(iso)) ? DAY.format(new Date(iso)) : "0000-00-00");
export const dayLabel = key => {
  const t = Date.parse(key + "T12:00:00Z");
  return Number.isFinite(t) ? new Intl.DateTimeFormat("he-IL", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" }).format(new Date(t)) : "";
};
export const timeLabel = iso => (Number.isFinite(Date.parse(iso))
  ? new Intl.DateTimeFormat("he-IL", { timeZone: "Asia/Jerusalem", hourCycle: "h23", hour: "2-digit", minute: "2-digit" }).format(new Date(iso)) : "");

// A value the writer wrote next to "=" is EXTRACTED text, never calculated here and never verified here (Input/Extraction, not Fact).
const MENTION = /=\s*(\d{1,6})(?!\d)/g;
export function mentionedValues(text) {
  const out = [];
  for (const m of String(text || "").matchAll(MENTION)) if (!out.includes(m[1])) out.push(m[1]);
  return out.slice(0, 6);
}

// --- Snapshot → items: the real public rows go through the SAME admission as the live reader (mailRowToHubRaw → hubItem). ---
export function itemsFromSnapshot(snapshot) {
  const real = (snapshot?.mailRows || []).map(mailRowToHubRaw).filter(Boolean).map(hubItem).filter(Boolean);
  const examples = (snapshot?.exampleItems || []).map(hubItem).filter(Boolean).map(i => Object.freeze({ ...i, example: true }));
  return [...real, ...examples];
}

// --- A · River: days, and inside each day the threads and loose items in arrival order. -----------------------------------------
export function riverView(items) {
  const sorted = [...items].sort((a, b) => (Date.parse(b.arrivalAt) || 0) - (Date.parse(a.arrivalAt) || 0) || a.id.localeCompare(b.id));
  const threads = threadMails(sorted);
  const threadOf = new Map();
  for (const t of threads) for (const m of t.mails) threadOf.set(m.id, t);
  const days = new Map();
  const seen = new Set();
  for (const item of sorted) {
    if (seen.has(item.id)) continue;
    const t = threadOf.get(item.id);
    const group = t && t.mails.length > 1 ? t.mails : [item];
    group.forEach(g => seen.add(g.id));
    const lead = group[group.length - 1];
    const key = dayKey(lead.arrivalAt);
    (days.get(key) || days.set(key, []).get(key)).push({ kind: group.length > 1 ? "thread" : "item", items: group, hue: KIND_HUE[group[0].kind] || "channel", at: lead.arrivalAt });
  }
  return [...days.entries()].sort((a, b) => b[0].localeCompare(a[0]))
    .map(([key, entries]) => ({ key, label: dayLabel(key), entries: entries.sort((x, y) => (Date.parse(y.at) || 0) - (Date.parse(x.at) || 0)) }));
}

// --- B · Square: the people. One seat per credited writer; the latest voice first. --------------------------------------------------
export function squareView(items) {
  const seats = new Map();
  for (const item of items) {
    const name = item.credit || "ללא קרדיט";
    const seat = seats.get(name) || seats.set(name, { name, items: [], kinds: new Set(), example: true }).get(name);
    seat.items.push(item);
    seat.kinds.add(item.kind);
    if (!item.example) seat.example = false;
  }
  return [...seats.values()].map(s => ({
    name: s.name, example: s.example, count: s.items.length, kinds: [...s.kinds],
    items: s.items.sort((a, b) => (Date.parse(b.arrivalAt) || 0) - (Date.parse(a.arrivalAt) || 0) || a.id.localeCompare(b.id)),
    latestAt: s.items.reduce((m, i) => Math.max(m, Date.parse(i.arrivalAt) || 0), 0),
    initial: [...s.name.replace(/[^\p{L}]/gu, "")][0] || "·",
  })).sort((a, b) => b.latestAt - a.latestAt || a.name.localeCompare(b.name));
}

// --- C · Network: writers on the outer ring, mentioned values on the inner ring, lines for "wrote" and "mentions". ----------------
// Deterministic polar layout (no randomness, no physics), so a screenshot, a test and a reload all show the same picture.
export function networkView(items, { size = 100 } = {}) {
  const writers = squareView(items).filter(s => !s.example || s.items.length);
  const valueMap = new Map();
  for (const item of items) for (const v of mentionedValues(item.text)) {
    const e = valueMap.get(v) || valueMap.set(v, { value: v, items: [], writers: new Set() }).get(v);
    e.items.push(item.id); e.writers.add(item.credit);
  }
  const values = [...valueMap.values()].sort((a, b) => b.items.length - a.items.length || Number(a.value) - Number(b.value));
  const c = size / 2;
  const ring = (n, r, offset) => i => { const a = offset + (2 * Math.PI * i) / Math.max(n, 1); return { x: +(c + r * Math.cos(a)).toFixed(2), y: +(c + r * Math.sin(a)).toFixed(2) }; };
  const turn = -Math.PI / 2 + Math.PI / Math.max(values.length, 1), crowded = values.length > 10;
  const outer = ring(writers.length, c * 0.82, -Math.PI / 2);
  // Many numbers alternate between two rings, so no two of them cover each other on a phone.
  const inner = i => ring(values.length, c * (crowded ? (i % 2 ? 0.34 : 0.58) : 0.4), turn)(i);
  const nodes = [
    ...writers.map((w, i) => ({ id: "w:" + w.name, type: "writer", label: w.name, weight: w.count, example: w.example, ...outer(i) })),
    ...values.map((v, i) => ({ id: "v:" + v.value, type: "value", label: v.value, weight: v.items.length, ...inner(i) })),
  ];
  const edges = [];
  for (const v of values) for (const w of v.writers) edges.push({ from: "w:" + w, to: "v:" + v.value, type: "mentions" });
  // thread lines: writers who answered each other (proven parent references only, never subject or similarity)
  const byRef = new Map(items.map(i => [i.sourceRef, i]));
  const seen = new Set();
  for (const i of items) {
    const parent = i.parentRef && byRef.get(i.parentRef);
    if (!parent || parent.credit === i.credit) continue;
    const key = [parent.credit, i.credit].sort().join("→");
    if (seen.has(key)) continue;
    seen.add(key); edges.push({ from: "w:" + i.credit, to: "w:" + parent.credit, type: "reply" });
  }
  const connected = id => {
    const ids = new Set([id]);
    for (const e of edges) { if (e.from === id) ids.add(e.to); if (e.to === id) ids.add(e.from); }
    return ids;
  };
  const itemsFor = id => {
    if (id.startsWith("w:")) return items.filter(i => "w:" + i.credit === id);
    const v = valueMap.get(id.slice(2));
    return v ? items.filter(i => v.items.includes(i.id)) : [];
  };
  return { nodes, edges, connected, itemsFor, size };
}

// Filter + visibility, shared by all three views (the hub's own selector): a viewer only ever sees less, never more.
export function royalSelect(items, { filter = "all", query = "", viewer = { member: true } } = {}) {
  return selectHub(items, { filter, query, viewer });
}
export { hubVisible, creditFor, HUB_KINDS };
