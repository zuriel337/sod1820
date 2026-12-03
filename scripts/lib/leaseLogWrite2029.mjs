// A secure, automatic write path for lease rows (337, 3.12.2026) — PREPARED, NOT ACTIVE. The gate itself still never writes the work log (its standing rule).
//
// The existing infrastructure is Supabase (the work_log table, RPC functions, row-level security). The proposal (docs/reviews/enforcement-acceptance-337-20261204/proposed-sql/) is two or
// three SECURITY DEFINER functions that a dedicated, narrow role may call, and NOTHING else: that role has no INSERT/UPDATE/DELETE on work_log, no other table, no storage. Each function
// accepts only the four lease row kinds below, builds the row ITSELF from a few parameters (the caller never supplies status, from_actor = ZURIEL, or free text for an approval), serializes
// claims with an advisory lock, and refuses anything that could pass for an owner's decision.
//
// This file is the executable contract of those functions: the same refusals as pure code, so the proposal can be tested here (the SQL is only a transcription, and a parity test pins that the
// SQL text names every status and refusal below). Postgres serialization of two real connections is exercised separately, on a throwaway local server (proposed-sql/local-test/run-local.sh: 25 rounds x 10 parallel claimants); what remains unproven is production (its triggers, real role authentication).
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
export const AGENT_ACTORS = Object.freeze(["CLAUDE", "GPT"]);   // the only agent values work_log_from_actor_ck allows besides ZURIEL (Codex is recorded as GPT, per AGENTS.md); a role is not an identity: the function checks that the same actor holds what it renews or releases
export const LIMITS = Object.freeze({ maxPaths: 50, maxWhat: 2000, maxTopic: 160 });
// Refusal codes. The SQL raises the same names, so a refusal reads the same in both.
export const REFUSALS = Object.freeze(["KIND_NOT_ALLOWED", "ACTOR_NOT_ALLOWED", "FREEZE_KEY", "APPROVAL_SHAPE", "BAD_SCOPE", "TOO_LARGE", "SCOPE_HELD", "NOT_HOLDER", "NOT_LAPSED", "NO_PARENT", "FINAL_HANDOFF_REQUIRED"]);
// What an approval row looks like to the readers (parseApproval): the status, and the fields quote / kind / valid-until. Free text that imitates them is refused, not "sanitized".
const APPROVAL_LIKE = /ZURIEL_APPROVAL_RECORDED|(?:^|\n)\s*(?:ציטוט|סוג|תוקף עד)\s*:|אישור(?:\s+מפורש)?\s+של\s+ZURIEL|ZURIEL\s+(?:approved|אישר)/i;
const PATH_OK = /^(?:src|scripts|test|tests|docs|supabase|public-reading-deploy|api|qa|\.github|\.claude)\/[A-Za-z0-9_.@/-]*$|^(?:CLAUDE|AGENTS|AGENT_HANDOFF)\.md$|^(?:vercel|package)\.json$/;
const pathsOverlap = (a, b) => { const x = String(a).replace(/\/+$/, ""), y = String(b).replace(/\/+$/, ""); return x === y || x.startsWith(y + "/") || y.startsWith(x + "/"); };

