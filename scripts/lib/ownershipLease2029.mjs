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
  ttlHours: 4,          // no signal for this long: the lease runs out (an experiment value: measured in report mode before it is fixed in the law)
  graceMinutes: 30,     // after the run-out, still blocking: a slow push, a long build, a reconnect
  staleLogMinutes: 30,  // a log export older than this proves nothing about who holds a scope now (the same 30 minutes the session start already requires)
  weakOverlapOpens: true, // an overlap that is ONLY an import edge opens with obligations, and only with a proof (scripts/lib/overlapProof2029.mjs)
});
// There is no "72h cap" here. The only 72 hours in inter_agent_coordination_law v20 are the validity of an exception approval (§95), and the code's CLAIM_WINDOW_HOURS (72) is the window
// after which the OLD reader reports a claim without a later row; a lease must not borrow either. A lease runs out by its own ttl + grace, or it is UNKNOWN (see leaseState).
export const TTL_BOUNDS = Object.freeze({ min: 0.5, max: 24 });   // a guard against a typo in an experiment (CLOSURE_GATE_LEASE_TTL_HOURS), not a rule
const H = 36e5, M = 6e4;
const ms = v => (v == null ? NaN : typeof v === "number" ? v : Date.parse(v));

export function leasePolicy(over = {}) {
  const p = { ...LEASE_DEFAULTS, ...Object.fromEntries(Object.entries(over).filter(([, v]) => v !== undefined && v !== null)) };
  if (!Number.isFinite(p.ttlHours)) p.ttlHours = LEASE_DEFAULTS.ttlHours;
  p.ttlHours = Math.min(TTL_BOUNDS.max, Math.max(TTL_BOUNDS.min, p.ttlHours));
  return p;
}

// The last sign of life of a claim, and which signal it was. `activity.branches` maps a branch name to the commit time of its remote tip (a push is the heartbeat that
// other sessions can see; a local commit nobody pushed is invisible to them, so it renews nothing for THEM and the holder is told so by --lease renew).
export function lastSignal(claim, activity = {}) {
  const cands = [];
  const logAt = ms(claim.at); if (Number.isFinite(logAt)) cands.push({ at: logAt, by: "log" });
  for (const b of claim.branches || []) { const t = ms(activity?.branches?.[b]); if (Number.isFinite(t)) cands.push({ at: t, by: `push:${b}` }); }
  return cands.sort((a, b) => b.at - a.at)[0] || { at: NaN, by: "none" };
}
// ACTIVE: within ttl. GRACE: past ttl, still blocks. LAPSED: past ttl + grace AND the silence is PROVEN. UNKNOWN: the claim looks silent but something needed to prove it could not be read;
// UNKNOWN blocks like ACTIVE (missing information never opens a scope) and says what is missing. Never "closed": see the header.
// Proof of silence needs: a log export that is fresh (activity.logAgeMin <= staleLogMinutes, when the caller states it), and for every branch the claim names, a remote tip that was
// VERIFIED against the remote (activity.verified lists it, or "*" in tests that assume it) or is proven absent there (activity.absent). A branch tip read only from a stale local ref proves nothing.
export function leaseState(claim, { activity = {}, now = Date.now(), policy = LEASE_DEFAULTS } = {}) {
  const p = leasePolicy(policy), sig = lastSignal(claim, activity);
  const unknown = why => ({ state: "UNKNOWN", why, lastSignalAt: Number.isFinite(sig.at) ? new Date(sig.at).toISOString() : null, by: sig.by, expiresAt: null, ageMin: Number.isFinite(sig.at) ? Math.round((now - sig.at) / M) : null });
  if (!Number.isFinite(sig.at)) return unknown("לטענה אין זמן שורה וגם אין דחיפה: אי אפשר לקבוע גיל");
  const age = now - sig.at, ttl = p.ttlHours * H, grace = p.graceMinutes * M;
  if (age <= ttl) return { state: "ACTIVE", lastSignalAt: new Date(sig.at).toISOString(), by: sig.by, expiresAt: new Date(sig.at + ttl + grace).toISOString(), ageMin: Math.round(age / M) };
  if (age <= ttl + grace) return { state: "GRACE", lastSignalAt: new Date(sig.at).toISOString(), by: sig.by, expiresAt: new Date(sig.at + ttl + grace).toISOString(), ageMin: Math.round(age / M) };
  // Past ttl + grace: lapsed only if the silence is proven.
  if (activity.logAgeMin > p.staleLogMinutes)   // Infinity = the export time is unknown
    return unknown(`ייצוא היומן ישן (${Number.isFinite(activity.logAgeMin) ? Math.round(activity.logAgeMin) + " דקות" : "ללא זמן"}): אי אפשר להוכיח היעדר שורה מאוחרת`);
  const verified = activity.verified === "*" ? null : new Set([...(activity.verified || []), ...(activity.absent || [])]);
  const unverified = verified ? (claim.branches || []).filter(b => !verified.has(b)) : [];
  if (unverified.length) return unknown(`קצה הענף ${unverified.slice(0, 3).join(", ")} לא אומת מול השרת: אי אפשר להוכיח שלא נדחף (git fetch origin <ענף> ורענון)`);
  return { state: "LAPSED", lastSignalAt: new Date(sig.at).toISOString(), by: sig.by, expiresAt: new Date(sig.at + ttl + grace).toISOString(), ageMin: Math.round(age / M) };
}
// Claims as the existing gate expects them: `expired` is now the lease (a LAPSED claim does not block; UNKNOWN does), with the lease attached for the notes.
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

