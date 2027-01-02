import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { randomUUID } from "node:crypto";
import { runInNewContext } from "node:vm";
import { selectRazielIntelligence, RAZIEL_LEVELS } from "../../supabase/functions/_shared/razielIntelligence.js";
import { whatsappSurfaceProfileText, continuationHrefFromSurface } from "../../supabase/functions/_shared/waRazielRender.ts";
import { supabaseServiceHeaders } from "../../supabase/functions/_shared/supabaseServiceHeaders.js";
import { buildRazielResultBundleConsumer } from "../../src/lib/research/razielResultBundleConsumer.js";
import { buildRazielGroundedSourceComposer, razielMethodLayerNumbers, razielProjectionNamesExpression } from "../../src/lib/research/razielGroundedSourceComposer.js";
import {
  RAZIEL_SEMANTIC_INTENT_VERSION,
  isRazielCurrentSurfaceQuestion,
  resolveRazielCanonicalRequest,
  isRazielSourceSearchCommand,
  razielConfirmedEngineSubject,
  razielPairReference,
  razielRetrievalSubjects,
  resolveRazielConversationalAct,
  resolveRazielDeterministicGuidance,
  validateRazielSemanticIntent,
} from "../../src/lib/research/razielSemanticIntentGate.js";
import {
  ELS_RAZIEL_PLANNING_ACTION,
  ELS_RAZIEL_PLANNING_SUBJECT,
  deriveLockedElsSearchPlan,
  elsPlanningPrompt,
  normalizeElsRazielPlanningAction,
  normalizeElsRazielSearchPlan,
} from "../../src/lib/research/elsRazielPlanning.js";
import { runElsMatrixReadingOperation, razielReadingAnswer, READING_CAPABILITY, READING_OWNER_REF, PROVIDER_LIVE } from "../../supabase/functions/_shared/elsMatrixReading.js";
import { normalizeElsMatrixReadingAction } from "../../supabase/functions/_shared/elsMatrixReadingAction.js";
import { ELS_RAZIEL_GROUNDING, normalizeElsRazielOccurrence, sameElsRazielOccurrence } from "../../supabase/functions/_shared/elsRazielOccurrenceContext.js";
import { readElsRazielReadingContext, elsRazielReadingText } from "../../supabase/functions/_shared/elsRazielReadingContext.js";
import {
  NAME_DOMAINS, NAME_READING_CONTRACT, NAME_READING_FLAG, NAME_READING_MAX_MODEL_CALLS, parseNameReadingRequest, loadNameReadingEvidence,
  formatNameReadingFacts, nameReadingAllowances, publicNameReadingEvidence, nameReadingViolations, nameReadingLabels, nameContentRetryInstruction,
} from "../../supabase/functions/_shared/nameReading.js";
import {
  contextWithAskedNotes, readerContext, NUMBER_READING_CONTRACT, NUMBER_READING_FLAG, NUMBER_READING_QUOTA, NUMBER_READING_MESSAGES, numberReadingBudgetKey, numberReadingDailyLimit,
  numberReadingEngine, numberReadingIsDeep, numberReadingMaxTokens, parseNumberReadingRequest, completeSentences,
  numberContextFacts, numberMaterial, numberReadingModelOptions, cleanNumberReading, numberReadingStyle, numberFactsByMethod, numberReadingPhrases, pickReadingVerses,
  verseFilter, versesBlock, NUMBER_READING_BASE, NUMBER_READING_HINT, readerFacts,
} from "../../supabase/functions/_shared/numberReading.js";
import { STRUCTURE_READING_HINT, structureReadingMaterial, structureReadingSystem } from "../../supabase/functions/_shared/structureReading.js";
import { withProviderBackup } from "../../supabase/functions/_shared/providerBackup.js";
import { neutralizeOwnerAttribution, RAZIEL_NO_PERSONAL_ATTRIBUTION_RULE } from "../../supabase/functions/_shared/razielAttribution.js";
import { buildRazielCalculationTruth, enforceRazielCalculationTruth } from "../../src/lib/research/razielCalculationTruth.js";
import { razielPointedFindingLine, razielPublicFindingById, razielPublicFindingFacts, razielPublicFindings, razielPublicGraph, razielPublicPostFacts, razielPublicSiteItemByRef, razielPublicSiteItemFacts, razielPublicSiteItems, RAZIEL_FINDING_GONE, razielRegisteredStructureFacts, razielSummaryWithFindings } from "../../supabase/functions/_shared/razielSiteSources.js";
import { numberPreview, readModelStream, streamNumberAnswer, wantsNumberStream } from "../../supabase/functions/_shared/numberStream.js";
import { verifyFunctionalPreviewIdentity } from "../../supabase/functions/_shared/functionalPreviewIdentity.js";
import { readPersonalMemoryPolicy, gatePersonalContext, PERSONAL_MEMORY_CLOSED } from "../../supabase/functions/_shared/personalMemoryPolicy.js";
import { PAUSED_POLICY, POLICY_FUNCTION_MISSING } from "./personal-memory-policy-fixture.mjs";

