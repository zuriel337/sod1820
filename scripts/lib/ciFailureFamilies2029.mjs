// CI failure families (task family 337, 3.12.2026). Reads what CI already records — runs, failed jobs, the lines of their logs — and answers three questions:
//   1. which family does a failure belong to (code, contract, capability loss, flaky, infrastructure, duplicate work, a check that ran too late),
//   2. what would have prevented it, and at which point (before the work starts, at declaration, before push, in the closure block, or only in CI),
//   3. what did it cost (wall-clock minutes, reruns, rework cycles).
// Pure functions, no network, no writes. It is a lens on the existing gates, not a new gate: nothing here blocks, skips, reruns or relaxes a test.
// "Cost" is wall-clock time of failed jobs and runs, not billed runner minutes (jobs run in parallel and billing rounds up).

import { createHash } from "node:crypto";

export const FAMILIES = Object.freeze({
  CODE: { he: "כשל קוד", about: "התנהגות או בנייה שבורה בקוד שהשתנה" },
  CONTRACT: { he: "כשל חוזה", about: "בדיקה שמצמידה חוזה (טקסט מקור, תקציב, רשימה סגורה, SQL, אכיפה) והשינוי הפר אותו" },
  CAPABILITY_LOSS: { he: "אובדן יכולת", about: "שער השימור מצא יכולת שנגרעה בלי החלטה" },
  FLAKY: { he: "בדיקה בלתי יציבה", about: "כשל שנראה כזמן קצוב או מרוץ ולא כהפרה; מאושר רק אם הרצה חוזרת על אותו SHA עברה" },
  INFRA: { he: "כשל תשתית", about: "רשת, רג׳יסטרי, מגבלת קצב, ריצן או דיסק" },
  DUPLICATE_WORK: { he: "עבודה כפולה", about: "ריצה שבוטלה כי נדחפה חדשה, או אותה סיבת שורש שנתקנה בכמה ענפים" },
  LATE_RUN: { he: "בדיקה שבוצעה מאוחר מדי", about: "בדיקה דטרמיניסטית וזולה שאפשר היה להריץ לפני הדחיפה, ונתפסה רק ב־CI" },
});
export const FAMILY_KEYS = Object.freeze(Object.keys(FAMILIES));
// A job that only reports the verdict of its siblings: its failure is not a cause, so it is attributed to the sibling and not counted twice.
const AGGREGATE_STEPS = /^Require all contract and browser jobs$|^Enforce canary outcome$/i;

