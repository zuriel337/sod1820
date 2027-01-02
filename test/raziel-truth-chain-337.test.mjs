// One calculation truth along the chain: a model sentence that contradicts the verified value, or answers in another method
// than the one asked, never reaches the reader. The values are inputs to the code under test, not calculations made here.
import test from "node:test";
import assert from "node:assert/strict";
import { runAiAnalyze } from "./helpers/ai-analyze-handler.mjs";
import * as F from "./helpers/raziel-view-mode-fixtures.mjs";
import { buildRazielSessionRequest, normalizeRazielEvidenceSummary, prepareRazielSessionSubmission } from "../src/lib/research/razielSessionRequest2029.js";
import { resolveRazielFindingReference } from "../src/lib/research/razielFindingReference2029.js";
import { razielPublicFindingById, razielPublicFindingFacts, razielPublicFindings, razielPublicGraph, razielPublicSiteItemByRef, razielPublicSiteItems, razielSummaryWithFindings } from "../supabase/functions/_shared/razielSiteSources.js";
import { publicLibraryQuery2029 } from "../src/lib/research/publicLibraryContinuity2029.js";
import { createInitialRazielSessionState } from "../src/lib/research/razielSession2029.js";
import { buildRazielCalculationTruth, enforceRazielCalculationTruth } from "../src/lib/research/razielCalculationTruth.js";
import { buildRazielGroundedSourceComposer } from "../src/lib/research/razielGroundedSourceComposer.js";

const profile = (named, values, version = 1) => ({
  model_input: { calculation_expressions: [named], findings: [],
    calculation_profile: Object.entries(values).map(([key, value]) => ({ method_key: key, method_label: key, value, method_version: version })) },
});
const truth = (requestedMethod = null) => buildRazielCalculationTruth({
  reads: [{ expression: "אור", relatedExpression: "רז", projection: profile("אור", { "רגיל": 207, "מסתתר": 708 }),
    relatedProjection: profile("רז", { "רגיל": 207, "מסתתר": 998 }) }],
  materials: ["• אין סוף · רגיל = 207"],
  asked: { expression: "אור", requestedMethod },
});
const removed = (sentence, method = "מסתתר") => enforceRazielCalculationTruth({ answer: sentence }, truth(method)).removed
  .map((item) => `${item.words}|${item.value}`);

test("a value given to the wrong word or the wrong method is removed, however it is phrased", () => {
  for (const [sentence, bad] of [
    ["אור בשיטת מסתתר = 998.", "אור|998"], ["אור בשיטת אתבש = 708.", "אור|708"], ["אור = 207.", "אור|207"],
    ["רז = 998.", "רז|998"], ["אהבה = 207.", "אהבה|207"], ["207 = אור.", "אור|207"],
  ]) assert.deepEqual(removed(sentence), [bad], sentence);
  for (const sentence of [
    "אור בשיטת מסתתר = 708.", "ואור במסתתר עולה ל־708.", "אור בגימטריה 708.", "708 = אור.", "אור בשיטת רגיל = 207.",
    "אור = רז = 207 בשיטת רגיל.", "רז = 207 כמו אין סוף = 207.", "סך 1820+898 = 2718.", "אפשר לראות ש־207 חוזר.",
  ]) assert.deepEqual(removed(sentence), [], sentence);
  assert.deepEqual(removed("אור = 207.", null), []);
});

test("the asked method opens an answer that left it out, and the model's facts are held to the same values", () => {
  const out = enforceRazielCalculationTruth({
    answer: "אור = 207. זה רמז יפה.", follow_up_question: "ומה אם אור = 5?",
    facts: [{ label: "אור · רגיל", value: "207" }, { label: "אור · מסתתר", value: "207" }],
  }, truth("מסתתר")).contract;
  assert.equal(out.answer, "אור בשיטת מסתתר = 708 (חישוב מאומת).\n\nזה רמז יפה.");
  assert.deepEqual(out.facts, [{ label: "אור · רגיל", value: "207" }]);
  assert.equal(out.follow_up_question, null);
});