export const UID = "11111111-2222-4333-8444-555555555555";
export const OTHER_UID = "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee";
export const USER_JWT = "synthetic-user-jwt";
export const SERVICE_KEY = "synthetic-service-key";
export const PRIVATE = "PRIVATE-PAYLOAD-SENTINEL";

export const toolAnswer = () => ({
  enabled: true, mode: "tool_research", needs_synthesis: true,
  capability_class: "general_synthesis", minimum_intelligence: "L3_DEEP",
  signals: { route_intent: "multi_domain" },
  tool_research: {
    contract: "tool_research_v1", status: "complete", subject: PRIVATE,
    specialists: [
      { capability: "gematria", status: "ok", ms: 7 },
      { capability: "els", status: "ok", ms: 9 },
    ],
    findings_by_capability: { gematria: { value: 358 }, els: { els_count: 292, private_text: PRIVATE } },
    evidence_by_capability: { gematria: { source_of_truth: "fixture-g" }, els: { source_of_truth: "fixture-e" } },
  },
});
export const personalAnswer = () => ({
  enabled: true, availability: "personal_research_read",
  capability_class: "personal_research", minimum_intelligence: "L0_DETERMINISTIC",
  trace: { personal: { capability: "personal_saved" } },
});
export const personalSnapshot = () => ({
  saved: [{ type: "post", ref: "fixture-post", title: "Saved fixture", metadata: PRIVATE }],
  cart: [], pinned: [], history: [], collections: [], journeys: [], context: PRIVATE,
});

