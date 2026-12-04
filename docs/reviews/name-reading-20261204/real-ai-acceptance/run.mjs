// Real-AI acceptance runner for the name readings (PR #1660). NOT run by CI and NOT run without an exact approval:
//   node docs/reviews/name-reading-20261204/real-ai-acceptance/run.mjs --dry        offline: proves this runner with a stub model (no provider call)
//   node docs/reviews/name-reading-20261204/real-ai-acceptance/run.mjs --live       real provider call, only in the approved isolated environment
// --live requires: ANTHROPIC_API_KEY (stored on the isolated environment through request_credential, never in chat or in a file),
//   NAME_READING_ACCEPTANCE_APPROVAL (the id of ZURIEL's recorded approval for this exact run), BUDGET_USD (hard stop), PRICE_IN_PER_MTOK / PRICE_OUT_PER_MTOK
//   (provider price list, entered by whoever runs it: the runner never assumes a price in --live), and ENGINE=http with SUPABASE_URL +
//   SUPABASE_SERVICE_ROLE_KEY of the ISOLATED project (read-only RPCs fn_method_profile / fn_number_lookup). ENGINE=fixture checks plumbing only.
// It bundles the REAL supabase/functions/ai-analyze/index.ts, so what is measured is the handler that would be deployed. Synthetic names only
// (no real person's name); only the gate, the token log and the trace are faked, and every outbound byte is captured for the privacy check.
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, "../../../..");
const argv = process.argv.slice(2);
const live = argv.includes("--live");
const dry = argv.includes("--dry");
if (live === dry) { console.error("choose exactly one of --dry or --live"); process.exit(2); }
const env = process.env;
if (live) {
  for (const k of ["ANTHROPIC_API_KEY", "NAME_READING_ACCEPTANCE_APPROVAL", "BUDGET_USD", "PRICE_IN_PER_MTOK", "PRICE_OUT_PER_MTOK"]) {
    if (!env[k]) { console.error(`--live refuses to run: ${k} is not set`); process.exit(2); }
  }
  if (env.ENGINE !== "http" || !env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) { console.error("--live needs ENGINE=http with the isolated project's SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY"); process.exit(2); }
}
const budget = Number(env.BUDGET_USD || 0);
const priceIn = Number(env.PRICE_IN_PER_MTOK || 0), priceOut = Number(env.PRICE_OUT_PER_MTOK || 0);
const outDir = env.OUT_DIR || join(here, "out");
mkdirSync(outDir, { recursive: true });

// ── synthetic subjects: invented or generic, never a real person ─────────────────────────────────────────────────────────
const NAMES = ["כוכב צפון", "נחל שקט", "הדס אביב", "אורן גל", "מיכל שחר"];
const LENSES = [
  { id: "word", kind: "name_lab", domain: "" }, { id: "destiny", kind: "name_destiny", domain: "" },
  { id: "love", kind: "name_domain", domain: "זוגיות" }, { id: "work", kind: "name_domain", domain: "דרך ופרנסה" },
];
const METHOD = "רגיל";
// Independent reference for the standard method (final letters count as their plain letter): used to check the engine's numbers, never to produce them.
const REG = { א: 1, ב: 2, ג: 3, ד: 4, ה: 5, ו: 6, ז: 7, ח: 8, ט: 9, י: 10, כ: 20, ך: 20, ל: 30, מ: 40, ם: 40, נ: 50, ן: 50, ס: 60, ע: 70, פ: 80, ף: 80, צ: 90, ץ: 90, ק: 100, ר: 200, ש: 300, ת: 400 };
const reference = (s) => [...s].reduce((a, c) => a + (REG[c] || 0), 0);

