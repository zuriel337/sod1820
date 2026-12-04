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
//   --merge-check <n> [--head <sha>] --worklog f            the approval gate: ownership, overlap (also work without a PR), exceptions, head, ruleset
//   --snapshot <out.js> [--worklog f]                       the board as a module for /admin
//   --worklog-query                                         the read-only SQL whose JSON result is the --worklog file
//   --state <file>                                          use a prepared state instead of GitHub/git (isolated drill, tests)
//   --start --cache                                         also writes .git/closure-gate/board.json for the hooks (local, never committed); a picture that is
//                                                           still valid (<=30 min, same main, no branch moved) is shown instead of re-read; --refresh forces a read
//   --declare --task K --actor A --scope <paths> [--mode WRITE|READ_ONLY] [--claim-id id]
//             passes the scope through the gate and, only if it is open, writes .git/closure-gate/task.json (local) for the hooks
import { createHash } from "node:crypto";
import { execFileSync, spawnSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, normalize, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { briefing, buildLocalRuns, capabilityGate, citedTests, domainsOfFiles, evidenceKind, jobsMentioning } from "./lib/capabilityGate2029.mjs";
import { analyze, collectHistory, preflightFor, preflightGate, receiptOf, reportLines, testsPinning } from "./lib/ciFailureFamilies2029.mjs";
import { compatGate, proveImportOnly, weakOverlapDecision } from "./lib/overlapProof2029.mjs";
import { resolveUnknownFiles, textNamesScope } from "./lib/fileResolution2029.mjs";
import { LEASE_EXPERIMENT_QUERY } from "./lib/leaseExperiment2029.mjs";
import { arbitrate, continuation, continuationBrief, freshOwnership, generationOf, leasePolicy, leaseCall, overlapStrength, releaseDecision, rescuePlan, revalidate, takeoverOf, takeoverPlan, weakOverlapObligations, withLeases } from "./lib/ownershipLease2029.mjs";

// Ownership lease (scripts/lib/ownershipLease2029.mjs). OFF unless CLOSURE_GATE_LEASE=1 or `git config closure-gate.lease true`; ZURIEL adopts it, not the session.
// SHADOW (CLOSURE_GATE_LEASE=shadow, or `git config closure-gate.lease shadow`): the gate decides exactly as today; the lease is computed beside it, the difference is printed, and one JSON line
// per decision is kept in the local gate directory. That is the report-mode experiment (docs/reviews/enforcement-acceptance-337-20261204): measure first, then fix the times in the law.
export function leaseMode(cwd = process.cwd(), env = process.env) {
  const v = env.CLOSURE_GATE_LEASE ?? (() => { try { return run("git", ["config", "--get", "closure-gate.lease"], cwd); } catch { return ""; } })();
  return v === "shadow" ? "shadow" : (v === "1" || v === "true") ? "on" : "off";
}
export function leaseEnabled(cwd = process.cwd(), env = process.env) { return leaseMode(cwd, env) === "on"; }
// The remote tip's commit time of every branch: a push is the sign of life other sessions can see.
export function branchActivity(cwd = process.cwd()) {
  const branches = {};
  try { for (const l of run("git", ["for-each-ref", "--format=%(refname:lstrip=3)\t%(committerdate:iso-strict)", "refs/remotes/origin"], cwd).split("\n")) { const [b, t] = l.split("\t"); if (b && t && b !== "HEAD") branches[b] = t; } } catch { /* no repository: no activity signal, the log row decides */ }
  return { branches };
}
// Silence is PROVEN only against the remote, not against a stale local ref: one `git ls-remote --heads` (a single round trip) says which branches exist and at what sha; a named branch whose tip
// differs from the local ref is fetched, so its commit time is the real one. A branch that cannot be checked is NOT verified (the claim is then UNKNOWN, never lapsed).
export function verifyBranches(cwd, names, activity, { remote = null } = {}) {
  const verified = [], absent = []; let heads = remote;
  if (!heads) { try { heads = new Map(run("git", ["ls-remote", "--heads", "origin"], cwd).split("\n").filter(Boolean).map(l => { const [sha, ref] = l.split("\t"); return [ref.replace(/^refs\/heads\//, ""), sha]; })); } catch { heads = null; } }
  if (!heads) return { ...activity, verified, absent, remoteOk: false };
  const branches = { ...activity.branches };
  for (const b of new Set(names)) {
    const sha = heads.get(b);
    if (!sha) { absent.push(b); delete branches[b]; continue; }
    let local = null; try { local = run("git", ["rev-parse", "--verify", `refs/remotes/origin/${b}`], cwd); } catch { /* not fetched */ }
    if (local !== sha) { try { run("git", ["fetch", "-q", "origin", `+refs/heads/${b}:refs/remotes/origin/${b}`], cwd); local = run("git", ["rev-parse", "--verify", `refs/remotes/origin/${b}`], cwd); branches[b] = run("git", ["log", "-1", "--format=%cI", `refs/remotes/origin/${b}`], cwd); } catch { continue; } }
    if (local === sha) verified.push(b);
  }
  return { ...activity, branches, verified, absent, remoteOk: true };
}
// `claims` and `worklogAt` (from the loaded state) make the activity PROVABLE: the log's age and the named branches' tips are checked once, here.
export function leaseOptions(cwd = process.cwd(), env = process.env, { force = false, claims = null, worklogAt = null, now = Date.now() } = {}) {
  if (!force && !leaseEnabled(cwd, env)) return null;
  const policy = leasePolicy({ ttlHours: env.CLOSURE_GATE_LEASE_TTL_HOURS ? Number(env.CLOSURE_GATE_LEASE_TTL_HOURS) : undefined, graceMinutes: env.CLOSURE_GATE_LEASE_GRACE_MINUTES ? Number(env.CLOSURE_GATE_LEASE_GRACE_MINUTES) : undefined });
  let activity = branchActivity(cwd);
  if (claims) {
    // Only claims that look silent need the remote: a claim with a recent row is alive whatever the branch says.
    const silent = claims.filter(c => now - Date.parse(c.at) > policy.ttlHours * 36e5);
    activity = verifyBranches(cwd, silent.flatMap(c => c.branches || []), activity);
    const t = Date.parse(worklogAt); activity.logAgeMin = Number.isFinite(t) ? (now - t) / 6e4 : Infinity;
  }
  return { activity, policy };
}
// Preflight RECEIPTS (ZURIEL 4.12.2026): `--ci-learn --preflight <files> --run` makes the gate itself run each cheap check and leave a receipt in this worktree's gate directory
// (.git/closure-gate/preflight/<id>.json: head, clean tree, exact command, exit, output hash). The closing block is then judged against the receipts, not only against the agent's sentence.
const splitCommand = cmd => [...String(cmd).matchAll(/"([^"]*)"|(\S+)/g)].map(m => m[1] ?? m[2]);
export function preflightReceiptDir(cwd = process.cwd()) { return join(gateDirs(cwd).task, "preflight"); }
export function readPreflightReceipts(cwd = process.cwd()) {
  const out = {}; try { const d = preflightReceiptDir(cwd); for (const f of readdirSync(d)) if (f.endsWith(".json")) { const r = JSON.parse(readFileSync(join(d, f), "utf8")); if (r?.id) out[r.id] = r; } } catch { /* none */ }
  return out;
}
export function runPreflightChecks(cwd, checks, { timeoutMs = 20 * 60000, exec = spawnSync } = {}) {
  const head = run("git", ["rev-parse", "HEAD"], cwd), tree = run("git", ["rev-parse", "HEAD^{tree}"], cwd), clean = run("git", ["status", "--porcelain"], cwd) === "";
  const dir = preflightReceiptDir(cwd); mkdirSync(dir, { recursive: true });
  return checks.map(c => {
    const [bin, ...args] = splitCommand(c.run), startedAt = new Date().toISOString();
    const r = exec(bin, args, { cwd, encoding: "utf8", timeout: timeoutMs, maxBuffer: 64 * 1024 * 1024 });
    const receipt = receiptOf({ check: c, head, tree, clean, exit: r.status === null ? 124 : r.status, startedAt, finishedAt: new Date().toISOString(), output: `${r.stdout || ""}${r.stderr || ""}` });
    writeFileSync(join(dir, `${c.id}.json`), JSON.stringify(receipt, null, 1));
    return receipt;
  });
}
// Preflight evidence is a note until ZURIEL switches it on (CLOSURE_GATE_PREFLIGHT=1 or `git config closure-gate.preflight true`): a missing line is then a problem in the closing block.
export function preflightEnforced(cwd = process.cwd(), env = process.env) {
  if (env.CLOSURE_GATE_PREFLIGHT === "1") return true;
  try { return run("git", ["config", "--get", "closure-gate.preflight"], cwd) === "true"; } catch { return false; }
}
export const REPO = "zuriel337/sod1820";
export const ABSORBED_HINT_PCT = 95;   // an indication that asks for review; never proof of replacement
export const CLAIM_WINDOW_HOURS = 72;  // an active claim without a later row older than this is reported, not silently dropped
export const RECENT_BRANCH_DAYS = 14;
export const READY_MERGE_STATES = Object.freeze(["clean", "has_hooks", "draft"]);  // GitHub mergeable_state; unknown/behind/blocked are not ready
export const FRESH_BASE_MAX_BEHIND = 30; // green checks on a base older than this are not the gates of what would merge today (§12: re-run before release)  // branches without a PR that are read as work items (budget)
export const FREEZE_TASK_KEY = "CLOSURE_GATE_FREEZE_337_20261201";
// A claim-like status: the word stands on its own (IN_PROGRESS, BEFORE, CLAIM, WORKING); DEPLOY_IN_PROGRESS is not a claim.
export const CLAIM_RE = /(^|[^A-Za-z_])(IN_PROGRESS|BEFORE|CLAIM|WORKING)|בעבודה/i;
export const APPROVAL_STATUS = "ZURIEL_APPROVAL_RECORDED";
// A preservation ref (archive/…, created by the cleanup procedure) keeps history for restore. It carries the whole tree or a source package and is not work in progress:
// read as a work item it "overlaps" every PR. It is never a claim, an owner or a candidate for closure by this gate.
export const isPreservationRef = name => /^archive\//.test(String(name || ""));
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
    // A declaration ("חריגה מאושרת: ..." at the start of a line), not a mention: a PR that explains the feature must not be read as claiming one.
    exceptionWords: /(^|\n)\s*[-*>]?\s*(חריגה מאושרת|approved exception)\s*:/i.test(String(body || "")),
  };
}

// The required checks are the live ruleset of main (read from GitHub), not a list kept here.
export function readyGates(checks, requiredList) {
  const required = Array.isArray(requiredList) ? requiredList : [];
  const byName = new Map(); for (const c of checks || []) if (!byName.has(c.name) || c.completedAt > byName.get(c.name).completedAt) byName.set(c.name, c);
  const missing = required.filter(n => !byName.has(n));
  const failed = [...byName.values()].filter(c => c.conclusion && !["success", "skipped", "neutral"].includes(c.conclusion)).map(c => c.name);
  const pending = [...byName.values()].filter(c => !c.conclusion).map(c => c.name);
  const requiredNotGreen = required.filter(n => byName.has(n) && byName.get(n).conclusion !== "success");
  // An empty or unread list of required checks proves nothing: "no required check failed" is not "all required checks passed".
  const requiredUnknown = !Array.isArray(requiredList) || required.length === 0;
  return { ok: !requiredUnknown && !missing.length && !failed.length && !pending.length && !requiredNotGreen.length, requiredUnknown, missing, failed, pending, requiredNotGreen };
}

// A branch name matches as a whole name: "ccr-x" is not named by a row that names "ccr-x-b1-export" (a longer sibling), or the shorter branch inherits the sibling's claims.
export const branchNamed = (text, name) => { let i = String(text).indexOf(name); while (i >= 0) { const after = text[i + name.length] || "", next = text[i + name.length + 1] || ""; if (!/[A-Za-z0-9_-]/.test(after) && !(after === "." && /[A-Za-z0-9]/.test(next))) return true; i = text.indexOf(name, i + 1); } return false; };

// Owner record for a work item: the latest work-log row that names its branch or PR number (the canonical log; no new field).
export function ownerRecord(item, rows) {
  const keys = [item.branch, item.number ? `#${item.number}` : null].filter(Boolean);
  // A broad report (a census naming many PRs or branches) is not ownership of each of them; neither is a line that says "do not touch".
  const NEGATED = /לא נוגע|אין לגעת|do[_ -]?not[_ -]?touch/i;
  const textOf = r => [r.topic, r.what_we_did, r.open_threads, r.assignment_scope].map(x => String(x || "")).join("\n").split("\n").filter(l => !NEGATED.test(l)).join("\n");
  const broad = t => new Set(t.match(/#\d{3,5}(?!\d)/g) || []).size > MAX_OWNED_MENTIONS || parseBranches(t).length > MAX_OWNED_MENTIONS;
  // A recorded approval quotes ZURIEL and lists the scope of a PR: a branch named there is scope, never a statement about who works on that branch. (An export aggregate of a group that once held a claim keeps its claim flag and still counts.)
  const approvalRow = r => r.status === APPROVAL_STATUS && r.had_claim !== true;
  const mentions = (rows || []).filter(r => { if (approvalRow(r)) return false; const t = textOf(r); return !broad(t) && keys.some(k => k.startsWith("#") ? new RegExp(`${k}(?!\\d)`).test(t) : branchNamed(t, k)); });
  // A task that claimed the work (a BEFORE / CLAIM / IN_PROGRESS row, or an export flag that its group had one) is the owner; a report
  // or handoff of another task that merely mentions the PR or the branch is not. Mentions decide only when no task claimed it.
  const claimed = r => r.had_claim === true || CLAIM_RE.test(r.status || "");
  // Equal time: the full row (a recorded park or an approval exported on its own) outranks the aggregate of its group.
  const byTime = (a, b) => Date.parse(b.created_at) - Date.parse(a.created_at) || String(b.what_we_did || "").length - String(a.what_we_did || "").length;
  // v19 finding (World, 2.12.2026): a finished task's AFTER summary that merely names a branch (its group once held a claim) must not outrank the row that PARKED that branch.
  // A recorded park (PARKED / מושה: a row of its own) is as much a statement about the branch as a claim, so the most recent of the two decides; mentions decide only when neither exists.
  // A park decides only for a branch item: a parked row that names an open PR in passing (the reason of a branch it parked) is not a statement about that PR.
  // A park of a PR is a statement about that PR only when the PR is the park's own subject: the first line of the row is "#<number> <branch>" (the recorded-park form), never a mention in the reason of another item.
  const parkSubjectIsThisPr = r => item.number != null && new RegExp(`^\\s*#${item.number}(?!\\d)`).test(String(r.what_we_did || "").split("\n").find(l => l.trim()) || "");
  const parkedRow = r => /PARKED|מושה/i.test(r.status || "") && (item.kind !== "pr" || parkSubjectIsThisPr(r));
  // v19 finding (2.12.2026, again): an export aggregate carries a group's claim FLAG while its status is the group's LATEST row. A group that once claimed and then filed an AFTER summary naming another work item's PR
  // is a historical claimant, not a live one; it must not outrank a live claim (or a recorded park) on that PR. Live statements decide first, historical claim groups only when no live statement exists.
  const live = r => CLAIM_RE.test(r.status || "") || parkedRow(r);
  const liveStatements = mentions.filter(live).sort(byTime), historical = mentions.filter(r => !live(r) && claimed(r)).sort(byTime);
  const statements = liveStatements.length ? liveStatements : historical, hit = statements[0] || mentions.sort(byTime)[0];
  if (!hit) return null;
  // 3.12.2026: the export aggregate of a task keeps the STATUS of the task's latest row and merely lists every branch its rows named. When that latest row is a park of ANOTHER branch,
  // the aggregate would speak for this branch with no reason, owner or return condition, and hide the full park row that names it. A park is recorded in a full row of its own (the export
  // adds it separately): if the aggregate is all there is, the newest FULL park row that names this branch and carries all three fields decides.
  const isAggregate = r => /^paths: [\s\S]*\nbranches: [\s\S]*\nprs: /.test(String(r.what_we_did || ""));
  const fullPark = r => parkedRow(r) && !isAggregate(r) && /סיבה\s*:/.test(`${r.what_we_did}\n${r.open_threads}`) && /תנאי חזרה\s*:/.test(`${r.what_we_did}\n${r.open_threads}`);
  const parkHit = (isAggregate(hit) && parkedRow(hit) && !claimed(hit)) ? mentions.filter(fullPark).sort(byTime)[0] : null;
  const decided = parkHit && !/סיבה\s*:/.test(`${hit.what_we_did}\n${hit.open_threads}`) ? parkHit : hit;
  const text = `${decided.status || ""}\n${decided.what_we_did || ""}\n${decided.open_threads || ""}`;
  const parked = /PARKED|מושה/i.test(decided.status || "") ? {
    reason: (text.match(/סיבה\s*:\s*([^\n]+)/) || [])[1] || null, owner: (text.match(/בעלים\s*:\s*([^\n]+)/) || [])[1] || hit.from_actor || null,
    returnWhen: (text.match(/תנאי חזרה\s*:\s*([^\n]+)/) || [])[1] || null } : null;
  return { id: decided.id, taskKey: decided.task_key, actor: decided.from_actor, at: decided.created_at, status: String(decided.status || ""), next: String(decided.open_threads || "").trim(), parked, claim: claimed(decided) };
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
    if (item.checksIncomplete) return { ...base, cls: "AWAITING_DECISION", reasons: ["רשימת בדיקות ה־CI לא נקראה במלואה: לא ניתן לקבוע מוכנות"] };
    if (gates.requiredUnknown) return { ...base, cls: "AWAITING_DECISION", reasons: ["רשימת בדיקות החובה של main לא נקראה: לא ניתן לקבוע מוכנות"] };
    if (gates.ok && !READY_MERGE_STATES.includes(item.mergeable)) return { ...base, cls: "AWAITING_DECISION", reasons: [`מצב המיזוג אינו ידוע או אינו נקי (${item.mergeable ?? "לא נקרא"})`] };
    if (gates.ok && (item.behind ?? 0) <= FRESH_BASE_MAX_BEHIND) return { ...base, cls: "READY_FOR_APPROVAL", reasons: [`כל ${ctx.required.length} בדיקות החובה עברו בראש ${item.head}`] };
    if (gates.ok) return { ...base, cls: "AWAITING_DECISION", reasons: [`הבדיקות ירוקות על בסיס ישן (מאחורי main ב־${item.behind}): יישור והרצה חוזרת לפני הצגה לאישור`] };
    if (gates.pending.length) return { ...base, cls: "IN_PROGRESS", reasons: [`בדיקות רצות: ${gates.pending.length}`] };
    reasons.push(gates.missing.length ? `בדיקות חובה שלא רצו בראש הזה: ${gates.missing.join(", ")}` : "בדיקות חובה לא ירוקות");
  }
  if (owner && owner.claim && CLAIM_RE.test(owner.status) && Date.now() - Date.parse(owner.at) < CLAIM_WINDOW_HOURS * 36e5)
    return { ...base, cls: "IN_PROGRESS", reasons: [...reasons, `טענת בעלות פעילה: ${owner.actor} · ${owner.taskKey}`] };
  return { ...base, cls: "AWAITING_DECISION", reasons: reasons.length ? reasons : ["אין בדיקות ירוקות מלאות ואין החלטה רשומה"] };
}

// Active claims (ONE SCOPE - ONE ACTIVE WRITER). A claim holder is (task_key, actor, session): two agents that use the same task_key
// are two holders, never one. The latest row of a holder decides its state; its first row decides who was earlier.
export const sessionOf = r => r.dispatch_session_id || (`${r.what_we_did || ""}\n${r.topic || ""}`.match(/(?:סשן|session)\s*:\s*(\S+)/i) || [])[1] || null;
export function activeClaims(rows, { now = Date.now() } = {}) {
  const live = (rows || []).filter(r => r && r.task_key && r.task_key !== FREEZE_TASK_KEY && r.status !== APPROVAL_STATUS);
  // A row without a session joins the one session of its (task, actor) if there is exactly one; with several it stays unattributed.
  const sessions = new Map();
  for (const r of live) { const k = `${r.task_key}|${r.from_actor || ""}`, sid = sessionOf(r); if (sid) (sessions.get(k) || sessions.set(k, new Set()).get(k)).add(sid); }
  const groups = new Map();
  for (const r of live) {
    const base = `${r.task_key}|${r.from_actor || ""}`, own = sessionOf(r), set = sessions.get(base);
    const session = own || (set && set.size === 1 ? [...set][0] : null);
    const key = `${base}|${session || ""}`, ids = r.row_ids || [r.id], first = r.first_at || r.created_at;
    const g = groups.get(key);
    if (!g) { groups.set(key, { latest: r, firstAt: first, ids: new Set(ids), session }); continue; }
    if (Date.parse(r.created_at) > Date.parse(g.latest.created_at)) g.latest = r;
    if (Date.parse(first) < Date.parse(g.firstAt)) g.firstAt = first;
    ids.forEach(i => g.ids.add(i));
  }
  return [...groups.values()].filter(g => CLAIM_RE.test(g.latest.status || "") && !/WITHDRAWN|COMPLETED|CLOSED|AFTER_DONE|DONE\b/i.test(g.latest.status || ""))
    .map(g => { const r = g.latest, t = `${r.assignment_scope || ""}\n${r.topic || ""}\n${r.what_we_did || ""}\n${r.open_threads || ""}`;
      return { id: r.id, ids: [...g.ids], taskKey: r.task_key, actor: r.from_actor, session: g.session, at: r.created_at, firstAt: g.firstAt, paths: parsePaths(t), branches: parseBranches(t), gen: generationOf(r.topic), tookOver: takeoverOf(r.topic),
        expired: now - Date.parse(r.created_at) > CLAIM_WINDOW_HOURS * 36e5 }; });
}
const holdsClaim = (c, { taskKey, actor, claimId, session, strict }) =>
  (claimId && c.ids.includes(claimId)) || (session && c.session === session && c.actor === actor && c.taskKey === taskKey) ||
  (!strict && !claimId && !session && c.taskKey === taskKey && c.actor === actor);

// Two claims on the same scope: the earlier holder (first row, then id) wins, whatever the task_key. The later holder withdraws; no lock service is added.
export function claimRace(claims, myClaimId) {
  const mine = claims.find(c => c.ids.includes(myClaimId)); if (!mine) return { verdict: "NO_CLAIM" };
  const rivals = claims.filter(c => c !== mine && c.paths.some(p => mine.paths.some(q => overlaps(p, q))));
  const earlier = rivals.filter(c => Date.parse(c.firstAt) < Date.parse(mine.firstAt) || (c.firstAt === mine.firstAt && c.id < mine.id));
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
export function relatedBy(scope, files, { imports, surfaces, textImports = new Map() }) {
  const kinds = [];
  if (files.some(f => scope.some(s => overlaps(s, f)))) kinds.push("קבצים");
  const scopeFiles = files.length ? [...imports.keys()].filter(f => scope.some(s => overlaps(s, f))) : [];
  const linked = (a, b) => imports.get(a)?.has(b) || imports.get(b)?.has(a);
  if (files.some(f => scopeFiles.some(s => linked(s, f)))) kinds.push(files.some(f => scopeFiles.some(s => linked(s, f) && !(imports.get(s)?.has(f) && textImports.get(s)?.has(f)) && !(imports.get(f)?.has(s) && textImports.get(f)?.has(s)))) ? "תלות ייבוא" : "תלות ייבוא (בטקסט בלבד)");
  const scopeRoutes = new Set(scope.flatMap(s => [...surfaces.entries()].filter(([f]) => overlaps(s, f)).flatMap(([, r]) => [...r])));
  if (files.some(f => [...(surfaces.get(f) || [])].some(r => scopeRoutes.has(r)))) kinds.push("משמעות (אותו משטח)");
  return kinds;
}

// The proofs for the overlaps that the lease policy may open (import-only). Reads git (merge base of the other work's head against main, its head, my file); anything that cannot be read stays undefined = UNKNOWN.
export function overlapProofs(cwd, scope, items, { imports, textImports, surfaces }, lease) {
  const out = new Map();
  if (!lease?.policy?.weakOverlapOpens) return out;
  const git = (...a) => run("git", a, cwd);
  for (const it of items) {
    const by = relatedBy(scope, it.files || [], { imports, surfaces, textImports });
    if (!by.length || overlapStrength(by) !== "WEAK") continue;
    const head = it.headFull || null; let mb = null;
    try { if (head) { try { git("cat-file", "-e", head); } catch { git("fetch", "-q", "origin", head); } mb = git("merge-base", "origin/main", head); } } catch { /* unreadable: UNKNOWN */ }
    const show = (rev, f) => { if (!rev) return undefined; try { return git("show", `${rev}:${f}`); } catch (err) { return /exists on disk, but not in|does not exist|fatal: path/.test(String(err?.stderr || err?.message || "")) ? null : undefined; } };
    out.set(it.label, proveImportOnly({ scope, files: it.files || [], imports, textImports, overlaps, readBase: f => show(mb, f), readRival: f => show(head, f),
      readMine: f => { try { return readFileSync(join(cwd, f), "utf8"); } catch (err) { return err?.code === "ENOENT" ? null : undefined; } }, resolve: (from, spec) => norm(join(dirname(from), spec)) }));
  }
  return out;
}

// Session start / before writing. Blocks only writing in this scope, only for overlapping undecided work of another task.
export function scopeGate({ scope, taskKey, actor, mode = "WRITE", items, claims, worklogOk, rows = [], approvals = {}, imports = new Map(), textImports = new Map(), surfaces = new Map(), claimId = null, session = null, strictOwnership = false, freeze = null, lease = null, proofs = null, now = Date.now() }) {
  if (mode === "READ_ONLY") return { verdict: "ALLOWED_READ_ONLY", exit: 0, notes: ["ביקורת וקריאה אינן נחסמות"] };
  if (!worklogOk) return { verdict: "COORDINATION_UNVERIFIED", exit: 4, notes: ["היומן לא נקרא: אין לטעון שהתיאום נבדק. כתיבה בתחום הזה נעצרת; קריאה ותחומים שאין בהם ספק נמשכים"] };
  // Ownership lease (OFF unless `lease` is given; see scripts/lib/ownershipLease2029.mjs): a claim's age is read from its last sign of life (a log row or a push to its branch),
  // and a lapsed claim does not block. A lapse is not a closure. With `lease` null every line below behaves exactly as before.
  if (lease) claims = withLeases(claims, { activity: lease.activity, now, policy: lease.policy });
  const who = { taskKey, actor, claimId, session, strict: strictOwnership };
  // Duplicate ownership: the same task_key held by someone who is not me (another actor, or another session of the same actor).
  const sameKey = claims.filter(c => c.taskKey === taskKey && !c.expired);
  const mineClaims = sameKey.filter(c => holdsClaim(c, who)), foreignKey = sameKey.filter(c => !mineClaims.includes(c));
  // withLeases marks a lapsed claim `expired`, so the returning holder's own claim is looked up among the lapsed ones, not in mineClaims.
  const mineLapsed = lease ? claims.filter(c => c.taskKey === taskKey && c.expired && c.lease?.state === "LAPSED" && holdsClaim(c, who)) : [];
  if (lease && !mineClaims.length && mineLapsed.length) {
    // A session that comes back after its lease ran out does not get its old priority: if the scope was taken meanwhile it has lost it (whatever its first row says).
    const rv = revalidate({ claims, taskKey, actor, session, claimId, overlaps });
    if (rv.verdict === "TAKEN_OVER") return { verdict: "LEASE_TAKEN_OVER", exit: 3, rivalClaims: rv.by, blocking: [], continuing: [], notes: rv.instructions };
  }
  const myFirst = mineClaims.length ? Math.min(...mineClaims.map(c => Date.parse(c.firstAt))) : Infinity;
  const earlierForeign = foreignKey.filter(c => Date.parse(c.firstAt) < myFirst || (Date.parse(c.firstAt) === myFirst && c.id < mineClaims[0]?.id));
  if (earlierForeign.length) return { verdict: "DUPLICATE_OWNERSHIP", exit: 3, rivalClaims: earlierForeign, blocking: [], continuing: [],
    notes: [`המפתח ${taskKey} כבר מוחזק בידי ${earlierForeign.map(c => `${c.actor}${c.session ? "/" + c.session : ""}`).join(", ")}. ${mineClaims.length ? "הטענה שלי מאוחרת: לרשום WITHDRAWN" : "כדי להמשיך את עבודתו מציגים --claim-id או --session של הטענה שלו; אחרת משימה אחרת עם מפתח אחר"}`] };
  const mineItem = it => (it.owner && it.owner.taskKey === taskKey && (!actor || !it.owner.actor || it.owner.actor === actor)) || (it.branch && claims.some(c => holdsClaim(c, who) && c.branches.includes(it.branch)));
  const blocking = [], notes = [], continuing = [];
  const unverified = [];
  for (const it of items) {
    let by = relatedBy(scope, it.files || [], { imports, surfaces, textImports });
    // An item whose file list is NOT known (history unavailable and GitHub did not answer, or the list was cut) is neither "no overlap" nor a block on the whole scope. It is judged by itself:
    // its own text naming a path in my scope is an overlap I cannot rule out; otherwise it is listed as not verified (never counted as clear, never approved).
    if (!by.length && (it.filesBasis === "unresolved" || it.filesPartial)) {
      const named = textNamesScope(it, scope, overlaps);
      if (named.length) by = [`אזכור בטקסט של הפריט (לא אומת מקבצים): ${named.join(", ")}`]; else { unverified.push(it.label); continue; }
    }
    if (!by.length) continue;
    if (mineItem(it)) { continuing.push({ ...it, by }); continue; }
    if (!CLASSES[it.cls].blocks) { notes.push(`${it.label}: ${CLASSES[it.cls].he} (${by.join(", ")}) — לא חוסם`); continue; }
    // An import-only overlap opens ONLY with a proof (scripts/lib/overlapProof2029.mjs): no common file or surface (that is what "weak" means) and no change, by the other side, to a contract this side imports.
    // No proof, unreadable input, or a changed contract = the gate keeps blocking.
    if (lease?.policy?.weakOverlapOpens && overlapStrength(by) === "WEAK") {
      const dec = weakOverlapDecision(proofs?.get?.(it.label));
      if (dec.open) { notes.push(...weakOverlapObligations(it.label, by), ...(dec.obligations || []).map(o => `${it.label}: ${o}`)); continue; }
      notes.push(`${it.label}: חפיפת ייבוא בלבד, אך ${dec.why}`);
    }
    blocking.push({ ...it, by });
  }
  if (unverified.length) notes.push(`${unverified.length} פריטי עבודה ללא רשימת קבצים מאומתת (${unverified.slice(0, 5).join(", ")}${unverified.length > 5 ? "…" : ""}): לא חוסמים ולא נחשבים פנויים. שאלה לבעלים של כל אחד לפני שמפרשים שתחומי אינו חופף`);
  const raceId = claimId || mineClaims[0]?.ids[0] || null;   // my own claim, by id or by (task, actor, session)
  const race = raceId ? (lease ? arbitrate(claims, raceId, overlaps) : claimRace(claims, raceId)) : null;
  // Claims that lost the race to mine are theirs to withdraw; they do not block the earlier claim.
  const lostToMe = new Set(race?.verdict === "WON" ? race.later.map(c => c.id) : []);
  const rivalClaims = claims.filter(c => !holdsClaim(c, who) && !c.expired && !lostToMe.has(c.id) && c.paths.some(p => scope.some(s => overlaps(p, s))));
  for (const c of rivalClaims) if (c.lease?.state === "UNKNOWN") notes.push(`חכירת ${c.actor}/${c.taskKey}: מידע חסר, לא פקועה (${c.lease.why}). השער נשאר חוסם עד שיוכח היעדר פעילות`);
  const lapsedHere = claims.filter(c => !holdsClaim(c, who) && c.expired && c.paths.some(p => scope.some(s => overlaps(p, s))));
  if (!lease) for (const c of lapsedHere) notes.push(`טענת בעלות ישנה (${c.taskKey}, ${c.actor}) ללא שורה מאוחרת: מדווח לבעלים, לא נחשב נטוש`);
  const takeovers = [];
  if (lease) for (const c of lapsedHere) {
    const plan = takeoverPlan(c, { scope, items, overlaps, otherLapsed: lapsedHere });
    if (!plan.allowed) return { verdict: "ESCALATE_ZURIEL", exit: 3, blocking: [], rivalClaims: [c], continuing: [], notes: [...notes, `החכירה של ${c.actor}/${c.taskKey} פקעה (לא נסגרה), אך אי אפשר לתפוס בבטחה: ${plan.escalate}`] };
    takeovers.push({ claim: c, plan }); notes.push(`חכירת ${c.actor}/${c.taskKey} פקעה (${c.lease.ageMin} דקות בלי סימן חיים, אחרון: ${c.lease.by}). תפיסה מותרת ללא הכרעה; חובה: ${plan.obligations.join("; ")}`);
  }
  // An exception covers this scope only with a valid recorded approval for it (no PR yet: no head to bind).
  const exc = Object.values(approvals).map(row => verifyApproval(row, { scope, taskKey, now })).find(v => v.valid);
  if (freeze?.active && !continuing.length) notes.push("הקפאה פעילה: עבודה חדשה נפתחת רק אם היא חיונית (תקלה דחופה או בלתי תלויה באישור). השער אינו מכריע חיוניות; ZURIEL מכריע");
  if (race?.verdict === "LOST_RACE") return { verdict: "LOST_CLAIM_RACE", exit: 3, blocking, rivalClaims: race.earlier, continuing, notes: [...notes, "טענה מוקדמת יותר על אותו תחום: לרשום WITHDRAWN ולא לכתוב"] };
  if ((blocking.length || rivalClaims.length) && exc) return { verdict: "EXCEPTION_APPROVED", exit: 0, blocking, rivalClaims, continuing, exception: exc.approval, unverified, notes: [...notes, `חריגה מאושרת ${exc.approval.id}: ${exc.approval.kind}; לא נוגעים בשחרורים שבתור`] };
  if (blocking.length || rivalClaims.length) return { verdict: "DECIDE_OR_FINISH_FIRST", exit: 3, blocking, rivalClaims, continuing, notes, unverified };
  return { verdict: continuing.length ? "CONTINUE_EXISTING" : takeovers.length ? "TAKEOVER_OPEN" : "OPEN", exit: 0, blocking, rivalClaims, continuing, notes, takeovers, unverified };
}

// CI: a PR that overlaps OLDER open PRs resolves it by commits (the newer PR names the older work): it contains the work it says it replaces or continues; words are not enough.
export function prGate({ number, body, items, contains }) {
  const me = items.find(i => i.number === number);
  if (!me) return { verdict: "UNKNOWN_PR", exit: 1 };
  const rel = relationsOf(body), problems = [], resolved = [], overlapDetail = [];
  for (const it of items.filter(i => i.kind === "pr" && i.number < number && CLASSES[i.cls].blocks && (i.files || []).some(f => (me.files || []).some(g => overlaps(f, g))))) {
    const claimsRelation = rel.supersedes.includes(it.number) || rel.continues.includes(it.number);
    if (claimsRelation && contains(it)) { resolved.push(`#${it.number}: ${rel.supersedes.includes(it.number) ? "מוחלף ומוכל בקומיטים; לסגור אחרי המיזוג" : "המשך מוכל; למזג לפי הסדר"}`); continue; }
    problems.push(claimsRelation ? `#${it.number}: נטען קשר, אבל הקומיטים שלו אינם בתוך ה־PR` : `#${it.number} (${CLASSES[it.cls].he}) חופף בלי הכרעה`);
    overlapDetail.push({ number: it.number, problem: problems[problems.length - 1], files: (it.files || []).filter(f => (me.files || []).some(g => overlaps(f, g))) });
  }
  for (const n of rel.dependsOn) if (items.some(i => i.number === n && i.kind === "pr")) resolved.push(`תלוי ב־#${n}: ימוזג אחריו`);
  if (rel.exceptionWords && !rel.exceptionRef) problems.push("נכתבה 'חריגה מאושרת' בלי מזהה שורת יומן: טקסט אינו אישור");
  // CI cannot read the work log, so it cannot tell a valid approval from a made-up id. It must not fail a PR that carries a real
  // approval, and it must not pass one silently: it reports "EXCEPTION_NEEDS_LOG_CHECK" (exit 0, a notice) and the decision is made
  // at the approval gate (--merge-check), which checks the recorded approval against the exact head and files. A made-up id passes
  // CI and stops there.
  const pendingException = Boolean(rel.exceptionRef && problems.length);
  if (pendingException) return { verdict: "EXCEPTION_NEEDS_LOG_CHECK", exit: 0, deferred: true, problems, resolved, overlapDetail, exceptionRef: rel.exceptionRef };
  return { verdict: problems.length ? "RESOLVE_OVERLAP" : "OK", exit: problems.length ? 3 : 0, problems, resolved, overlapDetail, exceptionRef: rel.exceptionRef };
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
// ── Contract versus implementation (ZURIEL 2.12.2026) ─────────────────────────────────────────────────────────────────────
// A task may not be declared complete while a contract requirement that applies to it is neither implemented nor decided. The closure
// block lists the contract lines; each is IMPLEMENTED (with evidence that exists in the repository), DECIDED (a ZURIEL decision row in the
// work log) or OPEN (with a reason). Done needs no OPEN line. No registry of requirements is created: the lines cite the existing laws.
// Owner-routing hints (CLAUDE.md §8, the existing UI owner): UI files need a line for the shared UI owner; a follow/watch file also
// needs the follow owner. These two patterns are routing hints, not requirements.
export const UI_OWNERS = Object.freeze(["canonical_ui_components_law", "SOD1820_DESIGN_CONTRACT_V2"]);
export const FOLLOW_OWNER = "subscription_funnel_law";
const CONTRACT_LINE = /^\s*[-*]?\s*חוזה\s*:\s*(.+?)\s*$/gm;
const CONTRACT_FULL = /^(\S+)\s+v(\d+)\s+(§\S+)\s*[·|]\s*(IMPLEMENTED|DECIDED|OPEN)\((.+)\)$/;
const CONTRACT_NONE = /^אין חוזה שחל\s*[·|]\s*(.{8,})$/;
const PATH_TOKEN = /(?:src|test|tests|scripts|docs|\.github|supabase)\/[\w./@-]*[\w-]|(?:SOD1820_[A-Z0-9_]+|CLAUDE|AGENTS|AGENT_HANDOFF)\.md/g;
export function parseContractLines(text) {
  return [...String(text || "").matchAll(CONTRACT_LINE)].map(m => {
    const body = m[1].trim(), none = body.match(CONTRACT_NONE), full = body.match(CONTRACT_FULL);
    if (none) return { kind: "NONE", reason: none[1], raw: body };
    if (full) return { kind: "CONTRACT", id: full[1], version: Number(full[2]), section: full[3], status: full[4], detail: full[5], raw: body };
    return { kind: "MALFORMED", raw: body };
  });
}
export function contractGate(text, { claimed = null, done = false, files = null, rows = null, rules = null, fileExists = null } = {}) {
  const lines = parseContractLines(text), problems = [], open = [], unverified = [];
  const contracts = lines.filter(l => l.kind === "CONTRACT"), none = lines.some(l => l.kind === "NONE");
  for (const l of lines.filter(l => l.kind === "MALFORMED")) problems.push(`שורת חוזה לא תקינה: "${l.raw.slice(0, 80)}" (נדרש: חוזה: <מזהה> v<גרסה> §<סעיף> · IMPLEMENTED|DECIDED|OPEN(<פירוט>))`);
  if (STAGES.indexOf(claimed) >= STAGES.indexOf("IMPLEMENTED") && !lines.length) problems.push("חסרה שורת חוזה: מצב IMPLEMENTED ומעלה דורש לציין חוזה שחל, או 'חוזה: אין חוזה שחל · <סיבה>'");
  const uiFiles = (files || []).filter(f => /^src\/.*\.(jsx|css)$/.test(f)), followFiles = (files || []).filter(f => /follow|watch/i.test(f));
  if (none && uiFiles.length) problems.push(`נגעת בקובצי ממשק (${uiFiles.slice(0, 2).join(", ")}): 'אין חוזה שחל' אינו תקף. נדרשת שורת חוזה ל־${UI_OWNERS.join(" או ")}`);
  if (uiFiles.length && !none && !contracts.some(c => UI_OWNERS.includes(c.id))) problems.push(`נגעת בקובצי ממשק: חסרה שורת חוזה ל־${UI_OWNERS.join(" או ")}`);
  if (followFiles.length && !contracts.some(c => c.id === FOLLOW_OWNER)) problems.push(`נגעת בקובצי מעקב (${followFiles.slice(0, 2).join(", ")}): חסרה שורת חוזה ל־${FOLLOW_OWNER}`);
  for (const c of contracts) {
    if (rules) { const r = rules.find(x => x.rule_id === c.id); if (r && Number(r.rule_version) !== c.version) problems.push(`${c.id}: צוינה גרסה v${c.version}, והפעילה היא v${r.rule_version}`); }
    if (c.status === "OPEN") { open.push(c); if (c.detail.trim().length < 8) problems.push(`${c.id} ${c.section}: OPEN בלי סיבה`); continue; }
    if (c.status === "IMPLEMENTED") {
      const paths = c.detail.match(PATH_TOKEN) || [];
      if (!paths.length) problems.push(`${c.id} ${c.section}: IMPLEMENTED בלי ראיה (נתיב של בדיקה, סקריפט או קובץ במאגר)`);
      else if (!fileExists) unverified.push(c);
      else if (!paths.some(fileExists)) problems.push(`${c.id} ${c.section}: ראיית המימוש לא נמצאה במאגר (${paths[0]})`);
    }
    if (c.status === "DECIDED") {
      const id = (c.detail.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i) || [])[0];
      if (!id) problems.push(`${c.id} ${c.section}: DECIDED בלי מזהה שורת יומן של ההחלטה`);
      else if (!rows) unverified.push(c);
      else { const row = rows.find(r => r.id === id); if (!row || !(row.from_actor === "ZURIEL" || row.status === APPROVAL_STATUS)) problems.push(`${c.id} ${c.section}: שורת היומן ${id.slice(0, 8)} אינה החלטה של ZURIEL`); }
    }
  }
  if (done && open.length) problems.push(`'הושלם' בעוד דרישות חוזה פתוחות: ${open.map(c => `${c.id} ${c.section}`).slice(0, 4).join(", ")}`);
  if (done && unverified.length) problems.push(`'הושלם' בלי אימות של שורות החוזה (חסר גישה לקבצים או ליומן): ${unverified.map(c => `${c.id} ${c.section}`).slice(0, 3).join(", ")}`);
  return { problems, open, unverified, lines };
}

export function afterGate(text, evidence = null, options = {}) {
  const missing = AFTER_FIELDS.filter(([, re]) => !re.test(text)).map(([k]) => k);
  const claimed = claimedStage(text);
  const doneWords = /\b(DONE|COMPLETED|CLOSED)\b|הושלם|הסתיים/.test(text);
  const problems = [];
  if (missing.length) problems.push(`חסר בבלוק הסגירה: ${missing.join(", ")}`);
  if (!claimed) problems.push("המצב אינו אחד מ: PLANNED, IMPLEMENTED, MERGED, DEPLOYED, VERIFIED");
  if (doneWords && claimed !== "VERIFIED") problems.push("'הושלם' לפני אימות בייצור: קומיט, ענף, פריוויו או מיזוג אינם סיום");
  if (evidence && claimed && STAGES.indexOf(claimed) > STAGES.indexOf(evidence.stage)) problems.push(`נטען ${claimed} אבל הראיות מראות ${evidence.stage} (${evidence.why})`);
  // A stage above "implemented" cannot be taken on trust: without evidence read from git and GitHub it is unverified.
  if (!evidence && claimed && STAGES.indexOf(claimed) > STAGES.indexOf("IMPLEMENTED")) problems.push(`נטען ${claimed} ואין ראיה שנקראה מ־git ומ־GitHub: לא מאומת`);
  const touched = evidence?.files || options.touchedFiles || null;
  const contracts = contractGate(text, { claimed, done: doneWords, files: touched, ...options });
  problems.push(...contracts.problems);
  // Capability preservation (3.12.2026): behavioural evidence per touched domain that matches what changed and PASSED on the claimed commit, the action-map surface
  // against its baseline, and the baseline and protected tests against the base commit. In the gate path (options.failClosed) a missing mandatory input is a problem.
  const claimedHead = (text.match(/@([0-9a-f]{7,40})/) || [])[1] || null;
  const runProof = options.runProof !== undefined ? options.runProof : (options.runProofFor ? options.runProofFor(citedTests(text)) : undefined);
  const capability = capabilityGate(text, { files: touched, readFile: options.readFile || null, actionMap: options.actionMap || null, baseline: options.capabilityBaseline || null, runProof, rows: options.rows,
    now: options.now, failClosed: !!options.failClosed, claimedHead, baseBaseline: options.baseBaseline, readBase: options.readBase || null });
  problems.push(...capability.problems);
  // Compatibility re-check (overlap policy, OFF unless the lease policy opens import-only overlaps): a changed export contract with importers nobody touched needs a recorded re-check.
  const compat = options.overlapPolicy && touched ? compatGate(text, { touchedFiles: touched, ...options.overlapPolicy }) : null;
  if (compat) problems.push(...compat.problems);
  // Preflight evidence (CI learning): the cheap local checks that CI would otherwise be the first to run, named in the block with the head they passed on. A note unless `options.preflight.enforce`.
  const preflight = options.preflight && touched ? preflightGate(text, { files: touched, head: options.headSha || claimedHead, enforce: !!options.preflight.enforce, receipts: options.preflight.receipts, tree: options.treeSha || null }) : null;
  if (preflight) problems.push(...preflight.problems);
  return { verdict: problems.length ? "INCOMPLETE" : "OK", exit: problems.length ? 3 : 0, missing, claimed, problems, contracts, capability, runProof, compat, preflight };
}

// The approval gate (the moment ZURIEL approves an exact merge). CI cannot read the work log; this can. It checks what CI cannot:
// who owns the work, overlap with work that has no PR and with live claims, exceptions against recorded approvals, the exact head.
export const APPROVAL_LOG_MAX_AGE_MIN = 30;
export function mergeCheck({ number, head = null, items, claims, worklogOk, worklogAt = null, approvals = {}, contains = () => false, now = Date.now(), capability = null }) {
  const me = items.find(i => i.number === number);
  if (!me) return { verdict: "UNKNOWN_PR", exit: 1, problems: [`#${number} לא נמצא בין העבודות הפתוחות`], notes: [] };
  if (!worklogOk) return { verdict: "COORDINATION_UNVERIFIED", exit: 4, problems: ["היומן לא נקרא: הבעלות לא אומתה, ואין להציג את הראש לאישור"], notes: [] };
  const problems = [], notes = [];
  if (!worklogAt || now - Date.parse(worklogAt) > APPROVAL_LOG_MAX_AGE_MIN * 60000) problems.push(`ייצוא היומן ישן מ־${APPROVAL_LOG_MAX_AGE_MIN} דקות או ללא זמן: ריענון לפני הצגה לאישור`);
  if (me.cls !== "READY_FOR_APPROVAL") problems.push(`סיווג ${CLASSES[me.cls].he}: ${(me.reasons || [])[0] || ""}`);
  if (!head) problems.push("לא הוצג ראש מדויק (SHA): אישור מיזוג הוא לראש מדויק (deploy_on_request v4)");
  else if (!me.headFull || !me.headFull.startsWith(head) || head.length < 9) problems.push(`הראש שהוצג (${head.slice(0, 12)}) אינו הראש הנוכחי של #${number} (${me.head})`);
  if (!me.owner) problems.push("אין בעלים ביומן: אין שורה שמזכירה את ה־PR או את הענף");
  else if (!me.owner.claim) problems.push(`אזכור אינו בעלות: ${me.owner.taskKey} (${me.owner.actor}) מזכיר את ה־PR אך לא טען עליו (BEFORE / CLAIM). מי שאחראי רושם שורת BEFORE או העברת בעלות`);
  const ownerKey = me.owner ? `${me.owner.taskKey}|${me.owner.actor || ""}` : null;
  for (const c of claims.filter(c => !c.expired && `${c.taskKey}|${c.actor || ""}` !== ownerKey && c.paths.some(p => (me.files || []).some(f => overlaps(p, f)))))
    problems.push(`טענת בעלות של ${c.actor} (${c.taskKey}) חופפת לקבצי ה־PR`);
  for (const it of items.filter(i => i.kind === "branch" && CLASSES[i.cls].blocks && (i.files || []).some(f => (me.files || []).some(g => overlaps(f, g)))))
    problems.push(`ענף בלי PR (${it.branch}) חופף לקבצי ה־PR ולא הוכרע: ${CLASSES[it.cls].he}`);
  const pr = prGate({ number, body: me.body || "", items, contains });
  const rel = relationsOf(me.body);
  const verified = rel.exceptionRef ? verifyApproval(approvals[rel.exceptionRef], { pr: number, head: me.headFull, headTime: me.headTime, files: me.files || [], now }) : null;
  // v19 finding (World, 2.12.2026): an approval that is valid for this PR and its exact head (so ZURIEL's order decision) decides an overlap with ANOTHER PR when its recorded scope covers every shared file.
  // It never decides an overlap whose files it does not cover, and (as before) never waives overlap with work that has no PR.
  const decidedBy = verified?.valid ? (pr.overlapDetail || []).filter(d => d.files.length && d.files.every(f => verified.approval.scope.some(s => covers(s, f)))) : [];
  const decidedProblems = new Set(decidedBy.map(d => d.problem));
  for (const d of decidedBy) notes.push(`חפיפה עם #${d.number} הוכרעה בידי אישור ${rel.exceptionRef.slice(0, 8)} (תחום מכסה: ${d.files.slice(0, 3).join(", ")})`);
  problems.push(...(pr.problems || []).filter(p => !/חריגה/.test(p) && !decidedProblems.has(p)));
  if (rel.exceptionRef) { const v = verified; if (!v.valid) problems.push(`חריגה ${rel.exceptionRef.slice(0, 8)} אינה תקפה: ${v.problems[0]}`); else notes.push(`חריגה ${rel.exceptionRef.slice(0, 8)} אומתה ליומן`); }
  else if (rel.exceptionWords) problems.push("נכתבה 'חריגה מאושרת' בלי מזהה שורת יומן: טקסט אינו אישור");
  const contractLines = parseContractLines(me.body);
  if (contractLines.length) { const cg = contractGate(me.body, {}); if (cg.open.length) notes.push(`דרישות חוזה פתוחות ב־PR (${cg.open.length}): ${cg.open.map(c => c.id + " " + c.section).slice(0, 3).join(", ")} — מיזוג עבודה חלקית מותר; אין להכריז עליה שהושלמה`); problems.push(...cg.problems.filter(p => !/הושלם/.test(p))); }
  // Capability preservation (3.12.2026), opt-in. The PR body must carry a behavioural line per touched domain, the cited tests must match what changed and have PASSED on this exact head,
  // and the baseline may not shrink. Mandatory inputs that are missing fail closed. Findings are PROBLEMS in enforcement mode and NOTES in report mode (the existing switch): an
  // approved release by another agent is never delayed by a gate that has not been switched on.
  if (capability && (me.files || []).length) {
    const cap = capabilityGate(me.body || "", { files: me.files, readFile: capability.readFile || null, actionMap: capability.actionMap || null, baseline: capability.baseline || null, runProof: capability.runProof,
      rows: Object.values(approvals || {}), now, failClosed: true, claimedHead: head, baseBaseline: capability.baseBaseline, readBase: capability.readBase || null });
    if (capability.enforce) problems.push(...cap.problems); else notes.push(...cap.problems.map(p => `שימור יכולות (דיווח, האכיפה כבויה): ${p}`).slice(0, 5));
    notes.push(...cap.notes.slice(0, 4));
  }
  return { verdict: problems.length ? "APPROVAL_BLOCKED" : "APPROVAL_READY", exit: problems.length ? 3 : 0, problems, notes };
}

// One row per task (latest status, actor, next step) with the paths, branches and PR numbers its rows named in 30 days, plus recorded
// approvals and the freeze. Aggregated in SQL so the export stays small (read budget); the rows keep the shape the gate parses.
const LOG_BASE = "select w.* from work_log w where w.archived = false and w.superseded_by_id is null and not exists (select 1 from work_log closure where closure.parent_assignment_id = w.id and closure.created_at >= w.created_at and closure.status ~ '^AFTER_.*(SCOPE_RELEASED|OWNERSHIP_RELEASED)' and w.status ~ '^BEFORE')";
export const WORKLOG_QUERY = `-- READ ONLY (inter_agent_coordination_law v18). Pass the result file as --worklog (a result too large for the conversation is saved by the tool as a file: no copying).
-- B1 (2.12.2026): the rows come from work_log itself (non-archived, non-superseded, claims not yet released), NOT from the view work_log_current: that view keeps only the latest 100 rows plus a narrow list of
-- active statuses, so it hides older BEFORE/IN_PROGRESS claims and the freeze row from the gate.
-- One row per task_key AND actor AND SESSION (two agents, or two sessions of one agent, on one task_key are two holders): latest status, first row time, all row ids, session.
-- The session is the dispatch_session_id, else the session: (or סשן:) line of the row text (as sessionOf reads it); a row with neither is its own unattributed holder.
with lg as (${LOG_BASE}),
r as (select lg.*, coalesce(nullif(dispatch_session_id,''), substring(coalesce(what_we_did,'')||E'\n'||coalesce(topic,'') from '(?:סשן|session)\\s*:\\s*(\\S+)'), '') sess from lg where created_at > now() - interval '30 days' and task_key is not null and task_key <> '${FREEZE_TASK_KEY}'),
t as (select task_key, from_actor, sess, coalesce(topic,'')||' '||coalesce(what_we_did,'')||' '||coalesce(open_threads::text,'')||' '||coalesce(assignment_scope,'') x from r where status <> '${APPROVAL_STATUS}'),
m as (select task_key, from_actor, sess, string_agg(distinct v[1], ' ') paths from t, regexp_matches(x, '((?:src|scripts|test|tests|docs|supabase|public-reading-deploy|api|qa|\.github|\.claude)/[A-Za-z0-9_.@/-]*[A-Za-z0-9_-]/?|(?:CLAUDE|AGENTS|AGENT_HANDOFF)\.md|vercel\.json|package\.json)', 'g') v group by task_key, from_actor, sess),
b as (select task_key, from_actor, sess, string_agg(distinct v[1], ' ') br from t, regexp_matches(x, '((?:claude|codex|gpt|preview|release|perf|feat|fix)/[A-Za-z0-9_.-]+|ccr-[a-z0-9]{8}-[a-z0-9]{6}(?:-[A-Za-z0-9_-]+)?)', 'g') v group by task_key, from_actor, sess),
p as (select task_key, from_actor, sess, string_agg(distinct '#'||v[1], ' ') prs from t, regexp_matches(x, '#([0-9]{3,5})', 'g') v group by task_key, from_actor, sess),
a as (select task_key, from_actor, sess, min(created_at) first_at, array_agg(id) row_ids, bool_or(status ~* '(^|[^A-Za-z_])(IN_PROGRESS|BEFORE|CLAIM|WORKING)') had_claim from r group by task_key, from_actor, sess),
l as (select distinct on (task_key, from_actor, sess) id, task_key, from_actor, sess, created_at, status, left(topic,160) topic, left(open_threads::text,400) open_threads, left(assignment_scope,300) assignment_scope from r order by task_key, from_actor, sess, created_at desc)
select l.id, l.task_key, l.from_actor, l.created_at, a.first_at, a.row_ids, nullif(l.sess,'') dispatch_session_id, a.had_claim, left(l.status,120) status, l.topic,
  'paths: '||coalesce(m.paths,'')||E'\nbranches: '||coalesce(b.br,'')||E'\nprs: '||coalesce(p.prs,'') what_we_did, l.open_threads, l.assignment_scope
from l join a using (task_key, from_actor, sess) left join m using (task_key, from_actor, sess) left join b using (task_key, from_actor, sess) left join p using (task_key, from_actor, sess)
union all
select id, task_key, from_actor, created_at, created_at, array[id], null, null::boolean, status, left(topic,160), what_we_did, left(open_threads::text,400), assignment_scope from lg
where status = '${APPROVAL_STATUS}' and created_at > now() - interval '30 days'
union all
-- a recorded park is a row of its own, in full: when it is also the group's latest row, that row carries only the aggregate (no reason, owner or return condition), and a later row of the same task would hide the park (v19 finding, World 2.12.2026)
select id, task_key, from_actor, created_at, created_at, array[id], null, null::boolean, status, left(topic,160), what_we_did, left(open_threads::text,400), assignment_scope from lg
where status ~ 'PARKED' and created_at > now() - interval '30 days' and task_key is not null
union all
(select id, task_key, from_actor, created_at, created_at, array[id], null, null::boolean, status, left(topic,160), null, null, null from lg where task_key = '${FREEZE_TASK_KEY}' order by created_at desc limit 1);`;

// ── Readers (GitHub, git, files) ────────────────────────────────────────────────────────────────────────────────────────────
const run = (cmd, args, cwd) => execFileSync(cmd, args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 128 << 20 }).trim();
// All check runs of a head, page by page; "incomplete" when GitHub reports more runs than were read (a hidden failure must not read as green).
export function readCheckRuns(fetchPage, { maxPages = 6 } = {}) {
  const runs = []; let total = null;
  for (let page = 1; page <= maxPages; page++) {
    const r = fetchPage(page); total = r.total_count ?? total; runs.push(...(r.check_runs || []));
    if (!(r.check_runs || []).length || (total != null && runs.length >= total)) break;
  }
  return { runs: runs.map(c => ({ name: c.name, conclusion: c.conclusion, completedAt: c.completed_at || "" })), incomplete: total != null && runs.length < total };
}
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
// Where an import-looking text stands: inside a string literal opened earlier on its line (a fixture, a message, but also generated code that is later run, e.g. an esbuild stdin
// or a written module), or after `//`. The gate does NOT drop such an edge (it may be real: generated code loads the module); it labels it, so that a block caused only by it
// is named as such and the owner can see that nothing in the code imports the file. Only what the scan proves on that one line counts as text.
export function insideStringOnItsLine(src, index) {
  let start = src.lastIndexOf("\n", index - 1) + 1, q = null;
  for (let i = start; i < index; i++) {
    const c = src[i];
    if (q) { if (c === "\\") i++; else if (c === q) q = null; continue; }
    if (c === "/" && src[i + 1] === "/") return true;   // after a line comment that began outside a string
    if (c === "'" || c === '"' || c === "`") q = c;
  }
  return q !== null;
}
const IMPORT_RE = () => /(?:import|export)[^'"]*?from\s*["'](\.{1,2}\/[^"']+)["']|import\(\s*["'](\.{1,2}\/[^"']+)["']\s*\)/g;
// For each file: the edges that appear ONLY as text (never as code). The union of edges is `importsOf`, unchanged.
export function importsTextOnlyOf(cwd, files) {
  const map = new Map();
  for (const f of files) {
    if (!/\.(m?jsx?|cjs|tsx?)$/.test(f) || !existsSync(join(cwd, f))) continue;
    const src = readFileSync(join(cwd, f), "utf8"), code = new Set(), text = new Set();
    for (const m of src.matchAll(IMPORT_RE())) (insideStringOnItsLine(src, m.index) ? text : code).add(norm(join(dirname(f), m[1] || m[2])));
    const only = new Set([...text].filter(x => !code.has(x)));
    if (only.size) map.set(f, only);
  }
  return map;
}
// Who imports the files of a scope (direct importers among tracked code): a change here can break them, whoever owns them. Bounded and read-only.
export function dependentsOf(cwd, scope) {
  let files = [];
  try { files = run("git", ["ls-files", "src", "scripts", "test", "public-reading-deploy"], cwd).split("\n").filter(f => /\.(m?jsx?|cjs)$/.test(f)); } catch { return []; }
  const targets = scope.filter(f => /\.(m?jsx?|cjs)$/.test(f)); if (!targets.length) return [];
  const out = [], textOnly = importsTextOnlyOf(cwd, files);
  for (const [f, deps] of importsOf(cwd, files)) { if (targets.includes(f)) continue; const via = targets.filter(t => deps.has(t)); if (via.length) out.push({ file: f, via, textOnly: via.every(t => textOnly.get(f)?.has(t)) }); }
  return out;
}
function printBriefing(cwd, scope, actionMap) {
  let baseline = null; try { baseline = JSON.parse(readFileSync(join(cwd, "scripts/capability-baseline-2029.json"), "utf8")); } catch { /* no baseline in this tree */ }
  const doms = briefing(scope, { baseline, actionMap });
  if (doms.length) {
    console.log("  לפני עבודה — יכולות וחוזים בתחום (השער הסוגר ידרוש שורה לכל תחום; הבדיקה צריכה לרוץ על הקומיט):");
    for (const d of doms) {
      const sf = d.surface ? ` · נשמר: ${d.surface.routes} נתיבים, ${d.surface.rpcs} RPC, ${d.surface.writes} כתיבות` : "", bl = d.baseline ? ` · ${d.baseline.tests} בדיקות בקו הבסיס (${d.baseline.named} מחוברות ל־CI, ${d.baseline.unnamed} לא)` : "";
      console.log(`    ${d.he} (${d.id}) · רמת הוכחה ${d.min}+${sf}${bl}\n      חוק: ${d.owners.join(", ")}${d.baseline?.sample?.length ? `\n      בדיקות לדוגמה: ${d.baseline.sample.join(", ")}` : ""}\n      שורה נדרשת: ${d.line}`);
    }
  }
  const dep = dependentsOf(cwd, scope);
  if (dep.length) console.log(`  מי מייבא את הקבצים בתחום (${dep.length}): ${dep.slice(0, 8).map(d => d.file + (d.textOnly ? " (בטקסט בלבד)" : "")).join(", ")}${dep.length > 8 ? " …" : ""} — שינוי בהם נבדק גם מול אלה`);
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
  const required = ghRetry(`repos/${REPO}/rules/branches/main`).filter(r => r.type === "required_status_checks").flatMap(r => r.parameters.required_status_checks.map(c => c.context));
  const prs = []; for (let p = 1; p < 10; p++) { const l = ghRetry(`repos/${REPO}/pulls?state=open&per_page=100&page=${p}`); prs.push(...l); if (l.length < 100) break; }
  const merged = ghRetry(`repos/${REPO}/pulls?state=closed&sort=updated&direction=desc&per_page=100`).filter(p => p.merged_at);
  const mergedSupersedes = {}; for (const m of merged) for (const n of relationsOf(m.body).supersedes) mergedSupersedes[n] ||= m.number;
  const deploys = ghRetry(`repos/${REPO}/deployments?environment=Production&per_page=10`);
  let production = null;
  for (const d of deploys) { const st = ghRetry(`repos/${REPO}/deployments/${d.id}/statuses?per_page=1`)[0]; if (st?.state === "success") { production = { sha: d.sha, at: d.created_at }; break; } }
  if (production) { const s = ghRetry(`repos/${REPO}/commits/${production.sha}/statuses?per_page=50`); production.verified = s.some(x => x.context === "sod1820/post-deploy-canary" && x.state === "success"); }
  const isIn = sha => { try { git("merge-base", "--is-ancestor", sha, production.sha); return true; } catch { return false; } };
  let items = prs.map(p => {
    let facts;
    try { try { git("cat-file", "-e", p.head.sha); } catch { git("fetch", "-q", "origin", `pull/${p.number}/head`); } facts = gitFacts(cwd, main, p.head.sha); }
    catch { facts = { inMain: false, allPatchesInMain: false, absorbedPct: null, behind: null, historyUnavailable: true }; }
    const cr = readCheckRuns(page => ghRetry(`repos/${REPO}/commits/${p.head.sha}/check-runs?per_page=100&page=${page}`));
    const detail = ghRetry(`repos/${REPO}/pulls/${p.number}`);
    const rel = relationsOf(p.body);
    const stackedOn = p.base.ref !== "main" ? prs.find(o => o.head.ref === p.base.ref)?.number : null;
    return { kind: "pr", number: p.number, label: `#${p.number}`, title: p.title, draft: p.draft, branch: p.head.ref, head: p.head.sha.slice(0, 12), headFull: p.head.sha, headTime: facts.headTime,
      updatedAt: p.updated_at, idleDays: Math.floor((now - Date.parse(p.updated_at)) / 864e5), mergeable: detail.mergeable_state, body: p.body || "",
      dependsOn: [...new Set([...rel.dependsOn, ...rel.continues, ...(stackedOn ? [stackedOn] : [])])],
      checks: cr.runs, checksIncomplete: cr.incomplete, ...facts,
      inProduction: production ? isIn(p.head.sha) : false, inProductionVerified: Boolean(production?.verified) && (production ? isIn(p.head.sha) : false) };
  });
  const prHeads = new Set(prs.map(p => p.head.ref));
  const since = Math.floor(now / 1000) - RECENT_BRANCH_DAYS * 86400;
  for (const line of git("for-each-ref", "refs/remotes/origin", "--format=%(refname:lstrip=3)\t%(objectname)\t%(committerdate:unix)").split("\n")) {
    const [name, sha, t] = line.split("\t");
    if (!name || name === "HEAD" || name === "main" || isPreservationRef(name) || prHeads.has(name) || Number(t) < since) continue;
    let facts; try { facts = gitFacts(cwd, main, sha); } catch { facts = { inMain: false, allPatchesInMain: false, absorbedPct: null, behind: null, historyUnavailable: true, files: [] }; }
    if (facts.inMain) continue;
    items.push({ kind: "branch", label: name, branch: name, head: sha.slice(0, 12), headFull: sha, idleDays: Math.floor((now / 1000 - Number(t)) / 86400), ...facts, checks: [] });
  }
  // Items git could not read (a shallow clone has no merge base for them): ask GitHub (read-only GET) which files they touch, and whether they are already inside main.
  const cacheFile = (() => { try { return join(gateDirs(cwd).board, "files-cache.json"); } catch { return null; } })();
  const cacheData = (() => { try { return JSON.parse(readFileSync(cacheFile, "utf8")); } catch { return {}; } })();
  const fr = resolveUnknownFiles(items, { api: path => gh(path), repo: REPO, main: "main", cache: { get: k => cacheData[k], set: (k, v) => { cacheData[k] = v; } }, maxCalls: 120 });
  try { if (cacheFile && fr.calls) { mkdirSync(dirname(cacheFile), { recursive: true }); writeFileSync(cacheFile, JSON.stringify(cacheData)); } } catch { /* a cache that cannot be written only costs time */ }
  items = fr.items.map(it => it.filesBasis === "in-main-api" ? { ...it, historyUnavailable: false, inMain: true, allPatchesInMain: true } : it).filter(it => !(it.kind === "branch" && it.filesBasis === "in-main-api"));
  const filesResolution = { ...fr.count, unresolvedLabels: fr.unresolved };
  const wl = worklogFile ? readWorklog(worklogFile) : { rows: null };
  const rows = wl.rows;
  const exportMeta = wl.meta || null, exportProblem = wl.integrity === "mismatch" ? "ייצוא היומן פגום: מספר השורות או הגיבוב שלהן אינם תואמים לשורת הביקורת של המסד (העתקה שלא נאמנה או קובץ חתוך). לא נקרא; להריץ שוב ולהעביר את הקובץ שהכלי שמר." : null;
  let actionMap = null; try { actionMap = JSON.parse(readFileSync(join(cwd, "docs/site-action-map-2029.json"), "utf8")); } catch { /* meaning overlap then uses files and imports only */ }
  return { readAt: new Date(now).toISOString(), main: main.slice(0, 9), required, production, mergedSupersedes, items, rows, worklogAt: wl.at || null, exportMeta, exportProblem, actionMap, cwd, filesResolution };
}

// A work-log export counts only if it is a non-empty list of rows with timestamps. An error object, an empty list or a truncated
// file is "unread": silence from the log must never read as "nobody owns anything".
export function normalizeRows(raw) {
  const rows = Array.isArray(raw) ? raw : (raw && (raw.result || raw.rows));
  if (!Array.isArray(rows) || rows.length === 0) return null;
  return rows.every(r => r && typeof r === "object" && Number.isFinite(Date.parse(r.created_at))) ? rows : null;
}

// B1 (ZURIEL 2.12.2026): the export reaches the gate WITHOUT hand copying. A result too large for the conversation is saved by the Supabase tool to a file
// whose body is {"result":"...<untrusted-data-ID>[rows]</untrusted-data-ID>..."}; the gate reads that file as it is. A plain JSON list (the previous format) still works.
export function exportPayload(text) {
  let raw = JSON.parse(text);
  if (raw && typeof raw === "object" && !Array.isArray(raw) && typeof raw.result === "string") {
    // The tag that opens the DATA is the one followed by the JSON itself (the preamble also names the tag, followed by prose); the closing tag carries the same id.
    const m = raw.result.match(/<untrusted-data-([^>]+)>\s*([\[{][\s\S]*?)\s*<\/untrusted-data-\1>/);
    raw = m ? JSON.parse(m[2]) : null;
  }
  return raw;
}

// A focused export ends with one meta row computed by the database over the rows it returned: their count and a digest of their content. A copy that dropped,
// added or altered a row (a hand transcription, a truncated file) cannot reproduce it, so it is "unread", never "read with a gap". Full legacy exports have no meta row.
export const EXPORT_META_KEY = "__EXPORT_META__";
const ROW_SEP = "\x1f";
const rowDigestText = r => [r.id, r.task_key, r.from_actor, r.status, r.topic, r.what_we_did, r.open_threads, r.assignment_scope].filter(v => v !== null && v !== undefined).map(String).join(ROW_SEP);
// A row can be exported twice under one id (the latest row of its group, and again in full as an approval or a parked row), so equal ids are ordered by their own hash:
// the database and this function must agree on the order of ties, or a valid export reads as damaged.
export function exportDigest(rows) {
  const parts = rows.map(r => ({ id: String(r.id), h: createHash("md5").update(rowDigestText(r), "utf8").digest("hex") })).sort((x, y) => x.id < y.id ? -1 : x.id > y.id ? 1 : x.h < y.h ? -1 : x.h > y.h ? 1 : 0);
  return createHash("md5").update(parts.map(x => x.h).join(""), "utf8").digest("hex");
}
export function verifyExport(rows) {
  if (!Array.isArray(rows)) return { rows: null };
  const meta = rows.find(r => r && r.task_key === EXPORT_META_KEY);
  if (!meta) return { rows, meta: null };
  const body = rows.filter(r => r !== meta);
  const f = String(meta.what_we_did || ""), n = Number((f.match(/(?:^|;)n=(\d+)/) || [])[1]), digest = (f.match(/(?:^|;)digest=([0-9a-f]{32})/) || [])[1];
  let keys = null; try { keys = JSON.parse(meta.open_threads); if (!Array.isArray(keys)) keys = null; } catch { keys = null; }
  if (!Number.isInteger(n) || n !== body.length || !digest || digest !== exportDigest(body) || !keys) return { rows: null, integrity: "mismatch" };
  return { rows: body, meta: { mode: (f.match(/(?:^|;)mode=(\w+)/) || [])[1] || "focused", keys: new Set(keys), n, at: meta.created_at } };
}
// A focused export only holds the rows that mention the open work it was built for: a PR or branch it does not know has an unread owner, not "no owner".
export function exportCoversItems(meta, items) {
  if (!meta) return { ok: true, missing: [] };
  const missing = (items || []).filter(it => !((it.branch && meta.keys.has(it.branch)) || (it.number && meta.keys.has(`#${it.number}`)))).map(it => it.label || it.branch);
  return { ok: !missing.length, missing };
}

export function readWorklog(file) {
  try {
    const at = statSync(file).mtime.toISOString();
    const rows = normalizeRows(exportPayload(readFileSync(file, "utf8")));
    const v = verifyExport(rows);
    return v.rows ? { rows: v.rows, meta: v.meta || null, at } : { rows: null, integrity: v.integrity || null };
  } catch { return { rows: null }; }
}

// The focused export: the same per-task rows as the full export, kept only when the log can matter to a decision of the gate:
//   a claim (the group's latest status is claim-like: the gate's activeClaims reads exactly that), the task being written,
//   a row that names an open PR or recent branch (the owner record), the recorded approvals and the freeze. It is a superset of what ownerRecord,
//   activeClaims and the approval gate read, built from the SAME columns, so no overlap the gate could see is dropped.
export function focusedWorklogQuery({ keys, taskKey = null }) {
  const list = [...new Set(keys || [])].filter(Boolean).sort();
  const body = WORKLOG_QUERY.split("\n").filter(l => !l.startsWith("--")).join("\n").trim().replace(/;\s*$/, "");
  const taskCond = taskKey ? "x.task_key = $t$" + String(taskKey).replace(/\$/g, "") + "$t$ or " : "";
  // The pattern is built INSIDE the query from the one key list below (PR numbers by number, branches escaped), so the list that the gate later checks for coverage and the pattern cannot differ.
  const esc = "regexp_replace(key, '([.*+?^$and{}()|\\[\\]\\\\])', '\\\\\\1', 'g')".replace("$and", "$");
  return [
    "-- READ ONLY, FOCUSED (B1, 2.12.2026). The result is saved to a file by the tool when it is large; pass that file as --worklog, no copying.",
    "-- The last row is the export's own integrity row (count + digest of the rows); a damaged copy is refused by the gate.",
    "with x as (" + body + "),",
    "k as (select jsonb_array_elements_text($j$" + JSON.stringify(list) + "$j$::jsonb) key),",
    "pat as (select coalesce('(' || string_agg(case when key ~ '^#[0-9]{3,5}$' then key || '(?![0-9])' else " + esc + " end, '|') || ')', '(?!x)x') p from k),",
    "f as (select x.* from x where x.status = '" + APPROVAL_STATUS + "' or x.task_key = '" + FREEZE_TASK_KEY + "' or " + taskCond + "x.status ~* '(^|[^A-Za-z_])(IN_PROGRESS|BEFORE|CLAIM|WORKING)|בעבודה'",
    "  or (coalesce(x.topic,'')||E'\\n'||coalesce(x.what_we_did,'')||E'\\n'||coalesce(x.open_threads,'')||E'\\n'||coalesce(x.assignment_scope,'')) ~ (select p from pat)),",
    "d as (select count(*) n, coalesce(md5(string_agg(md5(concat_ws(E'\\x1f', f.id::text, f.task_key, f.from_actor, f.status, f.topic, f.what_we_did, f.open_threads, f.assignment_scope)), '' order by f.id::text, md5(concat_ws(E'\\x1f', f.id::text, f.task_key, f.from_actor, f.status, f.topic, f.what_we_did, f.open_threads, f.assignment_scope)))), md5('')) digest from f)",
    "select f.* from f",
    "union all",
    "select '00000000-0000-4000-8000-000000000000'::uuid, '" + EXPORT_META_KEY + "', 'GATE', now(), now(), array[]::uuid[], null, null::boolean, 'EXPORT_META', 'focused',",
    "  'n='||d.n||';digest='||d.digest||';mode=focused', (select jsonb_agg(key order by key)::text from k), null from d;",
  ].join("\n");
}
// Keys of the open work, from GitHub and git only (the same sources as the board, without reading checks).
export function liveKeys({ cwd = process.cwd(), now = Date.now() } = {}) {
  const git = (...a) => run("git", a, cwd);
  git("fetch", "-q", "--no-tags", "origin");
  const keys = new Set();
  for (let p = 1; p < 10; p++) { const l = ghRetry(`repos/${REPO}/pulls?state=open&per_page=100&page=${p}`); l.forEach(x => { keys.add(`#${x.number}`); keys.add(x.head.ref); }); if (l.length < 100) break; }
  const since = Math.floor(now / 1000) - RECENT_BRANCH_DAYS * 86400;
  for (const line of git("for-each-ref", "refs/remotes/origin", "--format=%(refname:lstrip=3)\t%(committerdate:unix)").split("\n")) {
    const [name, t] = line.split("\t"); if (name && name !== "HEAD" && name !== "main" && !isPreservationRef(name) && Number(t) >= since) keys.add(name);
  }
  return [...keys];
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
    const cr = readCheckRuns(page => ghRetry(`repos/${REPO}/commits/${p.head.sha}/check-runs?per_page=100&page=${page}`));
    items.push({ kind: "pr", number: p.number, label: `#${p.number}`, title: p.title, branch: p.head.ref, head: p.head.sha.slice(0, 12), headFull: p.head.sha, body: p.body || "",
      idleDays: Math.floor((now - Date.parse(p.updated_at)) / 864e5), mergeable: "unknown", dependsOn: relationsOf(p.body).dependsOn, ...facts, files,
      checks: cr.runs, checksIncomplete: cr.incomplete });
  }
  return { readAt: new Date(now).toISOString(), main: main.slice(0, 9), required, production: null, mergedSupersedes: {}, items, rows: null, cwd };
}

// State lives in git directories, never in the work tree: the picture is shared by all worktrees of a clone (common dir); a task
// declaration belongs to one worktree (its own git dir), so two worktrees are two agents with two declarations.
export function gateDirs(cwd = process.cwd()) {
  const g = (...a) => run("git", a, cwd);
  return { board: join(resolve(cwd, g("rev-parse", "--git-common-dir")), "closure-gate"), task: join(g("rev-parse", "--absolute-git-dir"), "closure-gate") };
}

// Merge receipts (ZURIEL 2.12.2026, after the #1650 merge ran although the gate had answered COORDINATION_UNVERIFIED): every `--merge-check` leaves the LAST verdict it gave
// for a PR in the shared gate directory, READY or not. The merge guard in the Claude hook (scripts/closure-gate-hook-2029.mjs) lets a merge through only when the last
// receipt of that PR is APPROVAL_READY for the exact head being merged, from an export no older than the approval limit, with no branch added since. Same directory and same
// hook as every other gate decision; no second mechanism.
export const MERGE_RECEIPT_FILE = "merge-receipts.json";
// Names of the remote branches (names only: a branch that moved is known to the export, a branch that appeared is not). null when git cannot answer.
export function remoteBranchNames(cwd = process.cwd()) {
  try { return run("git", ["ls-remote", "--heads", "origin"], cwd).split("\n").filter(Boolean).map(l => l.split("\t")[1]?.replace(/^refs\/heads\//, "")).filter(Boolean).sort(); } catch { return null; }
}
export function mergeReceiptOf({ number, givenHead = null, item = null, verdict, exit, worklogAt = null, branches = null, now = Date.now() }) {
  return { number, givenHead, headFull: item?.headFull || null, verdict, exit, worklogAt, branches, at: new Date(now).toISOString() };
}
export function readMergeReceipts(dir) { try { return JSON.parse(readFileSync(join(dir, MERGE_RECEIPT_FILE), "utf8")) || {}; } catch { return {}; } }
export function writeMergeReceipt(dir, receipt) {
  mkdirSync(dir, { recursive: true });
  const all = readMergeReceipts(dir); all[String(receipt.number)] = receipt;   // the latest answer replaces the earlier one, READY or not
  writeFileSync(join(dir, MERGE_RECEIPT_FILE), JSON.stringify(all));
}

// Enforcement mode of the LOCAL hooks (ZURIEL 2.12.2026): off = report only (never blocks local work), on = block per law v19 §95.
// The one switch the git hooks and the CI step already read: git config closure-gate.enforce true, or CLOSURE_GATE_ENFORCE=1.
export function enforcing(cwd = process.cwd(), env = process.env) {
  if (env.CLOSURE_GATE_ENFORCE === "1") return true;
  try { return run("git", ["config", "--get", "closure-gate.enforce"], cwd) === "true"; } catch { return false; }
}
// Branches whose remote head moved after the picture was read (one for-each-ref call); null when git cannot answer.
export function boardDrift(root, board) {
  let refs;
  try { refs = new Map(run("git", ["for-each-ref", "refs/remotes/origin", "--format=%(refname:lstrip=3) %(objectname)"], root).split("\n").filter(Boolean).map(l => l.split(" "))); } catch { return null; }
  return (board?.items || []).filter(i => i.branch && refs.has(i.branch) && !refs.get(i.branch).startsWith(i.head)).map(i => i.branch);
}
// Session start shows the local picture instead of re-reading GitHub (a cold read takes about a minute) while the picture is still within the
// heaviest hook tier: not older than REUSE_MINUTES, the same main on the remote, and a work-log read that is itself not older than that.
// Tracked branches that moved on the remote do NOT trigger a re-read here (a busy repository would never reuse): they are LISTED as a warning,
// and the hooks still require a picture with no moved branch before a branch, a commit or a push. A shown picture is never re-stamped
// (readAt stays), so showing it cannot make anything look fresher than it is.
export const REUSE_MINUTES = 30;
export function boardReusable(board, { now = Date.now(), main = null, drift = null } = {}) {
  const age = t => (t && Number.isFinite(Date.parse(t))) ? (now - Date.parse(t)) / 6e4 : Infinity;
  if (!board || board.v !== 2 || !Array.isArray(board.items)) return { reuse: false, why: "no picture in the current format" };
  const ageMin = age(board.readAt);
  if (!(ageMin <= REUSE_MINUTES)) return { reuse: false, why: "the picture is older than " + REUSE_MINUTES + " minutes" };
  if (!main || board.main !== main) return { reuse: false, why: "main moved since the picture" };
  if (!Array.isArray(drift)) return { reuse: false, why: "branch heads could not be read" };
  if (board.worklogOk && !(age(board.worklogAt) <= REUSE_MINUTES)) return { reuse: false, why: "the work-log read is older than " + REUSE_MINUTES + " minutes" };
  return { reuse: true, ageMin: Math.floor(ageMin), moved: drift };
}

export function evaluate(state, { now = Date.now() } = {}) {
  const coverage = exportCoversItems(state.exportMeta || null, state.items || []);
  const worklogOk = normalizeRows(state.rows) !== null && coverage.ok;
  const ctx = { worklogOk, rows: state.rows || [], required: state.required || [], mergedSupersedes: state.mergedSupersedes || {}, openNumbers: new Set(state.items.filter(i => i.kind === "pr").map(i => i.number)) };
  const items = state.items.map(it => ({ ...it, ...classifyItem(it, ctx) }));
  const claims = worklogOk ? activeClaims(state.rows, { now }) : [];
  const approvals = worklogOk ? Object.fromEntries(state.rows.filter(r => r.status === APPROVAL_STATUS).map(r => [r.id, r])) : {};
  const freezeRow = worklogOk ? state.rows.filter(r => r.task_key === FREEZE_TASK_KEY).sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))[0] : null;
  const freeze = freezeRow ? { active: !/LIFTED/i.test(freezeRow.status || ""), since: freezeRow.created_at, id: freezeRow.id } : { active: null };
  return { ...state, worklogOk, items, claims, approvals, freeze, exportGap: coverage.ok ? [] : coverage.missing };
}

// ── CLI ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
function arg(argv, name, fallback = null) { const i = argv.indexOf(name); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : fallback; }
function listAfter(argv, name) { const i = argv.indexOf(name); if (i < 0) return []; const out = []; for (let j = i + 1; j < argv.length && !argv[j].startsWith("--"); j++) out.push(argv[j]); return out; }
function loadState(argv) {
  if (argv[0] === "--pr" && !arg(argv, "--state")) return readPrLight(Number(argv[1]));
  const file = arg(argv, "--state");
  if (file) { const s = JSON.parse(readFileSync(file, "utf8")); const wl = arg(argv, "--worklog"); if (wl) { const r = readWorklog(wl); s.rows = r.rows; s.worklogAt = r.at || null; s.exportMeta = r.meta || null; s.exportProblem = r.integrity === "mismatch" ? "ייצוא היומן פגום" : null; } else if (!("rows" in s)) s.rows = null; return s; }
  return readLiveState({ worklogFile: arg(argv, "--worklog") });
}
function printBoard(e) {
  console.log(`שער סגירה · main ${e.main} · ייצור ${e.production?.sha?.slice(0, 9) || "לא נקרא"}${e.production ? (e.production.verified ? " (קנרית עברה)" : " (קנרית לא אומתה)") : ""} · ${e.items.length} פריטי עבודה · יומן: ${e.worklogOk ? "נקרא" : "לא נקרא (COORDINATION_UNVERIFIED)"}`);
  if (e.filesResolution) { const f = e.filesResolution, api = f["pr-api"] + f["compare-api"] + f["in-main-api"]; if (api || f.unresolved) console.log(`  רשימות קבצים: ${f.git} מ־git · ${api} נפתרו דרך GitHub (קריאה בלבד)${f.unresolved ? ` · ${f.unresolved} לא נפתרו (נשפטים כל אחד לגופו: אזכור נתיב בטקסט שלו חוסם, השאר "לא אומת", לא חוסמים ולא מאושרים)` : ""}`); }
  if (e.freeze.active) console.log(`הקפאה פעילה מ־${e.freeze.since}: אין פתיחת עבודה חדשה שאינה חיונית.`);
  for (const k of Object.keys(CLASSES)) {
    const list = e.items.filter(i => i.cls === k); if (!list.length) continue;
    console.log(`\n${CLASSES[k].he} (${list.length}) → ${CLASSES[k].action}`);
    for (const i of list.slice(0, 25)) console.log(`  ${i.label} · ${STAGE_HE[i.stage]} · ${i.branch} · ${i.reasons[0] || ""}${i.owner ? ` · בעלים: ${i.owner.actor}/${i.owner.taskKey}` : ""}`);
  }
}
// CONTINUITY at session start (ZURIEL 4.12.2026): holders that look abandoned (quiet for the continuation window, by the export; the server proves it again before anything is written), so a new
// session opened for the same work finds the way in without anyone declaring an abandonment. Information only; the gate decisions are not touched.
export function quietHolders(claims, { now = Date.now(), policy = undefined, actor = null } = {}) {
  const q = leasePolicy(policy || {}).continueQuietMinutes;
  return (claims || []).filter(c => (!actor || c.actor === actor) && Number.isFinite(Date.parse(c.at)) && (now - Date.parse(c.at)) / 6e4 >= q).map(c => ({ taskKey: c.taskKey, actor: c.actor, session: c.session || null, ageMin: Math.round((now - Date.parse(c.at)) / 6e4), branches: c.branches || [] }));
}
function printContinuity(e) {
  if (!e?.worklogOk) return;
  const q = quietHolders(e.claims, { actor: "CLAUDE" }).slice(0, 5);
  if (q.length) console.log(`המשכיות: ${q.length} טענות של CLAUDE שקטות (${q.map(x => `${x.taskKey} ${x.ageMin >= 120 ? Math.round(x.ageMin / 60) + "ש׳" : x.ageMin + "ד׳"}`).join(", ")}). לפתוח סשן להמשך אותה משימה: node scripts/closure-gate-2029.mjs --lease continue --task <מפתח> --session <סשן> (קריאה בלבד; השרת מוכיח שקט לפני שנכתב דבר)`);
}
function printStartTail(worklogOk, e = null) {
  const on = enforcing();
  console.log(`\nלפני כתיבה: node scripts/closure-gate-2029.mjs --scope <קבצים> --task <task_key> --actor <CLAUDE|GPT> --worklog <קובץ>`);
  console.log(`מצב השער המקומי (Hooks): ${on ? "אכיפה: פעולה שהשער עוצר נחסמת" : "דיווח: פעולה שהשער היה עוצר מדווחת ואינה נחסמת. דחיפה ל־main נחסמת תמיד"}.`);
  if (!worklogOk) console.log((e?.exportProblem || (e?.exportGap?.length ? `הייצוא הממוקד אינו מכיר עבודה פתוחה חדשה (${e.exportGap.slice(0, 4).join(", ")}): להריץ שוב.` : "היומן לא נקרא: הרץ node scripts/closure-gate-2029.mjs --worklog-query --focus --task <key>, הרץ את ה־SQL בקריאה (Supabase execute_sql) והעבר ל־--worklog את הקובץ שהכלי שומר לתוצאה גדולה (בלי העתקה).")) + ` עד אז: COORDINATION_UNVERIFIED לכתיבה${on ? " (נעצרת)" : " (מדווח, לא נעצרת)"}.`);
}
// Session start (--start --cache): a valid picture is shown from the local copy; anything stale falls through to a fresh read.
function reuseBoard() {
  let root, board, heads;
  try {
    root = run("git", ["rev-parse", "--show-toplevel"]); board = JSON.parse(readFileSync(join(gateDirs(root).board, "board.json"), "utf8"));
    // the REMOTE's own heads (one cheap ls-remote), not the local remote-tracking refs, which are only as fresh as the last fetch
    heads = new Map(run("git", ["ls-remote", "--heads", "origin"], root).split("\n").filter(Boolean).map(l => { const [sha, ref] = l.split("\t"); return [String(ref).replace(/^refs\/heads\//, ""), sha]; }));
  } catch { return null; }
  const main = (heads.get("main") || "").slice(0, 9);
  const drift = (board.items || []).filter(i => i.branch && heads.has(i.branch) && !heads.get(i.branch).startsWith(i.head)).map(i => i.branch);
  const v = boardReusable(board, { main, drift });
  if (!v.reuse) return null;
  printBoard({ main: board.main, production: board.production || null, items: board.items.map(i => ({ ...i, reasons: i.reasons || [] })), worklogOk: board.worklogOk, freeze: board.freeze || { active: null } });
  console.log(`\nתמונת מצב קיימת בגיל ${v.ageMin} דקות נמצאה תקפה (אותו main בשרת, נבדק מול השרת) ולכן לא נקראה מחדש; הגיל שלה לא התחדש. לרענון: --start --cache --refresh.`);
  if (v.moved.length) console.log(`אזהרה: ${v.moved.length} ענפים שבתמונה השתנו בשרת מאז (${v.moved.slice(0, 4).join(", ")}${v.moved.length > 4 ? ", …" : ""}). התמונה מוצגת להתמצאות בלבד; לפני ענף, commit או push חובה --start --cache --refresh --worklog <קובץ>.`);
  printStartTail(board.worklogOk === true);
  return 0;
}
// Read a file at a git revision: { ok:false } when the revision cannot be read, { ok:true, text:null } when the file is absent there.
function readAtRef(root, ref, path) {
  try { run("git", ["rev-parse", "--verify", `${ref}^{commit}`], root); } catch { return { ok: false }; }
  try { return { ok: true, text: run("git", ["show", `${ref}:${path}`], root) }; } catch { return { ok: true, text: null }; }
}
const BASELINE_PATH = "scripts/capability-baseline-2029.json";
function workflowTexts(root) { const dir = join(root, ".github/workflows"), out = {}; try { for (const f of readdirSync(dir)) if (f.endsWith(".yml")) out[f] = readFileSync(join(dir, f), "utf8"); } catch { /* none */ } return out; }
function ghChecks(root, sha) {
  try {
    const slug = (run("git", ["remote", "get-url", "origin"], root).match(/([\w.-]+\/[\w.-]+?)(?:\.git)?$/) || [])[1]; if (!slug) return [];
    return JSON.parse(run("gh", ["api", `repos/${slug}/commits/${sha}/check-runs?per_page=100`, "--jq", ".check_runs|map({name,conclusion,status,head_sha})"], root));
  } catch { return []; }
}
// Proof that the cited tests PASSED on one exact commit: local runs on the clean tree at that commit, and the CI check runs reported for that sha.
function runProofOf(root, head, tests, { atHead, receipts }) {
  let clean = false; try { clean = atHead && run("git", ["status", "--porcelain"], root) === ""; } catch { /* unknown */ }
  const workflows = workflowTexts(root), read = p => { try { return readFileSync(join(root, p), "utf8"); } catch { return null; } };
  const local = atHead ? buildLocalRuns({ head, clean, tests, exec: (c, a) => spawnSync(c, a, { cwd: root, encoding: "utf8", timeout: 300000 }), kindOf: p => evidenceKind(read(p)) }) : {};
  for (const [t, r] of Object.entries(receipts || {})) if (!local[t] && r.head === head) local[t] = r;
  return { head, clean, local, checks: ghChecks(root, head), jobsOf: p => jobsMentioning(workflows, p) };
}
// The test files named in a PR body are read from the working tree, which is the PR head only when the checkout IS that head; otherwise the cited tests cannot be read
// and the inputs are reported missing (fail closed). Local run receipts left by --after on that exact head count as runs.
function capabilityOf(cwd, me, enforce) {
  let atHead = false; try { atHead = !!me?.headFull && run("git", ["rev-parse", "HEAD"], cwd) === me.headFull; } catch { /* no repository */ }
  const readJson = f => { try { return JSON.parse(readFileSync(join(cwd, f), "utf8")); } catch { return null; } };
  const readFile = atHead ? (f => { try { return readFileSync(join(cwd, f), "utf8"); } catch { return null; } }) : null;
  const base = readAtRef(cwd, "origin/main", BASELINE_PATH);
  let receipts = {}; try { const r = JSON.parse(readFileSync(join(gateDirs(cwd).board, "capability-runs.json"), "utf8")); if (r.head === me?.headFull) receipts = r.local || {}; } catch { /* none */ }
  const actionMap = atHead ? readJson("docs/site-action-map-2029.json") : null;
  const domainHit = Object.keys(domainsOfFiles(me?.files || [], actionMap)).length > 0;
  return { enforce, readFile, actionMap, baseline: atHead ? readJson(BASELINE_PATH) : null,
    baseBaseline: base.ok ? (base.text == null ? null : JSON.parse(base.text)) : undefined, readBase: p => readAtRef(cwd, "origin/main", p).text ?? null,
    runProof: domainHit && me?.headFull ? runProofOf(cwd, me.headFull, [], { atHead: false, receipts }) : undefined };
}
function afterOptions(argv, rows) {
  const rulesFile = arg(argv, "--rules"); let rules = null;
  if (rulesFile) { try { const raw = JSON.parse(readFileSync(rulesFile, "utf8")); rules = Array.isArray(raw) ? raw : (raw.result || raw.rows || null); } catch { rules = null; } }
  let root = process.cwd(); try { root = run("git", ["rev-parse", "--show-toplevel"]); } catch { /* not in a repository */ }
  const readJson = f => { try { return JSON.parse(readFileSync(join(root, f), "utf8")); } catch { return null; } };
  const baseRef = arg(argv, "--base") || "origin/main";
  // Files the work changed against the base: the closing block may name no board item, so the touched domains come from git itself (committed and uncommitted).
  let touchedFiles = null;
  try { touchedFiles = run("git", ["diff", "--name-only", `${baseRef}...HEAD`]).split("\n").filter(Boolean); } catch { /* base unavailable */ }
  if (touchedFiles) { try { touchedFiles = [...new Set([...touchedFiles, ...run("git", ["status", "--porcelain"]).split("\n").map(l => l.slice(3).replace(/^"|"$/g, "")).filter(Boolean)])]; } catch { /* keep the committed list */ } }
  const base = readAtRef(root, baseRef, BASELINE_PATH);
  return { rows, rules, fileExists: f => existsSync(join(root, f)), readFile: f => { try { return readFileSync(join(root, f), "utf8"); } catch { return null; } }, touchedFiles,
    actionMap: readJson("docs/site-action-map-2029.json"), capabilityBaseline: readJson(BASELINE_PATH), failClosed: true,
    baseBaseline: base.ok ? (base.text == null ? null : JSON.parse(base.text)) : undefined, readBase: p => readAtRef(root, baseRef, p).text ?? null,
    runProofFor: tests => { let head = null; try { head = run("git", ["rev-parse", "HEAD"], root); } catch { return null; } return runProofOf(root, head, tests, { atHead: true, receipts: null }); },
    headSha: (() => { try { return run("git", ["rev-parse", "HEAD"], root); } catch { return null; } })(), treeSha: (() => { try { return run("git", ["rev-parse", "HEAD^{tree}"], root); } catch { return null; } })(), preflight: { enforce: preflightEnforced(root), receipts: readPreflightReceipts(root) },
    overlapPolicy: leaseOptions(root)?.policy?.weakOverlapOpens ? { readBase: f => { const r = readAtRef(root, baseRef, f); return r.ok ? r.text : undefined; },
      readNow: f => { try { return readFileSync(join(root, f), "utf8"); } catch (err) { return err?.code === "ENOENT" ? null : undefined; } }, dependents: f => dependentsOf(root, [f]), fileExists: f => existsSync(join(root, f)) } : null };
}

// Test files that read the files of a scope (by path or module name), read from the repository's test directory: bounded, read-only.
function pinningTests(cwd, scope) {
  try {
    const dir = join(cwd, "test"); const tests = {};
    for (const f of readdirSync(dir)) if (/\.(?:test|browser)\.mjs$|\.test\.js$/.test(f)) { const st = statSync(join(dir, f)); if (st.size < 400_000) tests[`test/${f}`] = readFileSync(join(dir, f), "utf8"); }
    return testsPinning(scope.filter(p => /\.(?:jsx?|mjs|css|json)$/.test(p)), tests);
  } catch { return []; }
}

// Report-mode experiment: what the lease WOULD have decided, beside what the gate decided. One JSON line per decision in the local gate directory (never the log, never the repository).
export function shadowReport(cwd, actual, shadow, ctx) {
  const differs = actual.verdict !== shadow.verdict;
  const rec = { at: new Date().toISOString(), task: ctx.task, scope: ctx.scope, ttlHours: ctx.policy.ttlHours, graceMinutes: ctx.policy.graceMinutes, actual: actual.verdict, shadow: shadow.verdict, differs,
    unknownClaims: (shadow.rivalClaims || []).filter(c => c.lease?.state === "UNKNOWN").length, lapsedTaken: (shadow.takeovers || []).length };
  try { const d = gateDirs(cwd).board; mkdirSync(d, { recursive: true }); appendFileSync(join(d, "lease-shadow.jsonl"), JSON.stringify(rec) + "\n"); } catch { /* the experiment record is a convenience */ }
  console.log(`חכירה (צל, ללא השפעה): ${differs ? `היתה משנה ${actual.verdict} ל־${shadow.verdict}` : `אותה הכרעה (${shadow.verdict})`}${rec.unknownClaims ? ` · ${rec.unknownClaims} טענות במצב ״מידע חסר״` : ""}`);
  return rec;
}

function main(argv) {
  const mode = argv[0];
  if (mode === "--worklog-query") {
    if (argv.includes("--focus")) { console.log(focusedWorklogQuery({ keys: liveKeys(), taskKey: arg(argv, "--task") })); return 0; }
    console.log(WORKLOG_QUERY); return 0;
  }
  if (mode === "--after" && !arg(argv, "--worklog") && !arg(argv, "--state")) { const v = afterGate(readFileSync(argv[1], "utf8"), null, afterOptions(argv, null)); v.problems.forEach(p => console.log(p)); console.log(v.verdict === "OK" ? "בלוק הסגירה תקין." : "בלוק הסגירה חסר."); return v.exit; }
  if (mode === "--start" && argv.includes("--cache") && !argv.includes("--refresh") && !arg(argv, "--worklog") && !arg(argv, "--state")) { const r = reuseBoard(); if (r !== null) return r; }
  if (mode === "--ci-learn") {
    // Read-only lens on the CI history (scripts/lib/ciFailureFamilies2029.mjs): `--ci-learn <export.json>` reads a saved collection; `--ci-learn --fetch [--runs N]` collects with `gh api`.
    const file = argv[1] && !argv[1].startsWith("--") ? argv[1] : null; let data;
    try { data = file ? JSON.parse(readFileSync(file, "utf8")) : argv.includes("--fetch") ? collectHistory({ json: p => JSON.parse(run("gh", ["api", p])), text: p => run("gh", ["api", p]) }, { repo: REPO, limit: Number(arg(argv, "--runs", "300")) }) : null; } catch (err) { console.log(`הקריאה נכשלה: ${String(err.message || err).slice(0, 120)}`); return 1; }
    if (!data && argv.includes("--preflight")) { const fl = listAfter(argv, "--preflight").map(norm); const pf = preflightFor(fl); if (!pf.length) console.log("אין בדיקה מקדימה ממוקדת לקבצים האלה (CI הוא הבדיקה הראשונה)."); for (const c of pf) console.log(`  ${c.id}: ${c.run} · כ־${c.seconds} שניות${c.needs ? ` · דורש ${c.needs}` : ""} · ${c.why}\n    שורה לבלוק הסגירה: בדיקה מקדימה: ${c.id} · PASSED@<sha הראש>`);
      if (argv.includes("--run") && pf.length) {   // the gate runs the checks itself and leaves a receipt per check (head, clean tree, command, exit, output hash)
        const cwd = process.cwd(); const dirty = run("git", ["status", "--porcelain"], cwd) !== "";
        if (dirty) console.log("  אזהרה: העץ אינו נקי. הקבלה תירשם כ־clean=false ואינה נחשבת ראיה לקומיט; לקמט קודם ואז להריץ.");
        for (const r of runPreflightChecks(cwd, pf)) console.log(`  קבלה ${r.id}: ${r.exit === 0 ? "PASSED" : "FAILED (exit " + r.exit + ")"}@${String(r.head).slice(0, 9)}${r.clean ? "" : " · עץ לא נקי"}${r.exit === 0 ? "" : "\n" + r.outputTail}`);
      } else if (pf.length) console.log("  להרצה בידי השער עם קבלה: הוסף --run (העץ צריך להיות נקי, אחרי commit).");
      return 0; }
    if (!data) { console.log("שימוש: --ci-learn <קובץ.json> | --ci-learn --fetch [--runs N] [--save קובץ] | --ci-learn --preflight <קבצים>"); return 1; }
    if (arg(argv, "--save")) writeFileSync(arg(argv, "--save"), JSON.stringify(data));
    const a = analyze(data); reportLines(a).forEach(l => console.log(l));
    console.log("כללים (לפי מספר עבודות):"); for (const [id, r] of Object.entries(a.rules)) console.log(`  ${String(r.jobs).padStart(3)} ${id} · ${r.family} · ${r.minutes} דקות · נקודת מניעה: ${r.at}`);
    return 0;
  }
  const e = evaluate(loadState(argv));
  if (mode === "--start") {
    printBoard(e);
    if (argv.includes("--cache")) {
      const dir = gateDirs().board; mkdirSync(dir, { recursive: true });
      const items = e.items.map(i => ({ kind: i.kind, label: i.label, number: i.number ?? null, branch: i.branch, head: i.head, cls: i.cls, stage: i.stage, reasons: (i.reasons || []).slice(0, 1), files: i.files || [], filesBasis: i.filesBasis || null, filesPartial: i.filesPartial || false, title: String(i.title || "").slice(0, 200), body: String(i.body || "").slice(0, 1500), owner: i.owner ? { taskKey: i.owner.taskKey, actor: i.owner.actor } : null }));
      const production = e.production ? { sha: String(e.production.sha).slice(0, 9), verified: e.production.verified } : null;
      writeFileSync(join(dir, "board.json"), JSON.stringify({ v: 2, production, readAt: e.readAt, main: e.main, worklogOk: e.worklogOk, worklogAt: e.worklogAt || null, items, claims: e.claims, approvals: e.approvals, freeze: e.freeze }));
      console.log(`נכתבה תמונת מצב לשערים המקומיים (${items.length} פריטים, יומן ${e.worklogOk ? "נקרא" : "לא נקרא"}).`);
    }
    printContinuity(e);
    printStartTail(e.worklogOk, e);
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
    const root = run("git", ["rev-parse", "--show-toplevel"]), target = resolve(process.cwd(), argv[1]), rel = relative(root, target);
    if (rel.startsWith("..") || isAbsolute(rel) || rel.startsWith(".git") || !/\.js$/.test(rel)) { console.log("--snapshot כותב רק קובץ ‎.js‎ בתוך המאגר (לא ב־.git ולא מחוצה לו)"); return 1; }
    mkdirSync(dirname(target), { recursive: true });   // inside the repository, validated above
    writeFileSync(target, `// Generated by scripts/closure-gate-2029.mjs --snapshot. A picture of open work for /admin; the authority stays in the work log, GitHub and ZURIEL.\nexport const CLOSURE_BOARD = Object.freeze(${JSON.stringify(out)});\n`);
    console.log(`נכתב ${argv[1]} (${prs.length} פריטים)`); return 0;
  }
  if (mode === "--lease") {
    const sub = argv[1], cwd = e.cwd || process.cwd(), L = leaseOptions(cwd, process.env, { force: true, claims: e.claims, worklogAt: e.worklogAt }), on = leaseEnabled(cwd);
    const task = arg(argv, "--task"), actor = arg(argv, "--actor", "CLAUDE"), session = arg(argv, "--session") || process.env.CLOSURE_GATE_SESSION || null, claimId = arg(argv, "--claim-id");
    const scope = listAfter(argv, "--scope").map(norm), claims = withLeases(e.claims || [], { activity: L.activity, policy: L.policy });
    if (sub === "replay-query") { console.log(LEASE_EXPERIMENT_QUERY); return 0; }
    let branch = arg(argv, "--branch"), head = null; try { branch = branch || run("git", ["rev-parse", "--abbrev-ref", "HEAD"], cwd); head = run("git", ["rev-parse", "HEAD"], cwd); } catch { /* no repository */ }
    console.log(`חכירת בעלות: ${on ? "פעילה (מתג דלוק)" : leaseMode(cwd) === "shadow" ? "צל (מדידה בלבד, אינה משנה הכרעה)" : "כבויה (לא מופעלת בשער; הפקודות כאן מידע והכנת שורות בלבד)"} · TTL ${L.policy.ttlHours} שעות + ${L.policy.graceMinutes} דקות`);
    if (sub === "status") {
      for (const c of claims) console.log(`  ${c.lease.state.padEnd(7)} ${c.actor}/${c.taskKey}${c.session ? "/" + c.session : ""} · דור ${c.gen ?? "—"} · סימן חיים אחרון ${c.lease.lastSignalAt || "—"} (${c.lease.by}) · פוקעת ${c.lease.expiresAt || "—"}${c.lease.why ? ` · מידע חסר: ${c.lease.why}` : ""}`);
      if (!claims.length) console.log("  אין טענות פעילות ביומן"); return 0;
    }
    if (sub === "continue") {
      // CONTINUATION FROM A NEW SESSION (ZURIEL 4.12.2026). Read only: it classifies the holders this session could continue, shows the brief built from durable things, and prints the ONE server call
      // that does it. The server re-proves the silence (log and git) itself; nothing here is a proof, and nothing is written.
      if (!session) { console.log("--lease continue דורש --session (או CLOSURE_GATE_SESSION): בלי זהות סשן אין המשכה"); return 1; }
      const mineNow = claims.filter(c => c.actor === actor && c.session === session && (!task || c.taskKey === task));
      const cands = claims.filter(c => !mineNow.includes(c) && (!task || c.taskKey === task) && (!scope.length || c.paths.some(p => scope.some(q => overlaps(p, q)))));
      if (!cands.length) { console.log(mineNow.length ? "יש לסשן הזה חכירה משלו: חידוש, לא המשכה" : "אין טענה פתוחה שאפשר להמשיך (בדוק --task או --scope)"); return mineNow.length ? 0 : 3; }
      let exit = 0;
      for (const c of cands) {
        const act = { ...L.activity }; const d = continuation(c, { caller: { actor, session }, activity: act, policy: L.policy });
        console.log(`${d.verdict} · ${c.actor}/${c.taskKey}${c.session ? "/" + c.session : ""} · ${d.why}`);
        if (!d.allow) { exit = Math.max(exit, d.verdict === "STILL_ACTIVE" || d.verdict === "WAIT_FOR_LAPSE" ? 3 : 4); continue; }
        const b = continuationBrief({ claim: c, rows: e.rows || [] }); b.lines.forEach(l => console.log(`  ${l}`)); b.caveats.forEach(l => console.log(`  שים לב: ${l}`));
        console.log(`  הקריאה לשרת (השרת מוכיח שקט ביומן ובענף, ואם אינו יכול — מסרב):\n    select public.closure_takeover_scope('${c.id}', '${c.taskKey}', '${(c.branches || [])[0] || branch || ""}', '${String(head || "").slice(0, 10)}');`);
        console.log(`  אחר כך: --declare עם --claim-id של השורה החדשה, וממשיכים מהענף של המחזיק הקודם (לא דורסים אותו). הסשן הישן שיחזור יקבל SUPERSEDED, ענף הצלה, ולא יכתוב.`);
      }
      return exit;
    }
    if (sub === "rescue") { const r = rescuePlan({ taskKey: task, session, head, unpushed: 1, dirty: false }); console.log(`  ענף הצלה (חדש, לא נדחף לענף של אחר): ${r.ref}`); r.commands.forEach(c => console.log(`    ${c}`)); r.rules.forEach(x => console.log(`  ${x}`)); return 0; }
    if (sub === "revalidate") {
      if (!task) { console.log("--lease revalidate דורש --task"); return 1; }
      let unpushed = 0, dirty = false;
      try { unpushed = Number(run("git", ["rev-list", "--count", `origin/${branch}..HEAD`], cwd)); } catch { /* branch not on the remote: everything is unpushed */ unpushed = branch ? Number(run("git", ["rev-list", "--count", "origin/main..HEAD"], cwd)) : 0; }
      try { dirty = run("git", ["status", "--porcelain"], cwd) !== ""; } catch { /* unknown */ }
      // Fresh ownership (gap 2): from a log export that is fresh, my lease is the current generation and nothing names it as taken over; a legacy claim without a generation cannot be verified.
      const v = freshOwnership({ claims, taskKey: task, actor, session, claimId, overlaps, exportAt: e.worklogAt, policy: L.policy, unpushed, dirty, branch, head });
      console.log(`אימות מחדש: ${v.verdict}`); (v.instructions || []).forEach(i => console.log(`  ${i}`)); return v.exit;
    }
    if (["claim", "renew", "release", "takeover"].includes(sub)) {
      if (!task) { console.log(`--lease ${sub} דורש --task`); return 1; }
      console.log(`  ${sub}: אין כתיבה ישירה ליומן. הקריאה לנקודת הכניסה הצרה בשרת (קיימת רק אחרי החלת ה־SQL באישור נפרד; עד אז החכירה כבויה והבעלות נקבעת בשורות BEFORE/AFTER הפסיביות הקנוניות):`);
      console.log(`    ${leaseCall(sub, { taskKey: task, scope, branch, head, claimId, lapsedId: claimId })}`); return 0;
    }
    console.log("שימוש: --lease status | continue | revalidate | rescue | replay-query | claim | renew | release | takeover  [--task K --actor A --session S --scope <נתיבים> --branch b --claim-id id]"); return 1;
  }
  if (mode === "--declare") {
    const scope = listAfter(argv, "--scope").map(norm), task = arg(argv, "--task"), actor = arg(argv, "--actor"), m = arg(argv, "--mode", "WRITE");
    if (!task || !actor || (!scope.length && m !== "READ_ONLY")) { console.log("--declare דורש --task, --actor ו־--scope (או --mode READ_ONLY)"); return 1; }
    const cwd = e.cwd || process.cwd(), session = arg(argv, "--session") || process.env.CLOSURE_GATE_SESSION || null, claimId = arg(argv, "--claim-id");
    let current = null; try { current = run("git", ["rev-parse", "--abbrev-ref", "HEAD"], cwd); } catch { /* detached or no repository */ }
    const branch = arg(argv, "--branch") || current;
    // Strict ownership: a declaration over a task_key that someone holds must bring the claim id or session of the claim it continues.
    const allFiles = [...new Set([...scope, ...e.items.flatMap(i => i.files || [])])], shadowing = leaseMode(cwd) === "shadow", lease = leaseOptions(cwd, process.env, { claims: e.claims, worklogAt: e.worklogAt });
    const imports = importsOf(cwd, allFiles), textImports = importsTextOnlyOf(cwd, allFiles), shadowLease = shadowing ? leaseOptions(cwd, process.env, { force: true, claims: e.claims, worklogAt: e.worklogAt }) : null, proofs = overlapProofs(cwd, scope, e.items, { imports, textImports, surfaces: surfaceIndex(e.actionMap) }, lease || shadowLease);
    const v = scopeGate({ scope, taskKey: task, actor, mode: m, items: e.items, claims: e.claims, worklogOk: e.worklogOk, approvals: e.approvals,
      imports, textImports, surfaces: surfaceIndex(e.actionMap), claimId, session, strictOwnership: true, freeze: e.freeze, lease, proofs });
    if (shadowLease) shadowReport(cwd, v, scopeGate({ scope, taskKey: task, actor, mode: m, items: e.items, claims: e.claims, worklogOk: e.worklogOk, approvals: e.approvals, imports, textImports, surfaces: surfaceIndex(e.actionMap), claimId, session, strictOwnership: true, freeze: e.freeze, lease: shadowLease, proofs }), { task, scope, policy: shadowLease.policy });
    console.log(`שער סגירה: ${v.verdict}`);
    (v.notes || []).forEach(n => console.log(`  ${n}`));
    if (v.exit !== 0) { (v.blocking || []).forEach(b => console.log(`  חוסם: ${b.label} · ${CLASSES[b.cls].he}`)); return v.exit; }
    const dir = gateDirs(cwd).task; mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "task.json"), JSON.stringify({ task, actor, mode: m, scope, branch, session, claimId, declaredAt: new Date().toISOString(), verdict: v.verdict }));
    for (const t of v.takeovers || []) console.log(`  takeover אפשרי של ${t.claim.actor}/${t.claim.taskKey}: אין כתיבה ישירה ליומן; הקריאה הצרה בשרת (אחרי אישור ה־SQL): ${leaseCall("takeover", { taskKey: task, branch, lapsedId: t.claim.id })}`);
    // Step 2 of the plan: capabilities, contracts and dependencies are named at declaration, not first met in the closing block. Information only.
    printBriefing(cwd, scope, e.actionMap);
    // What CI has repeatedly found only after the push, as a list of cheap checks to run first. Information only: it blocks nothing and replaces nothing (ciFailureFamilies2029).
    const pre = preflightFor(scope); if (pre.length) { console.log("  בדיקות מקדימות מומלצות לפני push (ב־CI נתפסו מאוחר):"); pre.forEach(c => console.log(`    ${c.run}  (~${c.seconds}ש׳${c.needs ? ", דורש " + c.needs : ""}) — ${c.why}`)); }
    const pinned = pinningTests(cwd, scope); if (pinned.length) console.log(`  בדיקות שקוראות את הקבצים בתחום (${pinned.length}; ${pinned.filter(t => t.reads === "מקור").length} מצמידות טקסט מקור): ${pinned.slice(0, 8).map(t => t.test).join(", ")}${pinned.length > 8 ? " …" : ""}`);
    console.log(`הוכרזה משימה ${task} (${m}) על ${scope.join(", ") || "קריאה בלבד"}${branch ? ` בענף ${branch}` : ""}.`); return 0;
  }
  if (mode === "--merge-check") {
    const number = Number(argv[1]), cwd = e.cwd || process.cwd(), me = e.items.find(i => i.number === number);
    const v = mergeCheck({ number, head: arg(argv, "--head"), items: e.items, claims: e.claims, worklogOk: e.worklogOk, worklogAt: e.worklogAt, approvals: e.approvals,
      contains: it => me?.headFull ? contains(cwd, me.headFull, it.headFull) : false, capability: capabilityOf(cwd, me, enforcing(cwd)) });
    v.problems.forEach(p => console.log(`  ${p}`)); v.notes.forEach(n => console.log(`  ${n}`));
    console.log(`שער האישור: ${v.verdict}`);
    try { writeMergeReceipt(gateDirs(cwd).board, mergeReceiptOf({ number, givenHead: arg(argv, "--head"), item: me, verdict: v.verdict, exit: v.exit, worklogAt: e.worklogAt || null, branches: e.branchNames !== undefined ? e.branchNames : remoteBranchNames(cwd) })); } catch (err) { console.log(`  אזהרה: קבלת המיזוג לא נשמרה (${String(err.message || err).slice(0, 80)}): ה־Hook יחסום מיזוג עד בדיקה חדשה`); }
    return v.exit;
  }
  if (mode === "--scope") {
    const scope = listAfter(argv, "--scope").map(norm);
    const cwd = e.cwd || process.cwd();
    const imports = e.importsSnapshot ? new Map(Object.entries(e.importsSnapshot).map(([k, v]) => [k, new Set(v)])) : importsOf(cwd, [...new Set([...scope, ...e.items.flatMap(i => i.files || [])])]);
    const lease = leaseOptions(cwd, process.env, { claims: e.claims, worklogAt: e.worklogAt }), textImportsAll = e.importsSnapshot ? new Map() : importsTextOnlyOf(cwd, [...new Set([...scope, ...e.items.flatMap(i => i.files || [])])]);
    const proofs = overlapProofs(cwd, scope, e.items, { imports, textImports: textImportsAll, surfaces: surfaceIndex(e.actionMap) }, lease);
    const v = scopeGate({ scope, taskKey: arg(argv, "--task"), actor: arg(argv, "--actor"), mode: arg(argv, "--mode", "WRITE"), items: e.items, claims: e.claims, worklogOk: e.worklogOk,
      rows: e.rows || [], approvals: e.approvals, imports, textImports: e.importsSnapshot ? new Map() : importsTextOnlyOf(cwd, [...new Set([...scope, ...e.items.flatMap(i => i.files || [])])]), surfaces: surfaceIndex(e.actionMap), claimId: arg(argv, "--claim-id"), session: arg(argv, "--session") || process.env.CLOSURE_GATE_SESSION || null, freeze: e.freeze, lease, proofs });   // read side: not strict; --declare is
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
    const v = afterGate(text, it ? { stage: it.stage, why: `${it.label} @ ${it.head}`, files: it.files || [] } : null, afterOptions(argv, e.rows));
    if (v.runProof?.head) { try { const d = gateDirs().board; mkdirSync(d, { recursive: true }); writeFileSync(join(d, "capability-runs.json"), JSON.stringify({ head: v.runProof.head, local: v.runProof.local || {} })); } catch { /* receipts are a convenience for --merge-check */ } }
    v.capability?.notes.forEach(n => console.log(`  ${n}`));
    v.compat?.notes.forEach(n => console.log(`  ${n}`));
    v.preflight?.notes.forEach(n => console.log(`  ${n}`));
    // Release only on a proper FINAL handoff (lease on or shadow): an interim handoff prints a renewal row; the gate never writes the log.
    if (leaseMode(process.cwd()) !== "off") {
      let unpushed = 0, dirty = false; try { unpushed = Number(run("git", ["rev-list", "--count", "@{u}..HEAD"])); } catch { /* no upstream: unknown, counted as unpushed below */ unpushed = 1; } try { dirty = run("git", ["status", "--porcelain"]) !== ""; } catch { /* unknown */ }
      const rd = releaseDecision({ text, afterVerdict: v.verdict, openContracts: v.contracts?.open?.length || 0, unpushed, dirty });
      console.log(`  חכירה: ${rd.release ? "מסירה סופית תקינה: שורת שחרור אוטומטית (--lease release; השער אינו כותב ליומן)" : `ללא שחרור (${rd.kind}): ${rd.blockers.join("; ")} · שורת חידוש (--lease renew)`}`);
    }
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

// A failed read of git, GitHub or the work log is never a pass: exit 5, with the reason, whatever the mode.
export function runMain(argv) {
  try { return main(argv); }
  catch (error) { console.log(`שער סגירה: קריאת הנתונים נכשלה (${String(error.message || error).split("\n")[0].slice(0, 160)}). אין להסיק שהעבודה נקייה.`); return 5; }
}
if (import.meta.url === pathToFileURL(process.argv[1] || "").href) process.exitCode = runMain(process.argv.slice(2));
