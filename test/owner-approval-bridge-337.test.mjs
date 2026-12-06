import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { OA_ALLOWLIST, validatePrm, handleOwnerApproval, secretsEqual, signTicket, verifyTicket } from "../supabase/functions/_shared/ownerApprovalBridge.js";

const SIGN = "s".repeat(40), PROP = "p".repeat(40), APPR = "a".repeat(40);
const SUB = "f0a42947-1be7-42b1-baa8-6c92e2babf19", HASH = "ab".repeat(32), NOW = 1796600000;
const env = { enabled: "true", proposerKey: PROP, approverKey: APPR, signingSecret: SIGN };
const hdr = (key) => ({ get: (n) => (n.toLowerCase() === "authorization" && key ? `Bearer ${key}` : "") });
const state = { found: true, status: "pending", hash: HASH, summary: { phrase: "הימין נגד השמאל", vip_source: "יניב לוי", reason: "server text" } };
function fakeRpc(over = {}) {
  const calls = [];
  const rpc = async (name, args) => { calls.push({ name, args }); const f = over[name]; return f ? f(args) : { data: name === "owner_approval_state" ? state : { status: "executed", readback: { result: "approved:added" } }, error: null }; };
  return { rpc, calls };
}
const call = (o) => handleOwnerApproval({ method: "POST", env, nowSec: NOW, ...o });
const propose = async (rpc, body = {}) => (await call({ headers: hdr(PROP), body: { op: "propose", action: "word_review.approve", subject_id: SUB, ...body }, rpc }));

test("ticket: round trip binds action, object, state hash, nonce and expiry; any tampering fails", async () => {
  const { ticket, payload } = await signTicket({ secret: SIGN, action: "word_review.approve", subjectId: SUB, stateHash: HASH, nowSec: NOW });
  const ok = await verifyTicket({ secret: SIGN, ticket, nowSec: NOW + 10 });
  assert.equal(ok.ok, true); assert.equal(ok.payload.h, HASH); assert.equal(ok.payload.exp, NOW + 900); assert.equal(payload.n.length >= 16, true);
  assert.equal((await verifyTicket({ secret: SIGN, ticket, nowSec: NOW + 900 })).reason, "expired");
  assert.equal((await verifyTicket({ secret: "x".repeat(40), ticket, nowSec: NOW })).reason, "bad_signature");
  const [b, s] = ticket.split(".");
  const forged = Buffer.from(JSON.stringify({ ...payload, act: "word_review.reject" })).toString("base64url");
  assert.equal((await verifyTicket({ secret: SIGN, ticket: `${forged}.${s}`, nowSec: NOW })).reason, "bad_signature");
  assert.equal((await verifyTicket({ secret: SIGN, ticket: b, nowSec: NOW })).reason, "malformed");
  assert.equal((await verifyTicket({ secret: SIGN, ticket: "x".repeat(2000), nowSec: NOW })).reason, "malformed");
});

test("ticket: ttl is clamped to 1–60 minutes, weak secret and non-allowlisted action are refused", async () => {
  assert.equal((await signTicket({ secret: SIGN, action: "word_review.approve", subjectId: SUB, stateHash: HASH, nowSec: NOW, ttlSec: 999999 })).payload.exp, NOW + 3600);
  assert.equal((await signTicket({ secret: SIGN, action: "word_review.approve", subjectId: SUB, stateHash: HASH, nowSec: NOW, ttlSec: 1 })).payload.exp, NOW + 60);
  await assert.rejects(signTicket({ secret: "short", action: "word_review.approve", subjectId: SUB, stateHash: HASH, nowSec: NOW }), /weak_secret/);
  for (const bad of ["word_review.delete", "merge.main", "deploy.production", "sql.execute", "word_review.approve ", ""]) await assert.rejects(signTicket({ secret: SIGN, action: bad, subjectId: SUB, stateHash: HASH, nowSec: NOW }), /unsupported_action/);
  assert.deepEqual(Object.keys(OA_ALLOWLIST).sort(), ["relation.confirm", "word.publish_credit", "word_review.approve", "word_review.reject"]);
});

test("secretsEqual is exact and never true for empty or non-string", async () => {
  assert.equal(await secretsEqual("a".repeat(40), "a".repeat(40)), true);
  assert.equal(await secretsEqual("a".repeat(40), "a".repeat(39) + "b"), false);
  assert.equal(await secretsEqual("", ""), false); assert.equal(await secretsEqual(undefined, "x"), false); assert.equal(await secretsEqual("x", ""), false);
});

