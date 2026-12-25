// Royal Community — the acceptance tour (ZURIEL 24.12.2026, COMMUNITY_GATEWAY_337_20261224). View-model only, PREVIEW ONLY.
// One page, six chapters, each with its own alternatives, over REAL public rows frozen on 24.12.2026 (communityTourSnapshot2029.json).
// It defines no store, no counter, no queue and no measurement: every item goes through the gateway projection (gatewayItem / researchState /
// latestFindings), every count it derives is labelled "preview-derived", and the real counters stay with their owners (entity_collective_count,
// research_pulse_2029, discovery_center_stats_v1). Nothing here writes, verifies, promotes or publishes.
import tour from "./communityTourSnapshot2029.json" with { type: "json" };
import gatewaySnapshot from "./communityGatewaySnapshot2029.json" with { type: "json" };
import royalSnapshot from "./communityRoyalSnapshot2029.json" with { type: "json" };
import { gatewayItem, gatewayItems, researchState, STAGE_IDS, GATEWAY_STAGES } from "./communityGateway2029.js";
import { dayKey } from "./communityRoyal2029.js";

// Six source families, as the owner named them: WhatsApp (a group and a channel are different things), mail, researchers, the owner, the community.
export const TOUR_FAMILIES = Object.freeze([
  Object.freeze({ id: "wa-group", label: "וואטסאפ · קבוצה", short: "קבוצה", hue: "group", icon: "community", kind: "group_message" }),
  Object.freeze({ id: "wa-channel", label: "וואטסאפ · ערוץ", short: "ערוץ", hue: "channel", icon: "signal", kind: "channel_update" }),
  Object.freeze({ id: "mail", label: "מיילים", short: "מייל", hue: "series", icon: "mail", kind: "mail_message" }),
  Object.freeze({ id: "researcher", label: "חוקרים · מרכז הגילויים", short: "חוקרים", hue: "post", icon: "research", kind: "finding" }),
  Object.freeze({ id: "owner", label: "בעל האתר", short: "בעל האתר", hue: "update", icon: "kingdom", kind: "owner_material" }),
  Object.freeze({ id: "community", label: "הקהילה", short: "קהילה", hue: "hint", icon: "conversation", kind: "post" }),
]);
export const familyOf = id => TOUR_FAMILIES.find(f => f.id === id) || TOUR_FAMILIES[0];

