// owner-chat approval bridge (ZURIEL 337, 6.12.2026) — pure helpers + request handler, no I/O of its own.
// Contract: a signed, single-use, short-lived ticket binds ONE action to ONE exact object state. The approver key is
// held only by the owner's ChatGPT connector; the proposer key by agents. The domain action runs through the SQL
// functions owner_approval_* (service_role only), which call the existing resolve_word_review logic.
// Not proven here: that the typed chat text was written by the owner. See docs/reviews/owner-chat-approval-bridge-20261206.
export const OA_VERSION = 1;
export const OA_DECISION_TYPE = "owner_chat_approval";
// Stage A: queue decisions. Stage A2 (ZURIEL 337, end-to-end entry to the tree): credit+publication of one approved word, and one
// engine-verified relation. Parameters of A2 actions live in the signed ticket (`prm`) and are re-validated by SQL against the engine.
export const OA_ALLOWLIST = Object.freeze({
  "word_review.approve": Object.freeze({ subject: "word_review_queue" }),
  "word_review.reject": Object.freeze({ subject: "word_review_queue" }),
  "word.publish_credit": Object.freeze({ subject: "gematria_words", a2: true }),
  "relation.confirm": Object.freeze({ subject: "relation_evidence", a2: true }),
});
const HEB_METHOD = /^[א-ת]+( [א-ת\-]+){0,3}$/; // shape only; the canonical method registry (method_semantics + engine) decides in SQL
const CITATION = /^[א-ת0-9 ׳״'.,:־-]{2,80}$/;
const HEB_PHRASE = /^[א-ת]+( [א-ת]+){0,7}$/;
/** Exact shape of the signed parameters per A2 action; anything else is refused before signing and after verification. */
export function validatePrm(action, prm) {
  if (!OA_ALLOWLIST[action]?.a2) return prm === undefined || prm === null;
  if (!prm || typeof prm !== "object" || Array.isArray(prm)) return false;
  if (action === "word.publish_credit") {
    const keys = Object.keys(prm).sort().join();
    return (keys === "credit_slug" || keys === "citation,credit_slug") && /^[a-z0-9][a-z0-9-]{2,59}$/.test(String(prm.credit_slug || "")) && (prm.citation === undefined || CITATION.test(String(prm.citation)));
  }
  if (action === "relation.confirm") {
    return Object.keys(prm).sort().join() === "a,a_method,b,b_method,value" && HEB_METHOD.test(String(prm.a_method)) && HEB_METHOD.test(String(prm.b_method))
      && HEB_PHRASE.test(String(prm.a)) && HEB_PHRASE.test(String(prm.b)) && String(prm.a).length <= 60 && String(prm.b).length <= 60
      && Number.isInteger(prm.value) && prm.value > 0 && prm.value < 100000 && prm.a !== prm.b;
  }
  return false;
}
export const OA_DEFAULT_TTL_SEC = 900;
export const OA_MAX_TTL_SEC = 3600;
export const OA_MIN_SECRET_LEN = 32;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const enc = new TextEncoder();

export function b64url(bytes) {
  let s = ""; for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
export function b64urlDecode(str) {
  const p = String(str).replace(/-/g, "+").replace(/_/g, "/"); const bin = atob(p + "=".repeat((4 - (p.length % 4)) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}
async function hmac(secret, data) {
  const k = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(data)));
}
async function sha256Bytes(s) { return new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(s))); }
function equalBytes(a, b) { let d = a.length ^ b.length; for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a[i] ?? 0) ^ (b[i] ?? 0); return d === 0; }
// Constant-time comparison of two secrets through their digests (length-independent).
export async function secretsEqual(presented, expected) {
  if (typeof presented !== "string" || typeof expected !== "string" || !expected) return false;
  return equalBytes(await sha256Bytes(presented), await sha256Bytes(expected));
}
export function randomNonce() { return b64url(crypto.getRandomValues(new Uint8Array(18))); }

export async function signTicket({ secret, action, subjectId, stateHash, nowSec, ttlSec = OA_DEFAULT_TTL_SEC, nonce = randomNonce(), prm }) {
  if (!OA_ALLOWLIST[action]) throw new Error("unsupported_action");
  if (!validatePrm(action, prm)) throw new Error("bad_params");
  if (!UUID.test(String(subjectId))) throw new Error("bad_subject");
  if (!/^[0-9a-f]{64}$/.test(String(stateHash))) throw new Error("bad_state_hash");
  if (!secret || secret.length < OA_MIN_SECRET_LEN) throw new Error("weak_secret");
  const ttl = Math.min(Math.max(Math.floor(Number(ttlSec) || OA_DEFAULT_TTL_SEC), 60), OA_MAX_TTL_SEC);
  const payload = { v: OA_VERSION, act: action, sub: String(subjectId).toLowerCase(), h: stateHash, exp: Math.floor(nowSec) + ttl, n: nonce, ...(prm ? { prm } : {}) };
  const body = b64url(enc.encode(JSON.stringify(payload)));
  return { ticket: `${body}.${b64url(await hmac(secret, body))}`, payload };
}
export async function verifyTicket({ secret, ticket, nowSec }) {
  const parts = typeof ticket === "string" ? ticket.split(".") : [];
  if (parts.length !== 2 || !parts[0] || !parts[1] || ticket.length > 1024) return { ok: false, reason: "malformed" };
  let sig; try { sig = b64urlDecode(parts[1]); } catch { return { ok: false, reason: "malformed" }; }
  if (!equalBytes(sig, await hmac(secret, parts[0]))) return { ok: false, reason: "bad_signature" };
  let p; try { p = JSON.parse(new TextDecoder().decode(b64urlDecode(parts[0]))); } catch { return { ok: false, reason: "malformed" }; }
  if (!p || p.v !== OA_VERSION) return { ok: false, reason: "version" };
  if (!OA_ALLOWLIST[p.act]) return { ok: false, reason: "unsupported_action" };
  if (!UUID.test(String(p.sub)) || !/^[0-9a-f]{64}$/.test(String(p.h)) || typeof p.n !== "string" || !p.n) return { ok: false, reason: "malformed" };
  if (!validatePrm(p.act, p.prm)) return { ok: false, reason: "malformed" };
  if (!Number.isFinite(p.exp) || nowSec >= p.exp) return { ok: false, reason: "expired", payload: p };
  return { ok: true, payload: p };
}

