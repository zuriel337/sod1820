// Royal Community — acceptance tour, version 2 (ZURIEL 24.12.2026, COMMUNITY_GATEWAY_337_20261224). View-model only, PREVIEW ONLY.
// It holds the SAME public material the "now" window shows (communityRoyalTourSnapshot2029.json: channels, group, reality stream, posts, ciphers),
// plus the mail / gematria / community rows of the first tour, as ONE entry shape. It is a dated photograph, never live, and it says so.
// It defines no reader, no store, no counter, no queue and no measurement. The production readers stay the owners (systemFeedPublicSources2029.js,
// worldGroupSource.js, discovery_center_feed_v1, community_mail_arrivals_v1); the metrics contract stays package 20A's (researchMetrics2029.js).
// Visitor and manager are two views of the same entries: the visitor sees the finding; only the manager sees stages, readers and queues.
import now from "./communityRoyalTourSnapshot2029.json" with { type: "json" };
import v1 from "./communityTourSnapshot2029.json" with { type: "json" };
import gatewaySnapshot from "./communityGatewaySnapshot2029.json" with { type: "json" };
import { tourItems, protectedQueue } from "./communityTour2029.js";
import { gatewayItem, numberHref, GATEWAY_STAGES, researchState } from "./communityGateway2029.js";
import { dayKey } from "./communityRoyal2029.js";

export const tourPhoto = Object.freeze({ frozenOn: now.provenance.frozenOn, readAt: now.provenance.readAt, counts: now.provenance.counts, limits: now.provenance.limits, mode: now.provenance.mode });

// ── sources: what the visitor reads as the voice, and the hue it is lit in ─────────────────────────────────────────────────────────────────
// hue is one of four royal roles: gold · azure · teal · violet. Gold is a line and a numeral, never a fill.
export const SOURCES = Object.freeze({
  "torat-haremez": Object.freeze({ label: "תורת הרמז", hue: "teal", form: "קבוצה" }),
  "gilui-yomi": Object.freeze({ label: "הגילוי היומי", hue: "gold", form: "קבוצה" }),
  "or-geula": Object.freeze({ label: "אור הגאולה", hue: "gold", form: "ערוץ" }),
  "reality-code": Object.freeze({ label: "קוד המציאות", hue: "violet", form: "ערוץ" }),
  "site-news": Object.freeze({ label: "עדכוני האתר", hue: "azure", form: "ערוץ" }),
  "sod-hachashmal": Object.freeze({ label: "סוד החשמל", hue: "violet", form: "ערוץ" }),
  "reality-stream": Object.freeze({ label: "זרם המציאות", hue: "teal", form: "זרם" }),
  post: Object.freeze({ label: "פוסט", hue: "azure", form: "מאמר" }),
  cipher: Object.freeze({ label: "צופן", hue: "violet", form: "צופן" }),
  convergence: Object.freeze({ label: "התכנסות", hue: "azure", form: "טופיק" }),
  mail: Object.freeze({ label: "מכתב", hue: "violet", form: "מייל" }),
  gematria: Object.freeze({ label: "גימטריה", hue: "gold", form: "מרכז הגילויים" }),
  community: Object.freeze({ label: "הקהילה", hue: "teal", form: "שיחה" }),
});
export const sourceOf = id => SOURCES[id] || SOURCES.community;

// Three kinds of entry, never mixed in a count (owner clarification and counting rules, 24.12.2026, draft until the law is extended):
//   "site"         the site's own publications: the owner's posts and the site's channels and streams. They are NOT community contributions.
//   "contribution" what researchers, the community, groups and mail bring, counted by the identity of the source.
//   "tree"         a convergence: a place in the one tree, which is neither a contribution nor a finding by itself.
// The "now" window may unite all three, telling them apart. The community's own stream shows contributions and tree places only.
// The separation itself lives in the shared, neutral siteVsCommunity2029.js (community, now, ticker, world, statistics); the tour only re-exports it.
export { KINDS, kindOf, communityEntries } from "./siteVsCommunity2029.js";
import { kindOf } from "./siteVsCommunity2029.js";