// Ordered; the first rule whose pattern matches the evidence wins. `at` is where the same check could have run:
//   START (before work: know the contracts), DECLARE (scope is known), PRE_PUSH (seconds, local), AFTER (closure block), BUILD (a build is needed first), CI (only CI can).
// Patterns look at the log lines only, never at a step's name (a step called "capability sources" is not a capability loss).
export const RULES = Object.freeze([
  { id: "infra-network", family: "INFRA", re: /ECONNRESET|ECONNREFUSED|ETIMEDOUT|ENOTFOUND|EAI_AGAIN|socket hang up|rate limit exceeded|API rate limit|No space left on device|runner has received a shutdown signal|lost communication with the server|npm ERR! (?:network|code E(?:CONN|TIMEDOUT|AI_AGAIN))|Unable to (?:download|resolve)|\b50[234]\b (?:Bad Gateway|Service Unavailable|Gateway Time-?out)|TLS handshake/i,
    at: "CI", prevent: "לא לתקן קוד. הרצה חוזרת אחת רשומה (סיבה, מזהה ריצה), ולא נספרת נגד הענף; שלוש בשבוע באותו שלב נפתחות כמשימת תשתית לבעלים" },
  { id: "capability-loss", family: "CAPABILITY_LOSS", re: /שימור יכולות|נגרעה יכולת|capability[- ]?(?:loss|regression)|surface regression[s]? found|REMOVED_WITHOUT_DECISION/i,
    at: "DECLARE", prevent: "בהצהרה: להציג את היכולות והחוזים בתחום (שער היכולות כבר מחשב אותם), ולהחליט מראש מה נשמר; בסגירה: שורת שימור יכולות עם בדיקה שרצה על הקומיט" },
  { id: "stale-generated-map", family: "LATE_RUN", re: /site-action-map-2029\.json is stale|map-site-actions-2029\.mjs --check|generated .* is stale|is stale: run node scripts\//i,
    at: "PRE_PUSH", prevent: "לפני push: node scripts/map-site-actions-2029.mjs --check (שניות); אם התיישן, להריץ בלי --check ולהוסיף לקומיט. נגזרת, לא נכתבת ביד" },
  { id: "shell-budget", family: "CONTRACT", re: /shell budget: FAIL|public_reading_shell_budget_failed/i, late: true,
    at: "BUILD", prevent: "חוק המהירות סעיף 2: npm run build על העץ הסופי לפני מסירה (השער רץ ב־postbuild). בהצהרה: אם התחום מייבא את המעטפת (Sod2029Shell, SystemFrame2029) לציין שנדרשת בנייה. אסור להעלות baseline" },
  { id: "rule-or-sql-guard", family: "CONTRACT", re: /rule guard|rule-tree-writers|SQL files that mention public\.nodes|GROUP_REPLY_PROOF|precondition: v\d+ already exists|SQL \d+ checks|settled snapshot lives/i,
    at: "DECLARE", prevent: "בהצהרה על SQL/מיגרציה: לפתוח את רשימות ההתאמה של השער (cl16-rule-tree-writers.json וכד׳) ולעדכן אותן באותו קומיט" },
  { id: "enforcement-scenarios", family: "CONTRACT", re: /UNEXPECTED OUTCOME|MISMATCH|review branches are an exact, recorded allowlist|exact, recorded allowlist/i,
    at: "PRE_PUSH", prevent: "שינוי בקוד האכיפה: node --test על חבילת השער לפני push (דקות ספורות); רשימות מותרים נרשמות, לא נגזרות מתבנית" },
  { id: "hash-pin", family: "CONTRACT", re: /expected: '[0-9a-f]{16,}'/i, late: true,
    at: "DECLARE", prevent: "בדיקה שמצמידה גיבוב של קובץ או תוצר נגזר: בהצהרה לרשום אותה (testsPinning); אם השינוי מכוון — לעדכן את הגיבוב באותו קומיט, ולא להחליש את הבדיקה" },
  { id: "source-pin", family: "CONTRACT", re: /The input did not match the regular expression|^\s*expected: \/[^/].*\/[a-z]*,?\s*$|ERR_ASSERTION[^\n]*(?:regular expression|\bmatch\b)/im, late: true,
    at: "DECLARE", prevent: "בהצהרה: לרשום אילו בדיקות קוראות את הקבצים בתחום (testsPinning); לפני push להריץ רק אותן. שינוי מכוון בקוד מחייב עדכון הבדיקה שמצמידה אותו באותו קומיט" },
  { id: "browser-timeout", family: "FLAKY", re: /Timeout \d+ms exceeded|TimeoutError|locator\.(?:waitFor|click): Timeout|page\.waitForFunction: Timeout/i,
    at: "CI", prevent: "לא להסתיר ולא להחליש. הרצה חוזרת על אותו SHA מתועדת: אם עברה — FLAKY מאושרת עם שם הבדיקה; אם נכשלה — כשל קוד. שתי הכרעות מאושרות באותה בדיקה בשבועיים פותחות משימת ייצוב לבעליה" },
  { id: "behavior-assertion", family: "CODE", re: /not ok \d+|test:fail|✖ |expect\((?:received|locator|scrollWidth|page)|FAIL |\b\d+ failed\b|\bfailed\b.*\d+ passed|expected:\s*\d|expected: (?:true|false|\[)/i,
    at: "AFTER", prevent: "בדיקת דפדפן מוכרת אינה רצה בשער המקומי: לפני מסירה להפעיל את עבודת ה־CI שמכסה את הקבצים ששונו ולצרף את מזהה הריצה על ה־SHA" },
]);
export const FALLBACK = Object.freeze({ id: "unclassified", family: "CODE", at: "AFTER", prevent: "לא סווג: נקרא ידנית ונוסף כלל כשהסיבה ברורה" });

export function classifyJob({ job = "", steps = [], lines = [] } = {}) {
  const step = (steps || [])[0] || "";
  if (AGGREGATE_STEPS.test(step)) return { family: null, rule: "aggregate", derived: true, at: "CI", prevent: "תוצאה נגזרת של עבודות אחיות בריצה; הסיבה נרשמת על האחות", confidence: "high" };
  const text = (lines || []).join("\n");
  for (const r of RULES) if (r.re.test(text)) return { family: r.family, rule: r.id, derived: false, at: r.at, late: !!r.late, prevent: r.prevent, confidence: r.family === "FLAKY" ? "suspected" : r.id === "behavior-assertion" ? "medium" : "high" };
  return { family: FALLBACK.family, rule: FALLBACK.id, derived: false, at: FALLBACK.at, prevent: FALLBACK.prevent, confidence: "low" };
}

const mins = (a, b) => { const x = Date.parse(a), y = Date.parse(b); return Number.isFinite(x) && Number.isFinite(y) && y >= x ? (y - x) / 6e4 : 0; };
const median = a => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const pct = (a, p) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * p))]; };
const round = (n, d = 1) => n == null ? null : Math.round(n * 10 ** d) / 10 ** d;

