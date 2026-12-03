// Ownership lease (task family 337, 3.12.2026). EXTEND_EXISTING of inter_agent_coordination_law v20 §95.2 / §95.5 (ONE SCOPE - ONE ACTIVE WRITER): a claim
// stays a work-log row (BEFORE / CLAIM / IN_PROGRESS); what is added is only how the gate READS it. Pure functions, no I/O, no lock service, no new log field.
// OFF by default (CLOSURE_GATE_LEASE=1 or `git config closure-gate.lease true`); the active law is unchanged until ZURIEL adopts the proposal that goes with it.
//
// The lifecycle, and what each end means:
//   take     a free scope is taken by the declaration itself, inside an authorization that already exists (the task's approval or freeze exemption). No manual transfer.
//   renew    ANY signal of life renews it: a later log row of the holder, or a push to a branch the claim names (the branch tip's commit time). No ceremony.
//   release  an AFTER row of the holder (handoff, scope released, ownership released) ends it at once. Already the rule; the lease only reads it.
//   lapse    a holder with no signal for ttlHours (+ grace) LAPSES. A lapse is NOT a closure: the task stays open on the board, the branch and its commits stay, and no
//            release, merge or deployment approval follows from it. It only means the scope may be taken, under the obligations of takeoverPlan.
//   return   a holder that comes back after a lapse must REVALIDATE before writing. If someone took the scope meanwhile, its claim is gone (TAKEN_OVER), whatever its
//            first row says; it hands its unsaved work over, it does not overwrite.
import { createHash } from "node:crypto";

export const LEASE_DEFAULTS = Object.freeze({
  ttlHours: 4,          // no signal for this long: the lease runs out
  graceMinutes: 30,     // after the run-out, still blocking: a slow push, a long build, a reconnect
  hardCapHours: 72,     // the existing CLAIM_WINDOW_HOURS: the upper bound for a claim that names no branch and never wrote again
  weakOverlapOpens: true, // an overlap that is ONLY an import edge (no common file, no common route) opens with obligations instead of stopping the writer
});
const H = 36e5, M = 6e4;
const ms = v => (v == null ? NaN : typeof v === "number" ? v : Date.parse(v));

export function leasePolicy(over = {}) { return { ...LEASE_DEFAULTS, ...Object.fromEntries(Object.entries(over).filter(([, v]) => v !== undefined && v !== null)) }; }

// The last sign of life of a claim, and which signal it was. `activity.branches` maps a branch name to the commit time of its remote tip (a push is the heartbeat that
// other sessions can see; a local commit nobody pushed is invisible to them, so it renews nothing for THEM and the holder is told so by --lease renew).
export function lastSignal(claim, activity = {}) {
  const cands = [];
  const logAt = ms(claim.at); if (Number.isFinite(logAt)) cands.push({ at: logAt, by: "log" });
  for (const b of claim.branches || []) { const t = ms(activity?.branches?.[b]); if (Number.isFinite(t)) cands.push({ at: t, by: `push:${b}` }); }
  return cands.sort((a, b) => b.at - a.at)[0] || { at: NaN, by: "none" };
}
// ACTIVE: within ttl. GRACE: past ttl, still blocks. LAPSED: past ttl + grace (or past the hard cap). Never "closed": see the header.
export function leaseState(claim, { activity = {}, now = Date.now(), policy = LEASE_DEFAULTS } = {}) {
  const p = leasePolicy(policy), sig = lastSignal(claim, activity);
  if (!Number.isFinite(sig.at)) return { state: "LAPSED", lastSignalAt: null, by: sig.by, expiresAt: null, ageMin: null };
  const age = now - sig.at, ttl = p.ttlHours * H, grace = p.graceMinutes * M;
  const state = age > Math.min(ttl + grace, p.hardCapHours * H) ? "LAPSED" : age > ttl ? "GRACE" : "ACTIVE";
  return { state, lastSignalAt: new Date(sig.at).toISOString(), by: sig.by, expiresAt: new Date(sig.at + ttl + grace).toISOString(), ageMin: Math.round(age / M) };
}
// Claims as the existing gate expects them: `expired` is now the lease (a lapsed claim does not block, exactly as the 72h window did), with the lease attached for the notes.
export function withLeases(claims, ctx = {}) {
  return (claims || []).map(c => { const lease = leaseState(c, ctx); return { ...c, lease, expired: lease.state === "LAPSED" }; });
}

