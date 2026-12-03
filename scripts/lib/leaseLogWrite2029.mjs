// A secure, automatic write path for lease rows (337, 3.12–4.12.2026, v2) — PREPARED, NOT ACTIVE. The gate itself still never writes the work log (its standing rule).
//
// The existing infrastructure is Supabase (the work_log table, SECURITY DEFINER functions, a narrow role). The proposal (docs/reviews/enforcement-acceptance-337-20261204/proposed-sql/) is a handful of
// functions that a dedicated role (closure_gate_writer: no table privilege at all) may call, and NOTHING else. Each function builds the row ITSELF (the caller never supplies a status, from_actor,
// to_actor, a generation, a proof of silence or an approval), serializes with one advisory lock, and refuses anything that could pass for an owner's decision.
//
// THE IDENTITY IS NOT A PARAMETER. The actor and the session are read from the verified token (PostgREST claims `closure_actor`, `closure_session`); in this model that is the `identity` option,
// which is deliberately NOT a field of the request. A holder is (task_key, actor, session): two sessions of CLAUDE are two holders, even on one task key.
//
// This file is the executable contract of those functions: the same refusals as pure code, so the proposal can be tested here (the SQL is a transcription; test/lease-sql-parity-2029.test.mjs pins
// that the SQL text names every status and refusal below, and local-test/run-local.sh executes the SQL itself on a throwaway Postgres, with real parallel races).
const H = 36e5, M = 6e4;
export const FREEZE_KEY = "CLOSURE_GATE_FREEZE_337_20261201";
export const APPROVAL_STATUS = "ZURIEL_APPROVAL_RECORDED";
// The only rows this path can create: kind -> the exact status. A status that is not a value of this table cannot be written.
export const WRITE_KINDS = Object.freeze({
  claim: "BEFORE; CLAIM; IN_PROGRESS",
  heartbeat: "IN_PROGRESS; HEARTBEAT",
  release: "AFTER_SCOPE_RELEASED; PASSIVE_HANDOFF",
  takeover: "BEFORE; CLAIM; IN_PROGRESS; TAKEOVER",
});
export const AGENT_ACTORS = Object.freeze(["CLAUDE", "GPT"]);   // the only agent values work_log_from_actor_ck allows besides ZURIEL (Codex is recorded as GPT, per AGENTS.md)
export const LIMITS = Object.freeze({ maxPaths: 50, maxWhat: 2000, maxTopic: 160 });
// Refusal codes. The SQL raises the same names, so a refusal reads the same in both.
export const REFUSALS = Object.freeze(["KIND_NOT_ALLOWED", "IDENTITY_UNVERIFIED", "ACTOR_NOT_ALLOWED", "FREEZE_KEY", "APPROVAL_SHAPE", "BAD_SCOPE", "BAD_BRANCH", "TOO_LARGE",
  "ALREADY_HELD", "SCOPE_HELD", "SCOPE_LAPSED_USE_TAKEOVER", "NOT_HOLDER", "NOT_LAPSED", "NO_LEASE", "SUPERSEDED", "RELEASED", "LEASE_LOST", "REMOTE_UNVERIFIABLE", "FINAL_HANDOFF_REQUIRED"]);
// Judgement states of a lease for a caller (closure_judge): the same names the hook reads.
export const JUDGEMENTS = Object.freeze(["STILL_MINE", "PAST_TTL", "NOT_HOLDER", "SUPERSEDED", "RELEASED", "LEASE_LOST", "NO_LEASE"]);
// What an approval row looks like to the readers (parseApproval): the status, and the fields quote / kind / valid-until. Free text that imitates them is refused, not "sanitized".
const APPROVAL_LIKE = /ZURIEL_APPROVAL_RECORDED|(?:^|\n)\s*(?:ציטוט|סוג|תוקף עד)\s*:|אישור(?:\s+מפורש)?\s+של\s+ZURIEL|ZURIEL\s+(?:approved|אישר)/i;
const PATH_OK = /^(?:src|scripts|test|tests|docs|supabase|public-reading-deploy|api|qa|\.github|\.claude)\/[A-Za-z0-9_.@/-]*$|^(?:CLAUDE|AGENTS|AGENT_HANDOFF)\.md$|^(?:vercel|package)\.json$/;
const BRANCH_OK = /^(?:(?:claude|codex|gpt|preview|release|perf|feat|fix)\/[A-Za-z0-9_.-]{1,120}|ccr-[a-z0-9]{8}-[a-z0-9]{6}(?:-[A-Za-z0-9_-]{1,100})?)$/;
const SESSION_OK = /^[A-Za-z0-9_.:-]{8,100}$/, TASK_OK = /^[A-Za-z0-9_.:-]{1,120}$/;
const pathsOverlap = (a, b) => { const x = String(a).replace(/\/+$/, ""), y = String(b).replace(/\/+$/, ""); return x === y || x.startsWith(y + "/") || y.startsWith(x + "/"); };
const sameHolder = (c, id) => !!id && c.actor === id.actor && c.session === id.session && (c.session ?? null) !== null;
const asMs = t => typeof t === "number" ? t : Date.parse(t);