// The handler, end to end: an interpretive reading of a method question, with a model that swaps the method.
const BUNDLES = Object.freeze({
  researchBundleByExpression: { חכמה: F.expressionCrossingBundle("חכמה") },
  researchBundleByNumber: { 67: F.numberBundle(67) },
});
async function ask(question, answer) {
  const req = buildRazielSessionRequest({ question, state: createInitialRazielSessionState(), contextSnapshot: null,
    intelligenceLevel: "deep", viewMode: "exploratory" });
  return runAiAnalyze({
    answer: F.noMatchAnswer(), allowed: true, bearer: "synthetic-anon-key", ...BUNDLES,
    body: { subject: req.subject, facts: req.facts, context: req.context, again: req.again, visitor_id: "vtruthchain12345",
      intelligence_level: "deep", research_contract: req.researchContract, view_mode: "exploratory",
      ...(req.surfaceSemantic ? { surface_semantic: req.surfaceSemantic } : {}),
      ...(req.conversationResolution ? { conversation_resolution: req.conversationResolution } : {}) },
    modelResult: { text: JSON.stringify({ v: 1, agent: "raziel", answer, facts: [{ label: "חכמה · מסתתר", value: "73" }], suggested_paths: [] }),
      usage: { input_tokens: 10, output_tokens: 10 }, attempts: 1, degraded: false },
  });
}

test("a model that swaps the asked method is corrected before the reader, with one model call", async () => {
  const run = await ask("מה יש לך על המסתתר של חכמה", "חכמה בשיטת מסתתר = 73. זו קריאה מעניינת.");
  assert.equal(run.models.length, 1);
  const { answer, facts, plan_meta } = run.result.raziel;
  assert.match(answer, /^חכמה בשיטת מסתתר = 67 \(חישוב מאומת\)\./);
  assert.doesNotMatch(answer, /73/);
  assert.deepEqual(facts, []);
  assert.equal(plan_meta.calculation_truth.removed, 2);
});

// Identity along the conversation: the row a person points at is the row that is read again, under today's permission.
const OBJECT = "11111111-2222-4333-8444-0000000000aa";
const publicRow = { id: OBJECT, kind: "equality", statement: "ממצא ציבורי לבדיקה", terms: ["ביטוי"], value: 26, contributor: "חוקר לדוגמה",
  source: "channel_updates", source_ref: "channel_updates:x", status: "approved", privacy_scope: "public", meta: {} };

test("a pointed finding keeps its identity from the appendix to the next request", () => {
  const summary = normalizeRazielEvidenceSummary(razielSummaryWithFindings(null, [
    { id: OBJECT, statement: "ממצא ציבורי לבדיקה", value: 26, credit: "חוקר לדוגמה", status: "מאושר" }]));
  assert.equal(summary.findings[0].researchObjectId, OBJECT);
  const answer = { role: "raziel", text: "תשובה\n\n🔎 הממצאים\n• ממצא ציבורי לבדיקה", evidenceSummary: summary };
  const reference = resolveRazielFindingReference("תסביר את הממצא הראשון", [answer]);
  assert.equal(reference.researchObjectId, OBJECT);
  const sent = buildRazielSessionRequest({ question: reference.question, state: createInitialRazielSessionState(), referencedFinding: reference });
  assert.deepEqual(sent.referencedFinding, { research_object_id: OBJECT });
});

async function pointed(rows) {
  return runAiAnalyze({
    answer: F.noMatchAnswer(), allowed: true, bearer: "synthetic-anon-key",
    body: { subject: "מה זה 26", research_contract: "public-number-research-run-v1", referenced_finding: { research_object_id: OBJECT } },
    researchBundleByNumber: { 26: F.numberBundle(26) },
    extraRoute: ({ url }) => url.pathname === "/rest/v1/world_contributor_research_v2"
      ? new Response(JSON.stringify(url.searchParams.get("id") ? rows : []), { status: 200 }) : null,
  });
}

