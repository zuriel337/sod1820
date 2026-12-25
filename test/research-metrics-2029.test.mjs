// Package 20A: the shared research metrics. One count per finding, five separate stages, people and agents apart, and nothing drawn from a reader that is not applied.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { buildPublicReadingWorker } from "../public-reading-deploy/transport.js";
import {
  RESEARCH_STAGES, RESEARCH_METRICS, RESEARCH_SOURCES, readFindings, readCommunityRhythm, forgetResearchMetrics, findingsModel, activityLayers, continueRhythm, readFindingsList, findingsListModel, FINDING_STATES,
} from "../src/lib/research/researchMetrics2029.js";

const sql = readFileSync(new URL("../supabase/proposed/research-activity-layers-337-20261224/03-shared-readers.sql", import.meta.url), "utf8");
const answer = (over = {}) => ({ version: 1, scope: "all", ref: null, generated_at: "2026-12-24T08:00:00Z", latest_at: "2026-12-23T08:00:00Z", records: 12, findings: 8,
  stages: { intake: 8, calc: 4, research: 4, tree: 1, promo: 6 }, partly_approved: 1, awaiting_research: 1, no_review: 2, evidence: { approved: 7, awaiting: 2, no_review: 3 }, relations: 1, in_several_sources: 2,
  sources: { research: 4, words: 3, ciphers: 2, contributions: 1 }, added: { day: 1, week: 2, month: 5 }, credited: 7, documents: 2, topics: 3,
  researchers: [{ slug: "aleph", name: "חוקר א", findings: 5, research: 3, partly: 1, promo: 4 }], ...over });
const client = (reply, calls = []) => ({ calls, rpc: async (name, args) => { calls.push([name, args]); return reply; } });

test("the stages are the community gateway's five ids in its order, and the server sends exactly them", () => {
  assert.deepEqual(RESEARCH_STAGES.map(s => s.id), ["intake", "calc", "research", "tree", "promo"]);
  const sent = (key, next) => [...sql.slice(sql.indexOf(`'${key}', jsonb_build_object(`), sql.indexOf(`'${next}',`)).matchAll(/'(\w+)', count/g)].map(m => m[1]);
  assert.deepEqual(sent("stages", "partly_approved"), RESEARCH_STAGES.map(s => s.id));
  assert.deepEqual(sent("sources", "added"), Object.keys(RESEARCH_SOURCES));
});

test("one source per metric, and every metric belongs to one of the three layers", () => {
  const seen = new Set();
  for (const [key, m] of Object.entries(RESEARCH_METRICS)) {
    assert.ok(["human", "agents", "wealth"].includes(m.layer), key);
    assert.ok(m.label && m.unit && m.reader, key);
    const place = m.reader + "|" + m.path; assert.ok(!seen.has(place), key + " repeats a source"); seen.add(place);
  }
  assert.equal(RESEARCH_METRICS.researchersOf.reader, "entity_collective_count");
});

test("the model keeps stages apart and never sums the overlapping sources", () => {
  const m = findingsModel(answer());
  assert.equal(m.findings, 8);
  assert.deepEqual(m.stages.map(s => s.count), [8, 4, 4, 1, 6]);
  assert.deepEqual([m.partly, m.awaiting, m.noReview, m.stages[2].count + m.partly + m.awaiting + m.noReview], [1, 1, 2, 8]); // one state per finding
  assert.deepEqual(m.evidence, { approved: 7, awaiting: 2, noReview: 3 }); // and one state per record: 12
  assert.equal(m.sources.reduce((n, s) => n + s.count, 0), 10); // more than the 8 findings: two are kept by two sources
  assert.deepEqual(m.researchers, [{ slug: "aleph", name: "חוקר א", href: "/community/researcher/aleph", findings: 5, approved: 3, partly: 1, published: 4 }]);
  const empty = findingsModel(answer({ scope: "number", ref: "7", records: 0, findings: 0, partly_approved: 0, awaiting_research: 0, no_review: 0, evidence: { approved: 0, awaiting: 0, no_review: 0 }, stages: { intake: 0, calc: 0, research: 0, tree: 0, promo: 0 }, researchers: undefined }));
  assert.deepEqual(findingsModel(answer({ by_topic: [{ slug: "t", findings: 2, research: 1, partly: 1 }, { slug: "bad/x", findings: 1, research: 0, partly: 0 }, { slug: "u", findings: 9, research: 0, partly: 0 }] })).byTopic, [{ slug: "t", findings: 2, approved: 1, partly: 1 }]);
  assert.equal(empty.findings, 0); assert.deepEqual(empty.researchers, []);
});

