// Royal Community as the entrance for every new finding — view-model only (ZURIEL 24.12.2026, COMMUNITY_GATEWAY_337_20261224; plan 37 C.1).
// A PROJECTION over the community hub model: it defines no store, no queue, no tree, no counter and no measurement. Every number it derives is labelled
// as preview-derived; the real counts come from the existing readers named in `GATEWAY_READERS`. Nothing here writes, promotes or publishes.
import { hubVisible } from "./communityHub2029.js";
import { itemsFromSnapshot, mentionedValues, dayKey } from "./communityRoyal2029.js";

// Five separate questions, five separate pieces of evidence. No stage implies the next (COMM-INTAKE-01, TRUTH + HUMAN GATE):
// a calculation that checks out is not a research approval; an approval is not a place in the tree; a place in the tree is not a promotion.
export const GATEWAY_STAGES = Object.freeze([
  Object.freeze({ id: "intake", label: "קליטה", asks: "נשמרו מקור מדויק, קרדיט והרשאה?", evidence: "מקור הפריט ושורת הקליטה", owner: "research_intake_foundation_contract_law v14 · writer_material_home_law v7" }),
  Object.freeze({ id: "calc", label: "אימות חישוב", asks: "החישוב אומת במנוע הרשום?", evidence: "תוצאת המנוע הקנוני (fn_ragil ושאר המנועים הרשומים)", owner: "gematria_auto_registry_law v3" }),
  Object.freeze({ id: "research", label: "אישור מחקרי", asks: "בעל האתר אישר את הממצא כמחקר?", evidence: "החלטה רשומה של ZURIEL", owner: "word_approval_required_law v1" }),
  Object.freeze({ id: "tree", label: "שילוב בעץ", asks: "הממצא יושב במקום מדויק בעץ האחד?", evidence: "קישור למיקום: דף מספר, טופיק או צומת", owner: "reality_graph_law v8" }),
  Object.freeze({ id: "promo", label: "פרסום או הבלטה", asks: "אושר יעד חשיפה מסוים?", evidence: "אישור נפרד לכל יעד", owner: "reality_stream_law v1 · ticker (COMM-TICKER-01)" }),
]);
export const STAGE_IDS = Object.freeze(GATEWAY_STAGES.map(s => s.id));
export const STAGE_STATE_LABELS = Object.freeze({ done: "הושלם", pending: "בהמתנה", none: "לא נרשם" });

// The exposure destinations ZURIEL can choose AFTER a finding sits in the tree. Choosing one never widens the audience by itself.
export const PROMOTION_DESTINATIONS = Object.freeze([
  Object.freeze({ id: "ticker", label: "הטיקר", reader: "הטיקר הקיים · חלון 48 שעות מפרסום בפועל (COMM-TICKER-01)" }),
  Object.freeze({ id: "now", label: "העת הזאת", reader: "NowPublications2029 / useSystemFeed2029" }),
  Object.freeze({ id: "stream", label: "זרם המציאות", reader: "reality_stream_law v1" }),
  Object.freeze({ id: "river", label: "הנהר", reader: "נהר הרמזים (River16) מעל אותם מקורות" }),
  Object.freeze({ id: "topic", label: "הטופיק", reader: "topic_cards · חוזה הכשירות הקיים" }),
  Object.freeze({ id: "journey", label: "המסע", reader: "מסעות המחקר (research_workspace_law v5)" }),
]);

// The infrastructure each requested capability already has. The preview marks these; the real owners stay unchanged.
export const GATEWAY_READERS = Object.freeze({
  newest: "discovery_center_feed_v1 → discoveryModel · community_mail_arrivals_v1 · channel_updates",
  pulse: "research_pulse_2029 (חלון מסתגל, רצפת פרטיות) → readAdaptivePulse",
  totals: "discovery_center_stats_v1 → discoveryTotals",
  researchers: "entity_collective_count בלבד לספירת חוקרים של מספר, ביטוי או נושא (חבילה 7; אינו ברשימת הקריאה הציבורית עדיין)",
  numbers: "קישור רגיל /number/N שטקסטו המספר בלבד → shownGematria2029 פותח את החלונית הקנונית",
  react: "ReactionBar · ResearchProvider (togglePin / saved) · FindingShare2029 / communityMessageShareUrl",
  homeNow: "useSystemFeed2029({ homeStrip, nowOpen }) · NowPublications2029",
});