test("the pointed row is read again as a guest; a withdrawn one is said and not used", async () => {
  const shown = await pointed([publicRow]);
  const read = shown.calls.find((call) => call.url.includes(`id=eq.${OBJECT}`));
  assert.equal(read.headers.authorization, "Bearer synthetic-anon-key");
  assert.match(shown.result.raziel.answer, /^הפריט שהפנית אליו: ממצא ציבורי לבדיקה · .+ · קרדיט: חוקר לדוגמה\./);
  assert.doesNotMatch(shown.result.raziel.answer, /אינו זמין עוד/);
  for (const rows of [[], [{ ...publicRow, privacy_scope: "private" }], [{ ...publicRow, status: "candidate" }]]) {
    const gone = await pointed(rows);
    assert.match(gone.result.raziel.answer, /^הממצא שהפנית אליו אינו זמין עוד לציבור/);
    assert.doesNotMatch(JSON.stringify([gone.result, gone.models]), /ממצא ציבורי לבדיקה/);
  }
});

// General retrieval: what the site holds beside the research rows, each with identity, place and credit, only when open.
const guest = (tables) => async (path) => {
  const table = path.split("?")[0];
  tables.asked?.push(path);
  return tables[table] ?? [];
};

test("a named structure, an open book and a published cipher are retrieved with identity, place and credit", async () => {
  const asked = [];
  const cipher = { id: "c1", slug: "tzofen-lebdika", title: "צופן לבדיקה", search_term: "ביטוי", skip_distance: 50, direction: 1,
    author_name: "חוקר לדוגמה", status: "published", visibility: "public" };
  const items = await razielPublicSiteItems({ question: "מה יש על קוביית אמונה ועל דעת תבונות ועל 1820", terms: ["ביטוי"], numbers: [1820] },
    guest({ asked, site_flags: [{ key: "lock_books", enabled: false }, { key: "lock_book_daat_tevunot", enabled: false }],
      els_records: [cipher, { ...cipher, id: "c2", visibility: "private" }, { ...cipher, id: "c3", status: "pending" }] }));
  assert.ok(items.every((item) => item.ref && item.statement && item.fact));
  assert.ok(items.some((item) => item.ref.startsWith("spatial_model:") && item.credit));
  assert.ok(items.some((item) => item.ref === "product:book:daat-tevunot" && item.credit && /\/book\/daat-tevunot/.test(item.fact)));
  assert.deepEqual(items.filter((item) => item.ref.startsWith("els_records:")).map((item) => [item.ref, item.credit]), [["els_records:c1", "חוקר לדוגמה"]]);
  assert.match(items.find((item) => item.ref === "els_records:c1").fact, /\/codes\/tzofen-lebdika/);
  // The same two conditions as the public library, and nothing about the person beyond the published credit.
  const query = new URLSearchParams(asked.find((path) => path.startsWith("els_records")).split("?")[1]);
  const library = publicLibraryQuery2029({ kind: "codes" });
  assert.deepEqual([query.get("status"), query.get("visibility")], [`eq.${library.eq.status}`, `eq.${library.eq.visibility}`]);
  assert.doesNotMatch(query.get("select"), /owner|user|positions|note/);
  const summary = normalizeRazielEvidenceSummary(razielSummaryWithFindings(null, items));
  assert.ok(summary.findings.every((item) => item.sourceRef && item.findingId && !item.researchObjectId));
});

