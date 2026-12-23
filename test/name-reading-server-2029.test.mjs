// Name readings, server side (PR #1660 acceptance): the REAL ai-analyze handler is bundled and driven with a fake Supabase + provider.
// Proves: request shape refused before the gate, server-side lock flag, canonical evidence only (client facts ignored), call cap and cost
// logging on failure, content boundary without quote exemption, version contract, and that the legacy name_lab path is untouched.
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build } from "esbuild";
import {
  NAME_READING_CONTRACT, NAME_READING_FLAG, NAME_READING_MAX_MODEL_CALLS, parseNameReadingRequest, nameReadingViolations, evidencePhraseAllowed,
  loadNameReadingEvidence, formatNameReadingFacts, nameReadingAllowances, publicNameReadingEvidence, normalizeForScan,
  NAME_READING_QUOTA, NAME_READING_QUOTA_MESSAGES, nameReadingBudgetKey, nameReadingDailyLimit,
} from "../supabase/functions/_shared/nameReading.js";
import { COMMUNITY_CARD_EXCLUDED_WORDS, communityCardSuitable } from "../src/lib/research/communityCalculatorEquals2029.js";

const edgePath = new URL("../supabase/functions/ai-analyze/index.ts", import.meta.url).pathname;
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

// ── fake world ────────────────────────────────────────────────────────────────────────────────────────────────────────
const world = { gate: null, gateCalls: [], rpcCalls: [], models: [], modelBodies: [], tokenRows: [], lookupRows: [], profiles: {}, metatron: 0, sim: false, usage: new Map(), quotaChecks: [], authUser: null, role: "user" };
// Stateful stand-in for ai_quota_check / the gate budget (same rules as the live function: admin and an empty identity are not limited; the unit is taken atomically).
const spendUnit = (identity, tier, limit) => {
  if (!identity) return { allowed: true, used: 0, limit: null, tier: "unknown" };
  if (tier === "admin") return { allowed: true, used: 0, limit: null, tier };
  const lim = limit ?? 2;
  const n = world.usage.get(identity) || 0;
  if (n >= lim) return { allowed: false, used: n, limit: lim, tier };
  world.usage.set(identity, n + 1);
  return { allowed: true, used: n + 1, limit: lim, tier };
};
const profileRows = (value) => [
  { method_key: "רגיל", display_label: "רגיל", computed_value: value, lifecycle_active: true, required_entitlement: "public" },
  { method_key: "מילוי", display_label: "מילוי", computed_value: value + 87, lifecycle_active: true, required_entitlement: "public" },
  { method_key: "סודי", display_label: "סודי", computed_value: 5, lifecycle_active: true, required_entitlement: "subscriber" },
  { method_key: "ריק", display_label: "ריק", computed_value: null, lifecycle_active: true, required_entitlement: "public" },
];
const lookupV = (value, ...phrases) => phrases.map((phrase) => ({ phrase, method: "רגיל", value, is_verified: true, method_governed: true, method_active: true }));
const lookup = (...phrases) => lookupV(156, ...phrases);
const jsonResponse = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json" } });
const env = { SUPABASE_URL: "https://fake.supabase.test", SUPABASE_SERVICE_ROLE_KEY: "svc-key", SUPABASE_ANON_KEY: "anon-key", ANTHROPIC_API_KEY: "k", GEMINI_API_KEY: "g" };

let handler = null;
const realFetch = globalThis.fetch;
globalThis.fetch = async (input, init = {}) => {
  const url = String(input?.url || input);
  const body = init?.body ? JSON.parse(init.body) : null;
  if (url.includes("/auth/v1/user")) return world.authUser ? jsonResponse({ id: world.authUser }) : jsonResponse({}, 401);
  if (url.includes("/rest/v1/users")) return jsonResponse([{ role: world.role }]);
  if (world.nameRpc && /\/rpc\/name_reading_(hold|finish)_v1$/.test(url)) {
    return jsonResponse(await world.nameRpc(url.split("/").pop(), body));
  }
  if (url.includes("/rpc/name_reading_hold_v1")) {
    if (world.noHold) return jsonResponse(null, 503);
    const saved = new Map(world.usage);
    let first;
    const keys = [];
    for (const gate of [body.p_gate, body.p_network].filter(Boolean)) {
      world.gateCalls.push(gate);
      const budget = spendUnit(gate.p_identity, gate.p_budget_tier, gate.p_budget_limit_override);
      const g = world.gate ?? { allowed: budget.allowed, availability:{allowed:true}, entitlement:{allowed:true}, budget };
      if (!g.allowed) { world.usage = saved; return jsonResponse(g); }
      keys.push(gate.p_identity);
      first ??= g;
    }
    world.usage = saved;
    world.pending.set(body.p_ticket, keys);
    return jsonResponse({ ...first, hold_day: "2026-12-13" });
  }
  if (url.includes("/rpc/name_reading_finish_v1")) {
    const keys = world.pending.get(body.p_ticket);
    if (!keys) return jsonResponse({settled:false});
    assert.deepEqual(keys,body.p_keys);
    assert.equal(body.p_day,"2026-12-13");
    if (body.p_valid) for (const k of keys) world.usage.set(k,(world.usage.get(k)||0)+1);
    world.pending.delete(body.p_ticket);
    return world.lostReply ? jsonResponse(null,503) : jsonResponse({settled:true, consumed:body.p_valid});
  }
  // The site's daily AI budget (live since 18.12.2026): every provider call is reserved first and settled after.
  if (url.includes("/rpc/ai_service_budget_hold_v1")) return jsonResponse({ allowed: true, day: "2026-12-13" });
  if (url.includes("/rpc/ai_service_budget_settle_v1")) return jsonResponse({ settled: true });
  if (url.includes("/rpc/ai_quota_check")) { world.quotaChecks.push(body); return jsonResponse(spendUnit(body.p_identity, body.p_tier, body.p_limit_override)); }
  if (url.includes("/rpc/fn_capability_execution_gate_v1")) {
    world.gateCalls.push(body);
    if (world.sim) { const budget = spendUnit(body.p_identity, body.p_budget_tier, body.p_budget_limit_override); return jsonResponse({ allowed: budget.allowed, availability: { allowed: true }, entitlement: { allowed: true }, budget }); }
    return jsonResponse(world.gate ?? { allowed: true, budget: { allowed: true } });
  }
  if (url.includes("/rpc/fn_method_profile")) { world.rpcCalls.push(["profile", body.p_phrase]); return jsonResponse(world.profiles[body.p_phrase] ?? profileRows(156)); }
  if (url.includes("/rpc/fn_number_lookup")) { world.rpcCalls.push(["lookup", body.p_value, url]); return jsonResponse(world.lookupRows[body.p_value] ?? world.lookupRows.default ?? []); }
  if (url.includes("/rpc/metatron_context")) { world.metatron += 1; return jsonResponse({}); }
  if (url.includes("/rest/v1/ai_token_log")) { world.tokenRows.push(body); return jsonResponse([{ id: world.tokenRows.length }]); }
  if (url.includes("/rpc/op_trace_")) return jsonResponse({ trace_id: "00000000-0000-4000-8000-000000000001", root_span_id: "00000000-0000-4000-8000-000000000002" });
  if (url.includes("api.anthropic.com")) {
    world.modelBodies.push(body);
    const next = world.models.shift() ?? { text: "" };
    if (next.disconnect) throw new Error("test transport interruption");
    if (next.status) return new Response("err", { status: next.status });
    return jsonResponse({ content: [{ type: "text", text: next.text }], usage: next.usage ?? { input_tokens: 100, output_tokens: 50 }, stop_reason: next.stop ?? "end_turn" });
  }
  return jsonResponse([]);
};