const isDone = stage => stage?.state === "done";

// A gateway item = the hub item + the evidence per stage. Missing evidence is "none" (not recorded), never an inferred "done".
export function gatewayItem(hub, meta = {}) {
  if (!hub) return null;
  const stages = {};
  for (const id of STAGE_IDS) {
    const s = meta.stages?.[id];
    stages[id] = Object.freeze({ state: ["done", "pending"].includes(s?.state) ? s.state : "none", at: s?.at || null, note: s?.note || null,
      ...(id === "tree" && isDone(s) && typeof s.href === "string" && s.href.startsWith("/") && !s.href.startsWith("//") ? { href: s.href, place: s.place || s.href } : {}),
      ...(id === "promo" && isDone(s) ? { destinations: (s.destinations || []).filter(d => PROMOTION_DESTINATIONS.some(p => p.id === d)) } : {}) });
  }
  const declared = Array.isArray(meta.numbers) ? meta.numbers : null;
  const numbers = (declared || mentionedValues(hub.text).map(Number)).filter(n => Number.isSafeInteger(n) && n > 0).slice(0, 6);
  // The researcher's name is the canonical public identity in `contributors` (slug -> display_name), never free text. No slug, or a slug the
  // reader did not return, keeps the source's own credit and is marked as not canonical.
  const who = meta.contributor && typeof meta.contributor.displayName === "string" ? meta.contributor : null;
  return Object.freeze({ ...hub, credit: who ? who.displayName : hub.credit, identity: Object.freeze({ canonical: Boolean(who), slug: who ? meta.contributorSlug : null }),
    stages: Object.freeze(stages), numbers: Object.freeze(numbers), numbersFrom: declared ? "declared" : "extracted-from-text",
    queue: meta.queue || null, openQuestions: Object.freeze(meta.openQuestions || []), example: Boolean(hub.example || meta.example) });
}

// The highest stage whose evidence is "done" in an unbroken line from intake — the research STATE a filter uses. A gap stops the climb:
// an item with calc "done" but intake "pending" is "intake", never "calc".
export function researchState(item) {
  let state = "none";
  for (const id of STAGE_IDS) { if (!isDone(item.stages[id])) break; state = id; }
  return state;
}
export const RESEARCH_STATE_FILTERS = Object.freeze([["all", "כל המצבים"], ["none", "טרם נקלט"], ["intake", "נקלט"], ["calc", "חישוב אומת"], ["research", "אושר מחקרית"], ["tree", "שולב בעץ"], ["promo", "פורסם או הובלט"]]);

// The tree mark: only a done "tree" stage with a real in-site link earns it; the link is the exact place.
export const treeMark = item => (isDone(item.stages.tree) && item.stages.tree.href ? { href: item.stages.tree.href, place: item.stages.tree.place } : null);

// What the owner could promote — never what happens. Blanket promotion is impossible by construction: each destination is its own approval,
// only for the owner, only after tree integration, never for a private item.
export function promotionOptions(item, viewer = {}) {
  const already = new Set(item.stages.promo.destinations || []);
  const blockers = [];
  if (!viewer.admin) blockers.push("הבחירה היא של בעל האתר בלבד");
  if (!isDone(item.stages.tree)) blockers.push("קודם שילוב בעץ");
  if (item.visibility !== "public") blockers.push("פריט שאינו ציבורי לא עולה ליעד חשיפה");
  return PROMOTION_DESTINATIONS.map(d => Object.freeze({ ...d, done: already.has(d.id), allowed: blockers.length === 0 && !already.has(d.id), blockers: Object.freeze(blockers.slice()) }));
}