test("a book is open by the site's own rule, an unnamed structure is not offered, and a failed read adds nothing", async () => {
  const ask = (question, tables) => razielPublicSiteItems({ question, numbers: [] }, guest(tables));
  const book = "ספר על דעת תבונות", own = { key: "lock_book_daat_tevunot", enabled: false };
  assert.equal((await ask(book, { site_flags: [own] })).length, 1);
  assert.deepEqual(await ask(book, { site_flags: [] }), [], "an approved book waits for its own flag");
  assert.deepEqual(await ask(book, { site_flags: [own, { key: "lock_books", enabled: true }] }), [], "the Books are closed");
  assert.deepEqual(await ask(book, { site_flags: [{ ...own, enabled: true }] }), []);
  assert.deepEqual(await ask("על ספר הבהיר", { site_flags: [{ key: "lock_book_sefer_habahir", enabled: false }] }), [], "no recorded approval, no opening");
  assert.deepEqual(await ask("מה זה אמונה", {}), []);
  assert.deepEqual(await razielPublicSiteItems({ question: "מה יש על 26", numbers: [26] }, async () => { throw new Error("down"); }), []);
});

// Graph labels: the service context names nodes, and only those a guest may read reach a prompt.
test("a graph label passes only when a guest can read that node; a failed read passes none", async () => {
  const context = { rules: "ר", canonical: { capabilities: [], graph: [{ type: "topic", label: "ציבורי" }, { type: "topic", label: "פרטי" }, { type: "person", label: "ציבורי" }] } };
  const asked = [];
  const open = await razielPublicGraph(context, async (path) => { asked.push(path); return [{ type: "topic", label: "ציבורי" }]; });
  assert.deepEqual(open.canonical.graph, [{ type: "topic", label: "ציבורי" }]);
  assert.equal(open.rules, "ר");
  assert.match(asked[0], /^nodes\?select=label%2Ctype&label=in\./);
  assert.deepEqual((await razielPublicGraph(context, async () => { throw new Error("down"); })).canonical.graph, []);
  assert.deepEqual((await razielPublicGraph(context, async () => null)).canonical.graph, []);
  const none = { canonical: { graph: [] } };
  assert.equal(await razielPublicGraph(none, async () => assert.fail("no read for an empty graph")), none);
});

test("the handler keeps an unreadable node label out of the model prompt", async () => {
  const run = await runAiAnalyze({
    answer: F.noMatchAnswer(), allowed: true, bearer: "synthetic-anon-key",
    body: { subject: "מה משמעות הביטוי אור וגילוי" },
    metatron: { canonical: { graph: [{ type: "topic", label: "צומת-גלוי" }, { type: "topic", label: "צומת-סגור" }] } },
    extraRoute: ({ url }) => url.pathname === "/rest/v1/nodes"
      ? new Response(JSON.stringify([{ type: "topic", label: "צומת-גלוי" }]), { status: 200 }) : null,
  });
  const read = run.calls.find((call) => call.name === "nodes");
  assert.equal(read.headers.authorization, "Bearer synthetic-anon-key");
  const prompt = JSON.stringify(run.models.map((model) => [model.system, model.user]));
  assert.match(prompt, /צומת-גלוי/);
  assert.doesNotMatch(prompt, /צומת-סגור/);
});

// Moving between rooms: the thread is one, and a pointed finding stays itself whatever the new room shows.
test("a finding pointed at from another room keeps its identity and does not take the room's subject", () => {
  const summary = normalizeRazielEvidenceSummary(razielSummaryWithFindings(null, [
    { id: OBJECT, statement: "ממצא ציבורי לבדיקה", value: 26, credit: "חוקר לדוגמה", status: "מאושר" }]));
  const state = { ...createInitialRazielSessionState(),
    thread: [{ role: "user", text: "מה זה ביטוי" }, { role: "raziel", text: "תשובה\n• ממצא ציבורי לבדיקה", evidenceSummary: summary }] };
  const rooms = [
    { subject: { type: "number", id: "999", label: "999", href: "/number/999" }, lens: "number", dimensions: {} },
    { subject: { type: "post", id: "5", label: "מאמר אחר", href: "/post/other" }, lens: "post", dimensions: {} },
  ];
  for (const researchContext of rooms) {
    const out = prepareRazielSessionSubmission({ question: "תסביר את הממצא הראשון", state, researchContext,
      startedAt: "2027-01-02T00:00:00.000Z", createTurnId: () => "t1" });
    assert.deepEqual(out.request.referencedFinding, { research_object_id: OBJECT }, researchContext.lens);
    assert.equal(out.request.subject, "מה זה 26");
    assert.match(out.turn.question, /ממצא ציבורי לבדיקה/);
    assert.doesNotMatch(JSON.stringify([out.request.subject, out.request.conversationResolution]), /999|מאמר אחר/);
  }
});

