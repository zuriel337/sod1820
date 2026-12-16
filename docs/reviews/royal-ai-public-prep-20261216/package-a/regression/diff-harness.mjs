// Differential regression for ai-analyze: the SAME requests are driven through two bundles (live readback vs candidate) with the SAME fake world
// (fake Supabase REST/RPC, fake Anthropic/Gemini). Records every outbound call and the HTTP response, normalises volatile ids/timestamps,
// and compares per case. Equal = identical status, body and outbound calls. Local only; mock provider; nothing touches live services.
// Usage: node diff-harness.mjs <bundleA.ts> <bundleB.ts> [labelA labelB]   (run from the repo root so esbuild resolves)
import { build } from "esbuild";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";

const [, , pathA, pathB, labelA = "A", labelB = "B"] = process.argv;
const env = { SUPABASE_URL: "https://fake.supabase.test", SUPABASE_SERVICE_ROLE_KEY: "svc-key", SUPABASE_ANON_KEY: "anon-key", ANTHROPIC_API_KEY: "k", GEMINI_API_KEY: "g" };
let handler = null;
globalThis.Deno = { env: { get: (k) => env[k] ?? "" }, serve: (fn) => { handler = fn; } };
const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "content-type": "application/json" } });
const world = { role: "user", authUser: "00000000-0000-4000-8000-0000000000aa", quotaAllowed: true, providerStatus: 0, calls: [], stop: "end_turn" };
const NORM = (s) => String(s).replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, "<uuid>").replace(/\d{4}-\d{2}-\d{2}T[\d:.]+Z?/g, "<ts>").replace(/"latency_ms":\d+/g, '"latency_ms":0').replace(/"(started|ended)_?[aA]t":"[^"]*"/g, '"$1":"<ts>"');
const ANSWER = "זהו ניתוח בדיקה קצר. המספר 1820 הוא ערך שהתקבל מהעובדות. זהו טקסט מדומה בלבד.";
globalThis.fetch = async (input, init = {}) => {
  const url = String(input?.url || input);
  const body = init?.body && typeof init.body === "string" ? (() => { try { return JSON.parse(init.body); } catch { return init.body; } })() : null;
  const path = url.replace(/^https?:\/\/[^/]+/, "");
  world.calls.push(NORM(`${(init.method || "GET")} ${path} ${body ? JSON.stringify(body) : ""}`));
  if (url.includes("/auth/v1/user")) return world.authUser ? json({ id: world.authUser }) : json({}, 401);
  if (url.includes("/rest/v1/users")) return json([{ role: world.role }]);
  if (url.includes("/rpc/ai_quota_check")) return json(world.quotaAllowed ? { allowed: true, used: 1, limit: 15, tier: body?.p_tier ?? "user" } : { allowed: false, used: 15, limit: 15, tier: body?.p_tier ?? "user" });
  if (url.includes("/rpc/fn_capability_execution_gate_v1")) return json({ allowed: world.quotaAllowed, availability: { allowed: true }, entitlement: { allowed: true }, budget: { allowed: world.quotaAllowed, used: world.quotaAllowed ? 1 : 15, limit: 15, tier: body?.p_budget_tier ?? "user" } });
  if (url.includes("/rpc/metatron_context")) return json({});
  if (url.includes("/rpc/op_trace_")) return json({ trace_id: "00000000-0000-4000-8000-000000000001", root_span_id: "00000000-0000-4000-8000-000000000002" });
  if (url.includes("/rest/v1/ai_token_log")) return json([{ id: 1 }]);
  if (url.includes("api.anthropic.com")) {
    if (world.providerStatus) return new Response("err", { status: world.providerStatus });
    return json({ content: [{ type: "text", text: ANSWER }], usage: { input_tokens: 100, output_tokens: 50 }, stop_reason: world.stop, model: body?.model });
  }
  if (url.includes("generativelanguage.googleapis.com")) {
    if (world.providerStatus) return new Response("err", { status: world.providerStatus });
    return json({ candidates: [{ content: { parts: [{ text: ANSWER }] }, finishReason: "STOP" }], usageMetadata: { promptTokenCount: 100, candidatesTokenCount: 50 } });
  }
  return json([]);
};