export function gatewayItems(snapshot, gatewaySnapshot, { viewer = { member: true } } = {}) {
  const base = itemsFromSnapshot(snapshot);
  const metaFor = new Map(Object.entries(gatewaySnapshot?.stages || {}).map(([ref, stages]) => [ref, { stages }]));
  const extras = (gatewaySnapshot?.extraItems || []).map(x => {
    const hub = itemsFromSnapshot({ exampleItems: [x.item] })[0];
    return hub ? { hub, meta: { ...x, example: true } } : null;
  }).filter(Boolean);
  const people = gatewaySnapshot?.contributors?.bySlug || {};
  const slugOf = new Map((snapshot?.mailRows || []).map(r => ["inbound_emails:" + r.id, String(r.contributor_slug || "").trim()]));
  const withWho = (m, slug) => ({ ...m, contributorSlug: slug || null, contributor: slug && Object.hasOwn(people, slug) ? people[slug] : null });
  const all = [...base.map(h => ({ hub: h, meta: withWho(metaFor.get(h.sourceRef) || {}, slugOf.get(h.sourceRef)) })), ...extras.map(e => ({ hub: e.hub, meta: withWho(e.meta, e.meta.item?.creatorSlug) }))]
    .map(({ hub, meta }) => gatewayItem(hub, meta)).filter(Boolean);
  const visible = new Set(hubVisible(all, viewer).map(i => i.id));
  return all.filter(i => visible.has(i.id));
}

// ── Filters: researcher, number, source, date, research state, text. A filter only narrows; it never reveals. ───────────────────
export function gatewayFilter(items, { researcher = "", number = "", source = "", from = "", to = "", state = "all", query = "" } = {}) {
  const n = String(number).replace(/\D/g, "");
  const q = String(query).trim().toLowerCase();
  const t = v => Date.parse(v + "T00:00:00Z");
  return items.filter(i => {
    if (researcher && i.credit !== researcher) return false;
    if (n && !i.numbers.includes(Number(n))) return false;
    if (source && i.source !== source) return false;
    // the date filter follows the ordering date: intake, or (no intake recorded) the discovery date
    const f = findingView(i), when = f.intakeAt || f.discoveredAt, key = when ? dayKey(when) : "";
    if (from && (!key || key < from)) return false;
    if (to && (!key || key > to)) return false;
    if (state !== "all" && researchState(i) !== state) return false;
    if (q && !(i.title + " " + i.text + " " + i.credit).toLowerCase().includes(q)) return false;
    return true;
  });
}
export const gatewayChoices = items => Object.freeze({
  researchers: [...new Set(items.map(i => i.credit))].sort((a, b) => a.localeCompare(b, "he")),
  sources: [...new Set(items.map(i => i.source).filter(Boolean))].sort((a, b) => a.localeCompare(b, "he")),
  numbers: [...new Set(items.flatMap(i => i.numbers))].sort((a, b) => a - b),
});