test("a pointed cipher or book is read again by its own reference, and closed means gone", async () => {
  const cipher = { id: "33333333-2222-4333-8444-0000000000bb", slug: "tzofen", title: "צופן לבדיקה", search_term: "ביטוי", skip_distance: 50,
    author_name: "חוקר לדוגמה", status: "published", visibility: "public" };
  const ref = `els_records:${cipher.id}`;
  const summary = normalizeRazielEvidenceSummary(razielSummaryWithFindings(null,
    await razielPublicSiteItems({ question: "מה יש", terms: ["ביטוי"] }, guest({ els_records: [cipher] }))));
  const reference = resolveRazielFindingReference("תסביר את הממצא הראשון", [{ role: "raziel", text: "תשובה\n• צופן", evidenceSummary: summary }]);
  assert.deepEqual([reference.ref, reference.question], [ref, "הסבר את צופן «צופן לבדיקה» · דילוג 50"]);
  const sent = buildRazielSessionRequest({ question: reference.question, state: createInitialRazielSessionState(), referencedFinding: reference });
  assert.deepEqual(sent.referencedFinding, { finding_ref: ref });

  assert.equal((await razielPublicSiteItemByRef(ref, guest({ els_records: [cipher] }))).ref, ref);
  assert.equal(await razielPublicSiteItemByRef(ref, guest({ els_records: [{ ...cipher, visibility: "private" }] })), null);
  assert.equal((await razielPublicSiteItemByRef("product:book:ahavat-torah", guest({}))).ref, "product:book:ahavat-torah");
  assert.equal(await razielPublicSiteItemByRef("product:book:ahavat-torah", guest({ site_flags: [{ key: "lock_books", enabled: true }] })), null);
  for (const bad of ["els_records:1 or 1=1", "nodes:x", "", null]) assert.equal(await razielPublicSiteItemByRef(bad, async () => assert.fail("no read")), null);
});

// Review 8b6aad5b (A06, A04): the body and the appendix come from one comparison, in the method asked and no other.
const side = (named, values) => ({ ...profile(named, values), guards: { existing_result_bundle_is_authority: true } });
const searched = { key: "crossings", status: "negative_result", negative_result: { searched: true }, access_filtered: { count: 0 } };
function pair(first, second, firstValues, secondValues, findings = []) {
  const projection = side(first, firstValues);
  projection.model_input.capabilities = [searched];
  projection.model_input.findings = findings;
  return buildRazielGroundedSourceComposer([{ subject: { type: "expression", value: first, relatedExpression: second, requestedMethod: "מסתתר" },
    projection, relatedProjection: side(second, secondValues) }]);
}

test("a value equal only in another method is never offered, in either order, and both asked values are said", () => {
  const a = { "רגיל": 78, "מסתתר": 54 }, b = { "רגיל": 84, "מסתתר": 78 };
  for (const [first, second, x, y] of [["אור", "רז", a, b], ["רז", "אור", b, a]]) {
    const { direct_answer, evidence_summary } = pair(first, second, x, y);
    assert.equal(direct_answer.kind, "exact_expression_relation_negative");
    assert.ok(direct_answer.answer.startsWith(
      `בשיטת מסתתר לא נמצא שוויון ערכים בין ${first} לבין ${second} (${first} = ${x["מסתתר"]}, ${second} = ${y["מסתתר"]})`), direct_answer.answer);
    assert.doesNotMatch(direct_answer.answer, /רגיל|84/);
    assert.deepEqual(direct_answer.facts.map((fact) => fact.value), [String(x["מסתתר"]), String(y["מסתתר"])]);
    assert.deepEqual(evidence_summary.calculations.map((row) => [row.method, row.value]), [["מסתתר", x["מסתתר"]], ["מסתתר", y["מסתתר"]]]);
  }
});