// ── text helpers ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const PICT = /[\p{Extended_Pictographic}\uFE0F\u200D\u20E3]/gu;
const strip = s => String(s || "").replace(PICT, "").replace(/[*_~#>]+/g, "").replace(/\s+/g, " ").trim();
const isUrl = s => /^(https?:\/\/|www\.)\S+$/i.test(s.trim());
function cut(s, n) { if (s.length <= n) return s; const t = s.slice(0, n); return t.slice(0, Math.max(t.lastIndexOf(" "), n * 0.6)).replace(/[\s,.;:־-]+$/, "") + "…"; }
// A channel row has no title: its first real line is the title, and the rest is the body. A leading blessing or a writer's own name is not a title.
const NAMES = Object.values(gatewaySnapshot.contributors?.bySlug || {}).map(c => c.displayName).filter(Boolean);
const isBlessing = s => /^(בס["״]?ד|ב["״]ה|בעזרת השם)$/.test(s.replace(/[\s.!,]/g, ""));
function titleAndBody(text) {
  const lines = String(text || "").split("\n");
  const real = l => { const t = strip(l); return /[\u0590-\u05FFA-Za-z0-9]/.test(t) && !isUrl(t) && !isBlessing(t) && !NAMES.includes(t); };
  const at = lines.findIndex(real);
  if (at < 0) return { title: "", body: String(text || "").trim() };
  const raw = strip(lines[at]);
  const title = cut(raw, 76);
  const before = lines.slice(0, at).filter(l => strip(l) && !isBlessing(strip(l)) && !NAMES.includes(strip(l)));
  const rest = [...before, ...(title === raw ? lines.slice(at + 1) : [lines[at], ...lines.slice(at + 1)])].join("\n").replace(/^\s+/, "").replace(/\n{3,}/g, "\n\n").trim();
  return { title, body: rest };
}
const people = gatewaySnapshot.contributors?.bySlug || {};

// ── one entry shape for everything ─────────────────────────────────────────────────────────────────────────────────────────────────────────
//  { id, source, title, body, credit, slug, at, occurredAt, image, video, link, numbers[], sealed, published, replies, tree, gate }
// `sealed` is true only where the row itself says the calculation was verified by the registered engine. Nothing else is inferred.
// `gate` is the gateway projection (five separate stages) and is read by the manager view only.
function fromNow(r) {
  const src = sourceOf(r.source);
  const own = r.title ? { title: cut(strip(r.title), 90), body: r.text || "" } : titleAndBody(r.text);
  let { title, body } = own;
  if (r.title) { const ls = String(body).split("\n"); if (strip(ls[0]) && strip(ls[0]) === strip(r.title)) body = ls.slice(1).join("\n").replace(/^\s+/, ""); }
  if (r.credit) body = body.split("\n").filter(l => !/^\s*מאת:/.test(l)).join("\n").replace(/\n{3,}/g, "\n\n").trim();
  if (!title) title = r.video ? "עדכון וידאו" : r.image ? "תמונה מ" + src.label : src.label;
  const slug = r.creditSlug && Object.hasOwn(people, r.creditSlug) ? r.creditSlug : null;
  const credit = r.credit ? (slug ? people[slug].displayName : r.credit) : null;
  const hub = Object.freeze({ id: r.id, kind: r.kind === "group" ? "group_message" : r.kind === "channel" ? "channel_update" : "post", sourceRef: r.id, title, text: body, credit: credit || src.label,
    source: src.label, arrivalAt: r.at, visibility: "public", proofBasis: r.kind === "group" ? "verified_phone_unique" : null, discoveryUnrecorded: !r.occurredAt });
  const gate = gatewayItem(hub, { stages: { intake: { state: "done", at: r.at, note: "מועד הקליטה" }, calc: { state: "none" } }, numbers: r.numbers || [], contributor: slug ? people[slug] : null, contributorSlug: slug });
  return Object.freeze({ id: r.id, source: r.source, kind: kindOf(r.source), title, body, credit, slug, at: r.at, occurredAt: r.occurredAt || null, image: r.image || null, video: r.video || null,
    link: r.link || null, numbers: Object.freeze([...(r.numbers || [])]), sealed: false, published: false, replies: null, tree: null, pinned: r.pinned === true, gate,
    // the message as it arrived (tour 5: the chat shows it as sent; `title`/`body` above are the tour's own split of it)
    text: String(r.text || ""), rawTitle: r.title ? String(r.title) : null });
}
const V1_SOURCE = { mail: "mail", researcher: "gematria", community: "community" };
function fromV1(i) {
  const source = V1_SOURCE[i.family];
  const slug = i.identity?.slug || null;
  const tree = i.id === "gm-1237" ? Object.freeze({ example: true, place: v1.journey.tree.path.join(" › "), href: v1.journey.tree.href, note: v1.journey.tree.note }) : null;
  return Object.freeze({ id: i.id, source, kind: kindOf(source), title: i.title, body: i.text && i.text !== i.title ? i.text : "", credit: i.credit, slug, at: i.arrivalAt, occurredAt: null, image: null, video: null,
    link: null, numbers: Object.freeze([...i.numbers]), sealed: i.stages.calc.state === "done", published: i.published === true, replies: i.replies, tree, pinned: false, gate: i,
    text: i.text && i.text !== i.title ? String(i.text) : "", rawTitle: i.title ? String(i.title) : null });
}
const at = e => Date.parse(e.at) || 0;
let cache = null;
export function tourEntries() {
  if (cache) return cache;
  const kept = tourItems().filter(i => /^(ml|gm|cm)-/.test(i.id));
  cache = Object.freeze([...now.items.map(fromNow), ...kept.map(fromV1)].sort((a, b) => at(b) - at(a) || a.id.localeCompare(b.id)));
  return cache;
}

// ── the finding's neighbours: other entries that hold the same number (derived from the entries, never invented) ───────────────────────────
export function relationsOf(entry, entries = tourEntries(), limit = 4) {
  if (!entry.numbers.length) return [];
  const out = [];
  for (const e of entries) {
    if (e.id === entry.id) continue;
    const shared = e.numbers.filter(n => entry.numbers.includes(n));
    if (shared.length) out.push({ entry: e, shared });
  }
  return out.slice(0, limit);
}
export const voicesOf = entries => Object.entries(entries.reduce((m, e) => ((m[e.source] = (m[e.source] || 0) + 1), m), {})).map(([id, n]) => ({ id, n, ...sourceOf(id) })).sort((a, b) => b.n - a.n);
export const days = entries => {
  const m = new Map();
  for (const e of entries) { const k = dayKey(e.at); (m.get(k) || m.set(k, []).get(k)).push(e); }
  return [...m.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1)).map(([key, list]) => ({ key, list }));
};

// ── the sky: every entry is a star; time runs along the width (newest at the start edge, RTL), the voice sets the band ──────────────────────
export function skyView(entries, { limit = 44 } = {}) {
  const list = entries.slice(0, limit);
  const bands = [...new Set(list.map(e => e.source))];
  const t1 = at(list[0]) || 1, t0 = at(list[list.length - 1]) || 0, span = Math.max(1, t1 - t0);
  const stars = list.map((e, i) => {
    const band = bands.indexOf(e.source);
    const jitter = ((i * 37) % 11) / 11;
    return { id: e.id, x: 6 + (1 - (at(e) - t0) / span) * 88, y: 19 + (band + jitter * 0.7) * (72 / Math.max(1, bands.length)), r: 0.9 + Math.min(1.6, e.numbers.length * 0.45 + (e.image ? 0.4 : 0)), hue: sourceOf(e.source).hue, entry: e };
  });
  const links = [];
  for (let a = 0; a < stars.length; a++) for (let b = a + 1; b < stars.length; b++) {
    const shared = stars[a].entry.numbers.filter(n => stars[b].entry.numbers.includes(n));
    if (shared.length) links.push({ from: stars[a], to: stars[b], n: shared[0] });
  }
  return { stars, links, bands: bands.map(id => ({ id, ...sourceOf(id) })) };
}

// ── researchers' square: canonical identities, the counts the public readers returned, and what this photograph holds in their name ─────────
export const MEASURES = Object.freeze([
  Object.freeze({ id: "gematria", label: "גימטריות", hue: "gold" }),
  Object.freeze({ id: "mails", label: "מכתבים", hue: "violet" }),
  Object.freeze({ id: "whatsapp", label: "וואטסאפ", hue: "teal" }),
  Object.freeze({ id: "posts", label: "פוסטים", hue: "azure" }),
  Object.freeze({ id: "ciphers", label: "צפנים", hue: "violet" }),
]);
export function researchers(entries = tourEntries()) {
  return Object.entries(v1.researchers).map(([slug, c]) => {
    const who = people[slug] || { displayName: slug, kind: "contributor" };
    const mine = entries.filter(e => e.slug === slug);
    const parts = Object.fromEntries(MEASURES.map(m => [m.id, c[m.id] || 0]));
    const total = Object.values(parts).reduce((n, v) => n + v, 0);
    return Object.freeze({ slug, name: who.displayName, kind: who.kind, parts: Object.freeze(parts), total, firstAt: c.firstAt || null, lastAt: c.lastAt || null, book: c.book || null,
      entries: Object.freeze(mine), numbers: Object.freeze([...new Set(mine.flatMap(e => e.numbers))].slice(0, 8)), href: "/community/researcher/" + slug });
  }).filter(r => r.total > 0 || r.entries.length).sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, "he"));
}
// Threads between researchers: a number two of them hold in this photograph.
export function sharedThreads(rs) {
  const out = [];
  for (let a = 0; a < rs.length; a++) for (let b = a + 1; b < rs.length; b++) {
    const n = rs[a].numbers.find(x => rs[b].numbers.includes(x));
    if (n) out.push({ a: rs[a].slug, b: rs[b].slug, n });
  }
  return out;
}