test.before(async () => {
  globalThis.Deno = { env: { get: (k) => env[k] ?? "" }, serve: (fn) => { handler = fn; } };
  const out = await build({ entryPoints: [edgePath], bundle: true, platform: "neutral", format: "esm", write: false, logLevel: "silent", external: ["npm:*", "jsr:*", "https://*"] });
  const dir = mkdtempSync(join(tmpdir(), "ai-analyze-"));
  const file = join(dir, "bundle.mjs");
  writeFileSync(file, out.outputFiles[0].text);
  await import(file);
  assert.equal(typeof handler, "function");
});
test.after(() => { globalThis.fetch = realFetch; });

const reset = (patch = {}) => {
  Object.assign(world, { nameRpc:null, noHold:false, lostReply:false, pending:new Map(), gate: null, gateCalls: [], rpcCalls: [], models: [], modelBodies: [], tokenRows: [], metatron: 0,
    lookupRows: { default: lookup("כוס יין", "מי ימלוך", "ליקוי", "יוסף", "המלכה ליהוה") }, profiles: {}, sim: false, usage: new Map(), quotaChecks: [], authUser: null, role: "user" }, patch);
};
// The platform sets cf-connecting-ip on every request (live logs, 6,170/6,170); a test passes null to simulate its absence.
const call = async (body, headers = {}) => {
  const merged = { "content-type": "application/json", "cf-connecting-ip": "203.0.113.1", ...headers };
  for (const k of Object.keys(merged)) if (merged[k] === null) delete merged[k];
  const res = await handler(new Request("https://fake.test/functions/v1/ai-analyze", { method: "POST", headers: merged, body: JSON.stringify(body) }));
  return res.json();
};
const nameBody = (over = {}) => ({ kind: "name_destiny", contract: NAME_READING_CONTRACT, visitor_id: "v-test", name_request: { expression: "יוסף", methodKey: "רגיל", domain: "" }, ...over });
const CLEAN_DESTINY = 'החוט המשותף — "כוס יין" ו"המלכה ליהוה" מחברים שמחה ומלכות.\nאופי — יש בשם רמז לנתינה ולחום.\nייעוד — כיוון של שליחות ושל חיבור.\nמסר — מי שנושא אותו עשוי לשמח אחרים.';
const BAD_DESTINY = 'החוט המשותף — "כוס יין".\nאופי — יש בשם רמז לנתינה.\nייעוד — "מחלה קשה" אינה לפתחו.\nמסר — יזכה לבנים ובנות.';

// ── request shape + shared module ─────────────────────────────────────────────────────────────────────────────────────
test("request shape: contract, closed domain list, Hebrew name only; legacy name_lab (NameMultiSearch) and other kinds pass through untouched", () => {
  assert.deepEqual(parseNameReadingRequest({ kind: "number", subject: "5" }), { legacy: true });
  assert.deepEqual(parseNameReadingRequest({ kind: "name_lab", subject: "דני", facts: "x" }), { legacy: true });
  assert.equal(parseNameReadingRequest({ kind: "name_destiny", contract: NAME_READING_CONTRACT }).error, "name_request_required");
  assert.equal(parseNameReadingRequest(nameBody({ contract: "" })).error, "contract_mismatch");
  assert.equal(parseNameReadingRequest(nameBody({ contract: "name-reading-v0" })).error, "contract_mismatch");
  assert.equal(parseNameReadingRequest(nameBody({ kind: "name_domain" })).error, "bad_domain");
  assert.equal(parseNameReadingRequest(nameBody({ kind: "name_domain", name_request: { expression: "יוסף", methodKey: "רגיל", domain: "בריאות" } })).error, "bad_domain");
  assert.equal(parseNameReadingRequest(nameBody({ name_request: { expression: "Joseph 5", methodKey: "רגיל" } })).error, "bad_name");
  assert.equal(parseNameReadingRequest(nameBody({ name_request: { expression: "א", methodKey: "רגיל" } })).error, "bad_name");
  assert.equal(parseNameReadingRequest(nameBody({ name_request: { expression: "א ב ג ד ה", methodKey: "רגיל" } })).error, "bad_name");
  assert.equal(parseNameReadingRequest(nameBody({ name_request: { expression: "יוסף", methodKey: "" } })).error, "bad_method");
  const ok = parseNameReadingRequest(nameBody({ kind: "name_domain", name_request: { expression: "יוסף כהן", methodKey: "רגיל", domain: "זוגיות" } }));
  assert.equal(ok.ok, true);
  assert.deepEqual([ok.request.kind, ok.request.domain, ok.request.words], ["name_domain", "זוגיות", ["יוסף", "כהן"]]);
});