test("fail closed when disabled, keys missing, too short or reused; wrong method; no key", async () => {
  const { rpc, calls } = fakeRpc();
  const body = { op: "propose", action: "word_review.approve", subject_id: SUB };
  for (const e of [{ ...env, enabled: "" }, { ...env, enabled: "false" }, { ...env, approverKey: "" }, { ...env, proposerKey: "short" }, { ...env, signingSecret: "" },
    { ...env, proposerKey: APPR }, { ...env, signingSecret: APPR }]) assert.equal((await handleOwnerApproval({ method: "POST", env: e, headers: hdr(PROP), body, rpc, nowSec: NOW })).status, 503);
  assert.equal((await handleOwnerApproval({ method: "GET", env, headers: hdr(PROP), body: null, rpc, nowSec: NOW })).status, 405);
  assert.equal((await call({ headers: hdr(""), body, rpc })).status, 401);
  assert.equal((await call({ headers: hdr("wrong".repeat(10)), body, rpc })).status, 401);
  assert.equal(calls.length, 0);
});

test("propose: proposer key only; summary comes from the server, not from the caller; unsupported actions and bad ids refused", async () => {
  const { rpc, calls } = fakeRpc();
  const r = await propose(rpc, { summary: "ATTACKER TEXT", phrase: "x" });
  assert.equal(r.status, 200); assert.equal(r.body.summary.phrase, "הימין נגד השמאל"); assert.equal(JSON.stringify(r.body).includes("ATTACKER"), false);
  assert.equal(r.body.expires_at, new Date((NOW + 900) * 1000).toISOString());
  const v = await verifyTicket({ secret: SIGN, ticket: r.body.ticket, nowSec: NOW }); assert.equal(v.payload.h, HASH);
  assert.deepEqual(calls.map((c) => c.name), ["owner_approval_state"]);
  assert.equal((await call({ headers: hdr(APPR), body: { op: "propose", action: "word_review.approve", subject_id: SUB }, rpc })).status, 403);
  assert.equal((await propose(rpc, { action: "word_review.delete" })).status, 400);
  assert.equal((await propose(rpc, { subject_id: "not-a-uuid" })).status, 400);
  assert.equal((await propose(fakeRpc({ owner_approval_state: () => ({ data: { found: false }, error: null }) }).rpc)).status, 404);
  assert.equal((await propose(fakeRpc({ owner_approval_state: () => ({ data: { ...state, status: "approved" }, error: null }) }).rpc)).status, 409);
  assert.equal((await propose(fakeRpc({ owner_approval_state: () => ({ data: null, error: { message: "x" } }) }).rpc)).status, 502);
});

test("approve: approver key only (the proposer cannot approve its own ticket); bound values come from the signed ticket, never from the request", async () => {
  const { rpc, calls } = fakeRpc();
  const { body: { ticket } } = await propose(rpc); calls.length = 0;
  assert.equal((await call({ headers: hdr(PROP), body: { op: "approve", ticket }, rpc })).status, 403);
  assert.equal(calls.length, 0);
  const r = await call({ headers: hdr(APPR), body: { op: "approve", ticket, owner_statement: "אני מאשר", subject_id: "11111111-1111-1111-1111-111111111111", action: "word_review.reject", p_expected_hash: "00" }, rpc });
  assert.equal(r.status, 200); assert.equal(calls.length, 1); const a = calls[0].args;
  assert.equal(a.p_subject, SUB); assert.equal(a.p_action, "word_review.approve"); assert.equal(a.p_expected_hash, HASH); assert.equal(a.p_statement, "אני מאשר"); assert.ok(a.p_nonce.length >= 16);
  assert.equal(new Date(a.p_expires_at).getTime(), (NOW + 900) * 1000);
});

