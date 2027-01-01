// Gaps found by the expert-readiness review (journal d45bb590), in the Raziel server and composition layers.
import assert from "node:assert/strict";
import { test } from "node:test";
import { razielFindingEvidenceLane } from "../src/lib/research/razielGroundedSourceComposer.js";
import { contextWithAskedNotes } from "../supabase/functions/_shared/numberReading.js";
import { runAiAnalyze } from "./helpers/ai-analyze-handler.mjs";
import { buildRazielTranscript } from "../src/lib/research/razielSessionRequest2029.js";

const finding = (verification) => ({ kind: "gematria", subject: {}, source: {}, evidence: {}, verification });

test("a 'match' whose numbers contradict is not a verified calculation", () => {
  for (const engine_result of [474, { value: 474 }]) {
    assert.equal(razielFindingEvidenceLane(finding({ state: "match", claimed_value: 703, engine_result })), "unverified_finding");
  }
  for (const verification of [{ claimed_value: 703, engine_result: 703 }, { claimed_value: null, engine_result: { value: 776 } }, { engine_result: 776 }]) {
    assert.equal(razielFindingEvidenceLane(finding({ state: "match", ...verification })), "verified_calculation");
  }
});

test("a conversation gets only the notes of the numbers that were asked", () => {
  const notes = [{ content: "על 776", context: "value:776" }, { content: "על 358", context: "value: 358, 26" }, { content: "כללי", context: "value:5" }];
  const mtx = { rules: "r", canonical: { convergences: [1], definitions: [{ content: "הערה כללית אחרונה" }] } };
  const of = (values) => contextWithAskedNotes(mtx, notes, values).canonical.definitions.map((d) => d.content);
  assert.deepEqual(of([776]), ["על 776"]);
  assert.deepEqual(of([26]), ["על 358"]);
  assert.deepEqual(of([]), []);
  assert.deepEqual(contextWithAskedNotes(mtx, null, [776]).canonical.definitions, []);
  assert.deepEqual(contextWithAskedNotes(mtx, notes, [776]).canonical.convergences, [1]);
});

const ask = (extra) => runAiAnalyze({
  allowed: true,
  body: { kind: "research", persona: "raziel", subject: "ספר לי על אמונה ותקווה", visitor_id: "vgapvisitor", intelligence_level: "fast" },
  ...extra,
});

test("an allowance that cannot be read opens no paid turn and says why", async () => {
  const open = await ask();
  assert.equal(open.models.length, 1);
  for (const status of [500, 404]) {
    const run = await ask({ extraRoute: ({ url }) => url.pathname.endsWith("/rpc/ai_quota_check") ? new Response("{}", { status }) : null });
    assert.equal(run.models.length, 0);
    assert.equal(run.result.error, "quota");
    assert.match(run.result.message, /אפשר לנסות שוב/);
  }
});

test("only a true allowance opens a paid turn, whatever shape the answer has", async () => {
  for (const body of ["null", "[]", "{}", '{"allowed":"false"}', '{"allowed":"true"}', '{"allowed":1}', '{"allowed":[]}']) {
    const run = await ask({ extraRoute: ({ url }) => url.pathname.endsWith("/rpc/ai_quota_check") ? new Response(body, { status: 200, headers: { "Content-Type": "application/json" } }) : null });
    assert.equal(run.models.length, 0, body);
    assert.equal(run.result.error, "quota", body);
  }
});

test("the conversation keeps the questions and drops earlier answers, in the request and on the server", async () => {
  const thread = [{ role: "user", text: "מה יש ב-776?" }, { role: "raziel", text: "STALE-FINDING-MARKER" }];
  assert.equal(buildRazielTranscript(thread), "משתמש: מה יש ב-776?");
  const run = await ask({ body: { kind: "research", persona: "raziel", subject: "ואיפה זה נמצא?", visitor_id: "vgapvisitor", intelligence_level: "fast",
    context: "שיחה אחרונה:\nמשתמש: מה יש ב-776?\nרזיאל: STALE-FINDING-MARKER" } });
  assert.equal(run.models.length, 1);
  assert.doesNotMatch(JSON.stringify(run.models.map((m) => [m.system, m.user])), /STALE-FINDING-MARKER/);
});

test("facts replayed on a continued research turn do not reach the model", async () => {
  const run = await ask({ body: { kind: "research", persona: "raziel", subject: "ספר לי על אמונה ותקווה", visitor_id: "vgapvisitor",
    intelligence_level: "fast", again: true, research_contract: "public-number-research-run-v1", facts: "STALE-FACT-MARKER" } });
  assert.doesNotMatch(JSON.stringify(run.models.map((m) => [m.system, m.user])), /STALE-FACT-MARKER/);
});

// Review 8bf223fa: a filtered finding must take its capability references with it, before anything reaches the answer composition.
test("references of a filtered finding do not reach Raziel's answer composition", async () => {
  const { composeResearchResultBundle, capabilityResult, ACCESS_CLASS } = await import("../src/lib/research/researchResultBundle.js");
  const { makeUniversalFinding } = await import("../src/lib/research/universalFinding.js");
  const { buildRazielResultBundleConsumer } = await import("../src/lib/research/razielResultBundleConsumer.js");
  const make = (name, tier) => makeUniversalFinding({
    id: `finding:${name}`, kind: "gematria", subject: { label: name, key: name },
    source: { engine: "test", sourceRef: `ref:${name}` }, evidence: { refs: [`evidence:${name}`] }, access: { tier },
  });
  for (const descriptor of [null, { allowed_access_tiers: ["public", "member"], authority_source: "test_server_gate" }]) {
    for (const withPublic of [false, true]) {
      const bundle = composeResearchResultBundle({
        query: { question: "776", intent: "number" }, accessDescriptor: descriptor,
        capabilities: [capabilityResult({
          key: "gematria", accessClass: ACCESS_CLASS.SOURCE_ACCESS_CONTROLLED,
          findings: [make("secret", "private"), ...(withPublic ? [make("open", "public")] : [])],
          sourceRefs: ["ref:secret", ...(withPublic ? ["ref:open"] : [])], versionRefs: ["secret@3"],
        })],
      });
      for (const out of [bundle, buildRazielResultBundleConsumer(bundle)]) assert.doesNotMatch(JSON.stringify(out), /secret/);
      assert.deepEqual(bundle.capability_trace[0].source_refs, withPublic ? ["ref:open"] : []);
      assert.deepEqual(bundle.capability_trace[0].version_refs, []);
    }
  }
});