// `log` rows are claims as the readers see them: { id, taskKey, actor, session, paths, lastSignalAt (ms or iso), lapsed (bool, computed by the lease), closed (bool) }.
// Returns { ok:true, row } or { ok:false, refusal, why }.
export function validateLogWrite(req, { log = [], now = Date.now(), policy = { ttlHours: 4, graceMinutes: 30 }, finalHandoff = false } = {}) {
  const no = (refusal, why) => ({ ok: false, refusal, why });
  const kind = req?.kind, status = WRITE_KINDS[kind];
  if (!status || Object.hasOwn(req || {}, "status") || Object.hasOwn(req || {}, "from_actor_override")) return no("KIND_NOT_ALLOWED", `סוג שורה לא מותר: ${kind}; הסטטוס נקבע בפונקציה ואינו פרמטר`);
  if (!AGENT_ACTORS.includes(req.actor)) return no("ACTOR_NOT_ALLOWED", `פעולה בשם ${req.actor}: רק ${AGENT_ACTORS.join(", ")}; ZURIEL אינו כותב דרך הנתיב הזה`);
  if (!req.taskKey) return no("BAD_SCOPE", "אין מפתח משימה");
  if (req.taskKey === FREEZE_KEY) return no("FREEZE_KEY", "מפתח ההקפאה אינו נכתב בנתיב הזה");
  const paths = req.scope || [];
  if (!paths.length || paths.length > LIMITS.maxPaths || paths.some(p => !PATH_OK.test(p) || /\.\./.test(p))) return no("BAD_SCOPE", "תחום ריק, גדול מדי, או נתיב מחוץ לרשימת התחומים המוכרת");
  const text = `${req.note || ""}\n${req.branch || ""}`;
  if (text.length > LIMITS.maxWhat || String(req.topic || "").length > LIMITS.maxTopic) return no("TOO_LARGE", "טקסט חופשי חורג מהמגבלה");
  if (APPROVAL_LIKE.test(text) || APPROVAL_LIKE.test(String(req.topic || ""))) return no("APPROVAL_SHAPE", "הטקסט מחקה שורת אישור או החלטה של ZURIEL: נדחה (אישור נרשם רק בידי ZURIEL)");
  const live = c => !c.closed && !c.lapsed, mineOf = c => c.taskKey === req.taskKey && c.actor === req.actor && (!req.session || c.session === req.session);
  const overlapping = log.filter(c => live(c) && !mineOf(c) && (c.paths || []).some(p => paths.some(q => pathsOverlap(p, q))));
  if (kind === "claim") {
    if (overlapping.length) return no("SCOPE_HELD", `התחום מוחזק בידי ${overlapping.map(c => `${c.actor}/${c.taskKey}`).join(", ")}: אין תפיסה; לחכות, לצמצם או לבקש הכרעה`);
  }
  if (kind === "heartbeat" || kind === "release") {
    const parent = log.find(c => c.id === req.parentId);
    if (!parent) return no("NO_PARENT", "חידוש או שחרור דורשים טענה קיימת (parent_assignment_id)");
    if (!mineOf(parent)) return no("NOT_HOLDER", "רק בעל הטענה (אותה משימה, אותו מבצע) מחדש או משחרר אותה");
    if (kind === "release" && !finalHandoff) return no("FINAL_HANDOFF_REQUIRED", "שחרור נרשם רק עם מסירה סופית תקינה; מסירת ביניים מחדשת בלבד");
  }
  if (kind === "takeover") {
    const prev = log.find(c => c.id === req.parentId);
    if (!prev) return no("NO_PARENT", "takeover חייב לנקוב בטענה שפקעה");
    if (mineOf(prev)) return no("NOT_HOLDER", "takeover אינו על הטענה של עצמי: זה חידוש");
    if (!prev.lapsed || prev.closed) return no("NOT_LAPSED", "אפשר לתפוס רק טענה שפקעה בהוכחה (לא ידועה אינה פקועה)");
    const others = overlapping.filter(c => c.id !== prev.id);
    if (others.length) return no("SCOPE_HELD", "יש מחזיק חי נוסף בתחום");
  }
  const g = req.generation ?? 1, topic = { claim: `337 · BEFORE · CLAIM · ${req.taskKey} · g${g}`, heartbeat: `337 · חידוש חכירה · ${req.taskKey} · g${g}`, release: `337 · AFTER · שחרור תחום · ${req.taskKey} · g${g}`,
    takeover: `337 · takeover · ${req.taskKey} · g${g}${req.parentId ? ` ← ${String(req.parentId).slice(0, 8)}` : ""}` }[kind];
  return { ok: true, row: { status, topic, task_key: req.taskKey, from_actor: req.actor, to_actor: "ZURIEL", assignment_scope: paths.join(", "), parent_assignment_id: kind === "claim" ? null : req.parentId ?? null } };
}

// The model of the atomic claim: requests are applied one at a time (that is what the advisory lock makes the database do), each against the log as the previous one left it.
// Whatever the arrival order, at most one claim on overlapping paths is accepted, and the loser is told who holds it.
export function applySerially(requests, log0 = [], { now = Date.now() } = {}) {
  const log = [...log0], results = [];
  requests.forEach((req, i) => {
    const r = validateLogWrite(req, { log, now });
    results.push(r);
    if (r.ok && (req.kind === "claim" || req.kind === "takeover")) log.push({ id: `new-${i}`, taskKey: req.taskKey, actor: req.actor, session: req.session || null, paths: req.scope, lapsed: false, closed: false, lastSignalAt: now });
  });
  return { results, log };
}
export { H, M };
