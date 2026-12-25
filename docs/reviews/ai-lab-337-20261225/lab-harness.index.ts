// ISOLATED LAB ONLY (ZURIEL approval 25.12.2026: research and optimisation, up to 5 ILS). Slot: model-compare-337. Not for production; ai-analyze is not touched.
// One bounded tool for all rounds: it sends one text prompt to one of three models and returns the streamed pieces with their times. No tools, no search,
// no database, no storage, no quota, no other provider parameters. Opens only with the lab token (only its hash is here) and closes by itself.
// verify_jwt is off because the caller's proxy replaces the Authorization header; the token is the gate (the public site key would add nothing).
const CLOSES_AT = Date.parse("2026-12-26T02:00:00Z");
const TOKEN_SHA256 = "320a097b2e194179a37bf06f9fa0c8b850bb9199ca85f819faee8b51f0c3cb5e";
const MODELS = { "claude-haiku-5-5": 1600, "claude-sonnet-5-6": 4000, "gemini-2.5-flash": 1600 }; // model -> highest output ceiling
const MAX_PROMPT_CHARS = 16000;
const MAX_CALLS_PER_INSTANCE = 250; // a soft stop only: a restart starts the count again. The budget is kept by the caller's ledger.
let calls = 0;

const closed = () => new Response("closed", { status: 404 });
const hex = async (v) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(v))), (b) => b.toString(16).padStart(2, "0")).join("");

async function run({ model, system, user, max_tokens, effort, thinking }) {
  const gemini = model.startsWith("gemini");
  const key = Deno.env.get(gemini ? "GEMINI_API_KEY" : "ANTHROPIC_API_KEY") || "";
  const started = Date.now();
  const out = { model, status: 0, ms_total: 0, deltas: [], usage: {}, stop: null, error: null };
  try {
    const res = gemini
      ? await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + model + ":streamGenerateContent?alt=sse&key=" + key, {
        method: "POST", headers: { "content-type": "application/json" }, signal: AbortSignal.timeout(100000),
        body: JSON.stringify({ system_instruction: { parts: [{ text: system }] }, contents: [{ role: "user", parts: [{ text: user }] }],
          generationConfig: { maxOutputTokens: max_tokens, temperature: 0.7, thinkingConfig: { thinkingBudget: 0 } } }),
      })
      : await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST", signal: AbortSignal.timeout(100000),
        headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
        body: JSON.stringify({ model, max_tokens, system, messages: [{ role: "user", content: user }], stream: true, output_config: { effort },
          ...(thinking === "disabled" ? { thinking: { type: "disabled" } } : {}) }),
      });
    out.status = res.status;
    if (!res.ok) { out.error = "http_" + res.status; out.detail = (await res.text()).slice(0, 300).replaceAll(key || "\u0000", ""); }
    else {
      const reader = res.body.getReader(), decoder = new TextDecoder();
      let buffer = "";
      const take = (line) => {
        if (!line.startsWith("data:")) return;
        let e;
        try { e = JSON.parse(line.slice(5)); } catch { return; }
        if (gemini) {
          const text = (e.candidates?.[0]?.content?.parts || []).map((p) => p?.text || "").join("");
          if (text) out.deltas.push([Date.now() - started, text]);
          if (e.candidates?.[0]?.finishReason) out.stop = e.candidates[0].finishReason;
          if (e.usageMetadata) out.usage = { input_tokens: e.usageMetadata.promptTokenCount, output_tokens: (e.usageMetadata.candidatesTokenCount || 0) + (e.usageMetadata.thoughtsTokenCount || 0) };
        } else if (e.type === "message_start") out.usage = { ...(e.message?.usage || {}) };
        else if (e.type === "content_block_delta" && e.delta?.type === "text_delta") out.deltas.push([Date.now() - started, e.delta.text]);
        else if (e.type === "message_delta") {
          out.stop = e.delta?.stop_reason ?? out.stop;
          out.usage = { ...out.usage, ...Object.fromEntries(Object.entries(e.usage || {}).filter(([, v]) => v != null)) };
        } else if (e.type === "error") out.error = "stream_error";
      };
      for (;;) {
        const { value, done } = await reader.read();
        buffer += done ? decoder.decode() : decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = done ? "" : lines.pop();
        lines.forEach(take);
        if (done) break;
      }
    }
  } catch (e) { out.error = String(e?.name || "fetch_failed"); }
  out.ms_total = Date.now() - started;
  return out;
}

Deno.serve(async (req) => {
  if (req.method !== "POST" || Date.now() > CLOSES_AT) return closed();
  const b = await req.json().catch(() => null);
  if (!b || typeof b.k !== "string" || (await hex(b.k)) !== TOKEN_SHA256) return closed();
  const limit = Object.hasOwn(MODELS, b.model) ? MODELS[b.model] : 0;
  const ok = limit && typeof b.system === "string" && typeof b.user === "string" && b.system.length + b.user.length <= MAX_PROMPT_CHARS
    && Number.isInteger(b.max_tokens) && b.max_tokens > 0 && b.max_tokens <= limit && ["low", "medium"].includes(b.effort || "low");
  if (!ok || calls >= MAX_CALLS_PER_INSTANCE) return new Response("refused", { status: 400 });
  calls += 1;
  return new Response(JSON.stringify(await run({ ...b, effort: b.effort || "low" })), { headers: { "content-type": "application/json" } });
});
