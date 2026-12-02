#!/usr/bin/env node
// Closure gate (ZURIEL 1.12.2026, wording approved 1.12.2026): before new work opens and before a task is declared done, the open work
// in the same area is read and decided the same way every time. READ ONLY: it reads GitHub (through `gh`), git and a work-log export
// the agent makes with the read query printed by --worklog-query. It never closes, merges, deletes, pushes or writes the work log.
// It applies inter_agent_coordination_law v18 (§13, §20, §43, §88, ONE SCOPE - ONE ACTIVE WRITER), the G0 PR classes of
// foundation_closure_protocol_law v8 and deploy_on_request v4. It adds no record type, store, approval or authority: /admin only shows it.
//
//   --start   [--worklog f]                                 session start: the board, the freeze and what to run before writing
//   --board   [--worklog f] [--json]                        every open work item with its class, stage and evidence
//   --scope   <paths...> --task K --actor A [--mode WRITE|READ_ONLY] [--claim-id id] [--worklog f]
//             exit 0 open · 3 decide or finish the overlapping work first (or a lost claim) · 4 COORDINATION_UNVERIFIED (this scope only)
//   --pr      <n>                                           CI: overlap with other open PRs must be resolved by commits, not by words
//   --after   <file> [--worklog f]                          the closure block, and a claimed stage that the evidence supports
//   --approval <work_log id> --pr <n> --worklog f           verify one recorded ZURIEL approval against that PR's exact head and files
//   --snapshot <out.js> [--worklog f]                       the board as a module for /admin
//   --worklog-query                                         the read-only SQL whose JSON result is the --worklog file
//   --state <file>                                          use a prepared state instead of GitHub/git (isolated drill, tests)
//   --start --cache                                         also writes .git/closure-gate/board.json for the hooks (local, never committed)
//   --declare --task K --actor A --scope <paths> [--mode WRITE|READ_ONLY] [--claim-id id]
//             passes the scope through the gate and, only if it is open, writes .git/closure-gate/task.json (local) for the hooks
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, normalize } from "node:path";
import { pathToFileURL } from "node:url";

export const REPO = "zuriel337/sod1820";
export const ABSORBED_HINT_PCT = 95;   // an indication that asks for review; never proof of replacement
export const CLAIM_WINDOW_HOURS = 72;  // an active claim without a later row older than this is reported, not silently dropped
export const RECENT_BRANCH_DAYS = 14;
export const FRESH_BASE_MAX_BEHIND = 30; // green checks on a base older than this are not the gates of what would merge today (§12: re-run before release)  // branches without a PR that are read as work items (budget)
export const FREEZE_TASK_KEY = "CLOSURE_GATE_FREEZE_337_20261201";
export const APPROVAL_STATUS = "ZURIEL_APPROVAL_RECORDED";
export const MAX_OWNED_MENTIONS = 6;   // a row naming more PRs or branches than this is a report, not an ownership claim

// Classes decide what a session may do next. Age and silence are attributes, never a class: nothing is inferred to be abandoned.
export const CLASSES = Object.freeze({
  SUPERSEDED_PROVEN: { he: "הוחלפה (מוכח)", g0: "RETIRE-SUPERSEDED", release: "DO_NOT_RELEASE_SUPERSEDED", blocks: false,
    action: "לסגור כמוחלף עם הפניה, באישור ZURIEL", proof: "כל הקומיטים כבר ב־main (אב קדמון או git cherry ללא שארית)" },
  SUPERSEDED_CANDIDATE: { he: "ייתכן שהוחלפה (לבדיקה)", g0: "REBASE-CANDIDATE", release: "BLOCKED_BY(review)", blocks: true,
    action: "בעלים מאמת מה נשאר ומחליט: סגירה, יישור או פיצול", proof: "אינדיקציה בלבד: חפיפת שורות גבוהה או PR שמוזג שמצהיר שהחליף" },
  READY_FOR_APPROVAL: { he: "מוכנה לאישור", g0: "RELEASE-CANDIDATE", release: "READY_FOR_APPROVAL", blocks: true,
    action: "להציג לאישור מיזוג מדויק; עבודה חדשה באותו תחום ממתינה או ממשיכה בענף הזה", proof: "כל בדיקות החובה של ruleset main עברו בראש המדויק, אין כשל, אין התנגשות, אין תלות פתוחה" },
  BLOCKED: { he: "חסומה", g0: "REBASE-CANDIDATE", release: "BLOCKED_BY", blocks: true,
    action: "לתקן, או לרשום סיבה, בעלים ותנאי חזרה", proof: "בדיקה נכשלה, התנגשות מול main או תלות פתוחה" },
  IN_PROGRESS: { he: "בעבודה", g0: "EVIDENCE", release: "BUNDLE_WITH / WAITING", blocks: true,
    action: "להמשיך בענף הקיים; לא לפתוח ענף מקביל", proof: "בדיקות רצות או טענת בעלות פעילה ביומן" },
  PARKED_RECORDED: { he: "מושהית (מתועד)", g0: "EVIDENCE", release: "PARKED", blocks: false,
    action: "חוזרים כשתנאי החזרה מתקיים", proof: "שורת יומן עם סיבה, בעלים ותנאי חזרה" },
  AWAITING_DECISION: { he: "ממתינה להחלטת בעלים", g0: "EVIDENCE", release: "BLOCKED_BY(decision)", blocks: true,
    action: "בעלים או ZURIEL מחליטים: יישור, השהיה מתועדת או סגירה", proof: "אין בדיקות ירוקות מלאות ואין החלטה רשומה; גיל או שקט אינם נטישה" },
});

// Stages are separate facts (CLAUDE.md §12): a commit, branch or preview is never "done".
export const STAGES = Object.freeze(["PLANNED", "IMPLEMENTED", "MERGED", "DEPLOYED", "VERIFIED"]);
const STAGE_HE = { PLANNED: "תכנון", IMPLEMENTED: "מימוש בענף", MERGED: "מוזג", DEPLOYED: "נפרס", VERIFIED: "אומת בייצור" };