// Two claims on one scope, only among holders whose lease is alive. The earlier first row wins; equal first rows are decided by id, so the answer is the same for every
// reader and cannot flip (no lock service: the log is the order). A lapsed claim has no priority at all, even if its first row is the oldest.
export function arbitrate(claims, myClaimId, overlaps) {
  const mine = claims.find(c => (c.ids || [c.id]).includes(myClaimId));
  if (!mine) return { verdict: "NO_CLAIM" };
  if (mine.lease?.state === "LAPSED") return { verdict: "LAPSED", earlier: [], later: [] };
  const rivals = claims.filter(c => c !== mine && c.lease?.state !== "LAPSED" && c.paths.some(p => mine.paths.some(q => overlaps(p, q))));
  const first = c => ms(c.firstAt);
  const earlier = rivals.filter(c => first(c) < first(mine) || (first(c) === first(mine) && String(c.id) < String(mine.id)));
  return { verdict: earlier.length ? "LOST_RACE" : "WON", earlier, later: rivals.filter(c => !earlier.includes(c)) };
}

// Taking a scope whose holder lapsed. Allowed without anyone's decision; what it demands is that nothing the holder did is lost or duplicated.
//  - continue FROM the holder's branch (its pushed tip), never a parallel branch: the work is one line, the owner changes
//  - record the takeover in the log (leaseRows 'takeover'), naming the holder's claim, the branch and the head taken over
//  - the task is NOT closed, its PR is NOT approved, its branch is NOT deleted; none of that follows from a lapse
//  - the holder, when it returns, revalidates and finds the takeover (revalidate)
// Escalation to ZURIEL only when taking over cannot be done safely: two lapsed lines of work that both changed the same files on different branches (a real merge
// decision), or a holder whose branch carries an open PR that is waiting for a recorded approval (the successor must not move its head).
export function takeoverPlan(lapsed, { scope = [], items = [], overlaps, otherLapsed = [] } = {}) {
  const branches = lapsed.branches || [];
  const obligations = [
    branches.length ? `להמשיך מהענף ${branches.join(", ")} (הקצה שנדחף), לא לפתוח ענף מקביל` : "אין ענף בטענה: לוודא ביומן ובענפים הפתוחים שלא נשמרה עבודה לפני כתיבה",
    `לרשום שורת takeover ביומן עם מזהה הטענה שפקעה (${String(lapsed.id).slice(0, 8)})`,
    "הפקיעה אינה סגירת המשימה, אישור שחרור או מחיקת ענף: אין לסגור, למזג או למחוק בשמה",
  ];
  const pr = items.find(i => i.kind === "pr" && branches.includes(i.branch) && /READY|APPROVAL|ready/.test(`${i.cls || ""} ${i.stage || ""}`));
  if (pr) return { allowed: false, escalate: `לענף המחזיק ${pr.branch} יש PR #${pr.number} שממתין לאישור על ראש מדויק: שינוי הראש מבטל את האישור`, obligations };
  const rivalLapsed = otherLapsed.filter(c => c !== lapsed && c.paths.some(p => lapsed.paths.some(q => overlaps(p, q))) && c.paths.some(p => scope.some(s => overlaps(p, s))));
  if (rivalLapsed.length) return { allowed: false, escalate: `שתי עבודות שפקעו חופפות (${rivalLapsed.map(c => c.taskKey).join(", ")}): נדרשת הכרעת מיזוג`, obligations };
  return { allowed: true, obligations };
}