test("approve outcomes map to honest statuses: replay, revoked, changed object, not pending, rate limit, expiry, bad ticket", async () => {
  const { rpc } = fakeRpc(); const { body: { ticket } } = await propose(rpc);
  for (const [status, http] of [["replayed", 409], ["revoked", 409], ["state_changed", 409], ["not_pending", 409], ["rate_limited", 429], ["not_found", 404], ["expired", 410], ["unsupported_action", 400]]) {
    const r = await call({ headers: hdr(APPR), body: { op: "approve", ticket }, rpc: fakeRpc({ owner_approval_execute: () => ({ data: { status }, error: null }) }).rpc });
    assert.equal(r.status, http, status); assert.equal(r.body.ok, false);
  }
  assert.equal((await call({ headers: hdr(APPR), body: { op: "approve", ticket }, rpc: fakeRpc({ owner_approval_execute: () => ({ data: null, error: { message: "db" } }) }).rpc })).status, 502);
  assert.equal((await call({ headers: hdr(APPR), body: { op: "approve", ticket }, rpc, nowSec: NOW + 901 })).status, 410);
  assert.equal((await call({ headers: hdr(APPR), body: { op: "approve", ticket: ticket.slice(0, -2) + "xx" }, rpc })).status, 400);
  assert.equal((await call({ headers: hdr(APPR), body: { op: "approve" }, rpc })).status, 400);
  assert.equal((await call({ headers: hdr(APPR), body: { op: "frobnicate", ticket }, rpc })).status, 400);
});

test("revoke and status are available to both keys; a ticket signed with another secret is useless", async () => {
  const { rpc, calls } = fakeRpc({ owner_approval_revoke: () => ({ data: { status: "revoked" }, error: null }), owner_approval_status: () => ({ data: { state: "open" }, error: null }) });
  const { body: { ticket } } = await propose(rpc); calls.length = 0;
  for (const k of [PROP, APPR]) { assert.equal((await call({ headers: hdr(k), body: { op: "revoke", ticket }, rpc })).status, 200); assert.equal((await call({ headers: hdr(k), body: { op: "status", ticket }, rpc })).body.state, "open"); }
  assert.equal(calls.filter((c) => c.name === "owner_approval_revoke")[0].args.p_by, "proposer");
  const other = (await signTicket({ secret: "z".repeat(40), action: "word_review.approve", subjectId: SUB, stateHash: HASH, nowSec: NOW })).ticket;
  assert.equal((await call({ headers: hdr(APPR), body: { op: "approve", ticket: other }, rpc })).status, 400);
});

test("no response ever contains a key or the signing secret", async () => {
  const { rpc } = fakeRpc(); const out = [];
  out.push(await propose(rpc)); const t = out[0].body.ticket;
  out.push(await call({ headers: hdr(APPR), body: { op: "approve", ticket: t }, rpc })); out.push(await call({ headers: hdr("bad"), body: {}, rpc }));
  for (const r of out) { const j = JSON.stringify(r); for (const s of [SIGN, PROP, APPR]) assert.equal(j.includes(s), false); }
});