// runs: GitHub run objects ({id,name,conclusion,head_branch,head_sha,created_at,updated_at,run_started_at,run_attempt,event}).
// failedJobs: [{job, job_id, run, started, completed, steps:[failed step]}]; evidence: Map|object job_id -> lines.
export function analyze({ runs = [], failedJobs = [], evidence = {} }) {
  const ev = id => evidence instanceof Map ? evidence.get(id) : evidence[id];
  const runById = new Map(runs.map(r => [r.id, r]));
  const dur = r => mins(r.run_started_at || r.created_at, r.updated_at);
  // per job
  const byRunJobs = new Map();
  const jobs = failedJobs.map(j => ({ ...j, run_: runById.get(j.run), minutes: mins(j.started, j.completed), ...classifyJob({ job: j.job, steps: j.steps, lines: ev(j.job_id) || [] }) }));
  for (const j of jobs) (byRunJobs.get(j.run) || byRunJobs.set(j.run, []).get(j.run)).push(j);
  // an aggregate job takes the family of the first real failure in its run; if there is none it stays unattributed (never invented)
  for (const j of jobs) if (j.derived) { const cause = (byRunJobs.get(j.run) || []).find(x => !x.derived); j.family = cause?.family ?? null; j.derivedFrom = cause?.job_id ?? null; }
  const roots = jobs.filter(j => !j.derived);
  // same sha, same workflow: a failure followed by a success on that very sha = confirmed rerun recovery (the only proof of instability)
  const key = r => `${r.head_sha}|${r.name}`, groups = new Map();
  for (const r of runs) (groups.get(key(r)) || groups.set(key(r), []).get(key(r))).push(r);
  const recovered = new Set();
  for (const [k, g] of groups) { g.sort((a, b) => a.created_at < b.created_at ? -1 : 1); const f = g.find(r => r.conclusion === "failure"); if (f && g.some(r => r.conclusion === "success" && r.created_at > f.created_at)) recovered.add(k); }
  for (const j of roots) if (j.family === "FLAKY" && j.run_ && recovered.has(key(j.run_))) { j.confidence = "confirmed"; j.confirmedByRerun = true; }
  // the same signature on more than one branch = one root cause paid for several times
  const sigBranches = new Map();
  for (const j of roots) { const b = j.run_?.head_branch; if (!b) continue; const s = `${j.job}|${j.rule}`; (sigBranches.get(s) || sigBranches.set(s, new Set()).get(s)).add(b); }
  for (const j of roots) { const s = sigBranches.get(`${j.job}|${j.rule}`); j.repeatedOnBranches = s && s.size > 1 ? s.size : 0; }
  // run-level
  const failedRuns = runs.filter(r => r.conclusion === "failure"), cancelled = runs.filter(r => r.conclusion === "cancelled");
  const newerSameLine = r => runs.some(x => x.id !== r.id && x.name === r.name && x.head_branch === r.head_branch && x.created_at > r.created_at);
  const superseded = cancelled.filter(newerSameLine);
  const sameShaTwice = [...groups.values()].filter(g => g.length > 1 && new Set(g.map(r => r.event)).size > 1).length;
  // rework: after a failure on a (branch, workflow), how long until the next success on a different sha
  const lines = new Map(); for (const r of runs) if (r.head_branch) (lines.get(`${r.head_branch}|${r.name}`) || lines.set(`${r.head_branch}|${r.name}`, []).get(`${r.head_branch}|${r.name}`)).push(r);
  const toGreen = []; let cycles = 0, neverGreen = 0; const churn = [];
  for (const [k, g] of lines) { g.sort((a, b) => a.created_at < b.created_at ? -1 : 1); let n = 0; for (let i = 0; i < g.length; i++) if (g[i].conclusion === "failure") { cycles++; n++; const nx = g.slice(i + 1).find(x => x.head_sha !== g[i].head_sha && x.conclusion === "success"); if (nx) toGreen.push(mins(g[i].created_at, nx.created_at)); else neverGreen++; } if (n >= 3) churn.push({ line: k, failures: n }); }
  const fam = {}; for (const f of FAMILY_KEYS) fam[f] = { jobs: 0, minutes: 0, branches: new Set(), derived: 0, late: 0, repeated: 0 };
  for (const j of jobs) { const f = j.family; if (!f) continue; const t = fam[f]; if (j.derived) { t.derived++; continue; } t.jobs++; t.minutes += j.minutes; if (j.run_?.head_branch) t.branches.add(j.run_.head_branch); if (j.late) t.late++; if (j.repeatedOnBranches) t.repeated++; }
  fam.DUPLICATE_WORK.jobs = superseded.length; fam.DUPLICATE_WORK.minutes = superseded.reduce((s, r) => s + dur(r), 0);
  const rules = {}; for (const j of roots) { const r = rules[j.rule] ||= { family: j.family, jobs: 0, minutes: 0, at: j.at, prevent: j.prevent, late: !!j.late }; r.jobs++; r.minutes += j.minutes; }
  const total = n => n.reduce((s, x) => s + x, 0);
  return {
    runs: runs.length, window: { from: runs.map(r => r.created_at).sort()[0] ?? null, to: runs.map(r => r.created_at).sort().at(-1) ?? null },
    conclusions: runs.reduce((m, r) => (m[r.conclusion || "none"] = (m[r.conclusion || "none"] || 0) + 1, m), {}),
    failedRuns: failedRuns.length, cancelledRuns: cancelled.length, supersededCancels: superseded.length, reruns: runs.filter(r => (r.run_attempt || 1) > 1).length, sameShaDifferentEvents: sameShaTwice,
    failedJobs: jobs.length, rootJobs: roots.length, derivedJobs: jobs.length - roots.length, unclassifiedRoots: roots.filter(j => j.rule === "unclassified").length, lowConfidenceRoots: roots.filter(j => j.confidence === "low").length,
    recoveredOnSameSha: recovered.size, confirmedFlaky: roots.filter(j => j.confirmedByRerun).length,
    families: Object.fromEntries(Object.entries(fam).map(([k, v]) => [k, { ...v, minutes: round(v.minutes), branches: v.branches.size }])),
    rules: Object.fromEntries(Object.entries(rules).sort((a, b) => b[1].jobs - a[1].jobs).map(([k, v]) => [k, { ...v, minutes: round(v.minutes) }])),
    cost: { failedRunWallMinutes: round(total(failedRuns.map(dur))), cancelledRunWallMinutes: round(total(cancelled.map(dur))), failedJobWallMinutes: round(total(roots.map(j => j.minutes))), medianMinutesFailedRun: round(median(failedRuns.map(dur))) },
    ledger: rerunLedger(runs, jobs), pushes: pushMetrics(runs), repeated: repeatedFailures(roots),
    rework: { failureCycles: cycles, laterGreenOnNewSha: toGreen.length, neverGreenInWindow: neverGreen, medianMinutesToGreen: round(median(toGreen)), p90MinutesToGreen: round(pct(toGreen, 0.9)), churnLines: churn.sort((a, b) => b.failures - a.failures).slice(0, 8) },
    jobs,
  };
}