// A holder comes back. It does not write until this says STILL_MINE or RENEW.
//   STILL_MINE  lease alive: just continue (a push or any log row renews)
//   RENEW       lease lapsed, nobody took the scope: renew with a heartbeat row, then continue (the same task, the same branch)
//   TAKEN_OVER  someone holds an overlapping live claim that began after my last signal: stop; hand over what is unsaved (the instructions say how); a new claim needs the new holder to release or lapse
//   NO_CLAIM    no claim of mine is found: claim again through --declare
export function revalidate({ claims, taskKey, actor, session = null, claimId = null, overlaps, unpushed = 0, dirty = false }) {
  const mine = claims.find(c => (claimId && (c.ids || [c.id]).includes(claimId)) || (c.taskKey === taskKey && c.actor === actor && (!session || c.session === session)));
  if (!mine) return { verdict: "NO_CLAIM", exit: 3, instructions: ["אין טענה פעילה על המפתח: להכריז מחדש (--declare)"] };
  const save = [];
  if (unpushed) save.push(`${unpushed} קומיטים מקומיים שלא נדחפו: לדחוף לענף ${mine.branches?.[0] || "הטענה"} (או למסור לבעלים החדש) לפני כל דבר אחר`);
  if (dirty) save.push("שינויים לא שמורים בעץ: לשמור לקומיט (או git stash) ולמסור; אין לדרוס");
  const taker = claims.filter(c => c !== mine && c.lease?.state !== "LAPSED" && ms(c.firstAt) > ms(mine.lease?.lastSignalAt ?? mine.at) && c.paths.some(p => mine.paths.some(q => overlaps(p, q))));
  if (taker.length && mine.lease?.state === "LAPSED") return { verdict: "TAKEN_OVER", exit: 3, by: taker, instructions: [`התחום נתפס על ידי ${taker.map(c => `${c.actor}/${c.taskKey}`).join(", ")} אחרי שהחכירה שלי פקעה: אסור לכתוב`, ...save, "הבעלות אינה נשללת ממשימה אחרת: מבקשים מהבעלים החדש את מה שנשאר, או ממתינים לשחרורו"] };
  if (mine.lease?.state === "LAPSED") return { verdict: "RENEW", exit: 0, instructions: ["החכירה פקעה ואיש לא תפס את התחום: לרשום שורת חידוש (--lease renew) ולהמשיך באותו ענף", ...save] };
  return { verdict: "STILL_MINE", exit: 0, instructions: save };
}

// An overlap that comes only from an import edge (no common file, no common route) is a risk to test, not a reason to stop two writers. ONLY with policy.weakOverlapOpens.
export function overlapStrength(by) { return (by || []).every(k => /תלות ייבוא/.test(k)) ? "WEAK" : "STRONG"; }
export function weakOverlapObligations(label, by = []) {
  const text = (by || []).some(k => /בטקסט בלבד/.test(k));
  return [`${label}: ${text ? "תלות ייבוא בטקסט בלבד (מחרוזת או הערה, לא ייבוא בקוד)" : "תלות ייבוא בלבד"}, ללא קובץ או משטח משותף. מותר להמשיך; חובה להריץ שוב את בדיקות שני הצדדים אחרי המיזוג הראשון ולהתיישר מול main לפני האישור${text ? ". אם המחרוזת מורצת (קוד שנוצר, esbuild, קובץ שנכתב), זו תלות אמיתית: לבדוק לפני הכתיבה" : ""}`];
}

// Widening the declared scope is a new declaration of the added paths only: they pass the same gate; the old paths keep the old claim. Returns the paths that need the gate.
export function scopeExpansion(declared = [], requested = [], covers) { return requested.filter(r => !declared.some(d => covers(d, r))); }