// ── fake world around the real handler ───────────────────────────────────────────────────────────────────────────────────
const captured = { outbound: [], console: [], gate: 0, modelCalls: 0, tokenRows: [], usage: { in: 0, out: 0 } };
const realFetch = globalThis.fetch;
const jsonResponse = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "content-type": "application/json" } });
const fixtureProfile = (phrase) => ["רגיל", "מילוי"].map((k, i) => ({ method_key: k, display_label: k, computed_value: reference(phrase) + i * 7, lifecycle_active: true, required_entitlement: "public" }));
const fixtureLookup = (value) => ["כוס יין", "עמוד ענן", "שער השמים", "מלכות שמחה", "ברכת שלום"].map((phrase) => ({ phrase, method: METHOD, value, is_verified: true, method_governed: true, method_active: true }));
const stubText = (prompt, system = "") => {
  const facts = prompt.slice(Math.max(0, prompt.lastIndexOf("ביטויים בעלי אותו ערך")));
  const q = [...facts.matchAll(/"([^"\n]{2,40})"/g)].map((m) => m[1]);
  const [a = "כוס יין", b = a] = q;
  const label = captured.lens; // the stub only needs to know which lens the runner is exercising
  if (label === "destiny") return `החוט המשותף — "${a}" ו"${b}" מחברים נתינה ושמחה.\nאופי — יש בשם רמז לנטייה לחבר.\nייעוד — כיוון של שליחות וחיבור.\nמסר — להאיר סביבך.`;
  if (label === "love") return `החוט המשותף — "${a}" מחבר קרבה ושמירה.\nזוגיות — יש בשם רמז לקשר שנותן מקום.\nמסר — לפתוח מקום לקרבה.`;
  if (label === "work") return `החוט המשותף — "${a}" מחבר עשייה ואחריות.\nדרך ופרנסה — יש בשם רמז לעשייה שמחברת בין אנשים.\nמסר — לבדוק אילו ערכים מובילים.`;
  return `החוט המשותף — "${a}" ו"${b}" מדברים על חיזוק ונתינה.\nמסר — יש בשם רמז לנתינה.`;
};
globalThis.fetch = async (input, init = {}) => {
  const url = String(input?.url || input);
  const raw = init?.body ? String(init.body) : "";
  let body = null; try { body = raw ? JSON.parse(raw) : null; } catch { /* not json */ }
  if (url.includes("api.anthropic.com")) {
    captured.modelCalls += 1;
    captured.outbound.push({ to: "provider", raw });
    if (dry) {
      const prompt = body?.messages?.map((m) => (typeof m.content === "string" ? m.content : JSON.stringify(m.content))).join("\n") || "";
      captured.lastStub = stubText(prompt, typeof body?.system === "string" ? body.system : JSON.stringify(body?.system || ""));
      return jsonResponse({ content: [{ type: "text", text: captured.lastStub }], usage: { input_tokens: 400, output_tokens: 120 }, stop_reason: "end_turn" });
    }
    return realFetch(input, init);
  }
  captured.outbound.push({ to: url.replace(/\?.*$/, ""), raw });
  if (url.includes("/rpc/fn_capability_execution_gate_v1")) { captured.gate += 1; return jsonResponse({ allowed: true, budget: { allowed: true, consumed: true } }); }
  if (url.includes("/rpc/fn_method_profile") || url.includes("/rpc/fn_number_lookup")) {
    if (env.ENGINE === "http") return realFetch(`${env.SUPABASE_URL}${new URL(url).pathname}${new URL(url).search}`, { ...init, headers: { ...(init.headers || {}), apikey: env.SUPABASE_SERVICE_ROLE_KEY, authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` } });
    return jsonResponse(url.includes("fn_method_profile") ? fixtureProfile(body.p_phrase) : fixtureLookup(body.p_value));
  }
  if (url.includes("/rest/v1/ai_token_log")) { captured.tokenRows.push(body); return jsonResponse([{ id: captured.tokenRows.length }]); }
  if (url.includes("/rpc/op_trace_")) return jsonResponse({ trace_id: "00000000-0000-4000-8000-000000000001", root_span_id: "00000000-0000-4000-8000-000000000002" });
  return jsonResponse([]);
};
for (const level of ["log", "info", "warn", "error", "debug"]) { const orig = console[level].bind(console); console[level] = (...a) => { if (!String(a[0] || "").startsWith("[runner]")) captured.console.push(a.map(String).join(" ")); orig(...a); }; }
const runnerLog = (...a) => console.log("[runner]", ...a);

let handler = null;
globalThis.Deno = { env: { get: (k) => (k === "ANTHROPIC_API_KEY" ? env.ANTHROPIC_API_KEY || "dry-key" : { SUPABASE_URL: "https://isolated.supabase.test", SUPABASE_SERVICE_ROLE_KEY: "svc", SUPABASE_ANON_KEY: "anon" }[k] ?? "") }, serve: (fn) => { handler = fn; } };
const bundle = await build({ entryPoints: [join(repo, "supabase/functions/ai-analyze/index.ts")], bundle: true, platform: "neutral", format: "esm", write: false, logLevel: "silent", external: ["npm:*", "jsr:*", "https://*"] });
const dir = mkdtempSync(join(tmpdir(), "name-reading-real-"));
writeFileSync(join(dir, "bundle.mjs"), bundle.outputFiles[0].text);
await import(join(dir, "bundle.mjs"));
if (typeof handler !== "function") { console.error("handler did not register"); process.exit(1); }

const { NAME_READING_CONTRACT, nameReadingViolations, numericLiterals } = await import(join(repo, "supabase/functions/_shared/nameReading.js"));
const call = async (body) => (await handler(new Request("https://isolated.test/functions/v1/ai-analyze", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }))).json();

const report = { mode: live ? "live" : "dry (stub model: proves the runner, not the model)", engine: env.ENGINE === "http" ? "isolated project RPCs" : "fixture (plumbing only; gematria compared with an independent reference)", approval: env.NAME_READING_ACCEPTANCE_APPROVAL || null, rows: [], totals: {} };
let spent = 0, clicks = 0, failed = 0;
outer: for (const name of NAMES) for (const lens of LENSES) {
  captured.lens = lens.id;
  const before = { gate: captured.gate, model: captured.modelCalls, tokens: captured.tokenRows.length };
  const res = await call({ kind: lens.kind, contract: NAME_READING_CONTRACT, visitor_id: "v-acceptance", interaction_id: `acc-${clicks}`, surface: "acceptance:name-reading", name_request: { expression: name, methodKey: METHOD, domain: lens.domain } });
  clicks += 1;
  const row = { name, lens: lens.id, ok: !res.error && typeof res.analysis === "string", error: res.error || null, detail: res.detail || null, stub: res.error ? captured.lastStub : undefined, checks: {} };
  const gate = captured.gate - before.gate, calls = captured.modelCalls - before.model;
  const tokens = captured.tokenRows.slice(before.tokens).reduce((a, r) => ({ in: a.in + (r?.input_tokens || 0), out: a.out + (r?.output_tokens || 0) }), { in: 0, out: 0 });
  captured.usage.in += tokens.in; captured.usage.out += tokens.out;
  const usd = (tokens.in * priceIn + tokens.out * priceOut) / 1e6;
  spent += usd;
  row.quota = { gateCalls: gate, modelCalls: calls, tokens, usd: live ? Number(usd.toFixed(6)) : null };
  row.checks.oneQuotaUnitPerClick = gate === 1;
  row.checks.atMostTwoModelCalls = calls <= 2;
  row.checks.costLoggedForEveryCall = calls === 0 || captured.tokenRows.length - before.tokens >= 1;
  if (row.ok) {
    const ev = res.evidence || {};
    const facts = JSON.stringify(ev);
    row.analysis = res.analysis;
    row.checks.contractEcho = res.reading_contract === NAME_READING_CONTRACT && res.reading_kind === lens.kind && (res.reading_domain || "") === lens.domain;
    // gematria accuracy: every number the engine returned for the standard method equals the independent reference
    const wholeOk = ev.method?.key === METHOD && Number(ev.method.value) === reference(name);
    const wordsOk = (ev.words || []).every((w) => { const v = (w.values || []).find((x) => x.label === METHOD); return !v || Number(v.value) === reference(w.word); });
    row.checks.gematriaMatchesReference = wholeOk && wordsOk;
    // the reading only uses evidence: numbers from the facts, quotes from the evidence phrases, nothing from the blocked families
    const phrases = [...(ev.equals?.phrases || []), ...(ev.words || []).flatMap((w) => w.equals?.phrases || []), name, ...name.split(" ")];
    const permitted = new Set([...numericLiterals(facts)]);
    row.violations = nameReadingViolations(res.analysis, { allowedQuotes: phrases, permittedNumbers: permitted, labels: lens.kind === "name_destiny" ? ["החוט המשותף", "אופי", "ייעוד", "מסר"] : lens.kind === "name_domain" ? ["החוט המשותף", lens.domain, "מסר"] : [] });
    row.checks.contentBoundary = row.violations.length === 0;
    row.checks.noEngineValueInventedInText = numericLiterals(res.analysis).every((n) => permitted.has(n));
  } else row.checks.refusedCleanly = ["no_material", "content_guard", "quota", "engine_unavailable"].includes(res.error);
  report.rows.push(row);
  if (!Object.values(row.checks).every(Boolean)) failed += 1;
  if (live && spent >= budget) { runnerLog(`budget ${budget} USD reached after ${clicks} clicks: stopping`); report.stoppedByBudget = true; break outer; }
}
// ── privacy: where did each name go? ────────────────────────────────────────────────────────────────────────────────────────
const privacy = { nameOnlyToProvider: true, noNameInLogsOrTraces: true, noIdentifiersToProvider: true, noConsoleOutput: captured.console.length === 0 };
for (const o of captured.outbound) {
  const hasName = NAMES.some((n) => o.raw.includes(n));
  if (o.to !== "provider" && hasName && !/fn_method_profile|fn_number_lookup/.test(o.to)) privacy.noNameInLogsOrTraces = false;
  if (o.to === "provider" && /v-acceptance|acc-\d+|visitor|interaction/.test(o.raw)) privacy.noIdentifiersToProvider = false;
}
report.privacy = privacy;
report.totals = { clicks, rowsFailingAnyCheck: failed, gateCalls: captured.gate, modelCalls: captured.modelCalls, tokens: captured.usage, usd: live ? Number(spent.toFixed(6)) : null };
const pass = failed === 0 && Object.values(privacy).every(Boolean);
report.verdict = pass ? "PASS (automated checks)" : "FAIL";
report.humanReviewRequired = "quality of the four readings (tone, usefulness, no overreach) is a human judgement: read readings.md";
writeFileSync(join(outDir, "report.json"), JSON.stringify(report, null, 1));
writeFileSync(join(outDir, "readings.md"), ["# Name readings — acceptance run", `mode: ${report.mode}`, "", ...report.rows.map((r) => `## ${r.name} · ${r.lens}\n\n${r.analysis || `(no reading: ${r.error})`}\n\nchecks: ${JSON.stringify(r.checks)}\n`)].join("\n"));
runnerLog(report.verdict, JSON.stringify(report.totals));
process.exit(pass ? 0 : 1);
