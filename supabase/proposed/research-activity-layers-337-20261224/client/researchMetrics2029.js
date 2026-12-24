// The shared research metrics (package 20A): one definition, one source and one privacy rule per number, for the community, the Home, the world, the
// number pages and the researcher pages. A data module only: it draws nothing, stores nothing and measures nothing. It reads the existing public readers
// and three readers that are still a proposal (03-shared-readers.sql and 04-findings-list.sql in supabase/proposed/research-activity-layers-337-20261224). Until they are applied, a call
// answers PGRST202 / 404 and every model here is null: the surface keeps what it shows today and never draws an invented zero.
import { supabase } from "../../../../src/lib/supabase.js";
import { pulseUsable } from "../../../../src/lib/researchPulse2029.js";
import { publicCreditName } from "../../../../src/lib/publicIdentity.js";
import { readThrough, writerHref, DISCOVERY_STATS_TTL_MS } from "../../../../src/lib/research/discoveryCenter2029.js";

// Five separate questions, with the same ids the community gateway uses. A count of one stage says nothing about the next, and stages are never added.
export const RESEARCH_STAGES = Object.freeze([
  Object.freeze({ id: "intake", label: "נקלטו" }),
  Object.freeze({ id: "calc", label: "החישוב אומת" }),
  Object.freeze({ id: "research", label: "אושרו מחקרית" }),
  Object.freeze({ id: "tree", label: "שולבו בעץ" }),
  Object.freeze({ id: "promo", label: "פורסמו" }),
]);

export const RESEARCH_SOURCES = Object.freeze({ research: "חומרי המחקר", words: "מאגר הגימטריות", ciphers: "ספריית הצפנים", contributions: "תרומות חוקרים" });

// Three layers. Human and agent activity are what happened in a window of time; wealth is what exists now. A window and a total are never added.
const metric = (layer, label, reader, path, unit) => Object.freeze({ layer, label, reader, path, unit });
export const RESEARCH_METRICS = Object.freeze({
  computes: metric("human", "חישובי גימטריה", "research_pulse_2029", "totals.human.computes", "חישוב שהסתיים"),
  searches: metric("human", "חיפושי צפנים", "research_pulse_2029", "totals.human.els_searches", "חיפוש שהסתיים"),
  materials: metric("agents", "חומרים שסוכנים סיימו לקרוא", "research_pulse_2029", "agents.materials", "חומר מקור אחד"),
  agentFindings: metric("agents", "ממצאים מאושרים מהחומרים", "research_pulse_2029", "agents.findings", "ממצא אחד"),
  findings: metric("wealth", "ממצאי חוקרים", "research_findings_v1", "stages.intake", "ממצא אחד, מכל המקורות יחד"),
  approved: metric("wealth", "ממצאים שאושרו מחקרית", "research_findings_v1", "stages.research", "ממצא אחד, מכל המקורות יחד"),
  partly: metric("wealth", "ממצאים שאושרו חלקית", "research_findings_v1", "partly_approved", "ממצא אחד: ראיה אחת אושרה ואחרת ממתינה"),
  relations: metric("wealth", "קשרים מאושרים", "research_findings_v1", "relations", "קשר אחד"),
  documents: metric("wealth", "מסמכים בגלריה", "research_findings_v1", "documents", "קובץ שונה אחד"),
  topics: metric("wealth", "טופיקים ציבוריים", "research_findings_v1", "topics", "טופיק אחד"),
  expressions: metric("wealth", "גימטריות ציבוריות", "discovery_center_stats_v1", "gematria_public", "ביטוי שונה אחד"),
  ciphers: metric("wealth", "צפנים בספרייה", "discovery_center_stats_v1", "ciphers_public", "רשומה אחת"),
  researchersOf: metric("wealth", "חוקרים של מספר, ביטוי או נושא", "entity_collective_count", "", "חוקר אחד, מרצפה של שלושה"),
});

