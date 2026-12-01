#!/usr/bin/env node
// Closure gate (ZURIEL 1.12.2026): before new work opens, and before a task is declared done, the open work in the same area is
// read and classified the same way every time. READ ONLY: it reads GitHub (public REST, through `gh` when present) and git. It never
// closes, merges, deletes, pushes or writes the work log. It applies inter_agent_coordination_law v18 §43/§88, the G0 PR classes of
// foundation_closure_protocol_law v8 and the release states of deploy_on_request v4; it adds no record type, store or approval.
//
//   node scripts/closure-gate-2029.mjs --board [--json]           every open PR with its closure class
//   node scripts/closure-gate-2029.mjs --scope <path> [<path>...]  session start: open work that touches the same files (exit 3 = finish it first)
//   node scripts/closure-gate-2029.mjs --pr <number>               a PR overlapping older open work must name it (exit 3 otherwise)
//   node scripts/closure-gate-2029.mjs --after <file>              a closing AFTER must carry the closure block (exit 3 otherwise)
//   node scripts/closure-gate-2029.mjs --snapshot <out.js>         the board as a module for the admin centre (/admin)
//   node scripts/closure-gate-2029.mjs --worklog-query             the read-only work_log query an agent runs at session start
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export const REPO = "zuriel337/sod1820";
export const STALE_BEHIND = 200;      // commits behind main
export const STALE_IDLE_DAYS = 7;     // days without an update

// One class per open PR, decided by evidence in this order. Names follow G0 (foundation_closure_protocol_law v8) and deploy_on_request v4.
export const CLASSES = Object.freeze({
  SUPERSEDED: { he: "הוחלפה", g0: "RETIRE-SUPERSEDED", release: "DO_NOT_RELEASE_SUPERSEDED", action: "לסגור כמוחלף, עם הפניה למה שהחליף (באישור)" },
  BLOCKED: { he: "חסומה", g0: "REBASE-CANDIDATE", release: "BLOCKED_BY(CI)", action: "לתקן את הבדיקה שנכשלה או לרשום סיבה, בעלים ותנאי חזרה" },
  READY: { he: "מוכנה לאישור", g0: "RELEASE-CANDIDATE", release: "READY_FOR_APPROVAL", action: "להציג לאישור מיזוג מדויק לפני עבודה חדשה באותו תחום" },
  STALE: { he: "מושהית / ישנה", g0: "REBASE-CANDIDATE", release: "PARKED", action: "בעלים מחליט: יישור מול main, השהיה מתועדת או סגירה" },
  ACTIVE: { he: "בעבודה", g0: "EVIDENCE", release: "BUNDLE_WITH / WAITING", action: "להשלים בענף הקיים; לא לפתוח ענף מקביל" },
});

export const ABSORBED_PCT = 95;      // share of the PR's added lines already present in main's copy of the same files

export function classify(pr) {
  if (pr.allPatchesInMain || pr.absorbedPct >= ABSORBED_PCT) return "SUPERSEDED";
  if (pr.behind > STALE_BEHIND || pr.idleDays > STALE_IDLE_DAYS) return "STALE";
  if (pr.ci.failure > 0) return "BLOCKED";
  if (pr.ci.success > 0 && pr.ci.pending === 0) return "READY";
  return "ACTIVE";
}