// ---- rerun ledger, push metrics, repeated failures (measurement only: nothing here reruns, limits or blocks anything) ----------------------------------------------------------------
// A rerun is registered, never triggered: the entry says what was rerun, what each attempt concluded and what the outcome means. The reason for a rerun is not in the API; the failed jobs' families are.
// `runs[].attempts` ([{n, conclusion}] of the earlier attempts) is filled by collectHistory; a run with run_attempt > 1 and no attempts is still listed (outcome from the latest attempt only).
export function rerunLedger(runs, jobs = []) {
  const famOf = new Map(); for (const j of jobs) if (!j.derived && j.family) (famOf.get(j.run) || famOf.set(j.run, new Set()).get(j.run)).add(j.family);
  const out = [];
  for (const r of runs) {
    if ((r.run_attempt || 1) < 2) continue;
    const earlier = (r.attempts || []).map(a => a.conclusion || "none"), final = r.conclusion || "none", failedBefore = earlier.includes("failure");
    const outcome = failedBefore && final === "success" ? "RECOVERED_ON_SAME_SHA" : earlier.length && earlier.every(c => c === "failure") && final === "failure" ? "STILL_FAILING"
      : earlier.includes("success") ? "RERUN_OF_SUCCESS" : earlier.includes("cancelled") ? "CANCELLED_THEN_RERUN" : !earlier.length ? (final === "success" ? "PASSED_ON_RERUN_ATTEMPT_UNKNOWN" : "UNKNOWN_EARLIER_ATTEMPTS") : "OTHER";
    out.push({ run: r.id, workflow: r.name, branch: r.head_branch, sha: String(r.head_sha || "").slice(0, 9), attempt: r.run_attempt, attempts: [...earlier, final], outcome, families: [...(famOf.get(r.id) || [])] });
  }
  return { entries: out, count: out.length, recovered: out.filter(e => e.outcome === "RECOVERED_ON_SAME_SHA").length, stillFailing: out.filter(e => e.outcome === "STILL_FAILING").length };
}
// Pushes = distinct head shas per branch, ordered by the first run seen for each. A burst is a push within `burstMinutes` of the previous push to the same branch: each one starts every gate again
// and cancels the previous run, so a burst is the cost that consolidating changes before a push would remove. Measured only: there is no limit on push frequency.
export function pushMetrics(runs, { burstMinutes = 15 } = {}) {
  const byBranch = new Map();
  for (const r of runs) { if (!r.head_branch || !r.head_sha) continue; const m = byBranch.get(r.head_branch) || byBranch.set(r.head_branch, new Map()).get(r.head_branch); const t = Date.parse(r.created_at); if (!m.has(r.head_sha) || t < m.get(r.head_sha)) m.set(r.head_sha, t); }
  const gaps = [], per = []; let pushes = 0, bursts = 0;
  for (const [b, m] of byBranch) { const ts = [...m.values()].filter(Number.isFinite).sort((x, y) => x - y); pushes += ts.length; per.push({ branch: b, pushes: ts.length }); for (let i = 1; i < ts.length; i++) { const g = (ts[i] - ts[i - 1]) / 6e4; gaps.push(g); if (g <= burstMinutes) bursts++; } }
  const all = runs.map(r => Date.parse(r.created_at)).filter(Number.isFinite), days = all.length ? Math.max(1, (Math.max(...all) - Math.min(...all)) / 864e5) : 0;
  return { pushes, branches: byBranch.size, windowDays: round(days), pushesPerDay: days ? round(pushes / days) : null, medianMinutesBetweenPushes: round(median(gaps)), bursts, burstMinutes, burstShare: gaps.length ? round(bursts / gaps.length, 2) : null,
    busiest: per.sort((a, b) => b.pushes - a.pushes).slice(0, 5) };
}
// The same failure signature (job + rule) on the same branch more than once: the fix did not hold, or was pushed before the cause was understood.
export function repeatedFailures(roots) {
  const m = new Map(); for (const j of roots) { const b = j.run_?.head_branch; if (!b) continue; const k = `${b}|${j.job}|${j.rule}`; m.set(k, (m.get(k) || 0) + 1); }
  const rep = [...m.entries()].filter(([, n]) => n > 1).map(([k, n]) => { const [branch, job, rule] = k.split("|"); return { branch, job, rule, times: n }; }).sort((a, b) => b.times - a.times);
  return { signatures: rep.length, extraFailures: rep.reduce((s, x) => s + x.times - 1, 0), top: rep.slice(0, 5) };
}