const load = async (p) => {
  const out = await build({ entryPoints: [p], bundle: true, platform: "neutral", format: "esm", write: false, logLevel: "silent", external: ["npm:*", "jsr:*", "https://*"] });
  const dir = mkdtempSync(join(tmpdir(), "ai-diff-"));
  const f = join(dir, "b.mjs"); writeFileSync(f, out.outputFiles[0].text);
  handler = null; await import(f + "?" + Math.random()); if (typeof handler !== "function") throw new Error("no handler " + p);
  return handler;
};
const F = "העובדות: 1820 = שיטה רגילה; 1820 = מילוי. מקור: מנוע הגימטריה.";
const base = { visitor_id: "v-test-1" };
const cases = [
  ["options", null, { method: "OPTIONS" }],
  ["empty-body", {}, {}],
  ["bad-json", "__bad__", {}],
  ["unknown-kind", { kind: "zzz", subject: "x" }, {}],
  ["number-fast-user", { kind: "number", subject: "1820", facts: F, fast: true, ...base }, {}],
  ["number-deep-user", { kind: "number", subject: "1820", facts: F, ...base }, {}],
  ["number-deep-admin", { kind: "number", subject: "1820", facts: F, ...base }, { role: "admin" }],
  ["number-deep-anon", { kind: "number", subject: "1820", facts: F, ...base }, { authUser: null }],
  ["number-long-admin", { kind: "number", subject: "1820", facts: F, long: true, ...base }, { role: "admin" }],
  ["number-again", { kind: "number", subject: "1820", facts: F, again: true, ...base }, {}],
  ["number-metatron", { kind: "number", subject: "1820", facts: F, metatron: true, ...base }, {}],
  ["compare", { kind: "compare", subject: "אהבה | אחדות", facts: F, ...base }, {}],
  ["notarikon", { kind: "notarikon", subject: "שלום", facts: F, ...base }, {}],
  ["verse", { kind: "verse", subject: "בראשית א א", facts: F, ...base }, {}],
  ["daily_verse", { kind: "daily_verse", subject: "בראשית א א", facts: F, ...base }, {}],
  ["research-deep", { kind: "research", subject: "אהבה", facts: F, ...base }, {}],
  ["research-gemini", { kind: "research", subject: "אהבה", facts: F, engine: "gemini", ...base }, {}],
  ["discovery", { kind: "discovery", subject: "אהבה", facts: F, ...base }, {}],
  ["guide", { kind: "guide", subject: "איפה מחשבון", ...base }, {}],
  ["conversation", { kind: "conversation", subject: "שלום", facts: F, ...base }, {}],
  ["post", { kind: "post", subject: "כותרת", facts: F, ...base }, {}],
  ["number_pair", { kind: "number_pair", subject: "1820|2029", facts: F, ...base }, {}],
  ["constellation", { kind: "canonical_value_constellation", subject: "1820", facts: F, ...base }, {}],
  ["routing_clarification", { kind: "routing_clarification", subject: "אהבה", facts: F, ...base }, {}],
  ["missing_name_expression", { kind: "missing_name_expression", subject: "אהבה", facts: F, ...base }, {}],
  ["contact_triage", { kind: "contact_triage", subject: "פנייה", facts: "טקסט פנייה", ...base }, { role: "admin" }],
  ["normalized_reflection", { kind: "number", subject: "1820", facts: F, operation: "normalized_reflection", ...base }, {}],
  ["raziel-invalid-selection", { kind: "research", persona: "raziel", subject: "x", els_matrix_reading_action: { selection: {} }, ...base }, {}],
  ["raziel-research-plain", { kind: "research", persona: "raziel", subject: "מה הקשר בין אהבה לאחדות", facts: "", intelligence_level: "deep", research_contract: "public-number-research-run-v1", surface_semantic: { surface: "number" }, ...base }, { role: "admin" }],
  ["raziel-els-planning", { kind: "research", persona: "raziel", subject: "חפש את אהבה בתורה", els_planning_action: { id: "els_guided_planning_v1" }, surface_semantic: { surface: "els" }, ...base }, { role: "admin" }],
  ["raziel-companion-hint", { kind: "research", persona: "raziel", subject: "בדוק רמז", companion_action: { id: "personal_area_companion_v1", surface: "personal_area", capability: "hint_review", focus: "checked_hint", opaque_refs: ["journey:journey_AbC12345"] }, ...base }, {}],
  ["raziel-els-matrix-reading", { kind: "research", persona: "raziel", subject: "קרא את המטריצה", els_matrix_context: { contract: "els_matrix_presentation_context_v1" }, els_matrix_reading_action: { op: "read" }, surface_semantic: { surface: "els" }, research_contract: "public-number-research-run-v1", ...base }, { role: "admin" }],
  ["raziel-view-mode", { kind: "research", persona: "raziel", subject: "הסבר", view_mode: "classic", conversation_resolution: { act: "follow_up" }, surface_context: { path: "/number/1820" }, ...base }, {}],
  ["raziel-anon", { kind: "research", persona: "raziel", subject: "מה זה 1820", facts: F, ...base }, { authUser: null }],
  ["trusted-channel-wa", { kind: "research", persona: "raziel", subject: "מה זה 1820", trusted_channel: "whatsapp", ...base }, {}],
  ["name_lab-legacy-no-request", { kind: "name_lab", subject: "דוד", facts: F, ...base }, {}],
  ["name_lab-legacy-fast", { kind: "name_lab", subject: "דוד", facts: F, fast: true, ...base }, { authUser: null }],
  ["quota-denied-anon", { kind: "number", subject: "1820", facts: F, ...base }, { authUser: null, quotaAllowed: false }],
  ["quota-denied-user-research", { kind: "research", subject: "אהבה", facts: F, ...base }, { quotaAllowed: false }],
  ["provider-500-number", { kind: "number", subject: "1820", facts: F, ...base }, { providerStatus: 500 }],
  ["provider-max-tokens", { kind: "number", subject: "1820", facts: F, ...base }, { stop: "max_tokens" }],
  ["name_destiny-contract (EXPECTED DELTA)", { kind: "name_destiny", contract: "name-reading-v1", name_request: { expression: "יוסף", methodKey: "רגיל", domain: "" }, ...base }, { role: "admin" }],
  ["name_domain-contract (EXPECTED DELTA)", { kind: "name_domain", contract: "name-reading-v1", name_request: { expression: "יוסף", methodKey: "רגיל", domain: "זוגיות" }, ...base }, { role: "admin" }],
  ["name_lab-contract (EXPECTED DELTA)", { kind: "name_lab", contract: "name-reading-v1", name_request: { expression: "יוסף", methodKey: "רגיל", domain: "" }, ...base }, { role: "admin" }],
  ["name_destiny-bad-shape (EXPECTED DELTA)", { kind: "name_destiny", contract: "name-reading-v1", name_request: { expression: "A", methodKey: "רגיל" }, ...base }, { role: "admin" }],
];
const run = async (h, [name, body, opt]) => {
  Object.assign(world, { role: "user", authUser: "00000000-0000-4000-8000-0000000000aa", quotaAllowed: true, providerStatus: 0, stop: "end_turn", calls: [] }, opt);
  const init = opt.method === "OPTIONS" ? { method: "OPTIONS" } : { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer t", "cf-connecting-ip": "203.0.113.7" }, body: body === "__bad__" ? "{not json" : JSON.stringify(body) };
  let status = 0, text = "";
  try { const r = await h(new Request("https://edge.test/ai-analyze", init)); status = r.status; text = await r.text(); } catch (e) { status = -1; text = "THROW " + String(e?.message || e).slice(0, 120); }
  return { status, text: NORM(text), calls: world.calls.slice(), name };
};
const hA = await load(pathA); const resA = []; for (const c of cases) resA.push(await run(hA, c));
const hB = await load(pathB); const resB = []; for (const c of cases) resB.push(await run(hB, c));
let same = 0, diff = 0; const lines = [];
const sha = (s) => createHash("sha256").update(s).digest("hex").slice(0, 10);
for (let i = 0; i < cases.length; i++) {
  const a = resA[i], b = resB[i];
  const eq = a.status === b.status && a.text === b.text && JSON.stringify(a.calls) === JSON.stringify(b.calls);
  if (eq) same++; else diff++;
  lines.push(`${eq ? "SAME" : "DIFF"}  ${a.name}  ${labelA}:${a.status}/${a.calls.length}calls/${sha(a.text)}  ${labelB}:${b.status}/${b.calls.length}calls/${sha(b.text)}`);
  if (!eq) { if (a.status !== b.status || a.text !== b.text) lines.push(`      body ${labelA}: ${a.text.slice(0, 140)}\n      body ${labelB}: ${b.text.slice(0, 140)}`); const ca = a.calls.join("\n"), cb = b.calls.join("\n"); if (ca !== cb) { const la = a.calls, lb = b.calls; const k = la.findIndex((x, j) => x !== lb[j]); lines.push(`      first call diff @${k}: ${labelA}=${(la[k] || "(none)").slice(0, 120)} | ${labelB}=${(lb[k] || "(none)").slice(0, 120)}`); } }
}
console.log(lines.join("\n")); console.log(`\nTOTAL ${cases.length} · SAME ${same} · DIFF ${diff}`);