// Execute the complete Edge handler, erasing types and replacing only its imports.
// A separate VM per request has synthetic env + fetch, never native network access.
// Unexpected I/O is also asserted AFTER the handler (which has fail-open catches).
export async function runAiAnalyze({
  answer = toolAnswer(), allowed = false, siteAllowed = true, bearer = "", verifiedUid = null,
  trustedUid = null, snapshot = personalSnapshot(), body = {}, traceFailure = null,
  modelResult = null, modelResults = null, numberContextByNumber = {}, researchBundleByNumber = {},
  researchBundleByExpression = {},
  elsVerifyStatus = null,
  researchRunFailure = null, legacyContext = null, genericProviderText = null,
  siteSearch = "",
  metatron = null,                // what metatron_context returns (knowledge context); null = nothing found
  memoryPolicy = PAUSED_POLICY,   // CL-13: the answer of fn_personal_memory_policy_v1 (default: the pause of the reviewed proposal)
  rememberResult = null,          // what fn_raziel_remember returns (the id of the stored row, or null = not saved)
  role = "user", extraRoute = null, envOverrides = {}, previewIdentity = null, previewVerifier = verifyFunctionalPreviewIdentity,
  source = readFileSync(new URL("../../supabase/functions/ai-analyze/index.ts", import.meta.url), "utf8"),
} = {}) {
  const calls = [], models = [], unexpected = [];
  const response = (data, status = 200) => new Response(JSON.stringify(data), { status });
  const fetch = async (input, init = {}) => {
    const url = new URL(String(input));
    const name = url.pathname.split("/").at(-1);
    const payload = init.body ? JSON.parse(init.body) : null;
    const call = { name, url: url.href, method: init.method || "GET", headers: Object.fromEntries(new Headers(init.headers)), payload };
    calls.push(call);
    if (extraRoute) { const extra = await extraRoute({ url, init, payload }); if (extra) return extra; }
    if (url.origin === "https://api.anthropic.com" && genericProviderText != null) {
      return response({
        content: [{ type: "text", text: String(genericProviderText) }],
        usage: { input_tokens: 9, output_tokens: 3 },
      });
    }
    if (url.origin === "https://fixture.invalid") {
      if (url.pathname === "/functions/v1/els-search-bridge" && elsVerifyStatus) {
        return response({ result: { status: "OK", corpus_id: payload.corpus_id,
          verified: elsVerifyStatus === "match" ? payload.candidates : [] } });
      }
      if (url.pathname === "/functions/v1/research-run") {
        if (researchRunFailure) return response({ status: "error", error: researchRunFailure }, 200);
        const expressionContract = payload?.contract === "public-expression-crossing-run-v1";
        const bundle = expressionContract
          ? researchBundleByExpression[payload?.expression]
          : researchBundleByNumber[payload?.number];
        return bundle
          ? response({ status: "ok", contract: payload?.contract, trace_id: randomUUID(), bundle })
          : response({ status: "error", error: "research_fixture_missing" }, 200);
      }
      if (url.pathname === "/auth/v1/user") return response(verifiedUid ? { id: verifiedUid } : {}, verifiedUid ? 200 : 401);
      if (url.pathname === "/rest/v1/users") return response([{ role }]);
      if (url.pathname === "/rest/v1/ai_token_log") return response([{ id: 1 }]);
      // The guest read of approved public findings; a test that wants rows answers it through extraRoute.
      if (url.pathname === "/rest/v1/world_contributor_research_v2") return response([]);
      // The guest read of the graph nodes a context named; with nothing public, no label passes.
      if (url.pathname === "/rest/v1/nodes") return response([]);
      // The guest reads of published ciphers and of the book locks.
      if (url.pathname === "/rest/v1/els_records" || url.pathname === "/rest/v1/site_flags") return response([]);
      if (url.pathname.startsWith("/rest/v1/rpc/")) {
        if (traceFailure?.rpc === name) {
          if (traceFailure.mode === "throw") throw new Error("synthetic trace outage");
          return response({ error: "synthetic trace outage" }, 503);
        }
        switch (name) {
          case "fn_capability_execution_gate_v1":
            if (payload.p_capability === "ai-analyze:raziel:site") {
              assert.equal(payload.p_flag_key, previewIdentity?.verified ? null : "lock_raziel_site");
              assert.equal(payload.p_required_entitlement, "public");
              assert.equal(payload.p_budget_kind, "none");
              return response({ allowed: siteAllowed, availability: {
                state: siteAllowed ? "open" : "closed", allowed: siteAllowed,
                message: siteAllowed ? "" : "Synthetic site availability closure",
              } });
            }
            assert.equal(payload.p_flag_key, null);
            assert.equal(payload.p_required_entitlement, "public");
            assert.equal(payload.p_budget_kind, "ai_quota");
            return response({
              allowed,
              availability: { allowed: true },
              entitlement: { allowed: true },
              budget: { allowed, used: allowed ? 0 : 15, limit: 30, tier: payload.p_budget_tier },
            });
          case "fn_raziel_answer": return response(answer);
          case "fn_raziel_plan": return response(null);
          case "number_map": return response(numberContextByNumber[payload?.n]?.map ?? null,
            numberContextByNumber[payload?.n]?.map ? 200 : 404);
          case "number_dossier_json": return response(numberContextByNumber[payload?.n]?.dossier ?? null,
            numberContextByNumber[payload?.n]?.dossier ? 200 : 404);
          // The site's daily AI budget (live since 18.12.2026): every provider call is reserved first and settled after.
          case "ai_service_budget_hold_v1": return response({ allowed: true, day: "2026-12-13" });
          case "ai_service_budget_settle_v1": return response({ settled: true });
          case "ai_quota_check": return response({ allowed, used: 15, limit: 15, tier: payload.p_tier });
          case "research_state_snapshot_v1": return response(snapshot);
          case "fn_raziel_identity": return response({ linked: !!trustedUid, user_id: trustedUid });
          case "op_trace_begin_v1": return response({ trace_id: payload.p_trace_id, root_span_id: payload.p_root_span_id });
          case "op_trace_record_span_v1":
          case "op_trace_finish_v1":
          case "op_trace_link_ai_cost_v1": return response({ ok: true });
          case "fn_personal_memory_policy_v1":
            assert.equal(call.headers.authorization, `Bearer ${SERVICE_KEY}`, "the policy is read with the service key only");
            return memoryPolicy === POLICY_FUNCTION_MISSING ? response({ code: "PGRST202", message: "function not found" }, 404) : response(memoryPolicy);
          case "fn_raziel_remember": return response(rememberResult);
          case "fn_raziel_persona": return response(null);
          case "metatron_context": return response(metatron);
          case "chat_search_facts": return response(siteSearch);
          case "fn_raziel_context": return response(legacyContext);
        }
      }
    }
    unexpected.push(call);
    throw new Error(`Unexpected mocked endpoint: ${url}`);
  };
  const env = {
    SUPABASE_URL: "https://fixture.invalid", SUPABASE_SERVICE_ROLE_KEY: SERVICE_KEY,
    SUPABASE_ANON_KEY: "synthetic-anon-key", ANTHROPIC_API_KEY: "synthetic-model-key",
    ...envOverrides,
  };
  const imports = [...source.matchAll(/^import .*;$/gm)].map(([line]) => line);
  assert.equal(imports.length, 22, "review any new handler dependency before mocking it");
  assert.ok(imports[0].includes('import { callClaudeReliable }'));
  assert.ok(imports[1].includes('import { selectRazielIntelligence, RAZIEL_LEVELS }'));
  assert.ok(imports[2].includes('import { whatsappSurfaceProfileText, continuationHrefFromSurface }'));
  assert.ok(imports[3].includes('import { supabaseServiceHeaders }'));
  assert.ok(imports[4].includes('import { buildRazielResultBundleConsumer }'));
  assert.ok(imports[5].includes('import { buildRazielGroundedSourceComposer, razielMethodLayerNumbers, razielProjectionNamesExpression }'));
  // The one calculation truth of a turn: the real module (pure, no I/O).
  assert.equal(imports[6], 'import { buildRazielCalculationTruth, enforceRazielCalculationTruth } from "../../../src/lib/research/razielCalculationTruth.js";');
  assert.ok(imports[7].includes('RAZIEL_SEMANTIC_INTENT_VERSION'));
  assert.ok(imports[7].includes('isRazielCurrentSurfaceQuestion'));
  assert.ok(imports[7].includes('resolveRazielCanonicalRequest'));
  assert.ok(imports[7].includes('resolveRazielConversationalAct'));
  assert.ok(imports[7].includes('resolveRazielDeterministicGuidance'));
  assert.ok(imports[7].includes('validateRazielSemanticIntent'));
  assert.ok(imports[8].includes('ELS_RAZIEL_PLANNING_ACTION'));
  assert.ok(imports[8].includes('normalizeElsRazielSearchPlan'));
  assert.ok(imports[9].includes('runElsMatrixReadingOperation') && imports[9].includes('PROVIDER_LIVE'));
  assert.ok(imports[10].includes('normalizeElsMatrixReadingAction'));
  assert.ok(imports[11].includes('normalizeElsRazielOccurrence'));
  assert.ok(imports[12].includes('readElsRazielReadingContext'));
  assert.equal(imports[13], 'import { verifyFunctionalPreviewIdentity } from "../_shared/functionalPreviewIdentity.js";');
  // Name readings: the real shared module (pure, no I/O of its own) — reviewed here, not mocked.
  assert.ok(imports[14].includes('from "../_shared/nameReading.js"') && imports[14].includes('parseNameReadingRequest'));
  // CL-13: the Edge half of the personal-memory policy (pure; its only I/O is the RPC the handler passes in). The real module runs.
  assert.equal(imports[15], 'import { readPersonalMemoryPolicy, gatePersonalContext, PERSONAL_MEMORY_CLOSED } from "../_shared/personalMemoryPolicy.js";');
  // Number readings (number-ai-v1): the real shared module (pure, no I/O) - reviewed here, not mocked.
  assert.ok(imports[16].includes('from "../_shared/numberReading.js"') && imports[16].includes('parseNumberReadingRequest'));
  // The number reading shown while it is written: the real module (no I/O of its own). Without the stream header the handler answers as before.
  assert.equal(imports[17], 'import { numberPreview, readModelStream, streamNumberAnswer, wantsNumberStream } from "../_shared/numberStream.js";');
  // The word-structure reading and the one backup attempt: the real shared modules (no I/O of their own; reads and calls are passed in by the handler).
  assert.equal(imports[18], 'import { STRUCTURE_READING_HINT, structureReadingMaterial, structureReadingSystem } from "../_shared/structureReading.js";');
  assert.equal(imports[19], 'import { withProviderBackup } from "../_shared/providerBackup.js";');
  // Personal attribution is removed from prompt context: the real shared module (pure, no I/O).
  assert.equal(imports[20], 'import { neutralizeOwnerAttribution, RAZIEL_NO_PERSONAL_ATTRIBUTION_RULE } from "../_shared/razielAttribution.js";');
  // Topic questions: the real shared reader; its only I/O is the public RPC the handler passes in.
  assert.equal(imports[21], 'import { razielPointedFindingLine, razielPublicFindingById, razielPublicFindingFacts, razielPublicFindings, razielPublicGraph, razielPublicPostFacts, razielPublicSiteItemByRef, razielPublicSiteItemFacts, razielPublicSiteItems, RAZIEL_FINDING_GONE, razielRegisteredStructureFacts, razielSummaryWithFindings } from "../_shared/razielSiteSources.js";');
  let handler;
  runInNewContext(stripTypeScriptTypes(source.replace(/^import .*;\n/gm, "")), {
    Deno: { env: { get: (key) => env[key] }, serve: (fn) => { handler = fn; } },
    fetch, Request, Response, Headers, URL, AbortSignal, TextEncoder, TextDecoder,
    crypto: { randomUUID }, selectRazielIntelligence, RAZIEL_LEVELS,
    whatsappSurfaceProfileText, continuationHrefFromSurface,
    supabaseServiceHeaders,
    neutralizeOwnerAttribution, RAZIEL_NO_PERSONAL_ATTRIBUTION_RULE,
    razielPointedFindingLine, razielPublicFindingById, razielPublicFindingFacts, razielPublicFindings, razielPublicGraph, razielPublicPostFacts, razielPublicSiteItemByRef, razielPublicSiteItemFacts, razielPublicSiteItems, RAZIEL_FINDING_GONE, razielRegisteredStructureFacts, razielSummaryWithFindings,
    verifyFunctionalPreviewIdentity: previewVerifier,
    readPersonalMemoryPolicy, gatePersonalContext, PERSONAL_MEMORY_CLOSED,
    buildRazielResultBundleConsumer,
    buildRazielGroundedSourceComposer,
    buildRazielCalculationTruth, enforceRazielCalculationTruth,
    razielMethodLayerNumbers,
    razielProjectionNamesExpression,
    RAZIEL_SEMANTIC_INTENT_VERSION,
    isRazielCurrentSurfaceQuestion,
    resolveRazielCanonicalRequest,
    isRazielSourceSearchCommand,
    razielConfirmedEngineSubject,
    razielPairReference,
    razielRetrievalSubjects,
    resolveRazielConversationalAct,
    resolveRazielDeterministicGuidance,
    validateRazielSemanticIntent,
    ELS_RAZIEL_PLANNING_ACTION,
    ELS_RAZIEL_PLANNING_SUBJECT,
    deriveLockedElsSearchPlan,
    elsPlanningPrompt,
    normalizeElsRazielPlanningAction,
    normalizeElsRazielSearchPlan,
    runElsMatrixReadingOperation, razielReadingAnswer, READING_CAPABILITY, READING_OWNER_REF, PROVIDER_LIVE, normalizeElsMatrixReadingAction,
    ELS_RAZIEL_GROUNDING, normalizeElsRazielOccurrence, sameElsRazielOccurrence, readElsRazielReadingContext, elsRazielReadingText,
    NAME_DOMAINS, NAME_READING_CONTRACT, NAME_READING_FLAG, NAME_READING_MAX_MODEL_CALLS, parseNameReadingRequest, loadNameReadingEvidence,
    formatNameReadingFacts, nameReadingAllowances, publicNameReadingEvidence, nameReadingViolations, nameReadingLabels, nameContentRetryInstruction,
    contextWithAskedNotes, readerContext, NUMBER_READING_CONTRACT, NUMBER_READING_FLAG, NUMBER_READING_QUOTA, NUMBER_READING_MESSAGES, numberReadingBudgetKey, numberReadingDailyLimit,
    numberReadingEngine, numberReadingIsDeep, numberReadingMaxTokens, parseNumberReadingRequest, completeSentences,
    numberPreview, readModelStream, streamNumberAnswer, wantsNumberStream,
    numberContextFacts, numberMaterial, numberReadingModelOptions, cleanNumberReading, numberReadingStyle, numberFactsByMethod, numberReadingPhrases, pickReadingVerses,
    verseFilter, versesBlock, NUMBER_READING_BASE, NUMBER_READING_HINT, readerFacts,
    STRUCTURE_READING_HINT, structureReadingMaterial, structureReadingSystem, withProviderBackup,
    callClaudeReliable: async (options) => {
      models.push(options);
      const sequence = Array.isArray(modelResults) ? modelResults : null;
      if (sequence?.length) return sequence[Math.min(models.length - 1, sequence.length - 1)];
      if (modelResult) return modelResult;
      return { text: JSON.stringify({ v: 1, agent: "raziel", answer: "Mock synthesis", facts: [], suggested_paths: [] }),
        usage: { input_tokens: 11, output_tokens: 7 }, attempts: 1, degraded: false };
    },
  }, { filename: "ai-analyze/index.ts", timeout: 5000 });
  assert.equal(typeof handler, "function");
  const res = await handler(new Request("https://fixture.invalid/functions/v1/ai-analyze", {
    method: "POST", headers: { "Content-Type": "application/json", ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}), ...(previewIdentity?.token ? {'x-sod-preview-identity':previewIdentity.token} : {}) },
    body: JSON.stringify({ persona: "raziel", subject: PRIVATE, visitor_id: "fixture-visitor", ...body }),
  }));
  const result = await res.json();
  assert.deepEqual(unexpected, [], "no unmocked I/O, including errors swallowed by fail-open paths");
  return {
    status: res.status, result, calls, models,
    traces: calls.filter((c) => c.name.startsWith("op_trace_")),
    spans: calls.filter((c) => c.name === "op_trace_record_span_v1").map((c) => c.payload),
    personal: calls.filter((c) => ["research_state_snapshot_v1", "fn_research_path_resume_v1"].includes(c.name)),
  };
}