test("an answer that does not add up is refused whole", () => {
  for (const bad of [null, {}, answer({ version: 2 }), answer({ scope: "x" }), answer({ findings: -1 }), answer({ findings: 9 }), answer({ records: 7 }),
    answer({ stages: { intake: 8, calc: 9, research: 4, tree: 1, promo: 6 } }), answer({ stages: { intake: 8, calc: 4, research: 4, tree: 1 } }),
    answer({ sources: { research: 4 } }), answer({ awaiting_research: "1" }), answer({ awaiting_research: 2 }), answer({ partly_approved: undefined }), answer({ partly_approved: 0 }), answer({ evidence: undefined }), answer({ evidence: { approved: 8, awaiting: 2, no_review: 3 } }), answer({ no_review: undefined }), answer({ added: { day: 1 } })]) assert.equal(findingsModel(bad), null);
  assert.deepEqual(findingsModel(answer({ researchers: [{ slug: "a/b", name: "x", findings: 1, research: 1, partly: 0, promo: 1 }, { slug: "ok", name: " ", findings: 1, research: 1, partly: 0, promo: 1 }] })).researchers, []);
});

test("before the SQL is applied (PGRST202 / 404) or on any failure: null, no invented zero, and the next call asks again", async () => {
  for (const reply of [{ data: null, error: { code: "PGRST202" } }, { data: null, error: { status: 404 } }, { data: null, error: { code: "42501" } }]) {
    forgetResearchMetrics();
    const c = client(reply);
    assert.equal(findingsModel(await readFindings("all", null, c)), null);
    assert.equal(await readCommunityRhythm("2026-12-23", c), null);
    await readFindings("all", null, c);
    assert.deepEqual(c.calls.map(x => x[0]), ["research_findings_v1", "community_rhythm_v1", "research_findings_v1"]);
  }
});

test("equal questions share one request; each scope is its own; a malformed question never leaves the browser", async () => {
  forgetResearchMetrics();
  const c = client({ data: answer(), error: null });
  await Promise.all([readFindings("all", null, c), readFindings("all", null, c), readFindings("number", 358, c), readFindings("number", "358", c), readFindings("researcher", "aleph", c)]);
  assert.deepEqual(c.calls.map(x => x[1]), [{ p_scope: "all", p_ref: null }, { p_scope: "number", p_ref: "358" }, { p_scope: "researcher", p_ref: "aleph" }]);
  for (const [scope, ref] of [["all", "1"], ["number", null], ["number", "0"], ["number", "3.5"], ["number", "9999999999"], ["researcher", ""], ["researcher", "a/b"], ["researcher", null], ["people", "1"]]) {
    assert.equal(await readFindings(scope, ref, c), null);
  }
  assert.equal(await readCommunityRhythm("yesterday", c), null);
  assert.equal(c.calls.length, 3);
});

const pulse = over => ({ version: 1, state: "measured", hours: 168, from: "a", to: "b", threshold: { events: 10, sessions: 5 }, totals: { human: { computes: 40, els_searches: 9 }, unknown: { computes: 500 } }, ...over });
test("people and agents stay two layers; the floor holds; unknown visitors are not people", () => {
  assert.deepEqual(activityLayers(pulse()), { hours: 168, from: "a", to: "b", human: { computes: 40, searches: null }, agents: null });
  assert.deepEqual(activityLayers(pulse({ agents: { materials: 3, findings: 2, verified: 1 } })).agents, { materials: 3, findings: 2, verified: 1 });
  assert.equal(activityLayers(pulse({ agents: { materials: 0, findings: 0, verified: 0 } })).agents, null);
  assert.equal(activityLayers(pulse({ totals: { human: { computes: 9, els_searches: 0 } } })).human, null);
  assert.equal(activityLayers({ version: 1, state: "refreshing" }), null);
});