// ── The latest findings, one shape for every surface (community full, Home and the "now" window compact) ─────────────────────────────────────
// Dates stay apart: the DISCOVERY date is the source's own (the message or mail the researcher wrote), the INTAKE date is when the community
// recorded it (null when the source does not say — never filled in). Verification, research approval, publication approval and the tree mark are
// separate fields. Only public items are ever returned, whatever the viewer: a protected-queue or non-public item cannot enter this view.
export function findingView(item) {
  // A source that states no discovery date of its own (a mail, or an item flagged discoveryUnrecorded) is never given its arrival time as one.
  const st = item.stages, tree = treeMark(item), mail = item.kind === "mail_message" || item.discoveryUnrecorded === true;
  const approvedFor = st.promo.state === "done" ? (st.promo.destinations || []) : [];
  // Two dates, never merged. INTAKE = when the community recorded it: the stage record's own time, or, for a mail, the moment the mail row was created
  // (its arrival). DISCOVERY = the original date the source states; a mail does not state one, so it stays "not recorded" rather than borrowing the arrival.
  const intakeAt = st.intake.state === "done" ? (st.intake.at || (mail ? item.arrivalAt : null)) : null;
  return Object.freeze({
    id: item.id, title: item.title || item.text.slice(0, 70), excerpt: item.text, researcher: item.credit, researcherCanonical: item.identity?.canonical === true,
    discoveredAt: mail ? null : item.arrivalAt, intakeAt,
    verification: Object.freeze({ calc: st.calc.state, research: st.research.state }),
    publication: Object.freeze({ approved: approvedFor.length > 0, destinations: Object.freeze(approvedFor.map(d => PROMOTION_DESTINATIONS.find(p => p.id === d)?.label || d)) }),
    tree: tree ? Object.freeze(tree) : null, numbers: item.numbers, example: item.example === true, source: item.source, kind: item.kind,
    state: researchState(item), stages: st,
  });
}
// "New" is ordered by INTAKE (ZURIEL 24.12.2026): newest recorded first; an item with no recorded intake time follows, by its discovery date. The
// discovery date is shown beside it, never used to push an item up.
export function latestFindings(items, { limit = 4 } = {}) {
  const t = v => { const n = Date.parse(v); return Number.isFinite(n) ? n : -Infinity; };
  return items.filter(i => i.visibility === "public" && !i.queue).map(findingView).filter(f => Number.isFinite(t(f.intakeAt)) || Number.isFinite(t(f.discoveredAt)))
    .sort((a, b) => (t(b.intakeAt) - t(a.intakeAt)) || (t(b.discoveredAt) - t(a.discoveredAt)) || a.id.localeCompare(b.id))
    .slice(0, Math.max(0, limit));
}

// ── The three figures from the Royal Statistics library (people-nights, people-spiral, pulse-week), as pure geometry. ───────────────────────────
// Real public aggregates, frozen 23.12.2026 by the library (communityLabSnapshot2029.json). Geometry only: colours and drawing belong to the component.
const DAY_NAMES = Object.freeze(["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"]);
export const WEEK_DAY_NAMES = DAY_NAMES;
const pad = n => String(n).padStart(2, "0");
const polar = (r, a) => [+(Math.sin(a) * r).toFixed(2), +(-Math.cos(a) * r).toFixed(2)];

// The week clock: seven rings (Sunday innermost), 24 sectors. `level` is sqrt(v / max) so a quiet hour is still visible.
export function weekClockView(lab, { size = 100 } = {}) {
  const hours = lab.hours, max = Math.max(1, ...hours.flat()), R = size / 2 - 4, R0 = R * 0.24, gap = 0.42, span = 2 * Math.PI - gap;
  const cells = [];
  hours.forEach((row, day) => row.forEach((v, h) => {
    const a0 = gap / 2 + (h / 24) * span + 0.008, a1 = gap / 2 + ((h + 1) / 24) * span - 0.008, r0 = R0 + (day / 7) * (R - R0) + 0.4, r1 = R0 + ((day + 1) / 7) * (R - R0) - 0.4;
    const [x0, y0] = polar(r1, a0), [x1, y1] = polar(r1, a1), [x2, y2] = polar(r0, a1), [x3, y3] = polar(r0, a0);
    cells.push({ day, hour: h, value: v, level: Math.sqrt(v / max), d: `M${x0} ${y0}A${r1.toFixed(2)} ${r1.toFixed(2)} 0 0 1 ${x1} ${y1}L${x2} ${y2}A${r0.toFixed(2)} ${r0.toFixed(2)} 0 0 0 ${x3} ${y3}Z` });
  }));
  let busiest = { value: -1 };
  hours.forEach((row, day) => row.forEach((v, h) => { if (v > busiest.value) busiest = { day, hour: h, value: v }; }));
  const shabbat = hours[5].slice(19).reduce((n, v) => n + v, 0) + hours[6].slice(0, 17).reduce((n, v) => n + v, 0);
  const labels = [3, 6, 9, 12, 15, 18, 21].map(h => ({ hour: h, at: polar(R + 3.4, gap / 2 + (h / 24) * span) }));
  const dayLabels = DAY_NAMES.map((name, day) => ({ name, day, at: [0, -(R0 + ((day + 0.5) / 7) * (R - R0))] }));
  return { size, cells, labels, dayLabels, max, total: hours.flat().reduce((n, v) => n + v, 0),
    busiest: { ...busiest, label: `יום ${DAY_NAMES[busiest.day]} בשעה ${pad(busiest.hour)}:00` }, shabbat };
}

