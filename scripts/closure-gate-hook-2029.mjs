#!/usr/bin/env node
// Closure gate hooks (ZURIEL 2.12.2026): the same decisions as scripts/closure-gate-2029.mjs, enforced at the moments an agent acts —
// before it writes a file, before it creates a branch, before it commits and before it pushes. READ ONLY: it reads a local cache that
// the gate writes at session start and a local task declaration; it never writes the work log, GitHub, the database or any branch.
//
//   claude-pretool   Claude Code PreToolUse (stdin JSON). Exit 2 blocks the tool call and tells Claude why. Edit/Write: the file's
//                    scope. Bash: `git checkout -b`, `git switch -c`, `git branch <new>`, `git worktree add -b`, `git push`.
//   git-pre-commit   staged files (any agent with core.hooksPath=.githooks: Codex and Claude alike).
//   git-pre-push     files of the pushed commits against origin/main.
//
// The cache: .git/closure-gate/board.json (written by `closure-gate-2029.mjs --start --cache`), and the declaration
// .git/closure-gate/task.json ({task, actor, mode, claimId}) written by `--declare`. Both live in .git: never committed.
// Rules: a declared task may continue its own work; READ_ONLY is never blocked; no cache or a stale cache stops writing only
// (COORDINATION_UNVERIFIED) and tells the agent the one command that refreshes it; files outside the repository are not gated.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { isAbsolute, join, relative } from "node:path";
import { pathToFileURL } from "node:url";
import { scopeGate } from "./closure-gate-2029.mjs";

export const CACHE_MAX_AGE_HOURS = 12;
const WRITE_TOOLS = new Set(["Edit", "Write", "MultiEdit", "NotebookEdit"]);
const BRANCH_CMD = /\bgit\s+(?:-C\s+\S+\s+)?(?:checkout\s+(?:-[bB])\b|switch\s+(?:-c|-C|--create)\b|branch\s+(?!-)[\w./-]+|worktree\s+add\s+(?:\S+\s+)*-[bB]\b)/;
const PUSH_CMD = /\bgit\s+(?:-C\s+\S+\s+)?push\b/;

export function repoRoot(cwd = process.cwd()) {
  try { return execFileSync("git", ["rev-parse", "--show-toplevel"], { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch { return null; }
}
export function gateDir(root) { return join(root, ".git", "closure-gate"); }
export function readJson(path) { try { return JSON.parse(readFileSync(path, "utf8")); } catch { return null; } }

// What the agent is about to do, from a Claude PreToolUse payload. Unknown tools are not gated.
export function intentOf(payload, root) {
  const tool = payload?.tool_name, input = payload?.tool_input || {};
  if (WRITE_TOOLS.has(tool)) {
    const file = input.file_path || input.notebook_path;
    if (!file) return { kind: "none" };
    const rel = isAbsolute(file) ? relative(root, file) : file;
    if (rel.startsWith("..") || isAbsolute(rel)) return { kind: "none", note: "outside the repository" };
    if (rel.startsWith(".git/")) return { kind: "none" };
    return { kind: "write", paths: [rel] };
  }
  if (tool === "Bash") {
    const cmd = String(input.command || "");
    if (BRANCH_CMD.test(cmd)) return { kind: "branch", command: cmd };
    if (PUSH_CMD.test(cmd)) return { kind: "push", command: cmd };
  }
  return { kind: "none" };
}

// One decision for every hook. Returns { allow, code, message }.
export function decide({ intent, board, task, now = Date.now(), paths = [] }) {
  if (intent.kind === "none") return { allow: true, code: 0 };
  if (task?.mode === "READ_ONLY") {
    return intent.kind === "write" || intent.kind === "branch" || intent.kind === "push"
      ? { allow: false, code: 2, message: "המשימה הוכרזה READ_ONLY: אין כתיבה, ענף או push. לשינוי: הכרזה מחדש עם --mode WRITE אחרי בדיקת השער." }
      : { allow: true, code: 0 };
  }
  const fresh = board && Date.parse(board.readAt) > now - CACHE_MAX_AGE_HOURS * 36e5;
  if (!fresh) return { allow: false, code: 2, verdict: "COORDINATION_UNVERIFIED", message: `שער הסגירה: אין תמונת מצב עדכנית (עד ${CACHE_MAX_AGE_HOURS} שעות). הרץ: node scripts/closure-gate-2029.mjs --start --cache --worklog <ייצוא היומן>. קריאה וביקורת אינן נחסמות.` };
  if (!task?.task) return { allow: false, code: 2, verdict: "UNDECLARED", message: "שער הסגירה: לפני כתיבה, ענף או push מכריזים על המשימה ועל התחום: node scripts/closure-gate-2029.mjs --declare --task <task_key> --actor <CLAUDE|GPT> --scope <נתיבים> (אחרי שורת BEFORE ביומן)." };
  const scope = intent.kind === "write" ? intent.paths : (paths.length ? paths : task.scope || []);
  if (intent.kind === "write" && task.scope?.length && !intent.paths.every(p => task.scope.some(s => p === s || p.startsWith(s.replace(/\/$/, "") + "/")))) {
    return { allow: false, code: 2, verdict: "OUTSIDE_DECLARED_SCOPE", message: `שער הסגירה: ${intent.paths[0]} מחוץ לתחום שהוכרז למשימה ${task.task}. הרחבת תחום = הכרזה מחדש ובדיקת השער.` };
  }
  if (!scope.length) return { allow: true, code: 0 };
  const v = scopeGate({ scope, taskKey: task.task, actor: task.actor, mode: task.mode || "WRITE", items: board.items || [], claims: board.claims || [], worklogOk: board.worklogOk === true,
    approvals: board.approvals || {}, claimId: task.claimId || null, freeze: board.freeze || null, now });
  if (v.exit === 0) return { allow: true, code: 0, verdict: v.verdict };
  const what = [...(v.blocking || []).map(b => `${b.label} (${b.cls})`), ...(v.rivalClaims || []).map(c => `טענה של ${c.actor}/${c.taskKey}`)].slice(0, 4).join(", ");
  return { allow: false, code: 2, verdict: v.verdict, message: `שער הסגירה (${v.verdict}): ${what || (v.notes || [])[0] || "התחום אינו פתוח"}. ממשיכים בענף הקיים, מכריעים בעבודה החופפת או מבקשים חריגה מאושרת מ־ZURIEL.` };
}

function changedFiles(root, args) { try { return execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).split("\n").filter(Boolean); } catch { return []; } }

function main(argv) {
  const mode = argv[0], root = repoRoot();
  if (!root) return 0;
  const board = readJson(join(gateDir(root), "board.json")), task = readJson(join(gateDir(root), "task.json"));
  let intent, paths = [];
  if (mode === "claude-pretool") {
    let payload = null; try { payload = JSON.parse(readFileSync(0, "utf8")); } catch { return 0; }
    intent = intentOf(payload, root);
  } else if (mode === "git-pre-commit") {
    paths = changedFiles(root, ["diff", "--cached", "--name-only"]); intent = paths.length ? { kind: "write", paths } : { kind: "none" };
  } else if (mode === "git-pre-push") {
    paths = changedFiles(root, ["diff", "--name-only", "origin/main...HEAD"]); intent = { kind: "push" };
  } else { console.error("שימוש: claude-pretool | git-pre-commit | git-pre-push"); return 1; }
  const d = decide({ intent, board, task, paths });
  if (d.allow) return 0;
  console.error(d.message);
  return mode === "claude-pretool" ? 2 : 1;   // Claude Code blocks on exit 2; git blocks on any non-zero exit
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) process.exitCode = main(process.argv.slice(2));