// The chapters and the alternatives inside each. `ask` is the one question the alternative answers for the owner.
export const TOUR_CHAPTERS = Object.freeze([
  Object.freeze({ id: "river", label: "נהר הגילויים", short: "נהר", icon: "discovery",
    lead: "ממצאים אמיתיים מכל המקורות, בזרימה אחת: מספר לחיץ, קרדיט, מקור, זמן ומצב אימות.",
    alts: Object.freeze([
      Object.freeze({ id: "flow", label: "הנהר", ask: "גלילה אחת עם קו אור, כמו זרם." }),
      Object.freeze({ id: "pearl", label: "הפנינה", ask: "ממצא אחד במרכז, ושאר הפנינים בהחלקה." }),
      Object.freeze({ id: "lanes", label: "הזרמים", ask: "נתיב לכל מקור, כדי לראות את כולם יחד." }),
    ]) }),
  Object.freeze({ id: "square", label: "כיכר החוקרים", short: "כיכר", icon: "community",
    lead: "מי כאן, מה תרם, מה פורסם בשמו ומה הדופק של הקהילה — עם רכיבי הסטטיסטיקה המלכותית.",
    alts: Object.freeze([
      Object.freeze({ id: "arc", label: "הקשת", ask: "החוקרים בקשת, ובמה אחת לנבחר." }),
      Object.freeze({ id: "ledger", label: "פנקס התרומות", ask: "כולם בשורה אחת ובמידה אחת, להשוואה." }),
    ]) }),
  Object.freeze({ id: "tree", label: "מן הקהילה אל העץ", short: "עץ", icon: "layers",
    lead: "ארבעה ממצאים, ארבעה מצבים שאינם מתערבבים: חדש, אומת, שולב בעץ, הובלט. ולכל אחד הראיה שלו.",
    alts: Object.freeze([
      Object.freeze({ id: "ladder", label: "סולם האור", ask: "חמישה שלבים לכל ממצא, מוארים לפי ראיה." }),
      Object.freeze({ id: "grove", label: "העץ", ask: "הממצאים על העץ עצמו, והמיקום המדויק בקישור." }),
    ]) }),
  Object.freeze({ id: "home", label: "חזית הבית", short: "בית", icon: "home",
    lead: "אותם ממצאים בבית ובחלונית עכשיו, מוקטנים: הקרנה אחת, בלי עותק של התוכן.",
    alts: Object.freeze([
      Object.freeze({ id: "strip", label: "סרט פנינים", ask: "שלוש שורות דקות מתחת לשער הבית." }),
      Object.freeze({ id: "now", label: "חלון עכשיו", ask: "כרטיס אחד בחלונית עכשיו, עם הממצא הטרי." }),
    ]) }),
  Object.freeze({ id: "researcher", label: "דף החוקר", short: "חוקר", icon: "books",
    lead: "מה שקיים היום בדף הכותב, ושתי חלופות לשדרוג מלכותי — בלי מערכת חוקרים מתחרה.",
    alts: Object.freeze([
      Object.freeze({ id: "hall", label: "ההיכל", ask: "פתיחה אחת גדולה ולמטה כל מה שיש." }),
      Object.freeze({ id: "scroll", label: "המגילה", ask: "ציר זמן של תחנות, מהחדש לישן." }),
    ]) }),
  Object.freeze({ id: "measures", label: "סטטיסטיקות", short: "מדדים", icon: "graph",
    lead: "כל ממצא נספר במדד שמתאים למצבו, בלי לערבב קליטה, אימות, אישור ופרסום. ומגמות מהקורא הקנוני.",
    alts: Object.freeze([
      Object.freeze({ id: "scales", label: "מאזני השלבים", ask: "חמישה מדדים נפרדים, עמוד לכל שלב." }),
      Object.freeze({ id: "pulse", label: "מגמה ופעילות", ask: "הדופק, המספרים והשעון של הקהילה." }),
    ]) }),
]);
export const TOUR_DEFAULT_ALTS = Object.freeze(Object.fromEntries(TOUR_CHAPTERS.map(c => [c.id, c.alts[0].id])));
export const isTourAlt = (chapter, alt) => TOUR_CHAPTERS.find(c => c.id === chapter)?.alts.some(a => a.id === alt) === true;

// ── Items: real public rows → the gateway projection ───────────────────────────────────────────────────────────────────────────────────────
// Evidence per stage is only what the row proves: a public row proves intake; calc is "done" only where the row says the registered engine verified it;
// research approval, tree integration and promotion have NO record in these rows, so they are "none" — never inferred.
const people = gatewaySnapshot.contributors?.bySlug || {};
const DISCOVERY_NOTE = "מועד הקליטה הוא מועד הרישום בקהילה; תאריך הגילוי המקורי לא נרשם במקור";

function buildItem(raw) {
  const family = familyOf(raw.family);
  const who = raw.slug && Object.hasOwn(people, raw.slug) ? people[raw.slug] : null;
  const stages = {
    intake: { state: "done", at: raw.at, note: DISCOVERY_NOTE },
    calc: raw.verified === true ? { state: "done", note: "החישוב אומת במנוע הרשום (is_verified במאגר הגימטריות)" } : { state: "none" },
  };
  const hub = Object.freeze({ id: raw.id, kind: family.kind, sourceRef: raw.ref, title: raw.title, text: raw.text, credit: raw.credit, source: raw.source,
    arrivalAt: raw.at, visibility: "public", proofBasis: raw.basis || null, discoveryUnrecorded: true });
  const item = gatewayItem(hub, { stages, numbers: raw.numbers || [], contributor: who, contributorSlug: raw.slug || null });
  return Object.freeze({ ...item, family: family.id, published: raw.published === true, featured: raw.featured === true, highlight: raw.highlight === true,
    replies: Number.isFinite(raw.replies) ? raw.replies : null, basis: raw.basis || null });
}