// The verified identity (closure_caller): present, an agent actor, a usable session. Returns { ok:true } or a refusal.
export function verifyIdentity(identity) {
  if (!identity || typeof identity !== "object") return { ok: false, refusal: "IDENTITY_UNVERIFIED", why: "אין אסימון מאומת בבקשה" };
  if (!AGENT_ACTORS.includes(identity.actor)) return { ok: false, refusal: identity.actor ? "ACTOR_NOT_ALLOWED" : "IDENTITY_UNVERIFIED", why: `פעולה בשם ${identity.actor}: רק ${AGENT_ACTORS.join(", ")}; ZURIEL אינו כותב דרך הנתיב הזה` };
  if (!SESSION_OK.test(String(identity.session || ""))) return { ok: false, refusal: "IDENTITY_UNVERIFIED", why: "לאסימון אין זהות סשן שמישה" };
  return { ok: true };
}

// closure_judge: is this lease still its caller's? `log` rows are holders as the readers see them:
// { id (lease id), taskKey, actor, session, gen, paths, branches, lastSignalAt (ms or iso), supersededBy (id|null), released (bool) }. lapsed = log-silent beyond ttl + grace by the database clock (here: `now`).
export function judgeLease(leaseId, identity, log, { now = Date.now(), policy = { ttlHours: 4, graceMinutes: 30, continueQuietMinutes: 60 } } = {}) {
  const lapsedOf = c => now - asMs(c.lastSignalAt) > policy.ttlHours * H + policy.graceMinutes * M;
  const c = log.find(x => x.id === leaseId);
  if (!c) return { state: "NO_LEASE" };
  if (!sameHolder(c, identity)) return { state: "NOT_HOLDER" };
  if (c.supersededBy) return { state: "SUPERSEDED", by: String(c.supersededBy).slice(0, 8) };
  if (c.released) return { state: "RELEASED" };
  const lapsed = lapsedOf(c), contested = log.some(x => x.id !== c.id && !x.supersededBy && !x.released && (x.paths || []).some(p => (c.paths || []).some(q => pathsOverlap(p, q))));
  if (lapsed && contested) return { state: "LEASE_LOST", gen: c.gen };
  return { state: lapsed ? "PAST_TTL" : "STILL_MINE", gen: c.gen, paths: c.paths, branches: c.branches };
}