test("static: keys only from Edge secrets, no permission machinery touched, containment present, stage A allowlist only", () => {
  const idx = readFileSync("supabase/functions/owner-approval-bridge/index.ts", "utf8");
  for (const k of ["OWNER_APPROVAL_ENABLED", "OWNER_APPROVAL_PROPOSER_KEY", "OWNER_APPROVAL_APPROVER_KEY", "OWNER_APPROVAL_SIGNING_SECRET"]) assert.match(idx, new RegExp(`Deno\\.env\\.get\\("${k}"\\)`));
  assert.equal(/["'][A-Za-z0-9_\-]{32,}["']/.test(idx), false);
  assert.match(idx, /cache-control": "no-store"/);
  const sql = readFileSync("docs/reviews/owner-chat-approval-bridge-20261206/01-apply.sql", "utf8").replace(/--.*$/gm, "");
  for (const bad of [/create\s+policy|alter\s+policy|drop\s+policy/i, /disable\s+row\s+level/i, /create\s+(or\s+replace\s+)?function\s+public\.rd_is_admin/i, /alter\s+table/i, /create\s+table/i, /grant\s+[^;]*\bto\s+(anon|authenticated|public)\b/i, /auth\.users|auth\.jwt/i])
    assert.equal(bad.test(sql), false, String(bad));
  for (const f of ["resolve_word_review_core(uuid, text, text, text)", "owner_approval_state(uuid)", "owner_approval_execute(text, text, uuid, text, timestamptz, text)", "owner_approval_revoke(text, text, uuid, text)", "owner_approval_status(text)"])
    assert.ok(sql.includes(`revoke all on function public.${f} from public, anon, authenticated`), f);
  assert.equal(/'word_review\.(?!approve|reject)/.test(sql), false);
  const apply = readFileSync("docs/reviews/owner-chat-approval-bridge-20261206/01-apply.sql", "utf8");
  assert.match(apply, /unverified_chat_text/);
});

const ZERO = "00000000-0000-0000-0000-000000000000";
const REL = { a_method: "מסתתר", a: "הימין נגד השמאל", b_method: "רגיל", b: "ביאת המשיח", value: 776 };
const a2state = { found: true, status: "pending", hash: HASH, subject: "11111111-2222-3333-4444-555555555555", summary: { action: "relation.confirm", a_engine_value: 776 } };

test("A2 params: strict validation of credit slug and relation parameters", () => {
  assert.equal(validatePrm("word.publish_credit", { credit_slug: "yaniv-levi" }), true);
  for (const bad of [{}, { credit_slug: "Y" }, { credit_slug: "yaniv-levi", x: 1 }, { credit_slug: "a b c" }, null, "yaniv-levi"]) assert.equal(validatePrm("word.publish_credit", bad), false);
  assert.equal(validatePrm("relation.confirm", REL), true);
  assert.equal(validatePrm("relation.confirm", { ...REL, a_method: "מסתתר גדול", b_method: "מסתתר" }), true); // exact method per side
  assert.equal(validatePrm("word.publish_credit", { credit_slug: "yaniv-levi", citation: "דניאל יב׳ 12" }), true);
  assert.equal(validatePrm("word.publish_credit", { credit_slug: "yaniv-levi", citation: "<script>" }), false);
  for (const bad of [{ ...REL, a_method: "drop table" }, { ...REL, b_method: undefined }, { ...REL, value: 0 }, { ...REL, value: 1.5 }, { ...REL, value: 100000 }, { ...REL, b: REL.a }, { ...REL, a: "drop table" }, { ...REL, extra: 1 }, { a: REL.a, b: REL.b, a_method: REL.a_method }]) assert.equal(validatePrm("relation.confirm", bad), false);
  assert.equal(validatePrm("word_review.approve", { x: 1 }), false);
  assert.equal(validatePrm("word_review.approve", undefined), true);
});

test("A2 propose/approve: params are bound in the signed ticket; server derives the subject; tampering fails", async () => {
  const { rpc, calls } = fakeRpc({ owner_approval_state_a2: () => ({ data: a2state, error: null }) });
  const r = await call({ headers: hdr(PROP), body: { op: "propose", action: "relation.confirm", subject_id: ZERO, params: REL }, rpc });
  assert.equal(r.status, 200); assert.equal(calls[0].name, "owner_approval_state_a2"); assert.deepEqual(calls[0].args.p_prm, REL);
  const v = await verifyTicket({ secret: SIGN, ticket: r.body.ticket, nowSec: NOW });
  assert.equal(v.payload.sub, a2state.subject); assert.deepEqual(v.payload.prm, REL);
  calls.length = 0;
  const ap = await call({ headers: hdr(APPR), body: { op: "approve", ticket: r.body.ticket, owner_statement: "אני מאשר", params: { ...REL, value: 1 } }, rpc });
  assert.equal(ap.status, 200); assert.equal(calls[0].name, "owner_approval_execute_a2"); assert.deepEqual(calls[0].args.p_prm, REL); assert.equal(calls[0].args.p_subject, a2state.subject);
  // tamper with prm inside the ticket body: signature fails
  const [b, s] = r.body.ticket.split(".");
  const forged = Buffer.from(JSON.stringify({ ...v.payload, prm: { ...REL, value: 1426 } })).toString("base64url");
  assert.equal((await verifyTicket({ secret: SIGN, ticket: `${forged}.${s}`, nowSec: NOW })).reason, "bad_signature");
  assert.equal((await call({ headers: hdr(PROP), body: { op: "propose", action: "relation.confirm", subject_id: ZERO, params: { ...REL, a_method: "x; drop" } }, rpc })).status, 400);
  assert.equal((await call({ headers: hdr(PROP), body: { op: "propose", action: "word.publish_credit", subject_id: SUB, params: { credit_slug: "yaniv-levi" } }, rpc: fakeRpc({ owner_approval_state_a2: () => ({ data: { ...a2state, subject: SUB }, error: null }) }).rpc })).status, 200);
});