const SLUG = /^[^\s/?#]{1,120}$/u;
const CURSOR = /^\d{1,17}\|[0-9a-f]{32}$/;
const DAY = /^\d{4}-\d\d-\d\d$/;
const reads = new Map();
const cached = (key, load) => {
  const hit = reads.get(key);
  if (hit && Date.now() - hit.at < DISCOVERY_STATS_TTL_MS) return hit.promise;
  const promise = readThrough(load).then(data => { if (data == null && reads.get(key)?.promise === promise) reads.delete(key); return data; });
  reads.set(key, { at: Date.now(), promise });
  return promise;
};
export function forgetResearchMetrics() { reads.clear(); }

/** The findings of everything ("all"), of one number, or of one public researcher (by slug). One shared request per scope for ten minutes. */
export function readFindings(scope = "all", ref = null, client = supabase) {
  const value = ref == null ? null : String(ref);
  const valid = scope === "all" ? value === null
    : scope === "number" ? /^[1-9]\d{0,9}$/.test(value || "") && Number(value) <= 2147483647
      : scope === "researcher" && SLUG.test(value || "");
  if (!valid) return Promise.resolve(null);
  return cached(JSON.stringify([scope, value]), () => client.rpc("research_findings_v1", { p_scope: scope, p_ref: value }));
}

/** Approved public messages after a day: the live continuation of the library's frozen community figures. */
export function readCommunityRhythm(after, client = supabase) {
  if (!DAY.test(after || "")) return Promise.resolve(null);
  return cached("rhythm:" + after, () => client.rpc("community_rhythm_v1", { p_after: after }));
}

const whole = n => (Number.isSafeInteger(n) && n >= 0 ? n : null);
const allWhole = values => values.every(v => whole(v) !== null);

/** The one findings model every surface draws from. Anything that does not add up makes the whole answer null, never a partial number. */
export function findingsModel(data) {
  if (data?.version !== 1 || !["all", "number", "researcher"].includes(data.scope)) return null;
  const total = whole(data.findings), stages = data.stages || {}, sources = data.sources || {}, added = data.added || {};
  if (total === null || stages.intake !== total || !allWhole(RESEARCH_STAGES.map(s => stages[s.id])) || RESEARCH_STAGES.some(s => stages[s.id] > total)) return null;
  if (!allWhole([data.records, data.partly_approved, data.awaiting_research, data.no_review, data.relations, data.in_several_sources, added.day, added.week, added.month]) || data.records < total) return null;
  if (stages.research + data.partly_approved + data.awaiting_research + data.no_review !== total) return null; // four approval states, one per finding
  const evidence = data.evidence || {};
  if (!allWhole([evidence.approved, evidence.awaiting, evidence.no_review]) || evidence.approved + evidence.awaiting + evidence.no_review !== data.records) return null;
  if (!allWhole(Object.keys(RESEARCH_SOURCES).map(key => sources[key]))) return null;
  return Object.freeze({
    scope: data.scope, ref: data.ref ?? null, at: data.generated_at || null, latestAt: data.latest_at || null, findings: total,
    stages: Object.freeze(RESEARCH_STAGES.map(s => Object.freeze({ ...s, count: stages[s.id] }))),
    // partly: one of its evidences is approved and another still waits; never counted as approved. awaiting: a research item with no decision yet. noReview: a published cipher or a contribution that has no research decision recorded at all.
    partly: data.partly_approved, evidence: Object.freeze({ approved: evidence.approved, awaiting: evidence.awaiting, noReview: evidence.no_review }),
    awaiting: data.awaiting_research, noReview: data.no_review, relations: data.relations, added: Object.freeze({ day: added.day, week: added.week, month: added.month }),
    // A finding kept by two sources appears under both, so the sources may add up to more than the findings. Do not sum them.
    sources: Object.freeze(Object.entries(RESEARCH_SOURCES).map(([key, label]) => Object.freeze({ key, label, count: sources[key] }))), shared: data.in_several_sources,
    researchers: Object.freeze((Array.isArray(data.researchers) ? data.researchers : [])
      .filter(r => SLUG.test(r?.slug || "") && typeof r.name === "string" && publicCreditName(r.name) && allWhole([r.findings, r.research, r.partly, r.promo]))
      .map(r => Object.freeze({ slug: r.slug, name: publicCreditName(r.name), href: writerHref(r.slug), findings: r.findings, approved: r.research, partly: r.partly, published: r.promo }))),
    // By the links of the one tree. A finding under two topics is in both, so topics are never summed.
    byTopic: Object.freeze((Array.isArray(data.by_topic) ? data.by_topic : []).filter(t => SLUG.test(t?.slug || "") && allWhole([t.findings, t.research, t.partly]) && t.findings <= total)
      .map(t => Object.freeze({ slug: t.slug, findings: t.findings, approved: t.research, partly: t.partly }))),
    credited: whole(data.credited), documents: whole(data.documents), topics: whole(data.topics),
  });
}

/** The findings of one number, by pages, from the same records and the same state rule as the total (04-findings-list.sql). A page is not stored. */
export function readFindingsList(number, { limit = 12, after = null } = {}, client = supabase) {
  const value = String(number ?? "");
  if (!/^[1-9]\d{0,9}$/.test(value) || Number(value) > 2147483647 || !Number.isInteger(limit) || limit < 1 || limit > 40 || !(after === null || CURSOR.test(after))) return Promise.resolve(null);
  return readThrough(() => client.rpc("research_findings_list_v1", { p_number: Number(value), p_limit: limit, p_after: after }));
}

/** One finding, one of four states; every evidence beside it with its own. A finding never lends its approval to an evidence, and an evidence never to another. */
export const FINDING_STATES = Object.freeze({ approved: "אושר", partly: "אושר חלקית", awaiting: "ממתין", none: "ללא החלטה רשומה" });
const stateOf = evidence => {
  const has = state => evidence.some(e => e.state === state);
  return has("approved") ? (has("awaiting") ? "partly" : "approved") : has("awaiting") ? "awaiting" : "none";
};
const who = w => (w && SLUG.test(w.slug || "") && typeof w.name === "string" && publicCreditName(w.name) ? Object.freeze({ slug: w.slug, name: publicCreditName(w.name), href: writerHref(w.slug) }) : null);

/** A page of findings. If one item contradicts its own evidence, the whole page is null: a list that disagrees with the total is worse than no list. */
export function findingsListModel(data) {
  if (data?.version !== 1 || whole(data.number) === null || whole(data.findings) === null || !Array.isArray(data.items) || data.items.length > data.findings) return null;
  if (!(data.next === null || CURSOR.test(data.next || ""))) return null;
  const keys = new Set(), items = [];
  for (const i of data.items) {
    const evidence = Array.isArray(i?.evidence) ? i.evidence : [];
    if (!/^[0-9a-f]{32}$/.test(i?.key || "") || keys.has(i.key) || !evidence.length || !evidence.every(e => e && RESEARCH_SOURCES[e.source] && ["approved", "awaiting", "none"].includes(e.state)) || stateOf(evidence) !== i.state) return null;
    keys.add(i.key);
    items.push(Object.freeze({ key: i.key, text: String(i.text || ""), method: i.method || null, image: /^https:\/\//.test(i.image || "") ? i.image : null, at: i.at || null, state: i.state, label: FINDING_STATES[i.state],
      calc: i.calc === true, tree: i.tree || null, published: i.published === true, researchers: Object.freeze((i.researchers || []).map(who).filter(Boolean)),
      evidence: Object.freeze(evidence.map(e => Object.freeze({ source: e.source, sourceLabel: RESEARCH_SOURCES[e.source], state: e.state, label: FINDING_STATES[e.state], calc: e.calc === true, at: e.at || null, text: String(e.text || ""), origin: Object.freeze({ ...(e.origin || {}) }), who: who(e.who) }))) }));
  }
  return Object.freeze({ number: data.number, findings: data.findings, items: Object.freeze(items), next: data.next });
}

/** People and agents in one window, always as two separate layers. A layer the server does not send yet, or holds back under its floor, is null. */
export function activityLayers(pulse) {
  if (!pulseUsable(pulse)) return null;
  const floor = whole(pulse.threshold?.events) ?? 10, human = pulse.totals?.human || {}, agents = pulse.agents;
  const above = n => (whole(n) !== null && n >= floor ? n : null);
  const computes = above(human.computes), searches = above(human.els_searches);
  return Object.freeze({
    hours: pulse.hours, from: pulse.from, to: pulse.to,
    human: computes === null && searches === null ? null : Object.freeze({ computes, searches }),
    agents: agents && allWhole([agents.materials, agents.findings, agents.verified]) && agents.materials > 0
      ? Object.freeze({ materials: agents.materials, findings: agents.findings, verified: agents.verified }) : null,
  });
}

/** The frozen library snapshot {provenance, hours, cal, threadsByDay} continued with live whole days, in the SAME shape, so the figures that draw the
 * snapshot draw live data without a change. A reader that is not applied, or an answer that does not continue exactly this snapshot, returns the snapshot itself. */
export function continueRhythm(snapshot, live) {
  const frozen = snapshot?.provenance?.frozenAt;
  if (live?.version !== 1 || live.after !== frozen || !DAY.test(live.through || "") || live.through < frozen || whole(live.total) === null) return snapshot;
  const days = Object.entries(live.cal || {}), threads = Object.entries(live.threads || {});
  if (!days.every(([d, n]) => DAY.test(d) && d > frozen && d <= live.through && whole(n) !== null) || days.reduce((s, [, n]) => s + n, 0) !== live.total) return snapshot;
  if (!threads.every(([d, list]) => DAY.test(d) && d > frozen && d <= live.through && /^\d+(,\d+)*$/.test(list))) return snapshot;
  if (live.hours?.length !== 7 || !live.hours.every(row => row?.length === 24 && allWhole(row)) || live.hours.flat().reduce((s, n) => s + n, 0) !== live.total) return snapshot;
  return { ...snapshot,
    provenance: { ...snapshot.provenance, frozenAt: live.through, total: snapshot.provenance.total + live.total, live: true },
    hours: snapshot.hours.map((row, d) => row.map((n, h) => n + live.hours[d][h])),
    cal: { ...snapshot.cal, ...Object.fromEntries(days) }, threadsByDay: { ...snapshot.threadsByDay, ...Object.fromEntries(threads) } };
}