// ---- preflight evidence in the closing block --------------------------------------------------------------------------------------------------------------------------------------------
// For the files a change touched, PREFLIGHT lists the cheap local checks that CI would otherwise be the first to run. The closing block names each one: `בדיקה מקדימה: <id> · PASSED@<sha>`.
// It is an ATTESTATION (the gate does not run the command): the sha must be the claimed head, so a check run on an earlier commit does not count. A note by default; a problem with `enforce`.
//
// EVIDENCE TIERS (ZURIEL 4.12.2026: the agent's own sentence is not proof). With `receipts` (what `--ci-learn --preflight <files> --run` wrote after the gate ITSELF ran the command):
//   LOCAL_RECEIPT   the gate ran exactly this command (same text) on exactly this head, from a clean tree, exit 0 - the line in the block may then be omitted
//   ATTESTED_ONLY   the block says PASSED@head but there is no matching receipt: still a note, and a problem under `enforce`
//   MISSING         neither a line nor a receipt
// A receipt that says the run FAILED on this head while the block says PASSED is a false statement: a problem in every mode. A receipt is a local file, so it proves the command ran
// through the gate, not against a forger; the independent evidence stays CI on the same sha (the block is checked against it after the push).
const sha16 = t => createHash("sha256").update(String(t)).digest("hex").slice(0, 16);
const SEALED = ["v", "id", "run", "runSha", "head", "tree", "clean", "exit", "startedAt", "finishedAt", "outputSha", "ranBy"];
const sealOf = r => sha16(SEALED.map(k => `${k}=${JSON.stringify(r[k] ?? null)}`).join("\n"));
export const receiptOf = ({ check, head, tree = null, clean, exit, startedAt, finishedAt, output = "" }) => {
  const r = { v: 2, id: check.id, run: check.run, runSha: sha16(check.run), head, tree, clean: clean === true, exit, startedAt, finishedAt, outputSha: sha16(output), ranBy: "closure-gate --ci-learn --preflight --run",
    outputTail: String(output).split("\n").slice(-6).join("\n").slice(-600) };
  return { ...r, seal: sealOf(r) };
};
// A receipt counts only for the FULL head and the tree that head really has (not a prefix, not a claimed sha), from the same command text, with a seal that no field was edited by hand afterwards.
// The seal is a consistency check, not a signature: a receipt is a local file, so it proves the command ran through the gate, never against someone who writes the file and the seal themselves.
// The independent evidence stays CI on the same sha.
export function receiptState(receipt, check, head, tree = null) {
  if (!receipt) return "NONE";
  if (receipt.v !== 2 || receipt.seal !== sealOf(receipt) || receipt.ranBy !== "closure-gate --ci-learn --preflight --run") return "TAMPERED_OR_OLD";
  if (receipt.id !== check.id || receipt.run !== check.run || receipt.runSha !== sha16(check.run)) return "OTHER_COMMAND";   // the command was changed after the run
  if (!/^[0-9a-f]{40}$/.test(String(head || "")) || receipt.head !== head) return "OTHER_HEAD";
  if (!tree || receipt.tree !== tree) return "OTHER_TREE";
  if (receipt.clean !== true) return "DIRTY_TREE";   // a run on uncommitted files says nothing about the commit
  return receipt.exit === 0 ? "PASSED" : "FAILED";
}
export function preflightGate(text, { files = [], head = null, tree = null, enforce = false, receipts } = {}) {
  const req = preflightFor(files), t = String(text || ""), problems = [], notes = [], tiers = {};
  const lines = [...t.matchAll(/בדיקה מקדימה:\s*([\w-]+)\s*·\s*(PASSED|FAILED|SKIPPED)(?:@([0-9a-f]{7,40}))?/g)].map(m => ({ id: m[1], result: m[2], sha: m[3] || null }));
  for (const c of req) {
    const l = lines.find(x => x.id === c.id), say = m => (enforce ? problems : notes).push(m);
    const rs = receipts ? receiptState(receipts[c.id], c, head, tree) : null;
    if (rs === "PASSED") { tiers[c.id] = "LOCAL_RECEIPT"; if (l && l.result !== "PASSED") say(`בדיקה מקדימה ${c.id}: הבלוק אומר ${l.result}, והקבלה של השער אומרת PASSED`); continue; }
    if (rs === "FAILED") { tiers[c.id] = "FAILED"; if (l?.result === "PASSED") problems.push(`בדיקה מקדימה ${c.id}: הבלוק אומר PASSED, אבל השער הריץ אותה על הראש הזה והיא נכשלה`); else say(`בדיקה מקדימה ${c.id}: נכשלה בהרצת השער על הראש הנוכחי`); continue; }
    if (!l) { tiers[c.id] = "MISSING"; say(`בדיקה מקדימה ${c.id} חסרה בבלוק (${c.run}, כ־${c.seconds} שניות${c.needs ? `, דורש ${c.needs}` : ""}): ${c.why}${rs && rs !== "NONE" ? ` · קבלה קיימת אינה תקפה (${rs})` : ""}`); }
    else if (l.result !== "PASSED") { tiers[c.id] = "MISSING"; say(`בדיקה מקדימה ${c.id}: ${l.result}`); }
    else if (!l.sha || !head || !(head.startsWith(l.sha) || l.sha.startsWith(head))) { tiers[c.id] = "MISSING"; say(`בדיקה מקדימה ${c.id}: PASSED אינה צמודה לראש הנטען${l.sha ? ` (${l.sha.slice(0, 9)} מול ${String(head || "?").slice(0, 9)})` : " (חסר @sha)"}`); }
    else if (receipts) { tiers[c.id] = "ATTESTED_ONLY"; say(`בדיקה מקדימה ${c.id}: הצהרה בלבד, אין קבלה שהשער הריץ אותה על הראש הזה${rs && rs !== "NONE" ? ` (${rs})` : ""}: להריץ --ci-learn --preflight <קבצים> --run`); }
    else tiers[c.id] = "ATTESTED_ONLY";
  }
  return { required: req.map(c => c.id), problems, notes, ...(receipts ? { tiers } : {}) };
}