// ── Home front, miniaturised: one projection of the same entries; ids only, nothing copied into a second store ────────────────────────────
export function homeView(entries = tourEntries()) {
  const stream = entries.filter(e => e.source === "reality-stream" && e.image).slice(0, 4);
  const lead = entries.filter(e => e.source !== "reality-stream" && e.source !== "cipher").slice(0, 3);
  const community = entries.filter(e => ["torat-haremez", "gilui-yomi", "mail", "gematria", "community"].includes(e.source)).slice(0, 3);
  return Object.freeze({ lead, stream, community, ticker: null, tickerNote: "הטיקר נבחר ידנית על ידי בעל האתר ונשמר 48 שעות מרגע פרסומו בו. כרגע לא נבחר פריט." });
}

// ── statistics: artistic, and honest about what is frozen and what is not available (package 20A: absent is never a zero) ────────────────────────
export const STATS = Object.freeze({
  frozenOn: v1.stats.discovery.generatedAt.slice(0, 10),
  discovery: Object.freeze([
    Object.freeze({ id: "gematria", label: "גימטריות בספרייה", value: v1.stats.discovery.gematriaPublic, hue: "gold" }),
    Object.freeze({ id: "replies", label: "תגובות בדיונים", value: v1.stats.discovery.replies, hue: "teal" }),
    Object.freeze({ id: "ciphers", label: "צפנים שפורסמו", value: v1.stats.discovery.ciphersPublic, hue: "violet" }),
    Object.freeze({ id: "writers", label: "כותבים עם חומר פומבי", value: v1.stats.discovery.writersWithPublicMaterial, hue: "azure" }),
  ]),
  numbers: Object.freeze(v1.stats.pulse.numbers.map(n => Object.freeze({ n: n.n, events: n.events, href: numberHref(n.n) }))),
  season: Object.freeze({ from: v1.stats.pulse.from, to: v1.stats.pulse.to }),
  // Package 20A's stage counters need research_findings_v1, which is not applied: each says so instead of drawing a zero.
  stages: Object.freeze(["נקלטו", "החישוב אומת", "אושרו מחקרית", "שולבו בעץ", "פורסמו"].map(label => Object.freeze({ label, value: null, why: "הקורא הקנוני של חבילה 20א עוד לא הופעל" }))),
});

