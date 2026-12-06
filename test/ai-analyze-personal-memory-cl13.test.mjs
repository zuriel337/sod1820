// CL-13 (ZURIEL decisions D-CL13-1..3, 12.11.2026) — the Edge half of the personal-memory pause, on the REAL ai-analyze handler
// (synthetic env, mocked fetch, no network). Integrated into main from the reviewed CL-13 WhatsApp-unit branch (6.12.2026, ZURIEL: option 1,
// targeted, ai-analyze only). It pins, for the Raziel companion path:
//   - the database owns the decision (fn_personal_memory_policy_v1); every error, missing function or malformed answer is CLOSED
//     (no read, no write); the live database has no such function yet, so the deployed behaviour is "paused" for everyone;
//   - every refusal has an allowed counterpart: with the permission the same stored memory IS read and the same turn IS remembered;
//   - the DIRECT decoding path (kind: number / name_lab / ...) never touches the policy or any memory function: it does not depend on Raziel.
import test from "node:test";
import assert from "node:assert/strict";

import { runAiAnalyze, UID, USER_JWT } from "./helpers/ai-analyze-handler.mjs";
import * as F from "./helpers/raziel-view-mode-fixtures.mjs";
import { PAUSED_POLICY, CONSENT_POLICY, POLICY_FUNCTION_MISSING } from "./helpers/personal-memory-policy-fixture.mjs";
import { createInitialRazielSessionState } from "../src/lib/research/razielSession2029.js";
import { buildRazielSessionRequest } from "../src/lib/research/razielSessionRequest2029.js";

const QUESTION = "מה אתה רואה ב־271?";
const SENTINEL = "CL13-STORED-SUMMARY-SENTINEL";
const STORED = { privacy: { personal_memory_allowed: true }, user_context: { summary: SENTINEL }, channel_context: {} };
const BUNDLES = Object.freeze({
  researchBundleByExpression: { חכמה: F.expressionCrossingBundle("חכמה"), בינה: F.expressionCrossingBundle("בינה") },
  researchBundleByNumber: { 67: F.numberBundle(67), 271: F.numberBundle(271) },
});
const MEMORY_READS = ["fn_raziel_context"];
const MEMORY_WRITES = ["fn_raziel_remember"];

function raziel(extra = {}) {
  const req = buildRazielSessionRequest({
    question: QUESTION, state: createInitialRazielSessionState(), contextSnapshot: null, intelligenceLevel: "fast", viewMode: "general",
  });
  return runAiAnalyze({
    answer: F.noMatchAnswer(), allowed: true, bearer: USER_JWT, verifiedUid: UID, ...BUNDLES,
    body: {
      // no research_contract: the 2029 canonical-research opt-in has no legacy persistent memory at all; this is the path the pause covers
      subject: req.subject, facts: req.facts, context: req.context, again: req.again, visitor_id: "vcl13memory123",
      intelligence_level: req.intelligenceLevel,
    },
    legacyContext: STORED, rememberResult: "11111111-1111-4111-8111-111111111111", ...extra,
  });
}
const names = (run) => run.calls.map((call) => call.name);
const promptText = (run) => JSON.stringify(run.models.map((m) => [m.system, m.user]));

test("the pause: an identified site caller is answered, the policy is read once, nothing is read from or written to personal memory", async () => {
  const run = await raziel({ memoryPolicy: PAUSED_POLICY });
  assert.equal(run.status, 200);
  assert.equal(run.models.length, 1, "the answer is still produced");
  assert.equal(names(run).filter((n) => n === "fn_personal_memory_policy_v1").length, 1, "one policy read");
  for (const fn of [...MEMORY_READS, ...MEMORY_WRITES]) assert.equal(names(run).includes(fn), false, `${fn} is not called while paused`);
  assert.doesNotMatch(promptText(run), new RegExp(SENTINEL), "no stored memory reaches the model");
  assert.equal(run.result.raziel.plan_meta?.context_sources?.personal ?? false, false);
});

