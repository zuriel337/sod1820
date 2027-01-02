// Review b640c436, part B: a pair appendix shows both sides in the method asked, a value of 0 is kept, an unknown method version is
// never an equality, a question on its own topic leaves the room's finding behind, and a pointed row of a pair asks about both.
// The values are inputs to the code under test, not calculations made here.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runAiAnalyze, toolAnswer, UID, USER_JWT } from "./helpers/ai-analyze-handler.mjs";
import { buildRazielGroundedSourceComposer } from "../src/lib/research/razielGroundedSourceComposer.js";
import { resolveRazielFindingReference } from "../src/lib/research/razielFindingReference2029.js";
import {
  buildRazielSessionRequest, createRazielRequestContextSnapshot, normalizeRazielEvidenceSummary,
} from "../src/lib/research/razielSessionRequest2029.js";
import { razielPublicFindingFacts, razielPublicFindings, razielSummaryWithFindings } from "../supabase/functions/_shared/razielSiteSources.js";

const projection = (named, values, version = 1) => ({
  model_input: {
    calculation_expressions: [named],
    findings: [],
    capabilities: [{ key: "crossings", status: "negative_result", negative_result: { searched: true }, access_filtered: { count: 0 } }],
    calculation_profile: Object.entries(values).map(([key, value]) => ({ method_key: key, method_label: key, value, ...(version ? { method_version: version } : {}) })),
  },
  guards: { existing_result_bundle_is_authority: true },
});
const compose = (first, second, requestedMethod) => buildRazielGroundedSourceComposer([{
  subject: { type: "expression", value: "אור", relatedExpression: "רז", ...(requestedMethod ? { requestedMethod } : {}) },
  projection: first, relatedProjection: second,
}]);
const rows = (out) => out.evidence_summary.calculations.map((row) => [row.expression, row.method, row.value, row.partner, Boolean(row.href)]);

test("a pair appendix lists both sides, method beside method, and only the method that was asked", () => {
  const values = { "רגיל": 207, "מסתתר": 708, "גדול": 207 };
  const other = { "רגיל": 207, "מסתתר": 998, "גדול": 207 };
  assert.deepEqual(rows(compose(projection("אור", values), projection("רז", other), "מסתתר")),
    [["אור", "מסתתר", 708, "רז", true], ["רז", "מסתתר", 998, "אור", true]]);
  assert.deepEqual(rows(compose(projection("אור", values), projection("רז", other))).map((row) => row.slice(0, 2)),
    [["אור", "רגיל"], ["רז", "רגיל"], ["אור", "מסתתר"], ["רז", "מסתתר"], ["אור", "גדול"], ["רז", "גדול"]]);
});

test("a value of 0 stays in the appendix without a number page, on the server and in the session", () => {
  const out = compose(projection("אור", { "קטן": 0 }), projection("רז", { "קטן": 9 }), "קטן");
  assert.deepEqual(rows(out), [["אור", "קטן", 0, "רז", false], ["רז", "קטן", 9, "אור", true]]);
  const kept = normalizeRazielEvidenceSummary(out.evidence_summary).calculations;
  assert.deepEqual(kept.map((row) => [row.value, row.href ?? null, row.partner]), [[0, null, "רז"], [9, "/2029/number/9", "אור"]]);
  assert.match(out.direct_answer.answer, /^בשיטת קטן לא נמצא שוויון ערכים/);
});

test("an unknown method version is never stated as an equality", () => {
  const out = compose(projection("אור", { "רגיל": 207 }), projection("רז", { "רגיל": 207 }, null));
  assert.equal(out.direct_answer.kind, "exact_expression_relation_unverified");
});

const snapshot = createRazielRequestContextSnapshot({
  lens: "world",
  subject: { type: "finding", id: "f1", label: "ציון = 156", href: "/world?finding=f1" },
  selection: { entityType: "finding", entityId: "f1", findingId: "f1" },
  dimensions: { sourceRef: "channel_updates:1", surfaceFocus: { type: "finding", id: "f1", label: "ציון" } },
}, {}, "2027-01-02T00:00:00.000Z");
const sent = (question) => {
  const request = buildRazielSessionRequest({ question, state: { thread: [] }, contextSnapshot: snapshot, facts: "קוראים עכשיו: מקור" });
  return { finding: JSON.stringify(request.surfaceSemantic ?? {}).includes("f1"), facts: request.facts };
};

test("a question on a topic of its own leaves the room's finding and source behind", () => {
  for (const question of ["מה זה קוביית אמונה", "ספר לי על קוביית אמונה", "מה הקשר בין אמונה לגאולה", "מי כתב את ספר הזוהר"]) {
    assert.deepEqual(sent(question), { finding: false, facts: "קוראים עכשיו: מקור" }, question);
  }
});

test("a follow-up, a pointer or the finding's own word keeps the finding", () => {
  for (const question of ["תסביר את הממצא", "למה זה חשוב", "מה המשמעות", "מה המשמעות של ציון", "מה זה 156", "ומה לגבי גאולה"]) {
    assert.equal(sent(question).finding, true, question);
  }
});