// `identity` comes from the verified token and is NOT part of `req`. `remote` answers closure_remote_head per branch: { [branch]: { exists, committedAt } }; a branch with no answer is "cannot tell".
// `finalHandoffs` lists AFTER rows of the log: { taskKey, actor, session|null, at }. Returns { ok:true, row } or { ok:false, refusal, why }.
export function validateLogWrite(req, { identity = null, log = [], remote = {}, finalHandoffs = [], now = Date.now(), policy = { ttlHours: 4, graceMinutes: 30, continueQuietMinutes: 60 } } = {}) {
  const no = (refusal, why) => ({ ok: false, refusal, why });
  const kind = req?.kind, status = WRITE_KINDS[kind];
  for (const k of ["status", "from_actor", "from_actor_override", "actor", "session", "generation", "proof", "activity", "to_actor"]) if (Object.hasOwn(req || {}, k)) return no("KIND_NOT_ALLOWED", `השדה ${k} אינו פרמטר: הוא נקבע בשרת מהאסימון`);
  if (!status) return no("KIND_NOT_ALLOWED", `סוג שורה לא מותר: ${kind}; הסטטוס נקבע בפונקציה ואינו פרמטר`);
  const who = verifyIdentity(identity); if (!who.ok) return who;
  const lapsedOf = c => now - asMs(c.lastSignalAt) > policy.ttlHours * H + policy.graceMinutes * M;
  const paths = req.scope || [];
  if (kind === "claim" || kind === "takeover" || kind === "heartbeat" || kind === "release") {
    if (!req.taskKey && (kind === "claim" || kind === "takeover")) return no("BAD_SCOPE", "אין מפתח משימה");
  }
  if ((kind === "claim" || kind === "takeover") && (!TASK_OK.test(String(req.taskKey || "")))) return no("BAD_SCOPE", "מפתח משימה לא שמיש");
  if (req.taskKey === FREEZE_KEY) return no("FREEZE_KEY", "מפתח ההקפאה אינו נכתב בנתיב הזה");
  if (kind === "claim" && (!paths.length || paths.length > LIMITS.maxPaths || paths.some(p => !PATH_OK.test(p) || /\.\./.test(p)))) return no("BAD_SCOPE", "תחום ריק, גדול מדי, או נתיב מחוץ לרשימת התחומים המוכרת");
  if (kind !== "release" && !BRANCH_OK.test(String(req.branch || ""))) return no("BAD_BRANCH", "חכירה נוקבת בענף שאליו נדחפת העבודה");
  const text = `${req.note || ""}\n${req.branch || ""}`;
  if (text.length > LIMITS.maxWhat) return no("TOO_LARGE", "טקסט חופשי חורג מהמגבלה");
  if (APPROVAL_LIKE.test(text)) return no("APPROVAL_SHAPE", "הטקסט מחקה שורת אישור או החלטה של ZURIEL: נדחה (אישור נרשם רק בידי ZURIEL)");
  const live = log.filter(c => !c.supersededBy && !c.released);
  let gen = 1, taskKey = req.taskKey, scope = paths, prev = null;
  if (kind === "claim") {
    if (live.some(c => sameHolder(c, identity) && c.taskKey === taskKey)) return no("ALREADY_HELD", "לסשן הזה כבר יש חכירה: לחדש, או לשחרר אחרי מסירה סופית");
    const other = live.filter(c => !(c.taskKey === taskKey && sameHolder(c, identity)) && (c.paths || []).some(p => paths.some(q => pathsOverlap(p, q)))).sort((a, b) => Number(lapsedOf(a)) - Number(lapsedOf(b)))[0];
    if (other) return other.lapsed ?? lapsedOf(other)
      ? no("SCOPE_LAPSED_USE_TAKEOVER", `התחום מוחזק בידי מחזיק שקט ביומן (${String(other.id).slice(0, 8)}): תפיסה דורשת takeover עם הוכחה, לא claim חדש`)
      : no("SCOPE_HELD", `התחום מוחזק בידי ${other.actor}/${other.taskKey}: אין תפיסה; לחכות, לצמצם או לבקש הכרעה`);
  }
  if (kind === "heartbeat" || kind === "release") {
    const v = judgeLease(req.leaseId, identity, log, { now, policy });
    if (!["STILL_MINE", "PAST_TTL"].includes(v.state)) return no(v.state, `החכירה אינה של הסשן הזה (${v.state})`);
    const c = log.find(x => x.id === req.leaseId); taskKey = c.taskKey; scope = c.paths; gen = c.gen ?? 1;
    if (kind === "release" && !finalHandoffs.some(f => f.taskKey === c.taskKey && f.actor === identity.actor && (f.session == null || f.session === identity.session) && asMs(f.at) >= asMs(c.startedAt ?? c.lastSignalAt)))
      return no("FINAL_HANDOFF_REQUIRED", "שחרור נרשם רק כשמסירה סופית של אותו מחזיק כבר ביומן; מסירת ביניים מחדשת בלבד");
  }
  let proof = null, leaseKind = kind;
  if (kind === "takeover") {
    const old = log.find(c => c.id === req.leaseId);
    if (!old) return no("NO_LEASE", "takeover חייב לנקוב בחכירה פתוחה");
    if (old.supersededBy) return no("SUPERSEDED", "החכירה כבר הועברה");
    if (sameHolder(old, identity) && old.taskKey === req.taskKey) return no("NOT_HOLDER", "takeover אינו על החכירה של עצמי: זה חידוש");
    // CONTINUATION: the SAME actor (another session) may continue after `continueQuietMinutes` of silence, in the log and in git, without waiting ttl + grace. Another actor never does.
    const quietMs = (policy.continueQuietMinutes ?? 60) * M, lapsedNow = lapsedOf(old), sameActor = old.actor === identity.actor;
    const quietNow = now - asMs(old.lastSignalAt) >= quietMs;
    if (!lapsedNow && !(sameActor && quietNow)) return no("NOT_LAPSED", sameActor ? "הסשן הקודם פעיל ביומן (פחות מחלון השקט)" : "החכירה חיה ביומן (שעון מסד הנתונים); המשכה מיידית היא רק של אותו סוכן");
    const windowMs = lapsedNow ? policy.ttlHours * H + policy.graceMinutes * M : quietMs;
    leaseKind = lapsedNow ? "takeover" : "continuation";
    const branches = old.branches || [];
    if (!branches.length) return no("REMOTE_UNVERIFIABLE", "החכירה אינה נוקבת בענף: אי אפשר לבדוק שקט ב־git");
    proof = [];
    for (const b of branches) {
      const a = remote[b];
      if (!a || typeof a.exists !== "boolean") return no("REMOTE_UNVERIFIABLE", `אין תשובה מהשרת על הענף ${b}`);
      if (a.exists && now - asMs(a.committedAt) <= windowMs) return no("NOT_LAPSED", `בענף ${b} יש קומיט חדש מחלון החכירה`);
      proof.push({ branch: b, ...a });
    }
    if (live.some(c => c.id !== old.id && (c.paths || []).some(p => (old.paths || []).some(q => pathsOverlap(p, q))))) return no("SCOPE_HELD", "יש מחזיק נוסף בתחום");
    gen = (old.gen ?? 1) + 1; scope = old.paths; prev = old.id;
  }
  const g = gen, short = prev ? String(prev).slice(0, 8) : "";
  const topic = { claim: `337 · BEFORE · CLAIM · ${taskKey} · g${g}`, heartbeat: `337 · חידוש חכירה · ${taskKey} · g${g}`, release: `337 · AFTER · שחרור תחום · ${taskKey} · g${g}`,
    takeover: `337 · takeover · ${taskKey} · g${g} ← ${short}` }[kind];
  return { ok: true, proof, row: { status, topic: topic.slice(0, LIMITS.maxTopic), task_key: taskKey, from_actor: identity.actor, to_actor: "ZURIEL", dispatch_session_id: identity.session, assignment_scope: scope.join(", "),
    parent_assignment_id: kind === "claim" ? null : kind === "takeover" ? prev : req.leaseId, generation: g, lease_kind: leaseKind } };
}