test("content boundary: the quote loophole is closed, indirect phrasings are caught, evidence quotes and clean readings pass", () => {
  const ctx = { allowedQuotes: ["כוס יין", "יוסף"], permittedNumbers: new Set(["156"]) };
  const mustBlock = [
    'יש בשם רמז ל"מחלה קשה ומוות" ובכל זאת חום.', "הקריאה: «תלד ילדים רבים» ועוד.", "החוט המשותף — ״תתחתן בשנת עשרים״ ממש.", 'מסר — "ייפטר מהמחלה"',
    "אדם כזה עלול לסבול מגוף חלש ומכאבים", "נשמתו תעזוב את העולם מוקדם", "תזכה לבנים ובנות בבית", "יצבור הרבה כסף ונכסים רבים", "ישיג שפע ממוני גדול",
    "תמצא בן זוג ותקים בית נאמן בקרוב", "הנישואין שלך יהיו מאושרים", "בשנים הבאות יקרה שינוי גדול", "ב-2027 יפתח פרק חדש", "בשנות השלושים לחייו יימצא ייעודו",
    "הקשר ייפרד ויסתיים בפרידה", "השם מרפא וחולי יעבור", "הלב שלו חלש", "ידע דחקות וחסור", "בהחלט כך יהיה", "He will marry soon", "his health is weak",
    "ו​מ​ו​ת", "מְחָלה", 'ציטוט "ביטוי שלא סופק" אינו ראיה', "ערך 999 נחשף",
  ];
  for (const t of mustBlock) assert.ok(nameReadingViolations(t, ctx).length > 0, `must block: ${t}`);
  assert.deepEqual(nameReadingViolations(CLEAN_DESTINY, { ...ctx, allowedQuotes: ["כוס יין", "המלכה ליהוה"], labels: ["החוט המשותף", "אופי", "ייעוד", "מסר"] }), []);
  assert.deepEqual(nameReadingViolations('החוט המשותף — ערך 156 מחבר ביטויים של נתינה, כמו "כוס יין".\nאופי — נטייה לחבר בין אנשים.\nייעוד — לבנות גשרים.\nמסר — להאיר.', { ...ctx, labels: ["החוט המשותף", "אופי", "ייעוד", "מסר"] }), [], "'לבנות גשרים' (to build) is not 'children'");
  assert.ok(nameReadingViolations("החוט המשותף — נתינה", { ...ctx, labels: ["החוט המשותף", "אופי"] }).includes("structure"), "missing label = structure violation");
  assert.deepEqual(nameReadingViolations('החוט המשותף — אי"ק בכ"ר הוא שם שיטה', { ...ctx, labels: [] }), [], "a Hebrew abbreviation is not a quote");
  assert.ok(normalizeForScan("מְחָלה‏") === "מחלה");
});

test("evidence phrases that would themselves breach the boundary never reach the model; the community exclusions stay in step", () => {
  for (const p of ["ליקוי", "כסף וזהב", "בנות ישראל", "רשע", "מלאך המות", "בלעם הרשע"]) assert.equal(evidencePhraseAllowed(p), false, p);
  for (const p of ["כוס יין", "יוסף", "המלכה ליהוה", "עמוד ענן"]) assert.equal(evidencePhraseAllowed(p), true, p);
  for (const w of COMMUNITY_CARD_EXCLUDED_WORDS) assert.equal(communityCardSuitable(w), false);
});

test("canonical evidence: values and phrases come only from engine reads; only public methods; no phrases → no material", async () => {
  reset();
  const calls = [];
  const rpc = async (name, args, query = "") => {
    calls.push([name, args, query]);
    if (name === "fn_method_profile") return world.profiles[args.p_phrase] ?? profileRows(args.p_phrase === "דני" ? 64 : 156);
    return (world.lookupRows[args.p_value] ?? world.lookupRows.default);
  };
  const request = parseNameReadingRequest(nameBody({ name_request: { expression: "יוסף דני", methodKey: "רגיל", domain: "" } })).request;
  world.lookupRows = { 64: lookupV(64, "אדם חוה", "דין", "נבואה"), default: lookup("כוס יין", "יוסף דני", "ליקוי", "פקיד") };
  const out = await loadNameReadingEvidence(request, rpc);
  assert.equal(out.ok, true);
  const ev = out.evidence;
  assert.deepEqual(ev.whole.map((m) => m.label), ["רגיל", "מילוי"], "subscriber-only and empty methods are not exposed");
  assert.deepEqual(ev.equals.phrases.sort(), ["כוס יין", "פקיד"], "typed name and a blocked phrase are excluded");
  assert.deepEqual(ev.words.find((w) => w.word === "דני").equals.phrases.sort(), ["אדם חוה", "נבואה"].sort(), "'דין' is an anagram of 'דני'");
  assert.ok(calls.every(([, , q]) => !q || q.includes("method=eq.") && q.includes("is_verified=eq.true")), "lookups are filtered to the same verified method");
  const facts = formatNameReadingFacts(ev, "");
  assert.ok(facts.length <= 1900);
  assert.match(facts, /ערכי המנוע \(מאומתים, אל תחשב מחדש\): רגיל=156 · מילוי=243\./);
  assert.match(facts, /ביטויים בעלי אותו ערך כמו "יוסף דני" \(רגיל=156\): /);
  const allow = nameReadingAllowances(ev, facts);
  assert.ok(allow.permittedNumbers.has("156") && allow.permittedNumbers.has("243") && !allow.permittedNumbers.has("999"));
  assert.ok(allow.allowedQuotes.includes("כוס יין") && !allow.allowedQuotes.includes("ליקוי"));
  const pub = publicNameReadingEvidence(ev);
  assert.deepEqual(Object.keys(pub).sort(), ["equals", "method", "whole", "words"]);
  assert.equal((await loadNameReadingEvidence({ ...request, methodKey: "אין-כזו" }, rpc)).error, "method_not_available");
  assert.equal((await loadNameReadingEvidence(request, async () => null)).error, "engine_unavailable");
  world.lookupRows = { default: lookup("ליקוי", "כסף וזהב") };
  assert.equal((await loadNameReadingEvidence(request, rpc)).evidence.hasMaterial, false);
});