// The four-year board: one dot per day, a row per year (newest on top), a column per week. Days after the freeze date are not drawn.
export function fourYearBoardView(lab, { years = [2026, 2025, 2024, 2023], cell = 1 } = {}) {
  const freeze = lab.provenance.frozenAt, rows = [];
  let peak = { value: 0, date: null };
  years.forEach((year, row) => {
    const jan1 = Date.UTC(year, 0, 1), off = new Date(jan1).getUTCDay(), dots = [];
    for (let t = jan1; new Date(t).getUTCFullYear() === year; t += 86400000) {
      const date = new Date(t).toISOString().slice(0, 10);
      if (date > freeze) break;
      const n = Math.round((t - jan1) / 86400000) + off, v = lab.cal[date] || 0;
      if (v > peak.value) peak = { value: v, date };
      dots.push({ date, value: v, week: Math.floor(n / 7), weekday: n % 7, level: v ? 0.25 + 0.75 * Math.sqrt(Math.min(v, 90) / 90) : 0, r: cell * (v ? 0.27 + 0.2 * Math.min(1, Math.sqrt(v / 70)) : 0.1) });
    }
    rows.push({ year, row, dots });
  });
  return { years, rows, weeks: 54, peak, frozenAt: freeze, days: Object.keys(lab.cal).length };
}

// The conversation spiral: one point per public thread, inner = January 2023, outer = the freeze date, a full turn per year.
// Deterministic jitter (a fixed LCG), so a screenshot and a reload agree. Points are bucketed by reply count so the drawing needs few paths.
export const SPIRAL_TIERS = Object.freeze([[0, 0], [1, 1], [2, 4], [5, 9], [10, 19], [20, Infinity]].map(([lo, hi], tier) => Object.freeze({ tier, lo, hi })));
export function spiralView(lab, { size = 100 } = {}) {
  const t0 = Date.UTC(2023, 0, 1), day = 86400000, total = Math.round((Date.parse(lab.provenance.frozenAt + "T00:00:00Z") - t0) / day), c = size / 2, R = size / 2 - 5, R0 = R * 0.16;
  let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5;
  const tiers = SPIRAL_TIERS.map(() => []);
  let threads = 0, replied = 0, busy = 0, most = 0;
  for (const [date, list] of Object.entries(lab.threadsByDay)) {
    const i = (Date.parse(date + "T00:00:00Z") - t0) / day, a = (i / 365.25) * 2 * Math.PI;
    for (const part of list.split(",")) {
      const n = Number(part); threads += 1; if (n > 0) replied += 1; if (n >= 10) busy += 1; most = Math.max(most, n);
      const r = R0 + (R - R0) * (i / total) + rnd() * ((R - R0) / 4) * 0.62, x = c + Math.sin(a + rnd() * 0.012) * r, y = c - Math.cos(a) * r;
      tiers[SPIRAL_TIERS.findIndex(t => n >= t.lo && n <= t.hi)].push(+x.toFixed(2), +y.toFixed(2));
    }
  }
  const paths = tiers.map((pts, tier) => { let d = ""; for (let k = 0; k < pts.length; k += 2) d += `M${pts[k]} ${pts[k + 1]}h0`; return { tier, d, count: pts.length / 2 }; });
  const years = [2023, 2024, 2025, 2026].map((year, k) => ({ year, r: R0 + (R - R0) * ((k * 365.25) / total) }));
  return { size, c, R, R0, paths, years, threads, replied, busy, most, frozenAt: lab.provenance.frozenAt };
}

export const numberHref = n => (Number.isSafeInteger(Number(n)) && Number(n) > 0 ? `/number/${Number(n)}` : null);