// ---- the lease's identity: a generation carried in the topic of every lease row ("... · g2", and "← <id8>" on a takeover that names the claim it took over) -----------------
// The export already carries the topic of a group's latest row, so no new column or field is needed. A claim without a generation (a legacy row) cannot be verified fresh.
export const generationOf = topic => { const m = String(topic || "").match(/·\s*g(\d+)\b/); return m ? Number(m[1]) : null; };
export const takeoverOf = topic => { const m = String(topic || "").match(/←\s*([0-9a-f]{8})\b/i); return m ? m[1].toLowerCase() : null; };

// A returning or continuing session must prove, from a log that is FRESH, that its lease is still the current one, before any write (commit, push). Not "my claim looks alive" but
//   - the export is fresh (a stale export proves nothing: UNKNOWN, exit 4, never "fine"),
//   - my claim is found and carries a generation (a legacy claim without one is UNVERIFIABLE: exit 4, so it re-declares),
//   - no claim names mine as the one it took over (explicit supersession, whatever the clocks say), and no live overlapping claim began after my last signal.
// An old session therefore cannot write after a transfer even if its own claim still looks ACTIVE locally.
export function freshOwnership({ claims, taskKey, actor, session = null, claimId = null, overlaps, exportAt = null, now = Date.now(), policy = LEASE_DEFAULTS, unpushed = 0, dirty = false, branch = null, head = null }) {
  const p = leasePolicy(policy);
  if (!exportAt || !Number.isFinite(ms(exportAt)) || now - ms(exportAt) > p.staleLogMinutes * M) return { verdict: "STALE_LOG", exit: 4, instructions: [`ייצוא היומן ישן מ־${p.staleLogMinutes} דקות או ללא זמן: לא ניתן לאמת בעלות; לרענן (--worklog-query) לפני כתיבה`] };
  const mine = claims.find(c => (claimId && (c.ids || [c.id]).includes(claimId)) || (c.taskKey === taskKey && c.actor === actor && (!session || c.session === session)));
  if (!mine) return { verdict: "NO_CLAIM", exit: 3, instructions: ["אין טענה פעילה על המפתח: להכריז מחדש (--declare)"] };
  const superseded = claims.filter(c => c !== mine && c.tookOver && (mine.ids || [mine.id]).some(i => String(i).toLowerCase().startsWith(c.tookOver)));
  if (superseded.length) return { ...takenOver(superseded, { taskKey, session, branch, head, unpushed, dirty, now }), why: "SUPERSEDED" };
  const rv = revalidate({ claims, taskKey, actor, session, claimId, overlaps, unpushed, dirty, branch, head, now });
  if (rv.verdict === "TAKEN_OVER") return rv;
  if (mine.gen == null) return { verdict: "LEASE_ID_UNVERIFIABLE", exit: 4, instructions: ["לטענה אין מזהה חכירה (דור) בשורת היומן: אי אפשר לאמת שהיא העדכנית. לרשום שורת חידוש עם דור (--lease renew) לפני כתיבה"] };
  if (mine.lease?.state === "UNKNOWN") return { verdict: "LEASE_UNKNOWN", exit: 4, instructions: [`מצב החכירה לא ידוע: ${mine.lease.why}`] };
  return { ...rv, generation: mine.gen };
}