// ── manager only: what the visitor never sees ──────────────────────────────────────────────────────────────────────────────────────────────
export const NOW_SOURCE_MAP = Object.freeze([
  Object.freeze({ id: "gilui-yomi", now: "channel_updates (gilui-yomi) · world_group_source_arrivals_v2", community: "ערוץ: לא נקרא · קבוצה: רק ארבעה כותבים מוכחים", gap: "הקבוצה עצמה אינה בקורא הציבורי; הערוץ אינו בקורא הקהילה" }),
  Object.freeze({ id: "torat-haremez", now: "world_group_source_arrivals_v2", community: "community_group_source_arrivals_v1 (עם נפילה ל־v2)", gap: "אין; הקורא היחיד שמחזיר הודעות הוא של צבי (OPOC)" }),
  Object.freeze({ id: "or-geula", now: "channel_updates (or-geula), תיבה אחת", community: "לא נקרא", gap: "ערוץ שלם חסר בקהילה" }),
  Object.freeze({ id: "reality-code", now: "channel_updates (reality-code)", community: "נקרא (group_source_intake_public=false)", gap: "אין" }),
  Object.freeze({ id: "site-news", now: "channel_updates (site-news), גם ארכיון page_only", community: "לא נקרא", gap: "חסר בקהילה" }),
  Object.freeze({ id: "reality-stream", now: "gallery_images (source=update, published, tier 0)", community: "לא נקרא", gap: "זרם המציאות אינו בקורא הקהילה" }),
  Object.freeze({ id: "post", now: "posts · fetchWorldDiscoveryStream · סדרות", community: "לא נקרא", gap: "פוסטים וסדרות חסרים" }),
  Object.freeze({ id: "cipher", now: "els_records (published, public)", community: "לא נקרא", gap: "צפנים חסרים" }),
  Object.freeze({ id: "convergence", now: "topic_cards_public · fetchWorldDiscoveryStream (התכנסויות מאושרות)", community: "לא נקרא", gap: "התכנסויות חסרות בקהילה" }),
  Object.freeze({ id: "mail", now: "אינו ב״עכשיו״", community: "community_mail_arrivals_v1", gap: "בקהילה בלבד" }),
  Object.freeze({ id: "gematria", now: "discovery_center_feed_v1 (הבית והטיקר)", community: "worldPublicFindingReader", gap: "אין" }),
]);
export { GATEWAY_STAGES, researchState, protectedQueue };
export const queueCount = () => protectedQueue({ admin: true }).length;