test("pointing at a row of a compared pair asks about both sides in that method", () => {
  const out = compose(projection("אור", { "מסתתר": 708 }), projection("רז", { "מסתתר": 998 }), "מסתתר");
  const answer = { role: "raziel", text: "תשובה\n\n🔎 הממצאים\n• אור · מסתתר = 708 · חישוב מאומת\n• רז · מסתתר = 998 · חישוב מאומת",
    evidenceSummary: normalizeRazielEvidenceSummary(out.evidence_summary) };
  assert.equal(resolveRazielFindingReference("תעמיק בנקודה השנייה", [answer]).question, "מה הקשר בין רז לבין אור בשיטת מסתתר");
});

// Part C: approved public findings are read as a guest, under the World's display rule, with identity, credit and status.
const row = (over) => ({ id: "r1", kind: "equality", statement: "ממצא לבדיקה", terms: ["ביטוי"], value: 26, contributor: "חוקר לדוגמה",
  source: "channel_updates", source_ref: "channel_updates:x", status: "approved", privacy_scope: "public", meta: {}, ...over });

test("only approved public rows that pass the display rule are shown, each with identity, credit and status", async () => {
  const asked = [];
  const found = await razielPublicFindings({ terms: ["ביטוי", 'x"){', "אבג,דהו"], numbers: [26, 0, 26] }, async (path) => {
    asked.push(new URLSearchParams(path.split("?")[1]));
    return [row(), row({ id: "r2", statement: "מועמד", status: "candidate" }), row({ id: "r3", statement: "פרטי", privacy_scope: "private" }),
      row({ id: "r4", statement: "פנו אל someone@example.com" }), row({ id: "r5", statement: "ממצא שני", status: "canonical" }),
      row({ id: "r6", statement: "אישי", meta: { ext: { personal_scope: { scope: "person_only" } } } })];
  });
  assert.equal(asked[0].get("or"), '(value.in.(26),terms.ov.{"ביטוי","אבג דהו"})');
  assert.deepEqual([asked[0].get("status"), asked[0].get("privacy_scope")], ["in.(approved,canonical)", "eq.public"]);
  assert.deepEqual(found.map((item) => [item.id, item.credit, Boolean(item.status)]), [["r1", "חוקר לדוגמה", true], ["r5", "חוקר לדוגמה", true]]);
  assert.match(razielPublicFindingFacts(found), /ממצא לבדיקה · .+ · קרדיט: חוקר לדוגמה · מזהה r1/);
  const summary = razielSummaryWithFindings(null, found);
  assert.deepEqual(normalizeRazielEvidenceSummary(summary).findings.map((item) => [item.label, item.lane, item.value]),
    [["ממצא לבדיקה", "source_claim", 26], ["ממצא שני", "source_claim", 26]]);
  assert.match(normalizeRazielEvidenceSummary(summary).findings[0].sourceName, /^חוקר לדוגמה · /);
});

test("nothing named, a failed read or an odd answer adds nothing", async () => {
  let reads = 0;
  assert.deepEqual(await razielPublicFindings({ terms: ["abc"], numbers: [0] }, async () => { reads += 1; return []; }), []);
  assert.equal(reads, 0);
  assert.deepEqual(await razielPublicFindings({ numbers: [26] }, async () => { throw new Error("down"); }), []);
  assert.deepEqual(await razielPublicFindings({ numbers: [26] }, async () => ({ message: "no" })), []);
  const summary = { title: "t", calculations: [], findings: [] };
  assert.equal(razielSummaryWithFindings(summary, []), summary);
  assert.equal(razielPublicFindingFacts([]), "");
});

// The handler reads the findings with the anonymous key even for a signed-in person, and shows them with their credit.
test("an expression question carries an approved public finding into the model facts and the appendix, read as a guest", async () => {
  const run = await runAiAnalyze({
    answer: toolAnswer(), allowed: true, bearer: USER_JWT, verifiedUid: UID,
    body: { subject: "מה משמעות הביטוי אור וגילוי" },
    extraRoute: ({ url }) => url.pathname === "/rest/v1/world_contributor_research_v2"
      ? new Response(JSON.stringify([row({ terms: ["אור וגילוי"] })]), { status: 200 }) : null,
  });
  const reads = run.calls.filter((call) => call.name === "world_contributor_research_v2");
  assert.equal(reads.length, 1);
  assert.equal(reads[0].headers.authorization, "Bearer synthetic-anon-key");
  assert.match(JSON.stringify(run.models.map((model) => [model.system, model.user])), /ממצא לבדיקה · .{0,40}קרדיט: חוקר לדוגמה · מזהה r1/);
});

test("the display rule Raziel reads is the World's own text, unchanged", () => {
  const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
  const world = read("../src/lib/research/worldZviApprovedFindings2029.js");
  const block = world.slice(world.indexOf("const mentionsOwner"), world.indexOf("const RESEARCH_ROLES")).trim();
  const own = read("../src/lib/research/researchRowDisplayPolicy.js");
  assert.ok(block.includes("researchRowDisplayPolicyOk") && own.includes(block));
});