// Unsaved work is never pushed onto the branch of whoever holds the scope now, never force-pushed, never rebased onto it. It is saved on a NEW ref that only this session writes, and REPORTED
// to ZURIEL (branch, sha, files, what it gives, the risk): importing it into the new holder's line is a decision of ZURIEL's (CLAUDE.md 0.2), not of either session.
const slug = v => String(v || "x").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "x";
export function rescuePlan({ taskKey, session = null, head = null, unpushed = 0, dirty = false, now = Date.now() } = {}) {
  const sha = String(head || "").slice(0, 8).toLowerCase() || "nohead", day = new Date(now).toISOString().slice(0, 10).replace(/-/g, "");
  const ref = `rescue/${slug(taskKey)}/${slug(session || "s")}-${sha}-${day}`;
  const commands = [];
  if (dirty) commands.push(`git switch -c ${ref}`, "git add -A", `git commit -m "rescue: unsaved work of ${slug(taskKey)} (lease taken over; not for merge)"`);
  else commands.push(`git branch ${ref} HEAD`);
  commands.push(`git push origin ${dirty ? "HEAD" : ref}:refs/heads/${ref}`);
  return { ref, commands, needed: !!(unpushed || dirty),
    rules: ["ענף חדש בשם ייחודי בלבד: אין דחיפה לענף של המחזיק החדש, אין --force, אין rebase עליו", "אין cherry-pick או מיזוג מענף ההצלה בלי אישור מפורש של ZURIEL (CLAUDE.md 0.2): מדווחים ענף, SHA, קבצים, מה הוא נותן ומה הסיכון", "הבעלים החדש אינו מייבא אותו בשקט"] };
}
function takenOver(by, { taskKey, session, branch, head, unpushed, dirty, now }) {
  const rescue = rescuePlan({ taskKey, session, head, unpushed, dirty, now });
  return { verdict: "TAKEN_OVER", exit: 3, by, rescue, instructions: [`התחום נתפס על ידי ${by.map(c => `${c.actor}/${c.taskKey}`).join(", ")}: אסור לכתוב`,
    ...(rescue.needed ? [`${unpushed ? `${unpushed} קומיטים מקומיים שלא נדחפו` : ""}${unpushed && dirty ? " ו" : ""}${dirty ? "שינויים לא שמורים" : ""}: לשמור על ענף הצלה חדש ולא לדרוס:`, ...rescue.commands.map(c => `  ${c}`)] : ["אין עבודה מקומית שלא נשמרה"]), ...rescue.rules,
    "הבעלות אינה נשללת ממשימה אחרת: מבקשים מהבעלים החדש את מה שנשאר, או ממתינים לשחרורו"] };
}