// ── Pure helpers ───────────────────────────────────────────────────────────────────────────────────────────────────────────
const norm = p => normalize(String(p).replace(/^\.\//, "")).replace(/\/+$/, "");
export function overlaps(a, b) { const x = norm(a), y = norm(b); return x === y || y.startsWith(x + "/") || x.startsWith(y + "/"); }
export function covers(scope, file) { const s = norm(scope), f = norm(file); return f === s || f.startsWith(s + "/"); }

const PATH_RE = /(?:^|[^A-Za-z0-9_./-])((?:src|scripts|test|tests|docs|supabase|public-reading-deploy|api|qa|\.github|\.claude)\/(?:[\w.@/-]*[\w-])?\/?|(?:CLAUDE|AGENTS|AGENT_HANDOFF|SOD1820_[A-Z_]+)\.md|vercel\.json|package\.json)(?=$|[^A-Za-z0-9_@/-])/g;
export function parsePaths(text) { return [...new Set([...String(text || "").matchAll(PATH_RE)].map(m => norm(m[1])))]; }
const BRANCH_RE = /(?:^|[^A-Za-z0-9_./-])((?:claude|codex|gpt|preview|release|perf|feat|fix)\/[\w.-]*[\w-]|ccr-[a-z0-9]{8}-[a-z0-9]{6}(?:-[\w-]+)?)(?=$|[^A-Za-z0-9_@/-])/g;
export function parseBranches(text) { return [...new Set([...String(text || "").matchAll(BRANCH_RE)].map(m => m[1].replace(/[.]+$/, "")))]; }

// Relationships a PR states about other PRs. Words are claims; prGate checks them against commits.
export function relationsOf(body) {
  const nums = re => [...new Set([...String(body || "").matchAll(re)].map(m => Number(m[1])))];
  return {
    supersedes: nums(/(?:מחליף את|מחליפה את|supersedes|replaces)\s*#(\d+)/gi),
    continues: nums(/(?:המשך של|מעל|on top of|continues|stacked on)\s*#(\d+)/gi),
    dependsOn: nums(/(?:תלוי ב[־-]?|depends on|requires)\s*#(\d+)/gi),
    exceptionRef: (String(body || "").match(/חריגה מאושרת:\s*(?:work_log\s*)?([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i) || [])[1] || null,
    exceptionWords: /חריגה מאושרת|approved exception/i.test(String(body || "")),
  };
}

// The required checks are the live ruleset of main (read from GitHub), not a list kept here.
export function readyGates(checks, required) {
  const byName = new Map(); for (const c of checks || []) if (!byName.has(c.name) || c.completedAt > byName.get(c.name).completedAt) byName.set(c.name, c);
  const missing = required.filter(n => !byName.has(n));
  const failed = [...byName.values()].filter(c => c.conclusion && !["success", "skipped", "neutral"].includes(c.conclusion)).map(c => c.name);
  const pending = [...byName.values()].filter(c => !c.conclusion).map(c => c.name);
  const requiredNotGreen = required.filter(n => byName.has(n) && byName.get(n).conclusion !== "success");
  return { ok: !missing.length && !failed.length && !pending.length && !requiredNotGreen.length, missing, failed, pending, requiredNotGreen };
}

// Owner record for a work item: the latest work-log row that names its branch or PR number (the canonical log; no new field).
export function ownerRecord(item, rows) {
  const keys = [item.branch, item.number ? `#${item.number}` : null].filter(Boolean);
  // A broad report (a census naming many PRs or branches) is not ownership of each of them.
  const broad = t => new Set(t.match(/#\d{3,5}(?!\d)/g) || []).size > MAX_OWNED_MENTIONS || parseBranches(t).length > MAX_OWNED_MENTIONS;
  const hit = (rows || []).filter(r => { const t = `${r.topic || ""} ${r.what_we_did || ""} ${r.open_threads || ""} ${r.assignment_scope || ""}`; return !broad(t) && keys.some(k => k.startsWith("#") ? new RegExp(`${k}(?!\\d)`).test(t) : t.includes(k)); })
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))[0];
  if (!hit) return null;
  const text = `${hit.status || ""}\n${hit.what_we_did || ""}\n${hit.open_threads || ""}`;
  const parked = /PARKED|מושה/i.test(hit.status || "") ? {
    reason: (text.match(/סיבה\s*:\s*([^\n]+)/) || [])[1] || null, owner: (text.match(/בעלים\s*:\s*([^\n]+)/) || [])[1] || hit.from_actor || null,
    returnWhen: (text.match(/תנאי חזרה\s*:\s*([^\n]+)/) || [])[1] || null } : null;
  return { id: hit.id, taskKey: hit.task_key, actor: hit.from_actor, at: hit.created_at, status: String(hit.status || ""), next: String(hit.open_threads || "").trim(), parked };
}

export function stageOf(item) {
  if (item.inProductionVerified) return "VERIFIED";
  if (item.inProduction) return "DEPLOYED";
  if (item.inMain) return "MERGED";
  return (item.files || []).some(f => !/^docs\/|\.md$/.test(f)) ? "IMPLEMENTED" : "PLANNED";
}

export function classifyItem(item, ctx) {
  const reasons = [], owner = ctx.worklogOk ? ownerRecord(item, ctx.rows) : null;
  const base = { owner, stage: stageOf(item), attrs: { behind: item.behind ?? null, idleDays: item.idleDays ?? null, absorbedPct: item.absorbedPct ?? null } };
  if (item.historyUnavailable) return { ...base, cls: "AWAITING_DECISION", reasons: ["ההיסטוריה אינה זמינה בחלון הקריאה: לא ניתן לקבוע החלפה או מוכנות"] };
  if (item.inMain || item.allPatchesInMain) return { ...base, cls: "SUPERSEDED_PROVEN", reasons: [item.inMain ? "הראש כבר בהיסטוריה של main" : "git cherry: כל קומיט שווה לשינוי שכבר ב־main"] };
  if (owner?.parked && owner.parked.reason && owner.parked.owner && owner.parked.returnWhen) return { ...base, cls: "PARKED_RECORDED", reasons: [`הושהתה ביומן ${owner.id}: ${owner.parked.reason}`] };
  const claimedBy = (ctx.mergedSupersedes || {})[item.number];
  if ((item.absorbedPct ?? 0) >= ABSORBED_HINT_PCT) reasons.push(`${item.absorbedPct}% מהשורות כבר ב־main (אינדיקציה)`);
  if (claimedBy) reasons.push(`PR שמוזג (#${claimedBy}) מצהיר שהחליף`);
  if (reasons.length) return { ...base, cls: "SUPERSEDED_CANDIDATE", reasons };
  if (item.kind === "pr") {
    const gates = readyGates(item.checks, ctx.required);
    base.gates = gates;
    const openDeps = (item.dependsOn || []).filter(n => ctx.openNumbers.has(n));
    if (gates.failed.length) reasons.push(`נכשלו: ${gates.failed.slice(0, 4).join(", ")}`);
    if (item.mergeable === "dirty") reasons.push("התנגשות מול main");
    if (openDeps.length) reasons.push(`תלוי ב־${openDeps.map(n => "#" + n).join(", ")} שעדיין פתוח`);
    if (reasons.length) return { ...base, cls: "BLOCKED", reasons };
    if (gates.ok && (item.behind ?? 0) <= FRESH_BASE_MAX_BEHIND) return { ...base, cls: "READY_FOR_APPROVAL", reasons: [`כל ${ctx.required.length} בדיקות החובה עברו בראש ${item.head}`] };
    if (gates.ok) return { ...base, cls: "AWAITING_DECISION", reasons: [`הבדיקות ירוקות על בסיס ישן (מאחורי main ב־${item.behind}): יישור והרצה חוזרת לפני הצגה לאישור`] };
    if (gates.pending.length) return { ...base, cls: "IN_PROGRESS", reasons: [`בדיקות רצות: ${gates.pending.length}`] };
    reasons.push(gates.missing.length ? `בדיקות חובה שלא רצו בראש הזה: ${gates.missing.join(", ")}` : "בדיקות חובה לא ירוקות");
  }
  if (owner && /IN_PROGRESS|BEFORE|CLAIM|WORKING|בעבודה/i.test(owner.status) && Date.now() - Date.parse(owner.at) < CLAIM_WINDOW_HOURS * 36e5)
    return { ...base, cls: "IN_PROGRESS", reasons: [...reasons, `טענת בעלות פעילה: ${owner.actor} · ${owner.taskKey}`] };
  return { ...base, cls: "AWAITING_DECISION", reasons: reasons.length ? reasons : ["אין בדיקות ירוקות מלאות ואין החלטה רשומה"] };
}

// Active claims (ONE SCOPE - ONE ACTIVE WRITER): the latest row per task_key decides; an active claim names paths or a branch.
export function activeClaims(rows, { now = Date.now() } = {}) {
  const latest = new Map();
  for (const r of rows || []) if (r.task_key && r.task_key !== FREEZE_TASK_KEY && (!latest.has(r.task_key) || Date.parse(r.created_at) > Date.parse(latest.get(r.task_key).created_at))) latest.set(r.task_key, r);
  return [...latest.values()].filter(r => /IN_PROGRESS|BEFORE|CLAIM|WORKING|בעבודה/i.test(r.status || "") && !/WITHDRAWN|COMPLETED|CLOSED|AFTER_DONE|DONE\b/i.test(r.status || ""))
    .map(r => { const t = `${r.assignment_scope || ""}\n${r.topic || ""}\n${r.what_we_did || ""}\n${r.open_threads || ""}`;
      return { id: r.id, taskKey: r.task_key, actor: r.from_actor, at: r.created_at, paths: parsePaths(t), branches: parseBranches(t),
        expired: now - Date.parse(r.created_at) > CLAIM_WINDOW_HOURS * 36e5 }; });
}

// Two claims on the same scope: the earlier row wins (created_at, then id). The later claimant withdraws; no lock service is added.
export function claimRace(claims, myClaimId) {
  const mine = claims.find(c => c.id === myClaimId); if (!mine) return { verdict: "NO_CLAIM" };
  const rivals = claims.filter(c => c.id !== mine.id && c.taskKey !== mine.taskKey && c.paths.some(p => mine.paths.some(q => overlaps(p, q))));
  const earlier = rivals.filter(c => Date.parse(c.at) < Date.parse(mine.at) || (c.at === mine.at && c.id < mine.id));
  return { verdict: earlier.length ? "LOST_RACE" : "WON", earlier, later: rivals.filter(c => !earlier.includes(c)) };
}

// A recorded approval is a work-log row in the agreed shape; a PR body only points to it. It must name the exact head and cover the files.
export function parseApproval(row) {
  const t = String(row?.what_we_did || "");
  const field = name => (t.match(new RegExp(`(?:^|\\n)\\s*${name}\\s*:\\s*([^\\n]+)`)) || [])[1]?.trim() || null;
  return { id: row?.id, status: row?.status, at: row?.created_at, quote: field("ציטוט"), kind: field("סוג"), pr: Number((field("PR") || "").replace(/\D/g, "")) || null,
    task: field("משימה"), head: (field("ראש") || "").toLowerCase(), scope: (field("תחום") || "").split(/[,\s]+/).filter(Boolean).map(norm), until: field("תוקף עד") };
}
export function verifyApproval(row, { pr = null, head = null, headTime = null, files = [], scope = [], taskKey = null, now = Date.now() } = {}) {
  const problems = [];
  if (!row) return { valid: false, problems: ["אין שורת אישור ביומן: טקסט בגוף PR או בשיחה אינו ראיה"] };
  const a = parseApproval(row);
  if (a.status !== APPROVAL_STATUS) problems.push(`status אינו ${APPROVAL_STATUS}`);
  if (!a.quote || !/מאשר|אישור|approve/i.test(a.quote)) problems.push("חסר ציטוט מדויק של האישור");
  if (!/^חריגה-(דחוף|בלתי-תלוי)$/.test(a.kind || "")) problems.push("סוג החריגה אינו חריגה-דחוף או חריגה-בלתי-תלוי");
  if (!a.until || !(Date.parse(a.until) > now)) problems.push("האישור פג או שאין לו תוקף");
  if (a.until && a.at && Date.parse(a.until) - Date.parse(a.at) > CLAIM_WINDOW_HOURS * 36e5) problems.push(`תוקף ארוך מ־${CLAIM_WINDOW_HOURS} שעות`);
  if (pr != null) {
    if (a.pr !== pr) problems.push(`האישור ל־#${a.pr || "?"} ולא ל־#${pr}`);
    if (!head || !a.head || a.head.length < 9 || !head.startsWith(a.head)) problems.push("האישור אינו לראש המדויק של ה־PR; ראש חדש = אישור חדש (deploy_on_request v4)");
    if (headTime && a.at && Date.parse(a.at) < Date.parse(headTime)) problems.push("האישור קודם לקומיט שהוא אמור לאשר");
  }
  if (pr == null && (!taskKey || a.task !== taskKey)) problems.push("חריגה לתחום (לפני PR) חייבת לנקוב במשימה המדויקת");
  const need = [...files, ...scope];
  const uncovered = need.filter(f => !a.scope.some(s => covers(s, f)));
  if (!a.scope.length || uncovered.length) problems.push(`התחום המאושר אינו מכסה: ${uncovered.slice(0, 3).join(", ") || "(ריק)"}`);
  return { valid: !problems.length, problems, approval: a };
}

// Meaning: the existing site-action map ties files to routes; files shared by many routes (the frame) say nothing about meaning.
export function surfaceIndex(actionMap, { sharedOver = 4 } = {}) {
  const byFile = new Map();
  for (const r of actionMap?.routes || []) for (const f of r.files || []) byFile.set(f, (byFile.get(f) || new Set()).add(r.path));
  for (const [f, s] of byFile) if (s.size > sharedOver) byFile.delete(f);
  return byFile;
}
function relatedBy(scope, files, { imports, surfaces }) {
  const kinds = [];
  if (files.some(f => scope.some(s => overlaps(s, f)))) kinds.push("קבצים");
  const scopeFiles = files.length ? [...imports.keys()].filter(f => scope.some(s => overlaps(s, f))) : [];
  if (files.some(f => scopeFiles.some(s => imports.get(s)?.has(f) || imports.get(f)?.has(s)))) kinds.push("תלות ייבוא");
  const scopeRoutes = new Set(scope.flatMap(s => [...surfaces.entries()].filter(([f]) => overlaps(s, f)).flatMap(([, r]) => [...r])));
  if (files.some(f => [...(surfaces.get(f) || [])].some(r => scopeRoutes.has(r)))) kinds.push("משמעות (אותו משטח)");
  return kinds;
}

// Session start / before writing. Blocks only writing in this scope, only for overlapping undecided work of another task.
export function scopeGate({ scope, taskKey, actor, mode = "WRITE", items, claims, worklogOk, rows = [], approvals = {}, imports = new Map(), surfaces = new Map(), claimId = null, freeze = null, now = Date.now() }) {
  if (mode === "READ_ONLY") return { verdict: "ALLOWED_READ_ONLY", exit: 0, notes: ["ביקורת וקריאה אינן נחסמות"] };
  if (!worklogOk) return { verdict: "COORDINATION_UNVERIFIED", exit: 4, notes: ["היומן לא נקרא: אין לטעון שהתיאום נבדק. כתיבה בתחום הזה נעצרת; קריאה ותחומים שאין בהם ספק נמשכים"] };
  const mineItem = it => (it.owner && it.owner.taskKey === taskKey) || (it.branch && claims.some(c => c.taskKey === taskKey && c.branches.includes(it.branch)));
  const blocking = [], notes = [], continuing = [];
  for (const it of items) {
    const by = relatedBy(scope, it.files || [], { imports, surfaces });
    if (!by.length) continue;
    if (mineItem(it)) { continuing.push({ ...it, by }); continue; }
    if (!CLASSES[it.cls].blocks) { notes.push(`${it.label}: ${CLASSES[it.cls].he} (${by.join(", ")}) — לא חוסם`); continue; }
    blocking.push({ ...it, by });
  }
  const race = claimId ? claimRace(claims, claimId) : null;
  // Claims that lost the race to mine are theirs to withdraw; they do not block the earlier claim.
  const lostToMe = new Set(race?.verdict === "WON" ? race.later.map(c => c.id) : []);
  const rivalClaims = claims.filter(c => c.taskKey !== taskKey && !c.expired && !lostToMe.has(c.id) && c.paths.some(p => scope.some(s => overlaps(p, s))));
  for (const c of claims.filter(c => c.taskKey !== taskKey && c.expired && c.paths.some(p => scope.some(s => overlaps(p, s))))) notes.push(`טענת בעלות ישנה (${c.taskKey}, ${c.actor}) ללא שורה מאוחרת: מדווח לבעלים, לא נחשב נטוש`);
  // An exception covers this scope only with a valid recorded approval for it (no PR yet: no head to bind).
  const exc = Object.values(approvals).map(row => verifyApproval(row, { scope, taskKey, now })).find(v => v.valid);
  if (freeze?.active && !continuing.length) notes.push("הקפאה פעילה: עבודה חדשה נפתחת רק אם היא חיונית (תקלה דחופה או בלתי תלויה באישור). השער אינו מכריע חיוניות; ZURIEL מכריע");
  if (race?.verdict === "LOST_RACE") return { verdict: "LOST_CLAIM_RACE", exit: 3, blocking, rivalClaims: race.earlier, continuing, notes: [...notes, "טענה מוקדמת יותר על אותו תחום: לרשום WITHDRAWN ולא לכתוב"] };
  if ((blocking.length || rivalClaims.length) && exc) return { verdict: "EXCEPTION_APPROVED", exit: 0, blocking, rivalClaims, continuing, exception: exc.approval, notes: [...notes, `חריגה מאושרת ${exc.approval.id}: ${exc.approval.kind}; לא נוגעים בשחרורים שבתור`] };
  if (blocking.length || rivalClaims.length) return { verdict: "DECIDE_OR_FINISH_FIRST", exit: 3, blocking, rivalClaims, continuing, notes };
  return { verdict: continuing.length ? "CONTINUE_EXISTING" : "OPEN", exit: 0, blocking, rivalClaims, continuing, notes };
}

// CI: a PR that overlaps OLDER open PRs resolves it by commits (the newer PR names the older work): it contains the work it says it replaces or continues; words are not enough.
export function prGate({ number, body, items, contains }) {
  const me = items.find(i => i.number === number);
  if (!me) return { verdict: "UNKNOWN_PR", exit: 1 };
  const rel = relationsOf(body), problems = [], resolved = [];
  for (const it of items.filter(i => i.kind === "pr" && i.number < number && CLASSES[i.cls].blocks && (i.files || []).some(f => (me.files || []).some(g => overlaps(f, g))))) {
    const claimsRelation = rel.supersedes.includes(it.number) || rel.continues.includes(it.number);
    if (claimsRelation && contains(it)) { resolved.push(`#${it.number}: ${rel.supersedes.includes(it.number) ? "מוחלף ומוכל בקומיטים; לסגור אחרי המיזוג" : "המשך מוכל; למזג לפי הסדר"}`); continue; }
    problems.push(claimsRelation ? `#${it.number}: נטען קשר, אבל הקומיטים שלו אינם בתוך ה־PR` : `#${it.number} (${CLASSES[it.cls].he}) חופף בלי הכרעה`);
  }
  for (const n of rel.dependsOn) if (items.some(i => i.number === n && i.kind === "pr")) resolved.push(`תלוי ב־#${n}: ימוזג אחריו`);
  if (rel.exceptionWords && !rel.exceptionRef) problems.push("נכתבה 'חריגה מאושרת' בלי מזהה שורת יומן: טקסט אינו אישור");
  const pendingException = Boolean(rel.exceptionRef && problems.length);
  return { verdict: problems.length ? (pendingException ? "EXCEPTION_NEEDS_LOG_CHECK" : "RESOLVE_OVERLAP") : "OK", exit: problems.length ? 3 : 0, problems, resolved, exceptionRef: rel.exceptionRef };
}

// The closure block (AGENT_HANDOFF.md closing protocol), and the stage it claims checked against evidence.
export const AFTER_FIELDS = Object.freeze([
  ["branch", /(?:^|\n)\s*[-*]?\s*(?:ענף|branch)\s*:/i], ["pr", /(?:^|\n)\s*[-*]?\s*(?:PR|טיוטה)\s*:/i], ["owner", /(?:^|\n)\s*[-*]?\s*(?:בעלות|owner)\s*:/i],
  ["history", /(?:^|\n)\s*[-*]?\s*(?:היסטוריה|history)\s*:/i], ["state", /(?:^|\n)\s*[-*]?\s*(?:מצב|state)\s*:/i], ["closing", /(?:^|\n)\s*[-*]?\s*(?:פעולת סגירה|closing action)\s*:/i],
]);
export function claimedStage(text) {
  const state = (String(text).match(/(?:^|\n)\s*[-*]?\s*(?:מצב|state)\s*:\s*([^\n]+)/i) || [])[1] || "";
  const positive = state.replace(/NOT[ _-]?(MERGED|DEPLOYED|VERIFIED|LIVE|APPLIED)/gi, "");
  if (/\bVERIFIED\b|\bLIVE\b|אומת בייצור/.test(positive)) return "VERIFIED";
  if (/\bDEPLOYED\b|נפרס/.test(positive)) return "DEPLOYED";
  if (/\bMERGED\b|מוזג/.test(positive)) return "MERGED";
  if (/IMPLEMENTED|COMMITTED|BRANCH[-_ ]ONLY|מומש/.test(positive)) return "IMPLEMENTED";
  if (/DOCUMENTED|PLANNED|תכנון/.test(positive)) return "PLANNED";
  return null;
}
export function afterGate(text, evidence = null) {
  const missing = AFTER_FIELDS.filter(([, re]) => !re.test(text)).map(([k]) => k);
  const claimed = claimedStage(text);
  const doneWords = /\b(DONE|COMPLETED|CLOSED)\b|הושלם|הסתיים/.test(text);
  const problems = [];
  if (missing.length) problems.push(`חסר בבלוק הסגירה: ${missing.join(", ")}`);
  if (!claimed) problems.push("המצב אינו אחד מ: PLANNED, IMPLEMENTED, MERGED, DEPLOYED, VERIFIED");
  if (doneWords && claimed !== "VERIFIED") problems.push("'הושלם' לפני אימות בייצור: קומיט, ענף, פריוויו או מיזוג אינם סיום");
  if (evidence && claimed && STAGES.indexOf(claimed) > STAGES.indexOf(evidence.stage)) problems.push(`נטען ${claimed} אבל הראיות מראות ${evidence.stage} (${evidence.why})`);
  return { verdict: problems.length ? "INCOMPLETE" : "OK", exit: problems.length ? 3 : 0, missing, claimed, problems };
}

// One row per task (latest status, actor, next step) with the paths, branches and PR numbers its rows named in 30 days, plus recorded
// approvals and the freeze. Aggregated in SQL so the export stays small (read budget); the rows keep the shape the gate parses.
export const WORKLOG_QUERY = `-- READ ONLY (inter_agent_coordination_law v18). Save the JSON result to a file and pass it as --worklog.
with r as (select * from work_log_current where created_at > now() - interval '30 days' and task_key is not null and task_key <> '${FREEZE_TASK_KEY}'),
t as (select task_key, coalesce(topic,'')||' '||coalesce(what_we_did,'')||' '||coalesce(open_threads::text,'')||' '||coalesce(assignment_scope,'') x from r),
m as (select task_key, string_agg(distinct v[1], ' ') paths from t, regexp_matches(x, '((?:src|scripts|test|tests|docs|supabase|public-reading-deploy|api|qa|\\.github|\\.claude)/[A-Za-z0-9_.@/-]*[A-Za-z0-9_-]|(?:CLAUDE|AGENTS|AGENT_HANDOFF)\\.md|vercel\\.json|package\\.json)', 'g') v group by task_key),
b as (select task_key, string_agg(distinct v[1], ' ') br from t, regexp_matches(x, '((?:claude|codex|gpt|preview|release|perf|feat|fix)/[A-Za-z0-9_.-]+|ccr-[a-z0-9]{8}-[a-z0-9]{6}(?:-[A-Za-z0-9_-]+)?)', 'g') v group by task_key),
p as (select task_key, string_agg(distinct '#'||v[1], ' ') prs from t, regexp_matches(x, '#([0-9]{3,5})', 'g') v group by task_key),
l as (select distinct on (task_key) id, task_key, from_actor, created_at, status, left(topic,160) topic, left(open_threads::text,400) open_threads, left(assignment_scope,300) assignment_scope from r order by task_key, created_at desc)
select l.id, l.task_key, l.from_actor, l.created_at, left(l.status,120) status, l.topic,
  'paths: '||coalesce(m.paths,'')||E'\\nbranches: '||coalesce(b.br,'')||E'\\nprs: '||coalesce(p.prs,'') what_we_did, l.open_threads, l.assignment_scope
from l left join m using (task_key) left join b using (task_key) left join p using (task_key)
union all
select id, task_key, from_actor, created_at, status, left(topic,160), what_we_did, left(open_threads::text,400), assignment_scope from work_log_current
where status = '${APPROVAL_STATUS}' and created_at > now() - interval '30 days'
union all
(select id, task_key, from_actor, created_at, status, left(topic,160), null, null, null from work_log_current where task_key = '${FREEZE_TASK_KEY}' order by created_at desc limit 1);`;

// ── Readers (GitHub, git, files) ────────────────────────────────────────────────────────────────────────────────────────────
const run = (cmd, args, cwd) => execFileSync(cmd, args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 128 << 20 }).trim();
function gh(path) {
  try { return JSON.parse(run("gh", ["api", path])); }
  catch (error) { throw new Error(`GitHub read failed for ${path}: ${String(error.stderr || error.message).slice(0, 200)}`); }
}
export function gitFacts(cwd, main, head) {
  const git = (...a) => run("git", a, cwd);
  const inMain = (() => { try { git("merge-base", "--is-ancestor", head, main); return true; } catch { return false; } })();
  const base = git("merge-base", main, head);
  const files = git("diff", "--name-only", base, head).split("\n").filter(Boolean);
  const allPatchesInMain = inMain || !git("cherry", main, head).split("\n").some(l => l.startsWith("+"));
  const added = new Map(); let file = null;
  for (const line of git("diff", "--unified=0", base, head).split("\n")) {
    if (line.startsWith("+++ ")) { file = line.startsWith("+++ b/") ? line.slice(6) : null; continue; }
    if (file && line.startsWith("+") && !line.startsWith("+++")) { const t = line.slice(1).trim(); if (t.length >= 12) (added.get(file) || added.set(file, []).get(file)).push(t); }
  }
  let total = 0, hit = 0;
  for (const [f, lines] of added) { let have; try { have = new Set(git("show", `${main}:${f}`).split("\n").map(l => l.trim())); } catch { have = new Set(); } for (const l of lines) { total++; if (have.has(l)) hit++; } }
  return { inMain, files, allPatchesInMain, absorbedPct: total ? Math.round(100 * hit / total) : 0, behind: Number(git("rev-list", "--count", `${head}..${main}`)),
    headTime: git("log", "-1", "--format=%cI", head) };
}
export function contains(cwd, outer, inner) {
  try { run("git", ["merge-base", "--is-ancestor", inner, outer], cwd); return true; } catch { /* not an ancestor */ }
  try { return !run("git", ["cherry", outer, inner], cwd).split("\n").some(l => l.startsWith("+")); } catch { return false; }
}
export function importsOf(cwd, files) {
  const map = new Map();
  for (const f of files) {
    if (!/\.(m?jsx?|cjs|tsx?)$/.test(f) || !existsSync(join(cwd, f))) continue;
    const src = readFileSync(join(cwd, f), "utf8"), out = new Set();
    for (const m of src.matchAll(/(?:import|export)[^'"]*?from\s*["'](\.{1,2}\/[^"']+)["']|import\(\s*["'](\.{1,2}\/[^"']+)["']\s*\)/g)) out.add(norm(join(dirname(f), m[1] || m[2])));
    map.set(f, out);
  }
  return map;
}

export function readLiveState({ cwd = process.cwd(), worklogFile = null, now = Date.now() } = {}) {
  const git = (...a) => run("git", a, cwd);
  git("fetch", "-q", "origin", "main");
  const main = git("rev-parse", "origin/main");
  const required = gh(`repos/${REPO}/rules/branches/main`).filter(r => r.type === "required_status_checks").flatMap(r => r.parameters.required_status_checks.map(c => c.context));
  const prs = []; for (let p = 1; p < 10; p++) { const l = gh(`repos/${REPO}/pulls?state=open&per_page=100&page=${p}`); prs.push(...l); if (l.length < 100) break; }
  const merged = gh(`repos/${REPO}/pulls?state=closed&sort=updated&direction=desc&per_page=100`).filter(p => p.merged_at);
  const mergedSupersedes = {}; for (const m of merged) for (const n of relationsOf(m.body).supersedes) mergedSupersedes[n] ||= m.number;
  const deploys = gh(`repos/${REPO}/deployments?environment=Production&per_page=10`);
  let production = null;
  for (const d of deploys) { const st = gh(`repos/${REPO}/deployments/${d.id}/statuses?per_page=1`)[0]; if (st?.state === "success") { production = { sha: d.sha, at: d.created_at }; break; } }
  if (production) { const s = gh(`repos/${REPO}/commits/${production.sha}/statuses?per_page=50`); production.verified = s.some(x => x.context === "sod1820/post-deploy-canary" && x.state === "success"); }
  const isIn = sha => { try { git("merge-base", "--is-ancestor", sha, production.sha); return true; } catch { return false; } };
  const items = prs.map(p => {
    try { git("cat-file", "-e", p.head.sha); } catch { git("fetch", "-q", "origin", `pull/${p.number}/head`); }
    const facts = gitFacts(cwd, main, p.head.sha);
    const runs = gh(`repos/${REPO}/commits/${p.head.sha}/check-runs?per_page=100`).check_runs || [];
    const detail = gh(`repos/${REPO}/pulls/${p.number}`);
    const rel = relationsOf(p.body);
    const stackedOn = p.base.ref !== "main" ? prs.find(o => o.head.ref === p.base.ref)?.number : null;
    return { kind: "pr", number: p.number, label: `#${p.number}`, title: p.title, draft: p.draft, branch: p.head.ref, head: p.head.sha.slice(0, 12), headFull: p.head.sha, headTime: facts.headTime,
      updatedAt: p.updated_at, idleDays: Math.floor((now - Date.parse(p.updated_at)) / 864e5), mergeable: detail.mergeable_state, body: p.body || "",
      dependsOn: [...new Set([...rel.dependsOn, ...rel.continues, ...(stackedOn ? [stackedOn] : [])])],
      checks: runs.map(r => ({ name: r.name, conclusion: r.conclusion, completedAt: r.completed_at || "" })), ...facts,
      inProduction: production ? isIn(p.head.sha) : false };
  });
  const prHeads = new Set(prs.map(p => p.head.ref));
  const since = Math.floor(now / 1000) - RECENT_BRANCH_DAYS * 86400;
  for (const line of git("for-each-ref", "refs/remotes/origin", "--format=%(refname:lstrip=3)\t%(objectname)\t%(committerdate:unix)").split("\n")) {
    const [name, sha, t] = line.split("\t");
    if (!name || name === "HEAD" || name === "main" || prHeads.has(name) || Number(t) < since) continue;
    const facts = gitFacts(cwd, main, sha);
    if (facts.inMain) continue;
    items.push({ kind: "branch", label: name, branch: name, head: sha.slice(0, 12), headFull: sha, idleDays: Math.floor((now / 1000 - Number(t)) / 86400), ...facts, checks: [] });
  }
  let rows = null;
  if (worklogFile) { try { const raw = JSON.parse(readFileSync(worklogFile, "utf8")); rows = Array.isArray(raw) ? raw : (raw.result || raw.rows || null); } catch { rows = null; } }
  let actionMap = null; try { actionMap = JSON.parse(readFileSync(join(cwd, "docs/site-action-map-2029.json"), "utf8")); } catch { /* meaning overlap then uses files and imports only */ }
  return { readAt: new Date(now).toISOString(), main: main.slice(0, 9), required, production, mergedSupersedes, items, rows, actionMap, cwd };
}

// CI path (--pr): only this PR and the OLDER open PRs, their files from the API (retried), git work only for the ones that overlap.
// Keeps the required job light (read budget); the full board stays a session/agent tool.
function ghRetry(path, tries = 3) { for (let i = 1; ; i++) { try { return gh(path); } catch (e) { if (i >= tries) throw e; run("sleep", [String(2 * i)]); } } }
export function readPrLight(number, { cwd = process.cwd(), now = Date.now() } = {}) {
  const git = (...a) => run("git", a, cwd);
  // A shallow CI checkout deepens to a bounded window only (budget); work older than that is reported as "history not available".
  const shallow = git("rev-parse", "--is-shallow-repository") === "true";
  const fetchArgs = shallow ? ["fetch", "-q", "--no-tags", "--shallow-since=45.days.ago", "origin"] : ["fetch", "-q", "--no-tags", "origin"];
  git(...fetchArgs, "main");
  const main = git("rev-parse", "origin/main");
  const required = ghRetry(`repos/${REPO}/rules/branches/main`).filter(r => r.type === "required_status_checks").flatMap(r => r.parameters.required_status_checks.map(c => c.context));
  const open = []; for (let p = 1; p < 10; p++) { const l = ghRetry(`repos/${REPO}/pulls?state=open&per_page=100&page=${p}`); open.push(...l); if (l.length < 100) break; }
  const filesOf = n => { const out = []; for (let p = 1; p < 31; p++) { const l = ghRetry(`repos/${REPO}/pulls/${n}/files?per_page=100&page=${p}`); out.push(...l.map(f => f.filename)); if (l.length < 100) break; } return out; };
  const me = open.find(p => p.number === number); if (!me) return { main: main.slice(0, 9), required, items: [], cwd, rows: null };
  const mine = filesOf(number);
  const items = [];
  for (const p of open.filter(p => p.number <= number)) {
    const files = p.number === number ? mine : filesOf(p.number);
    if (p.number !== number && !files.some(f => mine.some(g => overlaps(f, g)))) continue;
    let facts;
    try { try { git("cat-file", "-e", p.head.sha); } catch { git(...fetchArgs, `pull/${p.number}/head`); } facts = gitFacts(cwd, main, p.head.sha); }
    catch { facts = { inMain: false, allPatchesInMain: false, absorbedPct: null, behind: null, historyUnavailable: true }; }
    const runs = ghRetry(`repos/${REPO}/commits/${p.head.sha}/check-runs?per_page=100`).check_runs || [];
    items.push({ kind: "pr", number: p.number, label: `#${p.number}`, title: p.title, branch: p.head.ref, head: p.head.sha.slice(0, 12), headFull: p.head.sha, body: p.body || "",
      idleDays: Math.floor((now - Date.parse(p.updated_at)) / 864e5), mergeable: "unknown", dependsOn: relationsOf(p.body).dependsOn, ...facts, files,
      checks: runs.map(r => ({ name: r.name, conclusion: r.conclusion, completedAt: r.completed_at || "" })) });
  }
  return { readAt: new Date(now).toISOString(), main: main.slice(0, 9), required, production: null, mergedSupersedes: {}, items, rows: null, cwd };
}

export function evaluate(state, { now = Date.now() } = {}) {
  const worklogOk = Array.isArray(state.rows);
  const ctx = { worklogOk, rows: state.rows || [], required: state.required || [], mergedSupersedes: state.mergedSupersedes || {}, openNumbers: new Set(state.items.filter(i => i.kind === "pr").map(i => i.number)) };
  const items = state.items.map(it => ({ ...it, ...classifyItem(it, ctx) }));
  const claims = worklogOk ? activeClaims(state.rows, { now }) : [];
  const approvals = worklogOk ? Object.fromEntries(state.rows.filter(r => r.status === APPROVAL_STATUS).map(r => [r.id, r])) : {};
  const freezeRow = worklogOk ? state.rows.filter(r => r.task_key === FREEZE_TASK_KEY).sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))[0] : null;
  const freeze = freezeRow ? { active: !/LIFTED/i.test(freezeRow.status || ""), since: freezeRow.created_at, id: freezeRow.id } : { active: null };
  return { ...state, worklogOk, items, claims, approvals, freeze };
}

// ── CLI ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
function arg(argv, name, fallback = null) { const i = argv.indexOf(name); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : fallback; }
function listAfter(argv, name) { const i = argv.indexOf(name); if (i < 0) return []; const out = []; for (let j = i + 1; j < argv.length && !argv[j].startsWith("--"); j++) out.push(argv[j]); return out; }
function loadState(argv) {
  if (argv[0] === "--pr" && !arg(argv, "--state")) return readPrLight(Number(argv[1]));
  const file = arg(argv, "--state");
  if (file) { const s = JSON.parse(readFileSync(file, "utf8")); const wl = arg(argv, "--worklog"); if (wl) { try { s.rows = JSON.parse(readFileSync(wl, "utf8")); } catch { s.rows = null; } } else if (!("rows" in s)) s.rows = null; return s; }
  return readLiveState({ worklogFile: arg(argv, "--worklog") });
}
function printBoard(e) {
  console.log(`שער סגירה · main ${e.main} · ייצור ${e.production?.sha?.slice(0, 9) || "לא נקרא"}${e.production ? (e.production.verified ? " (קנרית עברה)" : " (קנרית לא אומתה)") : ""} · ${e.items.length} פריטי עבודה · יומן: ${e.worklogOk ? "נקרא" : "לא נקרא (COORDINATION_UNVERIFIED)"}`);
  if (e.freeze.active) console.log(`הקפאה פעילה מ־${e.freeze.since}: אין פתיחת עבודה חדשה שאינה חיונית.`);
  for (const k of Object.keys(CLASSES)) {
    const list = e.items.filter(i => i.cls === k); if (!list.length) continue;
    console.log(`\n${CLASSES[k].he} (${list.length}) → ${CLASSES[k].action}`);
    for (const i of list.slice(0, 25)) console.log(`  ${i.label} · ${STAGE_HE[i.stage]} · ${i.branch} · ${i.reasons[0] || ""}${i.owner ? ` · בעלים: ${i.owner.actor}/${i.owner.taskKey}` : ""}`);
  }
}
function main(argv) {
  const mode = argv[0];
  if (mode === "--worklog-query") { console.log(WORKLOG_QUERY); return 0; }
  if (mode === "--after" && !arg(argv, "--worklog") && !arg(argv, "--state")) { const v = afterGate(readFileSync(argv[1], "utf8")); v.problems.forEach(p => console.log(p)); console.log(v.verdict === "OK" ? "בלוק הסגירה תקין." : "בלוק הסגירה חסר."); return v.exit; }
  const e = evaluate(loadState(argv));
  if (mode === "--start") {
    printBoard(e);
    if (argv.includes("--cache")) {
      const dir = join(run("git", ["rev-parse", "--show-toplevel"]), ".git", "closure-gate"); mkdirSync(dir, { recursive: true });
      const items = e.items.map(i => ({ kind: i.kind, label: i.label, number: i.number ?? null, branch: i.branch, head: i.head, cls: i.cls, files: i.files || [], owner: i.owner ? { taskKey: i.owner.taskKey, actor: i.owner.actor } : null }));
      writeFileSync(join(dir, "board.json"), JSON.stringify({ readAt: e.readAt, main: e.main, worklogOk: e.worklogOk, items, claims: e.claims, approvals: e.approvals, freeze: e.freeze }));
      console.log(`נכתבה תמונת מצב לשערים המקומיים (${items.length} פריטים, יומן ${e.worklogOk ? "נקרא" : "לא נקרא"}).`);
    }
    console.log(`\nלפני כתיבה: node scripts/closure-gate-2029.mjs --scope <קבצים> --task <task_key> --actor <CLAUDE|GPT> --worklog <קובץ>`);
    if (!e.worklogOk) console.log("היומן לא נקרא: הרץ את --worklog-query בקריאה (Supabase execute_sql), שמור JSON והעבר ב־--worklog. עד אז: COORDINATION_UNVERIFIED לכתיבה.");
    return 0;
  }
  if (mode === "--board") { if (argv.includes("--json")) console.log(JSON.stringify(e.items.map(({ body, checks, ...i }) => i), null, 1)); else printBoard(e); return 0; }
  if (mode === "--snapshot") {
    // Slim on purpose (read and bundle budget): only what /admin shows.
    const prs = e.items.map(i => ({ kind: i.kind, label: i.label, number: i.number ?? null, title: String(i.title || "").slice(0, 90), branch: i.branch, head: String(i.head || "").slice(0, 9),
      cls: i.cls, stage: i.stage, reasons: (i.reasons || []).slice(0, 1).map(r => String(r).slice(0, 140)), attrs: { behind: i.attrs?.behind ?? null, idleDays: i.attrs?.idleDays ?? null },
      owner: i.owner ? { actor: i.owner.actor, taskKey: i.owner.taskKey } : null }));
    const classes = Object.fromEntries(Object.entries(CLASSES).map(([k, c]) => [k, { he: c.he, release: c.release, action: c.action, proof: c.proof }]));
    const out = { readAt: e.readAt, repo: REPO, main: e.main, production: e.production ? { sha: String(e.production.sha).slice(0, 9), verified: e.production.verified } : null,
      worklogRead: e.worklogOk, classes, stages: STAGE_HE, prs };
    writeFileSync(argv[1], `// Generated by scripts/closure-gate-2029.mjs --snapshot. A picture of open work for /admin; the authority stays in the work log, GitHub and ZURIEL.\nexport const CLOSURE_BOARD = Object.freeze(${JSON.stringify(out)});\n`);
    console.log(`נכתב ${argv[1]} (${prs.length} פריטים)`); return 0;
  }
  if (mode === "--declare") {
    const scope = listAfter(argv, "--scope").map(norm), task = arg(argv, "--task"), actor = arg(argv, "--actor"), m = arg(argv, "--mode", "WRITE");
    if (!task || !actor || (!scope.length && m !== "READ_ONLY")) { console.log("--declare דורש --task, --actor ו־--scope (או --mode READ_ONLY)"); return 1; }
    const cwd = e.cwd || process.cwd();
    const v = scopeGate({ scope, taskKey: task, actor, mode: m, items: e.items, claims: e.claims, worklogOk: e.worklogOk, approvals: e.approvals,
      imports: importsOf(cwd, [...new Set([...scope, ...e.items.flatMap(i => i.files || [])])]), surfaces: surfaceIndex(e.actionMap), claimId: arg(argv, "--claim-id"), freeze: e.freeze });
    console.log(`שער סגירה: ${v.verdict}`);
    if (v.exit !== 0) { (v.blocking || []).forEach(b => console.log(`  חוסם: ${b.label} · ${CLASSES[b.cls].he}`)); return v.exit; }
    const dir = join(run("git", ["rev-parse", "--show-toplevel"], cwd), ".git", "closure-gate"); mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "task.json"), JSON.stringify({ task, actor, mode: m, scope, claimId: arg(argv, "--claim-id"), declaredAt: new Date().toISOString(), verdict: v.verdict }));
    console.log(`הוכרזה משימה ${task} (${m}) על ${scope.join(", ") || "קריאה בלבד"}.`); return 0;
  }
  if (mode === "--scope") {
    const scope = listAfter(argv, "--scope").map(norm);
    const cwd = e.cwd || process.cwd();
    const imports = e.importsSnapshot ? new Map(Object.entries(e.importsSnapshot).map(([k, v]) => [k, new Set(v)])) : importsOf(cwd, [...new Set([...scope, ...e.items.flatMap(i => i.files || [])])]);
    const v = scopeGate({ scope, taskKey: arg(argv, "--task"), actor: arg(argv, "--actor"), mode: arg(argv, "--mode", "WRITE"), items: e.items, claims: e.claims, worklogOk: e.worklogOk,
      rows: e.rows || [], approvals: e.approvals, imports, surfaces: surfaceIndex(e.actionMap), claimId: arg(argv, "--claim-id"), freeze: e.freeze });
    for (const b of v.blocking || []) console.log(`  חוסם: ${b.label} · ${CLASSES[b.cls].he} · לפי ${b.by.join(", ")} · ${CLASSES[b.cls].action}`);
    for (const c of v.rivalClaims || []) console.log(`  טענת בעלות של ${c.actor} (${c.taskKey}) על אותו תחום מ־${c.at}`);
    for (const c of v.continuing || []) console.log(`  המשך עבודה קיימת: ${c.label}`);
    (v.notes || []).forEach(n => console.log(`  ${n}`));
    console.log(`שער סגירה: ${v.verdict}`); return v.exit;
  }
  if (mode === "--pr") {
    const number = Number(argv[1]); const me = e.items.find(i => i.number === number);
    const v = prGate({ number, body: me?.body || "", items: e.items, contains: it => contains(e.cwd || process.cwd(), me.headFull, it.headFull) });
    v.resolved?.forEach(r => console.log(`  ${r}`)); v.problems?.forEach(p => console.log(`  ${p}`));
    if (v.exceptionRef) console.log(`  חריגה מפנה לשורת יומן ${v.exceptionRef}: נבדקת מול היומן לפני המיזוג (ב־CI אין גישה ליומן).`);
    console.log(`שער סגירה ל־PR: ${v.verdict}`); return v.exit;
  }
  if (mode === "--after") {
    const text = readFileSync(argv[1], "utf8"); const sha = (text.match(/@([0-9a-f]{7,40})/) || [])[1];
    const it = sha ? e.items.find(i => i.headFull?.startsWith(sha)) : null;
    const v = afterGate(text, it ? { stage: it.stage, why: `${it.label} @ ${it.head}` } : null);
    v.problems.forEach(p => console.log(p)); console.log(v.verdict === "OK" ? "בלוק הסגירה תקין." : "בלוק הסגירה חסר."); return v.exit;
  }
  if (mode === "--approval") {
    const number = Number(arg(argv, "--pr")); const me = e.items.find(i => i.number === number);
    const v = verifyApproval(e.approvals[argv[1]], { pr: number, head: me?.headFull, headTime: me?.headTime, files: me?.files || [] });
    v.problems.forEach(p => console.log(`  ${p}`)); console.log(v.valid ? "אישור החריגה תקף." : "אישור החריגה אינו תקף."); return v.valid ? 0 : 3;
  }
  console.log("שימוש: --start | --board | --scope | --pr | --after | --approval | --snapshot | --worklog-query  (ראו ראש הקובץ)");
  return 1;
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) process.exitCode = main(process.argv.slice(2));