// The model of the atomic path: requests are applied one at a time (that is what the advisory lock makes the database do), each against the log as the previous one left it.
// Whatever the arrival order, at most one claim on overlapping paths is accepted, and a renewal can never be accepted after the takeover that supersedes it.
// Each item: { req, identity }. `remote` as in validateLogWrite.
export function applySerially(items, log0 = [], { now = Date.now(), remote = {}, finalHandoffs = [], policy } = {}) {
  const log = log0.map(c => ({ ...c })), results = [];
  items.forEach((it, i) => {
    const r = validateLogWrite(it.req, { identity: it.identity, log, remote, finalHandoffs, now, policy });
    results.push(r);
    if (!r.ok) return;
    const id = `new-${i}`;
    if (it.req.kind === "claim") log.push({ id, taskKey: it.req.taskKey, actor: it.identity.actor, session: it.identity.session, gen: 1, paths: it.req.scope, branches: [it.req.branch], lastSignalAt: now, startedAt: now, supersededBy: null, released: false });
    else if (it.req.kind === "takeover") { const old = log.find(c => c.id === it.req.leaseId); old.supersededBy = id; log.push({ id, taskKey: it.req.taskKey, actor: it.identity.actor, session: it.identity.session, gen: r.row.generation, paths: old.paths, branches: [it.req.branch], lastSignalAt: now, startedAt: now, supersededBy: null, released: false }); }
    else if (it.req.kind === "heartbeat") log.find(c => c.id === it.req.leaseId).lastSignalAt = now;
    else if (it.req.kind === "release") log.find(c => c.id === it.req.leaseId).released = true;
  });
  return { results, log };
}
export { H, M };