// A holder comes back. It does not write until this says STILL_MINE or RENEW.
//   STILL_MINE  lease alive: just continue (a push or any log row renews)
//   RENEW       lease lapsed, nobody took the scope: renew with a heartbeat row, then continue (the same task, the same branch)
//   TAKEN_OVER  someone holds an overlapping live claim that began after my last signal: stop; save unsaved work on a RESCUE ref (rescuePlan), never on the new holder's branch
//   NO_CLAIM    no claim of mine is found: claim again through --declare
export function revalidate({ claims, taskKey, actor, session = null, claimId = null, overlaps, unpushed = 0, dirty = false, branch = null, head = null, now = Date.now() }) {
  const mine = claims.find(c => (claimId && (c.ids || [c.id]).includes(claimId)) || (c.taskKey === taskKey && c.actor === actor && (!session || c.session === session)));
  if (!mine) return { verdict: "NO_CLAIM", exit: 3, instructions: ["אין טענה פעילה על המפתח: להכריז מחדש (--declare)"] };
  const save = [];
  if (unpushed) save.push(`${unpushed} קומיטים מקומיים שלא נדחפו: לדחוף לענף ${mine.branches?.[0] || "הטענה"} שלי (איש לא תפס את התחום) לפני כל דבר אחר`);
  if (dirty) save.push("שינויים לא שמורים בעץ: לשמור לקומיט (או git stash) לפני כל דבר אחר; אין לדרוס");
  const taker = claims.filter(c => c !== mine && c.lease?.state !== "LAPSED" && ms(c.firstAt) > ms(mine.lease?.lastSignalAt ?? mine.at) && c.paths.some(p => mine.paths.some(q => overlaps(p, q))));
  if (taker.length && mine.lease?.state === "LAPSED") return takenOver(taker, { taskKey, session, branch, head, unpushed, dirty, now });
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
export function leaseRow(kind, { taskKey, actor = "CLAUDE", session = null, scope = [], branch = null, head = null, claimId = null, lapsedClaim = null, generation = null, note = "", now = new Date() }) {
  const gen = generation ?? (kind === "takeover" ? (lapsedClaim?.gen ?? 0) + 1 : lapsedClaim?.gen ?? 1);   // the generation rides in the topic, which the export already carries
  const day = new Date(now).toISOString().slice(0, 10), sess = session ? `\nsession: ${session}` : "";
  const sc = scope.join(", ");
  const rows = {
    claim: { status: "BEFORE; CLAIM; IN_PROGRESS", topic: `337 · BEFORE · CLAIM · ${taskKey} · g${gen}`, text: `תפיסת תחום פנוי במסגרת ההרשאה הקיימת של המשימה.${sess}\nענף: ${branch || "?"}${head ? `@${String(head).slice(0, 10)}` : ""}\nתחום: ${sc}` },
    renew: { status: "IN_PROGRESS; HEARTBEAT", topic: `337 · חידוש חכירה · ${taskKey} · g${gen}`, text: `סימן חיים של המחזיק. אינו שינוי בעלות ואינו מצב משימה.${sess}\nענף: ${branch || "?"}${head ? `@${String(head).slice(0, 10)}` : ""}\nתחום: ${sc}` },
    release: { status: "AFTER_SCOPE_RELEASED; PASSIVE_HANDOFF", topic: `337 · AFTER · שחרור תחום · ${taskKey} · g${gen}`, text: `המסירה מסתיימת: התחום משוחרר אוטומטית. הענף והקומיטים נשמרו; הסגירה, המיזוג והפריסה נשארים בהחלטת ZURIEL.${sess}\nענף: ${branch || "?"}${head ? `@${String(head).slice(0, 10)}` : ""}\nתחום: ${sc}` },
    takeover: { status: "BEFORE; CLAIM; IN_PROGRESS; TAKEOVER", topic: `337 · takeover · ${taskKey} · g${gen}${lapsedClaim ? ` ← ${String(lapsedClaim.id).slice(0, 8)}` : ""}`, text: `החכירה של ${lapsedClaim ? `${lapsedClaim.actor}/${lapsedClaim.taskKey} (שורה ${String(lapsedClaim.id).slice(0, 8)})` : "המחזיק הקודם"} פקעה. התפיסה ממשיכה מהענף שלו ואינה סוגרת, מאשרת או מוחקת דבר.${sess}\nענף: ${branch || "?"}${head ? `@${String(head).slice(0, 10)}` : ""}\nתחום: ${sc}` },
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

// ---- release only on a proper FINAL handoff ------------------------------------------------------------------------------------------------------------------------------
// An interim handoff (a status update, a stop for the night, a hand to another agent for one step) keeps the claim alive: it is a heartbeat, not a release. The scope is released
// automatically only when ALL hold: the closing block says it is FINAL; the closing gate verdict is OK; no contract requirement is OPEN; nothing is unpushed or unsaved.
// Anything else prints a renewal row instead. Releasing is not closing: the task, the branch and the PR stay (the release row says so).
export function handoffKind(text) {
  const t = String(text || ""), final = /מסירה\s*סופית|סוג\s*מסירה\s*:\s*(?:סופית|final)|FINAL_HANDOFF/i.test(t), interim = /מסירת\s*ביניים|סוג\s*מסירה\s*:\s*(?:ביניים|interim)|INTERIM_HANDOFF/i.test(t);
  return interim ? "INTERIM" : final ? "FINAL" : "UNSPECIFIED";   // both words: the cautious one wins
}
export function releaseDecision({ text, afterVerdict, openContracts = 0, unpushed = 0, dirty = false } = {}) {
  const kind = handoffKind(text), blockers = [];
  if (kind !== "FINAL") blockers.push(kind === "INTERIM" ? "מסירת ביניים: הטענה נשארת, שורת חידוש בלבד" : "הבלוק אינו מצהיר ״מסירה סופית״: הטענה נשארת");
  if (afterVerdict !== "OK") blockers.push("בלוק הסגירה אינו תקין");
  if (openContracts) blockers.push(`${openContracts} דרישות חוזה פתוחות`);
  if (unpushed) blockers.push(`${unpushed} קומיטים שלא נדחפו`);
  if (dirty) blockers.push("שינויים לא שמורים בעץ");
  return { kind, release: !blockers.length, row: blockers.length ? "renew" : "release", blockers };
}