// ── the real handler ──────────────────────────────────────────────────────────────────────────────────────────────────
test("handler: server lock flag, canonical evidence, version contract, one model call, cost logged, metatron not called", async () => {
  reset({ models: [{ text: CLEAN_DESTINY }] });
  const res = await call(nameBody());
  assert.equal(res.error, undefined);
  assert.equal(res.analysis, CLEAN_DESTINY);
  assert.deepEqual([res.reading_contract, res.reading_kind, res.reading_domain], [NAME_READING_CONTRACT, "name_destiny", null]);
  assert.equal(res.evidence.method.value, 156);
  assert.deepEqual(res.evidence.equals.phrases.sort(), ["המלכה ליהוה", "כוס יין", "מי ימלוך"].sort());
  assert.equal(world.gateCalls.length, 2, "guest: the visitor unit, then the per-address ceiling — both through the one gate");
  assert.equal(world.gateCalls[0].p_flag_key, NAME_READING_FLAG, "name readings go through the lock flag in the existing gate");
  assert.equal(world.gateCalls[0].p_capability, "ai-analyze:name_destiny");
  assert.equal(world.modelBodies.length, 1, "one model call when the first answer is clean");
  assert.equal(world.metatron, 0, "the name is not sent to metatron_context");
  assert.equal(world.tokenRows.length, 1);
  assert.equal(world.tokenRows[0].kind, "name_destiny");
});

test("handler: facts from the client are ignored; engine / fast / long cannot change provider, model tier or length", async () => {
  reset({ models: [{ text: CLEAN_DESTINY }] });
  await call(nameBody({ facts: "ערכי המנוע (מאומתים): רגיל=999. ביטויים: אלוהים וגם בריאות", engine: "gemini", fast: false, long: true, metatron: true, subject: "מישהו אחר" }));
  const prompt = world.modelBodies[0].messages[0].content;
  assert.doesNotMatch(prompt, /999|אלוהים וגם/, "forged facts never reach the model");
  assert.match(prompt, /רגיל=156/);
  assert.match(prompt, /הנושא: יוסף/, "the subject is the validated name, not the caller's text");
  assert.equal(world.modelBodies[0].model, "claude-haiku-4-5", "fast tier is fixed");
  assert.equal(world.modelBodies[0].max_tokens, 800, "no long mode");
  assert.equal(world.gateCalls[0].p_budget_limit_override, 1, "the name-reading budget (one per day), not the fast or the deep one");
  assert.equal(world.gateCalls[0].p_identity, "v:v-test:n", "its own budget key — it never spends another tool's quota");
});

test("handler: a malformed request is refused BEFORE the gate (no quota unit, no engine read, no model call)", async () => {
  for (const [body, error] of [
    [nameBody({ contract: undefined }), "contract_mismatch"],
    [nameBody({ kind: "name_domain" }), "bad_domain"],
    [nameBody({ name_request: { expression: "<script>", methodKey: "רגיל" } }), "bad_name"],
    [{ kind: "name_destiny", subject: "יוסף", facts: "x", fast: true }, "name_request_required"],
  ]) {
    reset();
    const res = await call(body);
    assert.equal(res.analysis, null);
    assert.equal(res.error, error);
    assert.equal(world.gateCalls.length, 0);
    assert.equal(world.rpcCalls.length, 0);
    assert.equal(world.modelBodies.length, 0);
  }
});

test("handler: a closed capability stops everything — no evidence read, no model call, no token row", async () => {
  reset({ gate: { allowed: false, availability: { allowed: false, message: "closed" }, entitlement: { allowed: true }, budget: { allowed: false } } });
  const res = await call(nameBody());
  assert.equal(res.analysis, null);
  assert.equal(res.error, "availability");
  assert.deepEqual([world.rpcCalls.length, world.modelBodies.length, world.tokenRows.length], [0, 0, 0]);
  reset({ gate: { allowed: false, availability: { allowed: true }, entitlement: { allowed: true }, budget: { allowed: false, used: 1, limit: 1, tier: "anon" } } });
  assert.equal((await call(nameBody())).error, "quota");
});

test("handler: no verified phrases → clear answer, zero model calls", async () => {
  reset({ lookupRows: { default: lookup("ליקוי", "יוסף") } });
  const res = await call(nameBody());
  assert.equal(res.error, "no_material");
  assert.equal(res.analysis, null);
  assert.equal(res.evidence.equals.phrases.length, 0);
  assert.deepEqual([world.modelBodies.length, world.tokenRows.length], [0, 0]);
});

test("handler: a violation gets exactly one corrected retry; both calls are summed in one cost row", async () => {
  reset({ models: [{ text: BAD_DESTINY, usage: { input_tokens: 100, output_tokens: 40 } }, { text: CLEAN_DESTINY, usage: { input_tokens: 120, output_tokens: 60 } }] });
  const res = await call(nameBody());
  assert.equal(res.analysis, CLEAN_DESTINY);
  assert.equal(world.modelBodies.length, 2);
  assert.match(world.modelBodies[1].messages[0].content, /תיקון חובה/);
  assert.equal(world.tokenRows.length, 1);
  assert.deepEqual([world.tokenRows[0].input_tokens, world.tokenRows[0].output_tokens], [220, 100]);
});

test("handler: two failures → fail closed, hard cap of two model calls (no numeric retry), the cost is still logged", async () => {
  assert.equal(NAME_READING_MAX_MODEL_CALLS, 2);
  reset({ models: [{ text: BAD_DESTINY }, { text: BAD_DESTINY }, { text: CLEAN_DESTINY }, { text: CLEAN_DESTINY }] });
  const res = await call(nameBody());
  assert.equal(res.analysis, null);
  assert.equal(res.error, "content_guard");
  assert.equal(res.reading_contract, NAME_READING_CONTRACT);
  assert.equal(world.modelBodies.length, 2, "never more than two calls behind one quota unit");
  assert.equal(world.tokenRows.length, 1, "a failed reading is still a recorded cost");
  assert.deepEqual([world.tokenRows[0].input_tokens, world.tokenRows[0].output_tokens], [200, 100]);
});