// Review 8b6aad5b (B06): the source travels with the finding, and only as a publication a guest can read now.
const OPEN_POST = "aaaaaaaa-1111-4222-8333-bbbbbbbbbbbb", CLOSED_POST = "cccccccc-1111-4222-8333-dddddddddddd";
const sourced = (id, source_ref, contributor = "חוקר לדוגמה") => ({ ...publicRow, id, source_ref, contributor });

test("a source is handed on only when a guest can read it, and one wording keeps every identity behind it", async () => {
  const rows = [sourced(OBJECT, `channel_updates:${OPEN_POST}#batch3:label`),
    sourced("11111111-2222-4333-8444-0000000000ab", `channel_updates:${CLOSED_POST}`, "חוקר נוסף"),
    sourced("11111111-2222-4333-8444-0000000000ac", "wa_bot_log:17+wa_deep_queue:3#batch1")];
  const asked = [];
  const items = await razielPublicFindings({ numbers: [26] },
    guest({ asked, world_contributor_research_v2: rows, channel_updates: [{ id: OPEN_POST }] }));
  assert.equal(items.length, 1);
  assert.deepEqual(items[0].also_ids, rows.slice(1).map((row) => row.id));
  assert.equal(items[0].credit, "חוקר לדוגמה, חוקר נוסף");
  assert.deepEqual(items[0].source_refs, [`channel_updates:${OPEN_POST}`]);
  assert.doesNotMatch(asked.find((path) => path.startsWith("channel_updates")), /wa_bot_log|batch/);
  const facts = razielPublicFindingFacts(items);
  assert.match(facts, new RegExp(`מקור: /world\\?view=source-occurrence&sourceRef=channel_updates%3A${OPEN_POST}`));
  assert.doesNotMatch(facts + JSON.stringify(items), new RegExp(`${CLOSED_POST}|wa_bot_log|batch3`));
  const [row] = normalizeRazielEvidenceSummary(razielSummaryWithFindings(null, items)).findings;
  assert.deepEqual([row.sourceRef, row.methodVersionStatus, row.alsoResearchObjectIds.length],
    [`channel_updates:${OPEN_POST}`, "not_recorded", 2]);
  // An unreadable publication list leaves the finding and drops the source.
  const without = await razielPublicFindingById(OBJECT, async (path) => {
    if (path.startsWith("channel_updates")) throw new Error("down");
    return [rows[0]];
  });
  assert.equal(without.id, OBJECT);
  assert.equal(without.source_ref, undefined);
});

test("asking for the source without pointing reads the one finding that was shown, and asks when there are several", () => {
  const answer = (...items) => ({ role: "raziel", text: "תשובה", evidenceSummary: normalizeRazielEvidenceSummary(razielSummaryWithFindings(null, items)) });
  const item = (id, statement) => ({ id, statement, value: 26, credit: "", status: "מאושר" });
  for (const question of ["מה המקור?", "ומה המקור של זה?", "מאיפה זה לקוח?", "מי כתב את זה?"]) {
    const reference = resolveRazielFindingReference(question, [answer(item(OBJECT, "ממצא ציבורי לבדיקה"))]);
    assert.deepEqual([reference.type, reference.researchObjectId], ["resolved", OBJECT], question);
  }
  assert.equal(resolveRazielFindingReference("מה המקור?",
    [answer(item(OBJECT, "ממצא א"), item("11111111-2222-4333-8444-0000000000ab", "ממצא ב"))]).type, "finding_clarify");
  assert.equal(resolveRazielFindingReference("מה המקור?", [{ role: "raziel", text: "תשובה" }]), null);
  assert.equal(resolveRazielFindingReference("מה המקור של השם אור?", [answer(item(OBJECT, "ממצא ציבורי לבדיקה"))]), null);
});