// Paths overlap when one is the other or a directory prefix of it.
export function overlaps(a, b) {
  const norm = p => p.replace(/^\.\//, "").replace(/\/+$/, "");
  const x = norm(a), y = norm(b);
  return x === y || y.startsWith(x + "/") || x.startsWith(y + "/");
}

export function scopeVerdict(board, scope, { exceptNumbers = [] } = {}) {
  const hits = board.filter(pr => !exceptNumbers.includes(pr.number) && pr.files.some(f => scope.some(s => overlaps(s, f))));
  const first = hits.filter(pr => pr.cls === "READY" || pr.cls === "ACTIVE");
  return { verdict: first.length ? "FINISH_EXISTING_FIRST" : "OPEN", hits, first };
}

// A PR that overlaps older open work must say how it relates to it (continuation, replacement or an approved exception).
export function prVerdict(board, number, body) {
  const me = board.find(pr => pr.number === number);
  if (!me) return { verdict: "UNKNOWN_PR", older: [] };
  const older = board.filter(pr => pr.number < number && pr.cls !== "SUPERSEDED" && pr.files.some(f => me.files.some(g => overlaps(f, g))));
  const named = new Set([...String(body || "").matchAll(/(?:המשך של|מחליף את|מחליפה את|continues|supersedes|replaces)\s*#(\d+)/gi)].map(m => Number(m[1])));
  const exception = /חריגה מאושרת:\s*(דחוף|בלתי תלוי|urgent|independent)(?![A-Za-z]).*ZURIEL/i.test(String(body || ""));
  const unnamed = older.filter(pr => !named.has(pr.number));
  return { verdict: unnamed.length && !exception ? "NAME_OLDER_WORK" : "OK", older, unnamed, exception };
}

// The closure block every material AFTER carries (AGENT_HANDOFF.md closing protocol).
export const AFTER_FIELDS = Object.freeze([
  ["branch", /(?:^|\n)\s*[-*]?\s*(?:ענף|branch)\s*:/i],
  ["pr", /(?:^|\n)\s*[-*]?\s*(?:PR|טיוטה)\s*:/i],
  ["owner", /(?:^|\n)\s*[-*]?\s*(?:בעלות|owner)\s*:/i],
  ["history", /(?:^|\n)\s*[-*]?\s*(?:היסטוריה|history)\s*:/i],
  ["state", /(?:^|\n)\s*[-*]?\s*(?:מצב|state)\s*:/i],
  ["closing", /(?:^|\n)\s*[-*]?\s*(?:פעולת סגירה|closing action)\s*:/i],
]);
const DONE_WORDS = /\b(DONE|COMPLETED|CLOSED)\b|הושלם|הסתיים|סגור/;
const LIVE_PROOF = /\b(LIVE|VERIFIED)\b|אומת באתר החי|check-site|post-deploy-canary/;
export function afterVerdict(text) {
  const missing = AFTER_FIELDS.filter(([, re]) => !re.test(text)).map(([k]) => k);
  // "done" because a commit, branch or preview exists is not done: it needs the live verification, or the state is named honestly.
  const doneWithoutLive = DONE_WORDS.test(text) && !LIVE_PROOF.test(text);
  return { verdict: missing.length || doneWithoutLive ? "INCOMPLETE" : "OK", missing, doneWithoutLive };
}

export const WORKLOG_QUERY = `-- READ ONLY. Open work by task: the latest row per task_key in the last 30 days that is not archived or superseded.
select distinct on (task_key) task_key, from_actor, created_at, left(status,80) status, left(topic,160) topic, left(open_threads::text,300) open_threads
from work_log_current where task_key is not null and created_at > now() - interval '30 days'
order by task_key, created_at desc;`;

function gh(path) {
  try { return JSON.parse(execFileSync("gh", ["api", path], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 64 << 20 })); }
  catch (error) { throw new Error(`GitHub read failed for ${path}: ${String(error.stderr || error.message).slice(0, 200)}`); }
}
const git = (...args) => execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 64 << 20 }).trim();

// Lines the PR adds (12+ characters, trimmed) that already exist in main's copy of the same file: content that landed another way.
export function absorbedShare(added, mainFiles) {
  let total = 0, hit = 0;
  for (const [file, lines] of added) { const have = new Set((mainFiles.get(file) || "").split("\n").map(l => l.trim())); for (const l of lines) { total++; if (have.has(l)) hit++; } }
  return total ? Math.round(100 * hit / total) : 0;
}
function absorbed(main, base, head) {
  const added = new Map(); let file = null;
  for (const line of git("diff", "--unified=0", base, head).split("\n")) {
    if (line.startsWith("+++ ")) { file = line.startsWith("+++ b/") ? line.slice(6) : null; continue; }
    if (file && line.startsWith("+") && !line.startsWith("+++")) { const t = line.slice(1).trim(); if (t.length >= 12) (added.get(file) || added.set(file, []).get(file)).push(t); }
  }
  const mainFiles = new Map([...added.keys()].map(f => { try { return [f, git("show", `${main}:${f}`)]; } catch { return [f, ""]; } }));
  return absorbedShare(added, mainFiles);
}

export function readBoard({ now = Date.now() } = {}) {
  git("fetch", "-q", "origin", "main");
  const main = git("rev-parse", "origin/main");
  const prs = [];
  for (let page = 1; page < 10; page++) { const list = gh(`repos/${REPO}/pulls?state=open&per_page=100&page=${page}`); prs.push(...list); if (list.length < 100) break; }
  return prs.map(p => {
    const head = p.head.sha;
    try { git("cat-file", "-e", head); } catch { git("fetch", "-q", "origin", `pull/${p.number}/head`); }
    const behind = Number(git("rev-list", "--count", `${head}..${main}`));
    const ahead = Number(git("rev-list", "--count", `${main}..${head}`));
    const allPatchesInMain = ahead === 0 || !git("cherry", main, head).split("\n").some(l => l.startsWith("+"));
    const runs = gh(`repos/${REPO}/commits/${head}/check-runs?per_page=100`).check_runs || [];
    const ci = { success: 0, failure: 0, pending: 0, skipped: 0 };
    for (const r of runs) { if (!r.conclusion) ci.pending++; else if (r.conclusion === "success") ci.success++; else if (["skipped", "neutral"].includes(r.conclusion)) ci.skipped++; else ci.failure++; }
    const base = git("merge-base", main, head);
    const files = git("diff", "--name-only", base, head).split("\n").filter(Boolean);  // local git, not the (rate-limited) files API
    const absorbedPct = absorbed(main, base, head);
    const row = { number: p.number, title: p.title, draft: p.draft, branch: p.head.ref, head: head.slice(0, 9), createdAt: p.created_at, updatedAt: p.updated_at,
      idleDays: Math.floor((now - Date.parse(p.updated_at)) / 864e5), behind, ahead, allPatchesInMain, absorbedPct, ci, files };
    return { ...row, cls: classify(row) };
  }).sort((a, b) => b.number - a.number);
}

function printBoard(board) {
  const by = Object.keys(CLASSES).map(k => [k, board.filter(p => p.cls === k)]);
  console.log(`שער סגירה · ${board.length} PRs פתוחים · ${new Date().toISOString().slice(0, 16)}Z`);
  for (const [k, list] of by) {
    if (!list.length) continue;
    console.log(`\n${CLASSES[k].he} (${list.length}) · ${CLASSES[k].release} → ${CLASSES[k].action}`);
    for (const p of list) console.log(`  #${p.number} ${p.draft ? "טיוטה" : "פתוח"} · מאחור ${p.behind} · ב־main ${p.absorbedPct}% · CI ${p.ci.success}✓/${p.ci.failure}✗ · ${p.branch} · ${p.title.slice(0, 70)}`);
  }
}

function main(argv) {
  const mode = argv[0];
  if (mode === "--worklog-query") { console.log(WORKLOG_QUERY); return 0; }
  if (mode === "--after") {
    const v = afterVerdict(readFileSync(argv[1], "utf8"));
    if (v.missing.length) console.log(`חסר בבלוק הסגירה: ${v.missing.join(", ")}`);
    if (v.doneWithoutLive) console.log("הוכרז 'הושלם' בלי אימות באתר החי: קומיט, ענף או פריוויו אינם סיום. ציין את המצב המדויק (§12).");
    console.log(v.verdict === "OK" ? "בלוק הסגירה תקין." : "בלוק הסגירה חסר.");
    return v.verdict === "OK" ? 0 : 3;
  }
  const board = readBoard();
  if (mode === "--board") { if (argv.includes("--json")) console.log(JSON.stringify(board, null, 1)); else printBoard(board); return 0; }
  if (mode === "--snapshot") {
    const slim = board.map(({ files, ...p }) => ({ ...p, files: files.length }));
    writeFileSync(argv[1], `// Generated by scripts/closure-gate-2029.mjs --snapshot. Read-only picture of open work; regenerate, do not edit.\nexport const CLOSURE_BOARD = Object.freeze(${JSON.stringify({ readAt: new Date().toISOString(), repo: REPO, main: git("rev-parse", "--short=9", "origin/main"), classes: CLASSES, prs: slim }, null, 1)});\n`);
    console.log(`נכתב ${argv[1]} (${slim.length} PRs)`);
    return 0;
  }
  if (mode === "--scope") {
    const v = scopeVerdict(board, argv.slice(1));
    if (!v.hits.length) { console.log("שער סגירה: אין עבודה פתוחה באותם קבצים. אפשר לפתוח."); return 0; }
    for (const p of v.hits) console.log(`  #${p.number} · ${CLASSES[p.cls].he} · ${p.branch} · ${CLASSES[p.cls].action}`);
    console.log(v.verdict === "OPEN" ? "שער סגירה: יש עבודה ישנה באותו תחום, אך אינה פעילה. רשום החלטה לגביה." :
      "שער סגירה: קודם מסיימים את העבודה הקיימת בתחום (המשך בענף שלה). חריגה = אישור מפורש של ZURIEL, נרשם ביומן.");
    return v.verdict === "OPEN" ? 0 : 3;
  }
  if (mode === "--pr") {
    const number = Number(argv[1]);
    const v = prVerdict(board, number, gh(`repos/${REPO}/pulls/${number}`).body);
    for (const p of v.unnamed || []) console.log(`  חופף ל־#${p.number} (${CLASSES[p.cls].he}) בלי הפניה`);
    console.log(v.verdict === "OK" ? "שער סגירה ל־PR: תקין." : "שער סגירה ל־PR: יש עבודה פתוחה קודמת באותם קבצים. כתוב בגוף ה־PR 'המשך של #N' או 'מחליף את #N', או 'חריגה מאושרת: דחוף|בלתי תלוי · ZURIEL …'.");
    return v.verdict === "OK" ? 0 : 3;
  }
  console.log("שימוש: --board | --scope <paths> | --pr <n> | --after <file> | --snapshot <out.js> | --worklog-query");
  return 1;
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) process.exitCode = main(process.argv.slice(2));