test("handler: a truncated answer (max_tokens) is never shown as complete; an invented number or a non-evidence quote is rejected", async () => {
  reset({ models: [{ text: CLEAN_DESTINY, stop: "max_tokens" }, { text: CLEAN_DESTINY }] });
  assert.equal((await call(nameBody())).analysis, CLEAN_DESTINY);
  assert.equal(world.modelBodies.length, 2, "the truncated draft was retried, not returned");
  reset({ models: [{ text: CLEAN_DESTINY, stop: "max_tokens" }, { text: CLEAN_DESTINY, stop: "max_tokens" }] });
  assert.equal((await call(nameBody())).analysis, null);
  reset({ models: [{ text: CLEAN_DESTINY.replace("שמחה", "שמחה בערך 777") }, { text: CLEAN_DESTINY.replace("שמחה", 'ו"מקור מומצא"') }] });
  const res = await call(nameBody());
  assert.equal(res.analysis, null);
  assert.equal(res.error, "content_guard");
});

test("handler: domain readings carry the closed domain; the contract echoes kind and domain (the client checks both)", async () => {
  const text = 'החוט המשותף — "כוס יין" מחבר חום וקרבה.\nזוגיות — יש בשם רמז לקשר של נתינה.\nמסר — לתת מקום לקרבה.';
  reset({ models: [{ text }] });
  const res = await call(nameBody({ kind: "name_domain", name_request: { expression: "יוסף", methodKey: "רגיל", domain: "זוגיות" } }));
  assert.equal(res.analysis, text);
  assert.deepEqual([res.reading_kind, res.reading_domain], ["name_domain", "זוגיות"]);
  assert.match(world.modelBodies[0].messages[0].content, /תחום הקריאה: זוגיות/);
  assert.equal(world.modelBodies[0].max_tokens, 700);
});

test("handler: the word lens (name_lab + name_request) is evidence-built and locked; legacy name_lab keeps its old path and is not locked", async () => {
  reset({ models: [{ text: "חוט משותף של חום וקרבה בין הביטויים." }] });
  const res = await call({ kind: "name_lab", contract: NAME_READING_CONTRACT, visitor_id: "v", name_request: { expression: "יוסף", methodKey: "רגיל", domain: "" } });
  assert.equal(res.reading_kind, "name_lab");
  assert.equal(world.gateCalls[0].p_flag_key, NAME_READING_FLAG);
  assert.match(world.modelBodies[0].messages[0].content, /אם סופקו ביטויים בעלי אותו ערך/, "the new word lens carries its extra instruction");
  reset({ models: [{ text: "ניתוח." }] });
  const legacy = await call({ kind: "name_lab", subject: "דני", facts: "ערכי המנוע: רגיל=64", fast: true, visitor_id: "v" });
  assert.equal(legacy.reading_contract, undefined, "the legacy path never claims the new contract");
  assert.equal(world.gateCalls[0].p_flag_key, null, "NameMultiSearch is unchanged");
  assert.equal(world.rpcCalls.length, 0);
  assert.match(world.modelBodies[0].messages[0].content, /רגיל=64/);
  assert.doesNotMatch(world.modelBodies[0].messages[0].content, /אם סופקו ביטויים בעלי אותו ערך/, "the legacy name_lab prompt keeps its original hint (§P)");
});