const HTTP = { executed: 200, replayed: 409, revoked: 409, state_changed: 409, not_pending: 409, rate_limited: 429, not_found: 404, expired: 410, unsupported_action: 400, error: 502 };
const reply = (status, body) => ({ status, body: { ...body, ok: status < 300 } });

// req: { method, body (parsed JSON or null), headers: { get(name) } } ; env: { enabled, proposerKey, approverKey, signingSecret } ; rpc(name,args) -> {data,error}
export async function handleOwnerApproval({ method, body, headers, env, rpc, nowSec = Math.floor(Date.now() / 1000) }) {
  if (method !== "POST") return reply(405, { error: "method_not_allowed" });
  const configured = env.enabled === "true" && [env.proposerKey, env.approverKey, env.signingSecret].every((s) => typeof s === "string" && s.length >= OA_MIN_SECRET_LEN)
    && env.proposerKey !== env.approverKey && env.signingSecret !== env.approverKey && env.signingSecret !== env.proposerKey;
  if (!configured) return reply(503, { error: "not_configured" });
  const bearer = (headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
  const isApprover = await secretsEqual(bearer, env.approverKey);
  const isProposer = !isApprover && await secretsEqual(bearer, env.proposerKey);
  if (!isApprover && !isProposer) return reply(401, { error: "unauthorized" });
  const op = body && typeof body.op === "string" ? body.op : "";

  if (op === "propose") {
    if (!isProposer) return reply(403, { error: "proposer_key_required" });
    const action = String(body.action || "");
    if (!OA_ALLOWLIST[action]) return reply(400, { error: "unsupported_action", allowed: Object.keys(OA_ALLOWLIST) });
    const a2 = OA_ALLOWLIST[action].a2 === true; const prm = a2 ? body.params : undefined;
    if (!validatePrm(action, prm)) return reply(400, { error: "bad_params" });
    let subjectId = String(body.subject_id || "");
    if (action === "relation.confirm") subjectId = "00000000-0000-0000-0000-000000000000"; // the server derives the real subject id from the parameters
    else if (!UUID.test(subjectId)) return reply(400, { error: "bad_subject" });
    const { data, error } = a2 ? await rpc("owner_approval_state_a2", { p_action: action, p_subject: subjectId, p_prm: prm }) : await rpc("owner_approval_state", { p_subject: subjectId });
    if (error) return reply(502, { error: "state_read_failed" });
    if (!data || data.found !== true) return reply(404, { error: "not_found", ...(data?.reason ? { reason: data.reason } : {}) });
    if (data.status !== "pending") return reply(409, { error: "not_pending", status: data.status, ...(data.reason ? { reason: data.reason } : {}) });
    const { ticket, payload } = await signTicket({ secret: env.signingSecret, action, subjectId: data.subject || subjectId, stateHash: data.hash, nowSec, ttlSec: body.ttl_sec, prm });
    return reply(200, { op, ticket, action, subject_id: payload.sub, expires_at: new Date(payload.exp * 1000).toISOString(), nonce: payload.n,
      summary: data.summary, instruction: "Show this server-derived summary to the owner. Only the approver key may execute it, once, before expiry." });
  }

  const t = await verifyTicket({ secret: env.signingSecret, ticket: String(body?.ticket || ""), nowSec });
  if (!t.ok) return reply(t.reason === "expired" ? 410 : 400, { error: t.reason });
  const p = t.payload;

  if (op === "approve") {
    if (!isApprover) return reply(403, { error: "approver_key_required" });
    const statement = typeof body.owner_statement === "string" ? body.owner_statement.slice(0, 500) : "";
    const common = { p_nonce: p.n, p_action: p.act, p_subject: p.sub, p_expected_hash: p.h, p_expires_at: new Date(p.exp * 1000).toISOString(), p_statement: statement };
    const { data, error } = OA_ALLOWLIST[p.act].a2 ? await rpc("owner_approval_execute_a2", { ...common, p_prm: p.prm }) : await rpc("owner_approval_execute", common);
    if (error || !data) return reply(502, { error: "execute_failed" });
    return reply(HTTP[data.status] ?? 502, { op, ...data });
  }
  if (op === "revoke") {
    const { data, error } = await rpc("owner_approval_revoke", { p_nonce: p.n, p_action: p.act, p_subject: p.sub, p_by: isApprover ? "approver" : "proposer" });
    if (error || !data) return reply(502, { error: "revoke_failed" });
    return reply(data.status === "revoked" ? 200 : 409, { op, ...data });
  }
  if (op === "status") {
    const { data, error } = await rpc("owner_approval_status", { p_nonce: p.n });
    if (error || !data) return reply(502, { error: "status_failed" });
    return reply(200, { op, ...data, ticket_expired: nowSec >= p.exp });
  }
  return reply(400, { error: "unknown_op" });
}