// The rows an agent writes to the log. The gate never writes the log (its standing rule); it prints the exact row, in the shape the existing readers already parse
// (CLAIM_RE for BEFORE/CLAIM/IN_PROGRESS; AFTER_SCOPE_RELEASED closes through parent_assignment_id; "session:" is read by sessionOf).
// a dollar-quote tag that does not occur in the text, so no value can end its own quotation
const q = s => { const t = String(s); let tag = "lease", i = 0; while (t.includes(`$${tag}$`)) tag = `lease${++i}`; return `$${tag}$${t}$${tag}$`; };
export function leaseRow(kind, { taskKey, actor = "CLAUDE", session = null, scope = [], branch = null, head = null, claimId = null, lapsedClaim = null, note = "", now = new Date() }) {
  const day = new Date(now).toISOString().slice(0, 10), sess = session ? `\nsession: ${session}` : "";
  const sc = scope.join(", ");
  const rows = {
    claim: { status: "BEFORE; CLAIM; IN_PROGRESS", topic: `337 · BEFORE · CLAIM · ${taskKey}`, text: `תפיסת תחום פנוי במסגרת ההרשאה הקיימת של המשימה.${sess}\nענף: ${branch || "?"}${head ? `@${String(head).slice(0, 10)}` : ""}\nתחום: ${sc}` },
    renew: { status: "IN_PROGRESS; HEARTBEAT", topic: `337 · חידוש חכירה · ${taskKey}`, text: `סימן חיים של המחזיק. אינו שינוי בעלות ואינו מצב משימה.${sess}\nענף: ${branch || "?"}${head ? `@${String(head).slice(0, 10)}` : ""}\nתחום: ${sc}` },
    release: { status: "AFTER_SCOPE_RELEASED; PASSIVE_HANDOFF", topic: `337 · AFTER · שחרור תחום · ${taskKey}`, text: `המסירה מסתיימת: התחום משוחרר אוטומטית. הענף והקומיטים נשמרו; הסגירה, המיזוג והפריסה נשארים בהחלטת ZURIEL.${sess}\nענף: ${branch || "?"}${head ? `@${String(head).slice(0, 10)}` : ""}\nתחום: ${sc}` },
    takeover: { status: "BEFORE; CLAIM; IN_PROGRESS; TAKEOVER", topic: `337 · takeover · ${taskKey}`, text: `החכירה של ${lapsedClaim ? `${lapsedClaim.actor}/${lapsedClaim.taskKey} (שורה ${String(lapsedClaim.id).slice(0, 8)})` : "המחזיק הקודם"} פקעה. התפיסה ממשיכה מהענף שלו ואינה סוגרת, מאשרת או מוחקת דבר.${sess}\nענף: ${branch || "?"}${head ? `@${String(head).slice(0, 10)}` : ""}\nתחום: ${sc}` },
  };
  const r = rows[kind]; if (!r) throw new Error(`unknown lease row kind: ${kind}`);
  return { session_date: day, topic: r.topic, what_we_did: `${r.text}${note ? `\n${note}` : ""}`, status: r.status, task_key: taskKey, from_actor: actor, to_actor: "ZURIEL", assignment_mode: kind === "release" ? null : "WRITE", assignment_scope: sc,
    primary_owner: kind === "release" ? null : actor, parent_assignment_id: claimId };
}
export function leaseRowSql(row) {
  const cols = ["session_date", "topic", "what_we_did", "status", "task_key", "from_actor", "to_actor", "assignment_mode", "assignment_scope", "primary_owner", "parent_assignment_id"];
  const val = v => (v === null || v === undefined ? "null" : q(v));
  return `insert into public.work_log (${cols.join(", ")})\nvalues (${cols.map(c => val(row[c])).join(", ")})\nreturning id, status;`;
}
// A fingerprint of the declared scope, so a returning session can show it is revalidating THE scope it held and not a wider one.
export const scopeFingerprint = paths => createHash("sha256").update([...paths].sort().join("\n")).digest("hex").slice(0, 12);