test("fail-closed: a missing policy function, a server error and a malformed answer all mean no read and no write", async () => {
  const malformed = [POLICY_FUNCTION_MISSING, [], "yes", { policy: 7, read_personal: true, write_personal: true }, { read_personal: true, write_personal: true }];
  for (const memoryPolicy of malformed) {
    const run = await raziel({ memoryPolicy });
    const who = typeof memoryPolicy === "symbol" ? "function missing" : JSON.stringify(memoryPolicy);
    assert.equal(run.status, 200, who);
    assert.equal(run.models.length, 1, `${who}: still answered`);
    for (const fn of [...MEMORY_READS, ...MEMORY_WRITES]) assert.equal(names(run).includes(fn), false, `${who}: ${fn}`);
    assert.doesNotMatch(promptText(run), new RegExp(SENTINEL), who);
  }
});

test("the permission counterpart: with read+write the stored memory reaches the prompt and the turn is remembered", async () => {
  const run = await raziel({ memoryPolicy: CONSENT_POLICY });
  assert.equal(names(run).includes("fn_raziel_context"), true, "read with the permission");
  assert.match(promptText(run), new RegExp(SENTINEL), "the stored summary joins the prompt");
  assert.equal(names(run).filter((n) => n === "fn_raziel_remember").length, 1, "the turn is remembered once");
});

test("read and write are separate grants; the stored context must also allow itself", async () => {
  const readOnly = await raziel({ memoryPolicy: { ...CONSENT_POLICY, write_personal: false } });
  assert.match(promptText(readOnly), new RegExp(SENTINEL));
  assert.equal(names(readOnly).includes("fn_raziel_remember"), false, "no write without write_personal");

  const writeOnly = await raziel({ memoryPolicy: { ...CONSENT_POLICY, read_personal: false } });
  assert.equal(names(writeOnly).includes("fn_raziel_context"), false, "no read without read_personal");
  assert.doesNotMatch(promptText(writeOnly), new RegExp(SENTINEL));
  assert.equal(names(writeOnly).filter((n) => n === "fn_raziel_remember").length, 1, "write alone is honoured");

  const selfClosed = await raziel({ memoryPolicy: CONSENT_POLICY, legacyContext: { ...STORED, privacy: { personal_memory_allowed: false } } });
  assert.doesNotMatch(promptText(selfClosed), new RegExp(SENTINEL), "a context that does not allow itself contributes nothing");
});

test("an anonymous caller is not a person: no policy read and no memory call of any kind", async () => {
  const req = buildRazielSessionRequest({ question: QUESTION, state: createInitialRazielSessionState(), contextSnapshot: null, intelligenceLevel: "fast", viewMode: "general" });
  const run = await runAiAnalyze({
    answer: F.noMatchAnswer(), allowed: true, bearer: "synthetic-anon-key", ...BUNDLES, memoryPolicy: CONSENT_POLICY, legacyContext: STORED,
    body: { subject: req.subject, facts: req.facts, context: req.context, again: req.again, visitor_id: "vcl13anon12345", intelligence_level: req.intelligenceLevel },
  });
  assert.equal(run.status, 200);
  for (const fn of ["fn_personal_memory_policy_v1", ...MEMORY_READS, ...MEMORY_WRITES]) assert.equal(names(run).includes(fn), false, fn);
});

test("direct decoding is independent of Raziel: kind=number and kind=name_lab never touch the policy or personal memory, whatever the policy says", async () => {
  for (const [kind, subject, text] of [["number", "776", "המספר שנבדק הוא 776."], ["name_lab", "דני", "ניתוח."]]) {
    for (const memoryPolicy of [PAUSED_POLICY, CONSENT_POLICY, POLICY_FUNCTION_MISSING]) {
      const run = await runAiAnalyze({
        allowed: true, bearer: USER_JWT, verifiedUid: UID, genericProviderText: text, memoryPolicy, legacyContext: STORED,
        body: { persona: "", kind, subject, facts: kind === "name_lab" ? "ערכי המנוע: רגיל=64" : "", fast: true, visitor_id: "vcl13direct123" },
      });
      assert.equal(run.status, 200, kind);
      assert.equal(run.result.analysis, text, `${kind}: the direct answer is produced`);
      for (const fn of ["fn_personal_memory_policy_v1", ...MEMORY_READS, ...MEMORY_WRITES]) assert.equal(names(run).includes(fn), false, `${kind}: ${fn}`);
      assert.doesNotMatch(promptText(run), new RegExp(SENTINEL), kind);
    }
  }
});