const intakeTime = i => Date.parse(i.stages.intake.at || i.arrivalAt) || 0;
export const tourItems = () => Object.freeze(tour.items.map(buildItem).sort((a, b) => intakeTime(b) - intakeTime(a) || a.id.localeCompare(b.id)));

// The protected intake queue (Kandro 573 / 1237) is NOT public: the same fixtures the gateway already keeps, numbers only, admin only.
export function protectedQueue(viewer = {}) {
  if (!viewer.admin) return [];
  return gatewayItems(royalSnapshot, gatewaySnapshot, { viewer: { admin: true, member: true } }).filter(i => i.queue);
}

export const itemsOf = (items, family) => (family && family !== "all" ? items.filter(i => i.family === family) : items);
export const familyCounts = items => Object.freeze(Object.fromEntries(TOUR_FAMILIES.map(f => [f.id, items.filter(i => i.family === f.id).length])));

// River: days (Israel), newest first, each day's items newest first.
export function riverDays(items) {
  const days = new Map();
  for (const i of items) { const k = dayKey(i.stages.intake.at || i.arrivalAt); (days.get(k) || days.set(k, []).get(k)).push(i); }
  return [...days.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1)).map(([key, list]) => ({ key, items: list }));
}

// Lanes: one per family, only families that have items.
export const lanesView = items => TOUR_FAMILIES.map(f => ({ family: f, items: items.filter(i => i.family === f.id) })).filter(l => l.items.length);

// ── The square: researchers by canonical identity, with the counts the public readers returned ─────────────────────────────────────────────
export const RESEARCH_MEASURES = Object.freeze([
  Object.freeze({ id: "gematria", label: "גימטריות שפורסמו", hue: "post" }),
  Object.freeze({ id: "mails", label: "מיילים", hue: "series" }),
  Object.freeze({ id: "whatsapp", label: "וואטסאפ", hue: "channel" }),
  Object.freeze({ id: "posts", label: "פוסטים", hue: "group" }),
  Object.freeze({ id: "ciphers", label: "צפנים", hue: "hint" }),
]);
export function researcherCards(items, viewer = {}) {
  const queue = protectedQueue(viewer);
  return Object.entries(tour.researchers).map(([slug, c]) => {
    const who = people[slug] || { displayName: slug, kind: "contributor" };
    const mine = items.filter(i => i.identity?.slug === slug);
    const parts = Object.fromEntries(RESEARCH_MEASURES.map(m => [m.id, c[m.id] || 0]));
    const total = Object.values(parts).reduce((n, v) => n + v, 0);
    return Object.freeze({ slug, name: who.displayName, kind: who.kind, counts: Object.freeze(parts), total, firstAt: c.firstAt || null, lastAt: c.lastAt || null,
      book: c.book || null, queued: viewer.admin && queue.length ? c.queued || 0 : 0,
      latest: Object.freeze(mine.slice(0, 3)), numbers: Object.freeze([...new Set(mine.flatMap(i => i.numbers))].slice(0, 8)), href: "/community/researcher/" + slug });
  }).sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, "he"));
}