const grid = (cells = {}) => Array.from({ length: 7 }, (_, d) => Array.from({ length: 24 }, (_, h) => cells[d + ":" + h] || 0));
const snapshot = { provenance: { frozenAt: "2026-12-23", total: 5, kind: "real" }, hours: grid({ "0:9": 5 }), cal: { "2026-12-23": 5 }, threadsByDay: { "2026-12-23": "4" } };
const live = over => ({ version: 1, after: "2026-12-23", through: "2026-12-25", total: 3, hours: grid({ "0:9": 1, "4:10": 2 }), cal: { "2026-12-24": 2, "2026-12-25": 1 }, threads: { "2026-12-24": "1,0" }, ...over });
test("the frozen figures continue with live days in the same shape", () => {
  const next = continueRhythm(snapshot, live());
  assert.deepEqual(Object.keys(next).sort(), Object.keys(snapshot).sort());
  assert.equal(next.provenance.frozenAt, "2026-12-25"); assert.equal(next.provenance.total, 8);
  assert.equal(next.hours[0][9], 6); assert.equal(next.hours[4][10], 2);
  assert.equal(next.hours.flat().reduce((a, b) => a + b, 0), 8);
  assert.deepEqual(next.cal, { "2026-12-23": 5, "2026-12-24": 2, "2026-12-25": 1 });
  assert.equal(next.threadsByDay["2026-12-24"], "1,0");
  assert.equal(snapshot.hours[0][9], 5, "the snapshot itself is not changed");
});

test("an answer that does not continue exactly this snapshot leaves the snapshot as it is, so no day is counted twice", () => {
  for (const bad of [null, live({ after: "2026-12-22" }), live({ total: 4 }), live({ cal: { "2026-12-23": 2, "2026-12-25": 1 } }), live({ cal: { "2026-12-24": 2, "2026-12-26": 1 } }),
    live({ threads: { "2026-12-24": "1;0" } }), live({ hours: grid({ "0:9": 1 }) }), live({ hours: [] })]) assert.equal(continueRhythm(snapshot, bad), snapshot);
});

test("the deploy-order entries name real files", () => {
  const root = new URL("../", import.meta.url), read = path => readFileSync(new URL(path, root), "utf8");
  const entries = JSON.parse(read("supabase/proposed/APPLY-BEFORE-DEPLOY.json")).apply_before_deploy.filter(e => e.degradation_test === "test/research-metrics-2029.test.mjs");
  assert.deepEqual(entries.map(e => e.rpc), ["research_findings_v1", "community_rhythm_v1", "research_findings_list_v1"]);
  for (const e of entries) {
    assert.match(read(e.sql), new RegExp("create function public\\." + e.rpc + "\\(", "i"));
    assert.match(read(e.rollback_sql), new RegExp("drop function (if exists )?public\\." + e.rpc, "i"));
    assert.match(read(e.degradation_test), new RegExp(e.rpc));
  }
});

// --- the list beside the total (04-findings-list.sql)
const list = readFileSync(new URL("../supabase/proposed/research-activity-layers-337-20261224/04-findings-list.sql", import.meta.url), "utf8");
const K = c => c.repeat(32);
const ev = (source, state, over = {}) => ({ source, state, calc: false, at: "2026-12-24T08:00:00Z", text: "שלום = 376", origin: { kind: "message", channel: "x" }, who: { slug: "aleph", name: "חוקר א" }, ...over });
const item = (key, state, evidence, over = {}) => ({ key: K(key), text: "שלום = 376", method: null, image: null, at: "2026-12-24T08:00:00Z", state, calc: false, tree: null, published: false, sources: ["research"], researchers: [{ slug: "aleph", name: "חוקר א" }], evidence, ...over });
const page = (items, over = {}) => ({ version: 1, number: 376, findings: items.length, items, next: null, ...over });

test("the list writes no rule of its own: what counts and what state it has come only from the shared core", () => {
  const code = list.replace(/--[^\n]*/g, "");
  assert.match(code, /from public\.fn_research_finding_records_v1\(p_number\)/);
  assert.match(code, /public\.fn_research_finding_state_v1\(bool_or\(research\), bool_or\(waits\)\)/);
  for (const rule of [/privacy_scope/, /private_reason/, /research_state/, /personal_scope/, /is_published/, /held_at/, /visibility/, /'candidate'/, /torat-haremez/]) assert.doesNotMatch(code, rule);
  const grants = code.match(/grant execute[^;]+;/g); assert.equal(grants.length, 1); assert.match(grants[0], /research_findings_list_v1\(integer, integer, text\) to anon, authenticated/);
});

test("a finding has one state and every evidence keeps its own", () => {
  const m = findingsListModel(page([item("a", "partly", [ev("research", "approved"), ev("words", "awaiting")]), item("b", "approved", [ev("research", "approved"), ev("ciphers", "none")]), item("c", "none", [ev("ciphers", "none")])]));
  assert.deepEqual(m.items.map(i => i.label), [FINDING_STATES.partly, FINDING_STATES.approved, FINDING_STATES.none]);
  assert.deepEqual(m.items[0].evidence.map(e => e.state), ["approved", "awaiting"]);
  assert.equal(m.items[0].researchers[0].href, "/community/researcher/aleph");
});