// Which tests read these files (by path, or by the base name of a module) — the contracts to know before editing them. `tests` is {path: text}.
export function testsPinning(paths, tests) {
  const out = [];
  const names = paths.map(p => ({ p, base: p.split("/").pop().replace(/\.[^.]+$/, ""), full: p }));
  for (const [file, text] of Object.entries(tests)) {
    const hit = names.filter(n => text.includes(n.full) || (n.base.length >= 6 && new RegExp(`\\b${n.base.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(text)));
    if (hit.length) out.push({ test: file, files: hit.map(h => h.p), reads: /readFileSync|fs\.read|import\(.*\?raw|\?raw/.test(text) ? "מקור" : "התנהגות" });
  }
  return out.sort((a, b) => b.files.length - a.files.length || a.test.localeCompare(b.test));
}

// Checks that are cheap, deterministic and tied to a kind of file: what to run before push, so that CI is not the first place they run.
// Each entry names an existing script; nothing here is new tooling.
export const PREFLIGHT = Object.freeze([
  { id: "action-map", when: /^(?:src\/|scripts\/map-site-actions|docs\/site-action-map)/, run: "node scripts/map-site-actions-2029.mjs --check", seconds: 10, why: "מפת הפעולות נגזרת מהקוד; התיישנות נתפסה רק ב־CI, בשישה ענפים בחלון 1–3.12.2026", needs: "vite (npm ci)" },
  { id: "shell-budget", when: /^src\/(?:components\/)?(?:Sod2029Shell|SystemFrame2029)|^src\/.*(?:Shell2029|SystemFrame2029)/, run: "npm run build", seconds: 240, why: "תקציב המעטפת רץ ב־postbuild בלבד (חוק המהירות 2); אין להעלות baseline" },
  { id: "gate-suite", when: /^(?:scripts\/(?:closure-gate|run-gate-suite|lib\/(?:capabilityGate|ownershipLease|ciFailureFamilies|leaseLogWrite|leaseExperiment|fileResolution|overlapProof))|test\/(?:closure-gate|capability-gate|ownership-lease|ci-failure|lease-|session-continuity|overlap-proof|g15-owner)|\.github\/workflows\/legacy-production-lock\.yml)/, run: "node scripts/run-gate-suite-2029.mjs", seconds: 60, why: "שינוי בקוד האכיפה: שערי החוזה רצים בכל PR (הפקודה מריצה בדיוק את רשימת ה־CI מ־legacy-production-lock.yml, לא בחירה ידנית)" },
  { id: "sql-lists", when: /^(?:supabase\/|sql\/).*\.sql$|rule-tree-writers/, run: "node --test test/ --test-name-pattern=\"rule guard\"", seconds: 60, why: "רשימות ההתאמה של כללי ה־SQL נבדקות ב־security-sql-contracts" },
]);
export function preflightFor(paths) {
  return PREFLIGHT.filter(c => paths.some(p => c.when.test(p))).map(({ id, run, seconds, why, needs }) => ({ id, run, seconds, why, ...(needs ? { needs } : {}) }));
}

// ---- evidence and collection (fetchers are injected: tests pass fakes, the gate passes `gh api`) ----

const NOISE = /INEFFECTIVE_DYNAMIC_IMPORT|dist\/assets|\bkB\b|^\s*at |node:internal|^\(!\)|^##\[(?:group|endgroup|debug|command)\]/;
const SIGNAL = /##\[error\]|not ok \d+|test:fail|✖ |expect\((?:received|locator|scrollWidth|page)|\b\d+ failed\b|AssertionError|ERR_ASSERTION|expected: |is stale|shell budget: FAIL|public_reading_shell_budget_failed|MISMATCH|UNEXPECTED OUTCOME|Timeout \d+ms|TimeoutError|ECONN|ETIMEDOUT|ENOTFOUND|rate limit|No space left|FAIL /i;
// The lines of a job log that say why it failed: those near the first error mark plus every explicit failure line, build noise removed, bounded.
export function evidenceLines(logText, { max = 14 } = {}) {
  const L = String(logText || "").replace(/\r/g, "").split("\n").map(l => l.replace(/^\S+Z /, "").replace(/\x1b\[[0-9;]*m/g, "").replace(/\[\d+[A-Z]/g, "").trim()).filter(l => l && !NOISE.test(l));
  const e = L.findIndex(l => l.startsWith("##[error]"));
  const near = new Set((e < 0 ? [] : L.slice(Math.max(0, e - 80), e + 1)).filter(l => SIGNAL.test(l)));
  const all = L.filter(l => /test:fail|✖ |expect\((?:received|locator|scrollWidth|page)|\b\d+ failed\b|is stale|shell budget: FAIL|public_reading_shell_budget_failed|Timeout \d+ms|TimeoutError/.test(l));
  return [...new Set([...all, ...near])].slice(0, max).map(l => l.slice(0, 200));
}

// Runs of the window, their failed jobs and the evidence lines. `api.json(path)` -> parsed JSON, `api.text(path)` -> raw text. Read-only, bounded by `limit` runs.
export function collectHistory(api, { repo, limit = 300 } = {}) {
  const runs = []; const per = 100;
  for (let page = 1; runs.length < limit; page++) {
    const r = api.json(`repos/${repo}/actions/runs?per_page=${per}&page=${page}`);
    const list = r?.workflow_runs || []; if (!list.length) break;
    for (const x of list) runs.push({ id: x.id, name: x.name, conclusion: x.conclusion, event: x.event, head_branch: x.head_branch, head_sha: x.head_sha, created_at: x.created_at, run_started_at: x.run_started_at, updated_at: x.updated_at, run_attempt: x.run_attempt });
    if (list.length < per) break;
  }
  runs.length = Math.min(runs.length, limit);
  // The earlier attempts of a rerun run: `filter=latest` shows only the last one, so the failure that preceded a pass is read from the attempt itself (bounded; read-only).
  for (const r of runs.filter(x => (x.run_attempt || 1) > 1).slice(0, 60)) { r.attempts = []; for (let n = 1; n < r.run_attempt; n++) { try { const a = api.json(`repos/${repo}/actions/runs/${r.id}/attempts/${n}`); r.attempts.push({ n, conclusion: a?.conclusion || null }); } catch { r.attempts.push({ n, conclusion: null }); } } }
  const failedJobs = [], evidence = {};
  for (const r of runs.filter(x => x.conclusion === "failure")) {
    const js = api.json(`repos/${repo}/actions/runs/${r.id}/jobs?per_page=100&filter=latest`)?.jobs || [];
    for (const j of js.filter(x => x.conclusion === "failure")) {
      failedJobs.push({ job: j.name, job_id: j.id, run: r.id, started: j.started_at, completed: j.completed_at, steps: (j.steps || []).filter(s => s.conclusion === "failure").map(s => s.name) });
      try { evidence[j.id] = evidenceLines(api.text(`repos/${repo}/actions/jobs/${j.id}/logs`)); } catch { evidence[j.id] = []; }
    }
  }
  return { runs, failedJobs, evidence };
}

// Plain-language report lines (Hebrew), the numbers as they are; what was not measured is said.
export function reportLines(a) {
  const f = a.families, pc = (n, d) => d ? `${Math.round(100 * n / d)}%` : "—";
  const out = [];
  out.push(`חלון: ${a.window.from?.slice(0, 16) || "?"} עד ${a.window.to?.slice(0, 16) || "?"} · ${a.runs} ריצות · ${a.failedRuns} נכשלו (${pc(a.failedRuns, a.runs)}) · ${a.cancelledRuns} בוטלו (${a.supersededCancels} כי נדחפה ריצה חדשה לאותו ענף ותהליך) · ${a.reruns} הרצות חוזרות`);
  out.push(`עבודות שנכשלו: ${a.failedJobs} · מהן סיבות עצמאיות ${a.rootJobs} ונגזרות ${a.derivedJobs} (עבודת אגרגציה שאינה סיבה) · לא סווגו: ${a.unclassifiedRoots}`);
  for (const k of FAMILY_KEYS) { const v = f[k]; if (k === "DUPLICATE_WORK") out.push(`${FAMILIES[k].he}: ${v.jobs} ריצות שבוטלו · ${v.minutes} דקות קיר`); else out.push(`${FAMILIES[k].he}: ${v.jobs} עבודות · ${v.minutes} דקות קיר · ${v.branches} ענפים${v.late ? ` · מתוכן ${v.late} שאפשר היה להריץ מקומית לפני הדחיפה` : ""}${k === "FLAKY" ? ` · מאושרות בהרצה חוזרת על אותו SHA: ${a.confirmedFlaky} (שאר החשד)` : ""}`); }
  out.push(`עבודה חוזרת: ${a.rework.failureCycles} מחזורי כשל · ${a.rework.laterGreenOnNewSha} הגיעו לירוק ב־SHA חדש · חציון ${a.rework.medianMinutesToGreen} דקות עד ירוק, P90 ${a.rework.p90MinutesToGreen} · ${a.rework.neverGreenInWindow} לא הגיעו בחלון`);
  out.push(`עלות: ${a.cost.failedRunWallMinutes} דקות קיר בריצות שנכשלו, ${a.cost.cancelledRunWallMinutes} בריצות שבוטלו (זמן קיר, לא חיוב ריצנים)`);
  const L = a.ledger, P = a.pushes, R = a.repeated;
  if (L) out.push(`הרצות חוזרות (רישום, לא הפעלה): ${L.count} · התאוששו על אותו SHA ${L.recovered} · עדיין נכשלות ${L.stillFailing}${L.entries.slice(0, 3).map(e => `\n    #${e.run} ${e.workflow} · ${e.branch} · ${e.sha} · ניסיונות ${e.attempts.join("→")} · ${e.outcome}${e.families.length ? ` · ${e.families.join(",")}` : ""}`).join("")}`);
  if (P) out.push(`דחיפות: ${P.pushes} ב־${P.branches} ענפים · ${P.pushesPerDay ?? "—"} ליום · חציון ${P.medianMinutesBetweenPushes ?? "—"} דקות בין דחיפות באותו ענף · ${P.bursts} דחיפות בתוך ${P.burstMinutes} דקות מהקודמת (${P.burstShare == null ? "—" : Math.round(P.burstShare * 100) + "%"} מהמרווחים) · אין הגבלה, מדידה בלבד`);
  if (R) out.push(`כשלים חוזרים: ${R.signatures} חתימות (ענף+עבודה+כלל) נכשלו יותר מפעם · ${R.extraFailures} כשלים עודפים${R.top.length ? ` · הגבוה: ${R.top[0].branch} · ${R.top[0].job} · ${R.top[0].times}×` : ""}`);
  return out;
}