// ── Chapter 3: four states that never merge, each with its own evidence ────────────────────────────────────────────────────────────────────
// Real evidence where it exists; the one state with no real instance (a NEW finding already in the tree) is a labelled design example.
export function journeyStates(items, viewer = {}) {
  const by = id => items.find(i => i.id === id);
  const fresh = by("ml-161"), verified = by("gm-358"), featured = by("gm-1237"), pearls = by("ow-pearls");
  const queue = protectedQueue(viewer);
  return Object.freeze([
    Object.freeze({ id: "new", label: "חדש", real: true, item: fresh, lit: ["intake"],
      says: "נקלט ונשמרו מקור וקרדיט. עוד לא נבדק ולא אושר.",
      evidence: fresh ? `מייל של ${fresh.credit}, נקלט בקהילה; אין עליו אימות חישוב או אישור.` : "",
      queue: Object.freeze({ count: queue.length ? tour.researchers["shachar-kandro"].queued : 0, note: queue.length ? "בתור הקליטה המוגן עומדים 4 ביטויים של יצחק שחר קנדרו (573 ו־1237). הטקסט שלהם נראה למנהל בלבד, ולכן אינו מוצג כאן." : "" }) }),
    Object.freeze({ id: "verified", label: "אומת", real: true, item: verified, lit: ["intake", "calc"],
      says: "החישוב אומת במנוע הרשום. זה לא אישור מחקרי ולא מקום בעץ.",
      evidence: verified ? `${verified.credit}: ״${verified.title}״ = ${verified.numbers[0]}, מסומן מאומת במאגר הגימטריות ופורסם שם.` : "" }),
    Object.freeze({ id: "tree", label: "שולב בעץ", real: false, example: true, item: featured, lit: ["intake", "calc", "research", "tree"],
      says: "הממצא יושב במקום מדויק בעץ האחד, ולכל מקום יש קישור.",
      evidence: tour.journey.tree.note, path: tour.journey.tree.path, href: tour.journey.tree.href }),
    Object.freeze({ id: "promoted", label: "הובלט", real: true, item: pearls, lit: ["intake", "calc", "research", "tree", "promo"],
      says: "בעל האתר בחר להבליט אותו, ולכל יעד אישור משלו.",
      evidence: pearls ? "ב־3.12.2026 בעל האתר פרסם בערוץ חדשות האתר את ״פנינים מהגילוי היומי״ וצירף את 1237 של קנדרו ואת 1237 של יניב לוי. זו ההבלטה האמיתית היחידה; היעד הוא הערוץ, לא הטיקר ולא העולם." : "" }),
  ]);
}

// ── Chapter 4: Home and "now" use ONE projection (latestFindings) and send ids only ────────────────────────────────────────────────────────
export const HOME_PROJECTION = Object.freeze({ owner: "latestFindings(items) · communityGateway2029.js", sends: "מזהים בלבד · הכותרת, הקרדיט והמצב נקראים מאותו מקור", copies: 0 });

// ── Chapter 6: every item is counted ONCE per stage by its own evidence ───────────────────────────────────────────────────────────────────
// Preview-derived (it counts what this page holds). The real counters: entity_collective_count (researchers by number, package 7), the statistics
// library (package 20), discovery_center_stats_v1 (totals) — named, not replaced.
export function ledgerView(items, viewer = {}) {
  const queue = protectedQueue(viewer);
  const everything = [...items, ...queue];
  const rows = GATEWAY_STAGES.map(s => ({ id: s.id, label: s.label, asks: s.asks, evidence: s.evidence, done: everything.filter(i => i.stages[s.id].state === "done").length, pending: everything.filter(i => i.stages[s.id].state === "pending").length }));
  const byState = Object.fromEntries(STAGE_IDS.map(id => [id, everything.filter(i => researchState(i) === id).length]));
  byState.none = everything.filter(i => researchState(i) === "none").length;
  return Object.freeze({ total: everything.length, publicCount: items.length, queueCount: queue.length, rows: Object.freeze(rows), byState: Object.freeze(byState) });
}
export const statsView = () => {
  const d = tour.stats.discovery, p = tour.stats.pulse;
  const change = t => (t.earlier ? Math.round(((t.recent - t.earlier) / t.earlier) * 100) : 0);
  return Object.freeze({ discovery: d, pulse: p, trends: Object.freeze(p.trend.map(t => ({ ...t, change: change(t) }))), added: p.added });
};
export const tourProvenance = tour.provenance;
export const tourResearchers = tour.researchers;