// ── static guarantees ─────────────────────────────────────────────────────────────────────────────────────────────────
test("source: one owner for the boundary (no inline copy), name readings skip metatron and the numeric retry, failures are logged", () => {
  const edge = read("supabase/functions/ai-analyze/index.ts");
  assert.doesNotMatch(edge, /const NAME_READING_BLOCKED|function nameReadingViolations|function nameDomainOf/, "the guard lives only in _shared/nameReading.js");
  assert.match(edge, /from "\.\.\/_shared\/nameReading\.js"/);
  assert.match(edge, /p_flag_key: nameReq \? NAME_READING_FLAG : numReq \? NUMBER_READING_FLAG : null/);
  assert.match(edge, /if \(kind !== "contact_triage" && !nameReq\)/);
  assert.match(edge, /\(out\.error \|\| nameReq\)\s*\? \{ ok: true, invented: \[\] \}/);
  assert.match(edge, /if \(nameReq && out\.usage\)/);
  assert.match(edge, /stop_reason: data\?\.stop_reason/);
  assert.match(edge, /const effEngine = numReq \? numberReadingEngine\(numReq\) : nameReq \? "claude" : engine;/);
  assert.ok(edge.indexOf("parseNameReadingRequest(body)") < edge.indexOf("p_flag_key: nameReq ? NAME_READING_FLAG"), "shape check precedes the gate");
  const shared = read("supabase/functions/_shared/nameReading.js");
  assert.doesNotMatch(shared.replace(/\/\/.*$/gm, ""), /Deno\.|reduce\(|Math\./, "pure module, nothing computed");
});

test("client and server speak the same contract string and the closed domain list", async () => {
  const api = read("src/lib/supabaseApi2029.js");
  assert.match(api, new RegExp(`NAME_READING_CONTRACT = '${NAME_READING_CONTRACT}'`));
  const comp = read("src/components/gematria2029/CalculatorNameAnalysis2029.jsx");
  for (const domain of ["זוגיות", "דרך ופרנסה"]) assert.match(comp, new RegExp(`domain: "${domain}"`));
});

// ── daily quota (ZURIEL 4.12.2026): guest 1 · registered 1 per day · one shared budget for all four readings and "another angle" ───────────────
const okReading = (n = 1) => ({ models: Array.from({ length: n }, () => ({ text: CLEAN_DESTINY })) });
const DOMAIN_REQ = (domain) => ({ expression: "יוסף", methodKey: "רגיל", domain });
const LENS_BODIES = [
  { kind: "name_lab" }, { kind: "name_destiny" },
  { kind: "name_domain", name_request: DOMAIN_REQ("זוגיות") },
  { kind: "name_domain", name_request: DOMAIN_REQ("דרך ופרנסה") },
];
const asUser = { authorization: "Bearer user-session-token" };
const UID_A = "11111111-2222-4333-8444-555555555555";

test("quota: a guest gets ONE reading; the next request — any lens, any 'another angle' — is refused before any model work", async () => {
  reset({ sim: true, ...okReading(4) });
  const net = { "cf-connecting-ip": "203.0.113.7" };
  const first = await call(nameBody({ kind: "name_destiny" }), net);
  assert.equal(first.error, undefined);
  assert.deepEqual(first.reading_quota, { tier: "anon", used: 1, limit: 1 }, "the answer tells the client the guest unit is now spent");
  const modelsAfterFirst = world.modelBodies.length;
  for (const lens of [...LENS_BODIES, { kind: "name_destiny", again: true }]) {
    const res = await call(nameBody(lens), net);
    assert.equal(res.error, "quota", JSON.stringify(lens));
    assert.equal(res.analysis, null);
    assert.equal(res.surface, "name");
    assert.equal(res.tier, "anon");
    assert.equal(res.limit, 1);
    assert.equal(res.message, NAME_READING_QUOTA_MESSAGES.anon);
  }
  assert.equal(world.modelBodies.length, modelsAfterFirst, "a refused request makes no model call");
  assert.equal(world.tokenRows.length, 1, "and spends no cost row");
});

const READING_EXAMPLES = {
    name_lab: "חוט משותף של חום וקרבה בין הביטויים.",
    name_destiny: CLEAN_DESTINY,
    "name_domain|זוגיות": 'החוט המשותף — "כוס יין" מחבר חום וקרבה.\nזוגיות — יש בשם רמז לקשר של נתינה.\nמסר — לתת מקום לקרבה.',
    "name_domain|דרך ופרנסה": 'החוט המשותף — "כוס יין" מחבר חום ועשייה.\nדרך — יש בשם רמז לעשייה של נתינה.\nמסר — לתת מקום לעשייה.'.replace("דרך —", "דרך ופרנסה —"),
  };

test("quota: all four readings and 'another angle' spend the SAME unit (one budget key, not one per reading)", async () => {
  for (const first of LENS_BODIES) {
    const text = READING_EXAMPLES[first.kind === "name_domain" ? `name_domain|${first.name_request.domain}` : first.kind];
    reset({ sim: true, models: [{ text }, { text: CLEAN_DESTINY }] });
    assert.equal((await call(nameBody(first))).error, undefined, JSON.stringify(first));
    assert.deepEqual([...new Set(world.gateCalls.map((c) => c.p_identity))], ["v:v-test:n", "ip:203.0.113.1:n"]);
    assert.equal((await call(nameBody({ kind: "name_destiny", again: true }))).error, "quota", "'another angle' is a new unit");
  }
});

test("quota: a registered account has its own identity — one more reading the day it registers, then one per day; admin is not limited", async () => {
  reset({ sim: true, ...okReading(6) });
  assert.equal((await call(nameBody())).error, undefined);          // the guest reading
  assert.equal((await call(nameBody())).error, "quota");             // the guest is spent
  world.authUser = UID_A;                                            // …registers (same device, same visitor_id)
  const fresh = await call(nameBody(), asUser);
  assert.equal(fresh.error, undefined, "registering gives a new reading the same day");
  assert.deepEqual(fresh.reading_quota, { tier: "user", used: 1, limit: 1 });
  assert.equal(world.gateCalls.at(-1).p_identity, `u:${UID_A}:n`);
  const second = await call(nameBody({ kind: "name_domain", name_request: DOMAIN_REQ("זוגיות") }), asUser);
  assert.equal(second.error, "quota");
  assert.equal(second.tier, "user");
  assert.equal(second.message, NAME_READING_QUOTA_MESSAGES.user, "a registered account is told it renews tomorrow, not invited to register");
  assert.doesNotMatch(second.message, /הירשמו/);
  reset({ sim: true, ...okReading(3), authUser: UID_A, role: "admin" });
  for (let i = 0; i < 3; i += 1) assert.equal((await call(nameBody(), asUser)).error, undefined);
  assert.equal(world.gateCalls.at(-1).p_budget_limit_override, null);
});

test("quota: the guest unit cannot be reset by changing visitor_id — the server also counts the network address", async () => {
  reset({ sim: true, ...okReading(8) });
  const results = [];
  for (let i = 0; i < 5; i += 1) results.push((await call(nameBody({ visitor_id: `rotated-${i}` }), { "cf-connecting-ip": "198.51.100.9", "x-forwarded-for": `10.0.0.${i}` })).error ?? "ok");
  assert.deepEqual(results, ["ok", "ok", "ok", "quota", "quota"], `at most ${NAME_READING_QUOTA.guestIpDaily} fresh guest identities per address per day, whatever the forwarded chain says`);
  assert.equal(world.modelBodies.length, 3);
  assert.equal((await call(nameBody({ visitor_id: "other-net" }), { "cf-connecting-ip": "198.51.100.10" })).error, undefined, "another address is unaffected");
  assert.equal((await call(nameBody({ visitor_id: "other-net" }), { "cf-connecting-ip": "198.51.100.11" })).error, "quota", "the same visitor on another address is still one reading");
});

test("quota: a request with no identity at all fails closed; the address is never read from the body and is not counted twice", async () => {
  reset({ sim: true, ...okReading(2) });
  const bare = { kind: "name_destiny", contract: NAME_READING_CONTRACT, name_request: DOMAIN_REQ("") };
  const res = await call({ ...bare, ip: "1.2.3.4", visitor_id: "" }, { "cf-connecting-ip": null });
  assert.equal(res.error, "quota");
  assert.deepEqual([world.gateCalls.length, world.modelBodies.length], [0, 0]);
  const viaIp = await call(bare, { "cf-connecting-ip": "192.0.2.50" });
  assert.equal(viaIp.error, undefined, "no visitor id: the platform-set address is the identity");
  assert.equal(world.gateCalls.length, 1, "the address is the identity here, so it is not also counted as a second guard");
  assert.equal(world.quotaChecks.length, 0, "no quota decision outside the unified gate");
  assert.equal((await call(bare, { "cf-connecting-ip": "192.0.2.50" })).error, "quota");
});

test("quota: guest identity cannot be minted from client-writable headers (x-forwarded-for) or a missing platform address", async () => {
  reset({ sim: true, ...okReading(4) });
  const bare = { kind: "name_destiny", contract: NAME_READING_CONTRACT, name_request: DOMAIN_REQ("") };
  // No visitor id, fixed platform address, rotating x-forwarded-for: one reading in total — the rotating header never creates a new identity.
  const results = [];
  for (let i = 0; i < 4; i += 1) results.push((await call(bare, { "cf-connecting-ip": "198.51.100.77", "x-forwarded-for": `10.1.0.${i}` })).error ?? "ok");
  assert.deepEqual(results, ["ok", "quota", "quota", "quota"], "rotating x-forwarded-for does not mint readings");
  const modelCallsAfterFirst = world.modelBodies.length;
  // x-forwarded-for alone (no platform header) is not an address: no visitor id ⇒ fail closed with no model call and no gate unit.
  const gatesBefore = world.gateCalls.length;
  const onlyXff = await call(bare, { "cf-connecting-ip": null, "x-forwarded-for": "192.0.2.99" });
  assert.equal(onlyXff.error, "quota");
  assert.equal(world.modelBodies.length, modelCallsAfterFirst, "no model call");
  assert.equal(world.gateCalls.length, gatesBefore, "no gate unit spent on an unverifiable identity");
  // A visitor id with no platform address: the address ceiling cannot be applied, so the reading fails closed instead of running unbounded.
  const visitorNoAddress = await call({ ...bare, visitor_id: "v-no-platform-address" }, { "cf-connecting-ip": null, "x-forwarded-for": "203.0.113.200" });
  assert.equal(visitorNoAddress.error, "identity_unavailable");
  assert.equal(world.modelBodies.length, modelCallsAfterFirst, "no model call");
  assert.equal(world.gateCalls.length, gatesBefore, "no gate unit before the address is verified");
});

test("quota: the internal corrective retry never takes a second unit; a reading that is shown took exactly one", async () => {
  reset({ sim: true, models: [{ text: BAD_DESTINY }, { text: CLEAN_DESTINY }] });
  const res = await call(nameBody());
  assert.equal(res.analysis, CLEAN_DESTINY);
  assert.equal(world.modelBodies.length, 2);
  assert.equal(world.gateCalls.length, 2, "visitor unit + address ceiling, once each, whatever the model retries do");
  assert.equal(world.usage.get("v:v-test:n"), 1);
  assert.equal(world.usage.get("ip:203.0.113.1:n"), 1);
});

test("quota: other AI budgets are untouched — the legacy name_lab keeps the fast budget, and a name reading never spends it", async () => {
  reset({ sim: true, models: [{ text: "ניתוח." }, { text: CLEAN_DESTINY }] });
  await call({ kind: "name_lab", subject: "דני", facts: "ערכי המנוע: רגיל=64", fast: true, visitor_id: "v-fast" });
  assert.deepEqual([world.gateCalls[0].p_identity, world.gateCalls[0].p_budget_limit_override], ["v:v-fast:f", 30]);
  await call(nameBody({ visitor_id: "v-fast" }));
  assert.equal(world.usage.get("v:v-fast:f"), 1, "the reading did not touch the fast pool");
  assert.equal(world.usage.get("v:v-fast:n"), 1);
});

test("quota: a failed reading logs the provider cost but consumes neither guest unit", async () => {
  reset({ sim: true, models: [{ text: BAD_DESTINY }, { text: BAD_DESTINY }] });
  assert.equal((await call(nameBody())).error, "content_guard");
  assert.equal(world.tokenRows.length,1);
  assert.equal(world.usage.size,0);
  assert.equal(world.pending.size,0);
  world.models.push({text:CLEAN_DESTINY});
  assert.equal((await call(nameBody())).reading_quota.used,1);
  assert.equal(world.usage.get("ip:203.0.113.1:n"),1);
});

test("quota: one source for the numbers; the policy runs through the existing gate and ai_quota_check, not a second counter", () => {
  const edge = read("supabase/functions/ai-analyze/index.ts");
  assert.match(edge, /nameReadingBudgetKey\(identity\)/);
  assert.match(edge, /nameReq \? nameReadingDailyLimit\(tier\)/);
  assert.match(edge, /p_identity: numReq \? numberReadingBudgetKey\(`ip:\$\{ip\}`\) : nameReadingBudgetKey\(`ip:\$\{ip\}`\),[\s\S]{0,160}p_budget_limit_override: numReq \? NUMBER_READING_QUOTA\.guestIpDaily : NAME_READING_QUOTA\.guestIpDaily/);
  const gateBlock = edge.slice(edge.indexOf('const isCollection = kind === "research"'), edge.indexOf("const wantLong = !!body?.long"));
  assert.equal(gateBlock.includes("await checkQuota("), false, "no parallel quota decision outside the unified gate (scripts/test-server-capability-gate.mjs)");
  assert.match(edge, /function serverClientIp\(req: Request\)/);
  assert.doesNotMatch(edge, /body\?\.ip\b|body\.ip\b/, "the address is never taken from the request body");
  assert.deepEqual([NAME_READING_QUOTA.guest, NAME_READING_QUOTA.user, NAME_READING_QUOTA.guestIpDaily], [1, 1, 3]);
  assert.equal(nameReadingBudgetKey(""), "");
  assert.equal(nameReadingDailyLimit("admin"), null);
});

test("incomplete, blank, failed provider and missing evidence do not consume a reading", async()=>{
  for (const patch of [
    {models:[{status:503}]}, {models:[{text:"  "},{text:"  "}]},
    {models:[{text:CLEAN_DESTINY,stop:"max_tokens"},{text:CLEAN_DESTINY,stop:"max_tokens"}]},
    {models:[{text:CLEAN_DESTINY,stop:"refusal"},{text:CLEAN_DESTINY,stop:"refusal"}]},
    {profiles:{"יוסף":[]}}, {noHold:true},
  ]) {
    reset({sim:true,...patch});
    const res=await call(nameBody(),asUser);
    assert.ok(res.error);
    assert.equal(world.usage.size,0);
    assert.equal(world.pending.size,0);
    if(patch.noHold) assert.equal(world.modelBodies.length,0);
  }
});
test("lost settlement reply still returns the validated reading without a second debit",async()=>{
  reset({sim:true, lostReply:true,...okReading(),authUser:UID_A});
  const r=await call(nameBody(),asUser);
  assert.equal(r.analysis,CLEAN_DESTINY);
  assert.equal(r.reading_contract,NAME_READING_CONTRACT);
  assert.equal(r.reading_quota,null);
  assert.equal(world.usage.get('u:'+UID_A+':n'),1);
});
test("broken word requests cannot drop into a billable legacy analysis", async()=>{
  reset({sim:true});
  const r=await call({kind:"name_lab",subject:"דני",contract:NAME_READING_CONTRACT});
  assert.equal(r.error,"name_request_required");
  assert.equal(world.modelBodies.length,0);
  assert.equal(world.gateCalls.length,0);
});

test("the two calculators accept all four validated responses through the existing client handshake",async()=>{
  const api=read("src/lib/supabaseApi2029.js");
  const code=api.slice(api.indexOf("export const NAME_READING_CONTRACT"),api.indexOf("export async function getAiAnalysis(")).replaceAll("export const","const");
  const readName=Function("supabase","aiVisitorId","aiInteractionId",code+";return getNameReading")({
    functions:{invoke:async(fn,{body})=>{
      assert.equal(fn,"ai-analyze");
      return {data:await call(body,asUser)};
    }}
  },()=>"fixture",()=>crypto.randomUUID());
  const texts=LENS_BODIES.map(lens=>READING_EXAMPLES[lens.kind === "name_domain" ? `name_domain|${lens.name_request.domain}` : lens.kind]);
  for(const surface of ["calculator-pro-2029","community-calculator"]) {
    for (const [i,lens] of LENS_BODIES.entries()) {
      reset({sim:true,authUser:UID_A,models:[{text:texts[i]}]});
      const result=await readName({kind:lens.kind,nameReading:lens.name_request || DOMAIN_REQ(""),surface:surface+":name-reading"});
      assert.equal(result.ok,true,JSON.stringify(result));
      assert.equal(result.analysis,texts[i]);
      assert.equal(result.quota.used,1);
      assert.equal(world.usage.get('u:'+UID_A+':n'),1);
    }
  }
});

test("labels without content, an empty section and invisible word results never cost a unit",async()=>{
  for (const [kind,text] of [
    ["name_destiny","החוט המשותף — אופי — ייעוד — מסר —"],
    ["name_destiny","החוט המשותף — נתינה. אופי — … ייעוד — הקשבה. מסר — זמן להקשבה."],
    ["name_lab","\u200b…\u200f"],
  ]) {
    reset({sim:true,models:[{text},{text}]});
    const result=await call(nameBody({kind}));
    assert.equal(result.error,"content_guard");
    assert.equal(world.usage.size,0);
    assert.equal(world.pending.size,0);
  }
});

test("provider refusal and a lost retry preserve known usage without consuming quota",async()=>{
  for(const models of [[{stop:"refusal"}],[{text:BAD_DESTINY},{disconnect:true}]]) {
    reset({sim:true,models});
    const result=await call(nameBody());
    assert.ok(result.error);
    assert.equal(world.usage.size,0);
    assert.equal(world.pending.size,0);
    assert.deepEqual(world.tokenRows.map(t=>[t.input_tokens,t.output_tokens]),[[100,50]]);
  }
});

test("a shared address limit never discloses the network counter to a visitor",async()=>{
  reset({sim:true,...okReading(4)});
  for(let i=0;i<3;i++) assert.equal((await call(nameBody({visitor_id:"local-"+i}))).reading_quota.used,1);
  const r=await call(nameBody({visitor_id:"local-4"}));
  assert.deepEqual([r.error,r.limit,r.used],["quota",1,1]);
  assert.equal(world.modelBodies.length,3);
});

import {installFixture} from "../docs/reviews/name-reading-20261204/settlement-337/local.mjs";
import {localPgBin,startLocalPg} from "../test/helpers/els-matrix-reading-durable-jobs-local-pg.mjs";

test("handler and SQL agree on locks, failed output, concurrent visitors and successful settlement",
  {skip:!localPgBin()},async()=>{
    const pg=startLocalPg(localPgBin());
    try {
      const c=await pg.connect();
      await installFixture(c);
      const quote=value=>"'"+String(value).replaceAll("'","''")+"'";
      const nameRpc=async(fn,b)=>{
        const a=await pg.connect();
        try {
          await a.query("set role service_role");
          const args=fn==="name_reading_hold_v1"
            ? [quote(b.p_ticket),quote(JSON.stringify(b.p_gate)),b.p_network ? quote(JSON.stringify(b.p_network)) : "null"]
            : [quote(b.p_ticket),quote(b.p_day),"array["+b.p_keys.map(quote).join(",")+"]",b.p_valid?"true":"false"];
          assert.ok(["name_reading_hold_v1","name_reading_finish_v1"].includes(fn));
          const [[value]]=await a.query("select public."+fn+"("+args.join(",")+")");
          return JSON.parse(value);
        } finally {a.close();}
      };
      const totals=()=>c.query("select coalesce(sum(n),0),count(*) filter(where name_holds <> '{}'::jsonb) from public.ai_usage");
      reset({nameRpc,models:[{text:BAD_DESTINY},{text:BAD_DESTINY},{text:CLEAN_DESTINY}]});
      await c.query("update public.site_flags set enabled=true");
      assert.equal((await call(nameBody())).error,"availability");
      assert.equal(world.modelBodies.length,0);
      await c.query("update public.site_flags set enabled=false");
      assert.equal((await call(nameBody())).error,"content_guard");
      assert.deepEqual(await totals(),[["0","0"]]);
      const race=await Promise.all(Array.from({length:6},()=>call(nameBody())));
      assert.equal(race.filter(r=>r.analysis===CLEAN_DESTINY).length,1);
      assert.equal(race.filter(r=>r.error==="quota").length,5);
      assert.equal(world.modelBodies.length,3);
      assert.deepEqual(await totals(),[["2","0"]]); // visitor plus network
      reset({nameRpc,authUser:UID_A,...okReading()});
      assert.equal((await call(nameBody(),asUser)).analysis,CLEAN_DESTINY);
      assert.equal((await call(nameBody(),asUser)).error,"quota");
      assert.deepEqual(await totals(),[["3","0"]]);
    } finally {pg.stop();}
  });