test("a page that contradicts its evidence, repeats a finding or is malformed is refused whole", () => {
  const good = item("a", "awaiting", [ev("research", "awaiting")]);
  assert.ok(findingsListModel(page([good])));
  for (const bad of [null, page([good], { version: 2 }), page([{ ...good, state: "approved" }]), page([good, good]), page([{ ...good, evidence: [] }]), page([{ ...good, evidence: [ev("other", "awaiting")] }]), page([{ ...good, key: "x" }]), page([good], { findings: 0 }), page([good], { next: "x" }), page([good], { next: undefined })]) assert.equal(findingsListModel(bad), null);
  assert.equal(findingsListModel(page([{ ...good, image: "javascript:1" }])).items[0].image, null);
});

test("the list asks only a well-formed question, stores nothing, and answers null before the SQL is applied", async () => {
  const c = client({ data: null, error: { code: "PGRST202" } });
  for (const [n, o] of [[0], ["1;x"], [2147483648], [376, { limit: 0 }], [376, { limit: 41 }], [376, { after: "x" }]]) assert.equal(await readFindingsList(n, o, c), null);
  assert.equal(c.calls.length, 0);
  assert.equal(findingsListModel(await readFindingsList(376, {}, c)), null); await readFindingsList(376, { limit: 40, after: "1798000000000000|" + K("a") }, c);
  assert.deepEqual(c.calls, [["research_findings_list_v1", { p_number: 376, p_limit: 12, p_after: null }], ["research_findings_list_v1", { p_number: 376, p_limit: 40, p_after: "1798000000000000|" + K("a") }]]);
});

test("the public worker lets through exactly the questions this module asks, and nothing beside them", async () => {
  const listeners = {}, sent = [];
  vm.runInNewContext(buildPublicReadingWorker("a".repeat(40), { anonKey: "synthetic" }), { self: { location: { origin: "https://sod1820.co.il" }, skipWaiting() {}, clients: { claim: async () => {}, get: async () => ({ type: "window", url: "https://sod1820.co.il/world" }) },
    addEventListener: (name, handler) => { listeners[name] = handler; } }, URL, Response, Request, Set, Map, JSON, Date, fetch: async (...a) => { sent.push(a); return new Response("{}", { status: 200 }); } });
  const ask = async (rpc, body) => { let pending; const request = new Request("https://linswmnnkjxvweumprav.supabase.co/rest/v1/rpc/" + rpc, { method: "POST", body: JSON.stringify(body) });
    Object.defineProperty(request, "destination", { value: "" }); listeners.fetch({ request, clientId: "window", respondWith(v) { pending = v; } }); return (await pending).status; };
  forgetResearchMetrics();
  const asked = []; const c = { rpc: async (name, args) => { asked.push([name, args]); return { data: null, error: { status: 404 } }; } };
  await readFindings("all", null, c); await readFindings("number", 358, c); await readFindings("researcher", "חוקר-א", c); await readCommunityRhythm("2026-12-23", c); await readFindingsList(358, {}, c); await readFindingsList(358, { limit: 40, after: "1|" + K("a") }, c);
  assert.equal(asked.length, 6);
  for (const [rpc, body] of asked) assert.equal(await ask(rpc, body), 200, rpc);
  for (const [rpc, body] of [["research_findings_v1", {}], ["research_findings_v1", { p_scope: "all", p_ref: "x" }], ["research_findings_v1", { p_scope: "number", p_ref: 358 }], ["research_findings_v1", { p_scope: "number", p_ref: "1;x" }], ["research_findings_v1", { p_scope: "all", p_ref: null, x: 1 }],
    ["research_findings_list_v1", { p_number: 358, p_limit: 41, p_after: null }], ["research_findings_list_v1", { p_number: 358 }], ["research_findings_list_v1", { p_number: 0, p_limit: 1, p_after: null }], ["community_rhythm_v1", { p_after: null }],
    ["fn_research_finding_records_v1", { p_number: 358 }], ["fn_research_open_findings_v1", {}]]) assert.equal(await ask(rpc, body), 403, rpc + JSON.stringify(body));
  assert.equal(sent.length, 6);
});