// Chapters and the three complete community alternatives.
export const CHAPTERS = Object.freeze([
  Object.freeze({ id: "community", label: "הקהילה", lead: "ממצאים אמיתיים מכל המקורות, בשלוש דרכים שונות לגמרי לעמוד בהם." }),
  Object.freeze({ id: "square", label: "כיכר החוקרים", lead: "מי כאן, ומה כל אחד מחזיק." }),
  Object.freeze({ id: "researcher", label: "דף חוקר", lead: "בית אחד לכל חוקר: הממצאים, המספרים והדרך." }),
  Object.freeze({ id: "findings", label: "ממצאים לפי מספר", lead: "כל מה שנפתח לציבור על מספר אחד, ללא תנאי של שילוב בעץ." }),
  Object.freeze({ id: "home", label: "חזית הבית", lead: "אותו חומר, מוקטן אל הבית וחלונית עכשיו." }),
  Object.freeze({ id: "stats", label: "מדדים", lead: "הקהילה בשעות, בימים ובמספרים." }),
]);
export const ALTERNATIVES = Object.freeze([
  Object.freeze({ id: "river", label: "נהר האור", ask: "גלילה אחת, ממצא אחרי ממצא, על רצפה פתוחה." }),
  Object.freeze({ id: "scroll", label: "המגילה", ask: "דף אחד בכל פעם, בהחלקה, עם הערות בשוליים." }),
  Object.freeze({ id: "sky", label: "כיפת הגילויים", ask: "כל ממצא הוא כוכב; מספר משותף מחבר ביניהם." }),
]);
// Three ways to set the Royal Statistics figures inside the community, the square and the researcher page (they reuse the library's figures; they count nothing).
export const STAT_MODES = Object.freeze([
  Object.freeze({ id: "crown", label: "עטרה", about: "מטבעות שקטים ומדליון אחד בראש כל חדר; הציורים נפתחים לפי דרישה." }),
  Object.freeze({ id: "plates", label: "לוחיות", about: "הציורים יושבים בתוך הזרם עצמו, בין הממצאים, בכל חדר לפי אופיו." }),
  Object.freeze({ id: "observatory", label: "מצפה", about: "חדר משלו לציורים הגדולים, ובכל חדר דלת קטנה אליו." }),
]);
export const isStatMode = id => STAT_MODES.some(m => m.id === id);
export const isChapter = id => CHAPTERS.some(c => c.id === id);
export const isAlt = id => ALTERNATIVES.some(a => a.id === id);
export const DEFAULTS = Object.freeze({ chapter: "community", alt: "river", viewer: "guest", stat: "crown" });
export const hasImage = e => Boolean(e.image);
