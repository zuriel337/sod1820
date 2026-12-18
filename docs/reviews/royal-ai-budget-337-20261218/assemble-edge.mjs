// Assembles the budget-metered ai-analyze from the verified LIVE v97 source. Usage: node assemble-edge.mjs <live97.ts> <out.ts>
// Refuses unless the input is byte-identical to the live-verified candidate and every anchor occurs exactly once.
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const [inp, out] = process.argv.slice(2);
const LIVE_SHA = "d235492a59902f829d7f5698ddb094e94d593d3171f93285520269415efcb676";
let s = readFileSync(inp, "utf8");
const sha = (x) => createHash("sha256").update(x).digest("hex");
if (sha(s) !== LIVE_SHA) throw new Error("input is not live v97 (sha256 mismatch)");
const once = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`anchor x${n}: ${a.slice(0, 70)}`); s = s.replace(a, () => b); };

const HELPERS = `// ---- service budget (337 · royal-ai-budget-337-20261218): atomic reservation before every provider call, settlement after. DB owns the caps (10 ILS/day, 300 ILS/trial). ----
async function svcBudgetRpc(name, args) {
  if (!SB_URL || !SB_SVC) return null;
  try {
    let r = await fetch(\`\${SB_URL}/rest/v1/rpc/\${name}\`, { method: "POST", headers: svcHeaders(), body: JSON.stringify(args) });
    return r.ok ? await r.json() : null;
  } catch {
    return null;
  }
}
async function svcBudgetHold(model, inputChars, maxTokens) {
  let ticket = crypto.randomUUID(), g = await svcBudgetRpc("ai_service_budget_hold_v1", { p_ticket: ticket, p_model: String(model || ""), p_input_chars: Math.max(0, Math.ceil(Number(inputChars) || 0)), p_max_tokens: Math.max(1, Math.ceil(Number(maxTokens) || 1)) });
  return g?.allowed === !0 && /^\\d{4}-\\d{2}-\\d{2}$/.test(g.day || "") ? { allowed: !0, ticket, day: g.day } : { allowed: !1, error: typeof g?.error == "string" ? g.error : "service_budget_unavailable" };
}
async function svcBudgetSettle(h, model, outcome, usage) {
  if (!h?.allowed) return;
  let i = Number(usage?.input_tokens), o = Number(usage?.output_tokens), ok = outcome === "ok" && Number.isFinite(i) && Number.isFinite(o);
  await svcBudgetRpc("ai_service_budget_settle_v1", { p_ticket: h.ticket, p_day: h.day, p_model: String(model || ""), p_outcome: ok || outcome !== "ok" ? outcome : "unknown", p_in: ok ? Math.round(i) : null, p_out: ok ? Math.round(o) : null });
}
async function runClaude(model, user, maxTokens, system = SYSTEM2, nameReading = !1) {
  let h = await svcBudgetHold(model, String(user ?? "").length + String(system ?? "").length, maxTokens);
  if (!h.allowed) return { error: h.error };
  try {
    let out = await runClaudeUnmetered(model, user, maxTokens, system, nameReading);
    return await svcBudgetSettle(h, model, typeof out?.error == "string" && out.error.startsWith("anthropic_") ? "not_billed" : out?.usage ? "ok" : "unknown", out?.usage), out;
  } catch (e) {
    throw await svcBudgetSettle(h, model, "unknown"), e;
  }
}
async function runGemini(user, maxTokens, system = SYSTEM2) {
  let h = await svcBudgetHold(GEMINI_MODEL, String(user ?? "").length + String(system ?? "").length, maxTokens);
  if (!h.allowed) return { error: h.error };
  try {
    let out = await runGeminiUnmetered(user, maxTokens, system);
    return await svcBudgetSettle(h, GEMINI_MODEL, typeof out?.error == "string" && out.error.startsWith("gemini_") ? "not_billed" : out?.usage ? "ok" : "unknown", out?.usage), out;
  } catch (e) {
    throw await svcBudgetSettle(h, GEMINI_MODEL, "unknown"), e;
  }
}
`;
once("async function runGemini(user, maxTokens, system = SYSTEM2) {", "async function runGeminiUnmetered(user, maxTokens, system = SYSTEM2) {");
once("async function runClaude(model, user, maxTokens, system = SYSTEM2, nameReading = !1) {", HELPERS + "async function runClaudeUnmetered(model, user, maxTokens, system = SYSTEM2, nameReading = !1) {");

// callClaudeReliable: one reservation per attempt (each attempt can bill)
once(`    let ctrl = new AbortController(), to = setTimeout(() => ctrl.abort(), pol.timeoutMs);
    try {
      let resp = await fetch("https://api.anthropic.com/v1/messages", {`,
`    let h = await svcBudgetHold(args.model, String(args.system ?? "").length + (typeof args.user == "string" ? args.user.length : JSON.stringify(args.user ?? "").length), args.maxTokens);
    if (!h.allowed) {
      lastReason = h.error;
      break;
    }
    let ctrl = new AbortController(), to = setTimeout(() => ctrl.abort(), pol.timeoutMs);
    try {
      let resp = await fetch("https://api.anthropic.com/v1/messages", {`);
once(`      if (clearTimeout(to), !resp.ok) {
        if (lastReason = `, `      if (clearTimeout(to), !resp.ok) {
        await svcBudgetSettle(h, args.model, "not_billed");
        if (lastReason = `);
once(`      let data = await resp.json();
      if (addUsage(data?.usage), data?.stop_reason === "refusal") {`, `      let data = await resp.json();
      await svcBudgetSettle(h, args.model, "ok", data?.usage);
      if (addUsage(data?.usage), data?.stop_reason === "refusal") {`);
once(`    } catch (e) {
      clearTimeout(to), lastReason = ctrl.signal.aborted`, `    } catch (e) {
      await svcBudgetSettle(h, args.model, "unknown");
      clearTimeout(to), lastReason = ctrl.signal.aborted`);

// Raziel source-image/PDF reading (vision): reserve before, settle with real usage after
once(`    let block = isImg ? { type: "image",`, `    let vh = await svcBudgetHold(MODEL, isImg ? 3e3 : Math.ceil(bytes.byteLength / 2), 1200);
    if (!vh.allowed) return fail("service_budget");
    let block = isImg ? { type: "image",`);
once(`    if (!ar.ok) return fail("vision_http_" + ar.status);`, `    if (!ar.ok) return await svcBudgetSettle(vh, MODEL, "not_billed"), fail("vision_http_" + ar.status);`);
once(`let text2 = ((await ar.json())?.content || [])`, `let arj = await ar.json();
    await svcBudgetSettle(vh, MODEL, "ok", arj?.usage);
    let text2 = (arj?.content || [])`);

writeFileSync(out, s);
console.log(JSON.stringify({ bytes: Buffer.byteLength(s), sha256: sha(s), baseSha256: LIVE_SHA }));
