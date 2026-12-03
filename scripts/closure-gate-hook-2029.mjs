#!/usr/bin/env node
// Closure gate hooks (ZURIEL 2.12.2026): the same decisions as scripts/closure-gate-2029.mjs, enforced at the moments an agent acts —
// before it writes a file, creates a branch, commits and pushes. READ ONLY toward GitHub, the database, the work log and every branch.
//
//   claude-pretool   Claude Code PreToolUse (stdin JSON). Exit 2 blocks the tool call and tells Claude why.
//   git-pre-commit   staged files and the current branch (any agent with core.hooksPath=.githooks: Codex and Claude alike).
//   git-pre-push     every pushed ref: its remote branch, and every file it carries against the declared scope.
//
// State lives in git directories, never in the work tree (scripts/closure-gate-2029.mjs gateDirs): the picture
// (board.json) is shared by all worktrees of a clone; the declaration (task.json) belongs to one worktree.
// Freshness is tiered by the weight of the action: a file write may rest on a picture up to 4 hours old; a branch, a commit or a push
// needs the picture AND the work-log export no older than 30 minutes, and the remote branches must not have moved since the picture.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { isAbsolute, join, relative } from "node:path";
import { pathToFileURL } from "node:url";
import { APPROVAL_LOG_MAX_AGE_MIN, boardDrift, enforcing, gateDirs, overlaps, readMergeReceipts, remoteBranchNames, scopeGate } from "./closure-gate-2029.mjs";
import { LEASE_DEFAULTS, freshOwnership, withLeases } from "./lib/ownershipLease2029.mjs";

// Two modes (ZURIEL 2.12.2026). REPORT (the default; git config closure-gate.enforce unset, CLOSURE_GATE_ENFORCE unset): what the gate would stop is
// reported on stderr and local work continues. ENFORCEMENT (git config closure-gate.enforce true, or CLOSURE_GATE_ENFORCE=1): it is stopped, per law v19 §95.
// HARD verdicts stop in BOTH modes: a direct push to main (merge and deploy stay ZURIEL's, deploy_on_request v4) and an agent's own READ_ONLY declaration.
// The freeze is not a block in either mode (the gate states it and ZURIEL decides what is essential): it is shown whenever a branch is opened.
// A merge that the last `--merge-check` of its PR did not clear is the third HARD verdict (ZURIEL 2.12.2026, after #1650): see mergeDecision.
export const HARD_VERDICTS = Object.freeze(["PUSH_TO_MAIN", "READ_ONLY", "MERGE_BLOCKED"]);
export const FRESH_HOURS = Object.freeze({ write: 4, branch: 0.5, commit: 0.5, push: 0.5 });
const WRITE_TOOLS = new Set(["Edit", "Write", "MultiEdit", "NotebookEdit"]);
// `git` with any of its global options before the sub-command: -C <dir>, -c k=v, --git-dir=…, --work-tree=…, --no-pager (ZURIEL 3.12.2026: `git -c … push` was not seen before).
const GIT = String.raw`\bgit(?:\s+(?:-[Cc]\s+\S+|--(?:git-dir|work-tree|namespace)\s+\S+|--[\w-]+(?:=\S+)?))*\s+`;
const BRANCH_CMD = new RegExp(GIT + String.raw`(?:checkout\s+(?:-[bB])\b|switch\s+(?:-c|-C|--create)\b|branch\s+(?!-)[\w./-]+|worktree\s+add\s+(?:\S+\s+)*-[bB]\b)`);
const PUSH_CMD = new RegExp(GIT + String.raw`push\b`);
const ZERO = /^0+$/;

export function readJson(path) { try { return JSON.parse(readFileSync(path, "utf8")); } catch { return null; } }
export function repoRoot(cwd = process.cwd()) {
  try { return execFileSync("git", ["rev-parse", "--show-toplevel"], { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch { return null; }
}
export function newBranchName(cmd) {
  const m = String(cmd).match(new RegExp(GIT + String.raw`(?:checkout\s+-[bB]\s+([^\s;&|]+)|switch\s+(?:-c|-C|--create)\s+([^\s;&|]+)|branch\s+(?!-)([\w./-]+)|worktree\s+add\s+(?:\S+\s+)*-[bB]\s+([^\s;&|]+))`));
  return m ? (m[1] || m[2] || m[3] || m[4]) : null;
}

// Does a `git push` command write to main/master? (--all and --mirror include it.) A bare push or HEAD counts when the checked-out branch is main.
export function pushTargetsMain(cmd, branchNow = null) {
  const m = String(cmd).match(new RegExp(GIT + String.raw`push\b([^;&|\n]*)`));
  if (!m) return false;
  const args = m[1].trim().split(/\s+/).map(a => a.replace(/^["'\x60(]+|["'\x60);]+$/g, "")).filter(Boolean);   // sh -c 'git push origin HEAD:main' leaves a closing quote on the last word
  if (args.some(a => /^--(all|mirror)$/.test(a))) return true;
  const refs = args.filter(a => !a.startsWith("-")).slice(1);   // the first positional is the remote
  const onMain = /^(main|master)$/.test(branchNow || "");
  const dst = r => r.replace(/^\+/, "").split(":").pop().replace(/^refs\/heads\//, "");
  if (refs.some(r => /^(main|master)$/.test(dst(r)) || (dst(r) === "HEAD" && onMain))) return true;
  return !refs.length && onMain;
}

// A merge of a pull request: `gh api -X PUT repos/o/r/pulls/N/merge [-f sha=<head>]`, `gh pr merge N`, a `curl -X PUT .../pulls/N/merge`, or the GitHub MCP tool.
// Reads, edits, closes and comments of the same PR are not merges. Returns null for anything else.
const MERGE_URL = /\bpulls\/(\d+)\/merge\b/;
// Auto-merge (ZURIEL 3.12.2026, gap G1): `PUT pulls/N/ccr/auto_merge`, `gh pr merge --auto`, the GraphQL enablePullRequestAutoMerge and an MCP auto-merge tool merge LATER, after
// a green check, whatever the head is by then. An approval is for one exact head, so an auto-merge can never be the approved merge: it is a merge that names no head.
const AUTO_URL = /\bpulls\/(\d+)\/(?:ccr\/)?auto_?merge\b/i;
const METHOD = /(?:^|[\s;&|(])(?:-X\s*|--method[\s=]+|--request[\s=]+)([A-Za-z]+)\b/i;
export const methodOf = cmd => {
  const m = String(cmd).match(METHOD);
  if (m) return m[1].toUpperCase();
  return /(?:^|\s)(?:-[fF]|--(?:field|raw-field|input)|-d|--data(?:-raw|-binary)?)\b/.test(cmd) ? "POST" : "GET";   // gh api and curl turn to POST once a body is given
};
export function mergeIntentOf(tool, input = {}) {
  if (tool === "mcp__github__merge_pull_request") {
    const n = Number(input.pullNumber ?? input.pull_number ?? input.number), sha = String(input.sha ?? input.head_sha ?? input.expected_head_sha ?? "").trim() || null;
    return { kind: "merge", number: Number.isInteger(n) && n > 0 ? n : null, sha, command: tool };
  }
  if (/^mcp__.*auto_?merge/i.test(String(tool)) && !/disable/i.test(String(tool))) {
    const n = Number(input.pullNumber ?? input.pull_number ?? input.number);
    return { kind: "merge", auto: true, number: Number.isInteger(n) && n > 0 ? n : null, sha: null, command: tool };
  }
  if (tool !== "Bash") return null;
  const cmd = String(input.command || "");
  const auto = cmd.match(AUTO_URL);
  if (auto && /\b(?:gh\s+api|curl)\b/.test(cmd) && ["PUT", "POST", "PATCH"].includes(methodOf(cmd))) return { kind: "merge", auto: true, number: Number(auto[1]), sha: null, command: cmd };
  if (/\bgh\s+pr\s+merge\b[^;&|\n]*\s--auto\b/.test(cmd)) { const n = cmd.match(/\bgh\s+pr\s+merge\b\s*(?:[^;&|\n]*?)(\d+)(?:\s|$)/); return { kind: "merge", auto: true, number: n ? Number(n[1]) : null, sha: null, command: cmd }; }
  if (/\bgh\s+api\s+graphql\b/.test(cmd) && /\b(?:enablePullRequestAutoMerge|mergePullRequest)\b/.test(cmd)) return { kind: "merge", auto: /enablePullRequestAutoMerge/.test(cmd), number: null, sha: null, command: cmd };   // the GraphQL id names no PR number: refused as unparsed
  const put = /(?:^|[\s;&|(])(?:-X\s*|--method[\s=]+|--request[\s=]+)PUT\b/i.test(cmd);
  const api = /\b(?:gh\s+api|curl)\b/.test(cmd);
  const url = cmd.match(MERGE_URL);
  const ghPr = cmd.match(/\bgh\s+pr\s+merge\b\s*(?:[^;&|\n]*?)(\d+)?(?:\s|$)/);
  if (!(api && put && url) && !ghPr) return null;
  const shaM = cmd.match(/(?:-[fF]|--raw-field|--field)\s+sha=([0-9a-fA-F]+)/) || cmd.match(/--match-head-commit\s+([0-9a-fA-F]+)/) || cmd.match(/["']sha["']\s*:\s*["']([0-9a-fA-F]+)["']/);
  const n = url ? Number(url[1]) : (ghPr?.[1] ? Number(ghPr[1]) : null);
  return { kind: "merge", number: Number.isInteger(n) && n > 0 ? n : null, sha: shaM ? shaM[1].toLowerCase() : null, command: cmd };
}

// The merge guard. A merge goes through only when the LAST `--merge-check` of that PR said APPROVAL_READY for the exact head being merged,
// from a work-log export that is still within the approval limit, and no branch has appeared since that check. Everything else is blocked in BOTH modes
// (merge stays ZURIEL's, deploy_on_request v4; the guard only makes the gate's own answer binding): no check, a check that did not clear (any verdict other than
// APPROVAL_READY, including COORDINATION_UNVERIFIED and UNKNOWN_PR), a merge that does not name the head, a different head, a stale export, a new or unverifiable branch list.
export function mergeDecision({ intent, receipts = {}, branchesNow = null, now = Date.now() }) {
  const deny = (code, message) => ({ allow: false, code: 2, verdict: "MERGE_BLOCKED", reason: code, message: `שער המיזוג (${code}): ${message}` });
  if (intent.auto) return deny("MERGE_AUTO", "מיזוג אוטומטי ימזג מאוחר יותר ראש שאינו מוכר לשער, ואישור הוא לראש מדויק אחד. אין מיזוג אוטומטי: מריצים --merge-check לראש המדויק וממזגים בפקודה שמצמידה את ה־sha.");
  if (!intent.number) return deny("MERGE_PR_UNPARSED", "לא ניתן לזהות איזה PR ממוזג, ולכן אי אפשר להוכיח שנבדק. מיזוג רק בפקודה שמכילה את מספר ה־PR ואת ה־sha המדויק.");
  const r = receipts[String(intent.number)];
  const how = `node scripts/closure-gate-2029.mjs --merge-check ${intent.number} --head <sha מלא> --worklog <ייצוא טרי>`;
  if (!r) return deny("MERGE_NOT_CHECKED", `#${intent.number} לא נבדק בשער האישור. להריץ: ${how}, ולמזג רק כשהתוצאה APPROVAL_READY.`);
  if (r.verdict !== "APPROVAL_READY") return deny("MERGE_NOT_READY", `התשובה האחרונה של השער ל־#${intent.number} היא ${r.verdict}, לא APPROVAL_READY (${r.at}). עוצרים, מדווחים ל־ZURIEL, ומריצים בדיקה חדשה אחרי הסדרת החסם.`);
  if (!intent.sha) return deny("MERGE_NO_EXACT_HEAD", `המיזוג אינו מצמיד ראש: להוסיף -f sha=<${(r.headFull || "").slice(0, 12) || "ראש מלא"}…> כדי שגיטהאב ידחה מיזוג של ראש אחר.`);
  if (!r.headFull || intent.sha.length < 40 || String(intent.sha).toLowerCase() !== String(r.headFull).toLowerCase()) return deny("MERGE_HEAD_CHANGED", `ה־sha שבפקודה (${intent.sha.slice(0, 12)}) אינו הראש המלא שהשער אישר (${String(r.headFull || "לא נשמר").slice(0, 12)}). מיזוג רק לראש מלא ומדויק; אחרי שינוי ראש חוזרים על הבדיקה.`);
  const wl = Date.parse(r.worklogAt);
  if (!Number.isFinite(wl) || now - wl > APPROVAL_LOG_MAX_AGE_MIN * 60000) return deny("MERGE_STALE_EXPORT", `ייצוא היומן שהשער קרא ישן מ־${APPROVAL_LOG_MAX_AGE_MIN} דקות או ללא זמן. ייצוא טרי ובדיקה חוזרת לפני המיזוג.`);
  const at = Date.parse(r.at);
  if (!Number.isFinite(at) || now - at > APPROVAL_LOG_MAX_AGE_MIN * 60000) return deny("MERGE_STALE_CHECK", `הבדיקה האחרונה של #${intent.number} ישנה מ־${APPROVAL_LOG_MAX_AGE_MIN} דקות. בדיקה חוזרת לפני המיזוג.`);
  if (!Array.isArray(r.branches) || !Array.isArray(branchesNow)) return deny("MERGE_BRANCHES_UNVERIFIED", "אי אפשר לאמת שלא נוסף ענף מאז הבדיקה (רשימת הענפים לא נקראה). בדיקה חוזרת כשהרשת זמינה.");
  const known = new Set(r.branches), added = branchesNow.filter(b => !known.has(b));
  if (added.length) return deny("MERGE_NEW_BRANCH", `נוסף ענף מאז בדיקת השער (${added.slice(0, 3).join(", ")}). הייצוא אינו מכיר אותו: ייצוא טרי ובדיקה חוזרת לפני המיזוג.`);
  return { allow: true, code: 0, verdict: "MERGE_CLEARED" };
}

// What the agent is about to do, from a Claude PreToolUse payload. Unknown tools are not gated.
export function intentOf(payload, root, branchNow = null) {
  const tool = payload?.tool_name, input = payload?.tool_input || {};
  if (WRITE_TOOLS.has(tool)) {
    const file = input.file_path || input.notebook_path;
    if (!file) return { kind: "none" };
    const rel = isAbsolute(file) ? relative(root, file) : file;
    if (rel.startsWith("..") || isAbsolute(rel)) return { kind: "none", note: "outside the repository" };
    if (rel.startsWith(".git/") || rel === ".git") return { kind: "none" };
    return { kind: "write", paths: [rel] };
  }
  const merge = mergeIntentOf(tool, input);
  if (merge) return merge;
  const apiMain = mainWriteViaApi(tool, input);
  if (apiMain) return apiMain;
  if (tool === "Bash") {
    const cmd = String(input.command || "");
    const tamper = tamperOf(cmd);
    if (BRANCH_CMD.test(cmd)) return { kind: "branch", command: cmd, name: newBranchName(cmd), ...(tamper ? { tamper } : {}) };
    if (PUSH_CMD.test(cmd)) return { kind: "push", command: cmd, toMain: pushTargetsMain(cmd, branchNow), ...(tamper ? { tamper } : {}) };
    // an interpreter that runs git with its arguments as a list (subprocess.run(["git","push","origin","HEAD:main"])): the same words, read once the quotes and commas are gone
    const flat = cmd.replace(/["'\x60\[\],()]+/g, " ");
    if (/\b(?:python3?|node|ruby|perl|php|deno|bun)\b/.test(cmd) && PUSH_CMD.test(flat)) return { kind: "push", command: cmd, toMain: pushTargetsMain(flat, branchNow), ...(tamper ? { tamper } : {}) };
    if (tamper) return { kind: "tamper", command: cmd, tamper };
  }
  return { kind: "none" };
}

// A write to main that does not go through `git push` (ZURIEL 3.12.2026, gap G1). A pull-request merge has its own guard; these are the ways to change main without one:
// the branch-merge API (`POST /merges`, base main), the contents API (`PUT /contents/<file>` with branch main or none, and none IS the default branch), the refs API on main,
// the GraphQL commit/ref mutations on main, and the GitHub MCP file tools on main. All of them are the same HARD verdict as a direct push: PUSH_TO_MAIN.
const MAIN_RE = /^(?:refs\/heads\/)?(main|master)$/;
export function mainWriteViaApi(tool, input = {}) {
  if (tool === "mcp__github__create_or_update_file" || tool === "mcp__github__push_files" || tool === "mcp__github__delete_file") {
    const br = String(input.branch ?? "").trim();
    return !br || MAIN_RE.test(br) ? { kind: "push", toMain: true, via: "api", command: tool } : null;
  }
  if (tool !== "Bash") return null;
  const cmd = String(input.command || "");
  if (!/\b(?:gh\s+api|curl|wget|http|https)\b/.test(cmd)) return null;
  const method = methodOf(cmd), field = name => { const m = cmd.match(new RegExp("(?:-[fF]|--(?:raw-)?field)\\s+[\"']?" + name + "=([^\\s\"']+)")) || cmd.match(new RegExp("[\"']" + name + "[\"']\\s*:\\s*[\"']([^\"']+)[\"']")); return m ? m[1] : null; };
  const hit = why => ({ kind: "push", toMain: true, via: "api", why, command: cmd });
  if (/\brepos\/[^/\s]+\/[^/\s]+\/merges\b/.test(cmd) && method === "POST" && MAIN_RE.test(field("base") || "")) return hit("POST /merges base=main");
  if (/\/contents\//.test(cmd) && (method === "PUT" || method === "DELETE")) { const br = field("branch"); if (!br || MAIN_RE.test(br)) return hit("contents API on main"); }
  if (/\/git\/refs\/heads\/(?:main|master)\b/.test(cmd) && method !== "GET") return hit("refs API on main");
  if (/\/git\/refs\b(?!\/)/.test(cmd) && method === "POST" && MAIN_RE.test(field("ref") || "")) return hit("refs API create main");
  if (/\bgraphql\b/.test(cmd) && /\b(?:createCommitOnBranch|updateRef|createRef)\b/.test(cmd) && /\b(?:main|master)\b/.test(cmd)) return hit("GraphQL commit/ref on main");
  return null;
}

// Bypassing the gate itself (ZURIEL 3.12.2026, gap G1/G4). The git hooks and the Claude hook are the agent-side enforcement; these commands switch them off. They are blocked in
// ENFORCEMENT mode and reported in REPORT mode (not hard: the owner may need `core.hooksPath` repaired); turning enforcement ON is never a tamper.
const ON = /^(?:1|true|yes|on)$/i;
export function tamperOf(cmd) {
  const c = String(cmd).replace(/(?:^|\s)(?:-m|--message)(?:=|\s+)(?:"(?:[^"\\]|\\.)*"|'[^']*')/g, " -m MSG");   // a commit message that talks about --no-verify is not the flag
  if (!/\bgit\b|CLOSURE_GATE|\.githooks|\.git\/hooks|\.claude\/settings/.test(c)) return null;
  if (/--no-verify\b/.test(c) && new RegExp(GIT + String.raw`(?:commit|push|merge|rebase|am|cherry-pick|revert)\b`).test(c)) return "--no-verify";
  const hp = c.match(/\bgit\b[^;&|\n]*?-c\s+core\.hookspath(?:=(\S*))?/i);
  if (hp && !/^\.githooks\/?$/.test(hp[1] || "")) return "core.hooksPath override";
  const cfg = c.match(new RegExp(GIT + String.raw`config\b([^;&|\n]*)`));
  if (cfg) {
    const a = cfg[1].trim().split(/\s+/).map(x => x.replace(/^["']+|["']+$/g, ""));
    const i = a.findIndex(x => /^(?:core\.hookspath|closure-gate\.enforce)$/i.test(x));
    if (i >= 0) {
      const key = a[i].toLowerCase(), label = key === "core.hookspath" ? "core.hooksPath" : key, val = a[i + 1];
      if (a.some(x => /^--(?:unset|unset-all|remove-section)$/.test(x))) return `${label} removed`;
      if (key === "core.hookspath" && val !== undefined && !/^\.githooks\/?$/.test(val)) return "core.hooksPath changed";
      if (key === "closure-gate.enforce" && val !== undefined && !ON.test(val)) return "closure-gate.enforce turned off";
    }
  }
  const env = c.match(/\bCLOSURE_GATE_ENFORCE=(\S*)/);
  if (env && !ON.test(env[1].replace(/^["']|["']$/g, ""))) return "CLOSURE_GATE_ENFORCE turned off";
  if (/\bunset\s+CLOSURE_GATE_ENFORCE\b/.test(c)) return "CLOSURE_GATE_ENFORCE unset";
  if (/(?:\brm\b|\bmv\b|\bsed\s+-i|\btee\b|\bchmod\b|\btruncate\b|>>?)\s*[^;&|\n]*(?:\.githooks\/|\.git\/hooks\/|\.claude\/settings)/.test(c)) return "hook files changed from the shell";
  return null;
}

const inside = (scope, p) => scope.some(s => p === s.replace(/\/$/, "") || p.startsWith(s.replace(/\/$/, "") + "/"));

// One decision for every hook. `drift` lists branches that moved since the picture; `branchNow` is the checked-out branch;
// `pushes` is [{ remoteBranch, files }] for a push. Returns { allow, code, verdict, message }.
export function decide({ intent, board, task, now = Date.now(), paths = [], drift = [], branchNow = null, pushes = null, enforce = true, receipts = {}, branchesNow = null }) {
  const kind = intent.kind;
  if (kind === "none") return { allow: true, code: 0 };
  if (kind === "merge") return mergeDecision({ intent, receipts, branchesNow, now });
  const block = (verdict, message) => (enforce || HARD_VERDICTS.includes(verdict)) ? { allow: false, code: 2, verdict, message } : { allow: true, code: 0, report: true, verdict, message };
  if (kind === "push" && (intent.toMain || (pushes || []).some(p => /^(main|master)$/.test(p.remoteBranch)))) return { allow: false, code: 2, verdict: "PUSH_TO_MAIN", message: "שער הסגירה: דחיפה ישירה ל־main אסורה בכל מצב. מיזוג ופריסה הם אישור מפורש של ZURIEL לראש מדויק (deploy_on_request v4)." };
  if (intent.tamper || kind === "tamper") return block("GATE_TAMPER", `שער הסגירה: הפקודה מבטלת או עוקפת את השער עצמו (${intent.tamper}). השער אינו מבוטל מתוך משימה: הפעלה, כיבוי ותיקון של ה־Hooks והמתג הם אישור של ZURIEL. (במצב דיווח זו רק הערה.)`);
  if (task?.mode === "READ_ONLY") return block("READ_ONLY", "המשימה הוכרזה READ_ONLY: אין כתיבה, ענף, commit או push. לשינוי: הכרזה מחדש עם --mode WRITE אחרי בדיקת השער.");
  const tier = FRESH_HOURS[kind] ?? FRESH_HOURS.write, heavy = kind !== "write";
  const age = t => (t && Number.isFinite(Date.parse(t))) ? (now - Date.parse(t)) / 36e5 : Infinity;
  if (!board || age(board.readAt) > tier) return block("COORDINATION_UNVERIFIED", `שער הסגירה: אין תמונת מצב בגיל של עד ${tier < 1 ? tier * 60 + " דקות" : tier + " שעות"} לפעולה הזאת. הרץ: node scripts/closure-gate-2029.mjs --start --cache --worklog <ייצוא היומן>. קריאה וביקורת אינן נחסמות.`);
  if (heavy && (!board.worklogOk || age(board.worklogAt) > tier)) return block("COORDINATION_UNVERIFIED", "שער הסגירה: לפני ענף, commit או push דרוש ייצוא יומן חדש (עד 30 דקות), כי הבעלות עלולה להשתנות. הרץ את --worklog-query בקריאה, שמור את התוצאה והרץ --start --cache --worklog.");
  if (heavy && drift.length) return block("COORDINATION_UNVERIFIED", `שער הסגירה: ענפים השתנו מאז תמונת המצב (${drift.slice(0, 3).join(", ")}). ריענון: --start --cache --worklog.`);
  if (!task?.task) return block("UNDECLARED", "שער הסגירה: לפני כתיבה, ענף, commit או push מכריזים על המשימה ועל התחום: node scripts/closure-gate-2029.mjs --declare --task <task_key> --actor <CLAUDE|GPT> --scope <נתיבים> [--branch <ענף>] [--claim-id <id>] (אחרי שורת BEFORE ביומן).");
  const declared = task.scope || [];
  const files = kind === "push" ? [...new Set((pushes || []).flatMap(p => p.files))] : (kind === "write" || kind === "commit" ? (kind === "write" ? intent.paths : paths) : []);
  if (kind === "branch") {
    if (task.branch && intent.name && intent.name !== task.branch) return block("NEW_BRANCH_NOT_DECLARED", `שער הסגירה: נוצר ענף ${intent.name}, אבל המשימה ${task.task} הוכרזה על הענף ${task.branch}. ממשיכים בענף הקיים, או מכריזים מחדש עם --branch ${intent.name} אחרי בדיקת השער.`);
    if (!intent.name && task.branch) return { allow: true, code: 0, verdict: "BRANCH_UNPARSED" };
  }
  if (kind === "commit" || kind === "push") {
    if (task.branch && kind === "commit" && branchNow && branchNow !== task.branch) return block("BRANCH_MISMATCH", `שער הסגירה: ה־commit בענף ${branchNow}, והמשימה ${task.task} הוכרזה על ${task.branch}.`);
  }
  if (kind === "push") {
    for (const p of pushes || []) {
      if (task.branch && p.remoteBranch !== task.branch) return block("BRANCH_MISMATCH", `שער הסגירה: הדחיפה לענף ${p.remoteBranch}, והמשימה ${task.task} הוכרזה על ${task.branch}.`);
    }
  }
  if ((kind === "write" || kind === "commit" || kind === "push") && files.length && declared.length) {
    const outside = files.filter(f => !inside(declared, f));
    if (outside.length) return block("OUTSIDE_DECLARED_SCOPE", `שער הסגירה: ${outside.length > 1 ? outside.length + " קבצים (למשל " + outside[0] + ")" : outside[0]} מחוץ לתחום שהוכרז למשימה ${task.task}. הרחבת תחום = הכרזה מחדש ובדיקת השער.`);
  }
  const scope = files.length ? files : declared;
  if (!scope.length) return { allow: true, code: 0 };
  const v = scopeGate({ scope, taskKey: task.task, actor: task.actor, mode: task.mode || "WRITE", items: board.items || [], claims: board.claims || [], worklogOk: board.worklogOk === true,
    approvals: board.approvals || {}, claimId: task.claimId || null, session: task.session || null, strictOwnership: Boolean(task.claimId || task.session), freeze: board.freeze || null, now });
  if (v.exit === 0) return { allow: true, code: 0, verdict: v.verdict, notes: v.notes || [] };
  const what = [...(v.blocking || []).map(b => `${b.label} (${b.cls})`), ...(v.rivalClaims || []).map(c => `טענה של ${c.actor}/${c.taskKey}`)].slice(0, 4).join(", ");
  return block(v.verdict, `שער הסגירה (${v.verdict}): ${what || (v.notes || [])[0] || "התחום אינו פתוח"}. ממשיכים בענף הקיים, מכריעים בעבודה החופפת או מבקשים חריגה מאושרת מ־ZURIEL.`);
}

// FRESH OWNERSHIP NOTICE (ZURIEL 4.12.2026, report only). Before a commit or a push the declared holder (task, actor, SESSION, claim id) is checked against the cached work-log export:
// is the export fresh, is mine the current generation, did anyone take the scope over. The answer is printed and NEVER changes the decision above, in report mode and in enforcement mode alike
// (the lease is not switched on; this only shows what it would say). It reads only the cached board: no network, no git remote, so a silent claim reads UNKNOWN, never "fine".
// An old session that comes back therefore sees TAKEN_OVER / STALE_LOG before it writes, with the rescue commands, instead of finding out from a review.
export function ownershipNotice({ board, task, now = Date.now(), unpushed = 0, dirty = false, branch = null, head = null } = {}) {
  if (!task?.task || !board?.worklogOk) return null;
  if (!task.claimId && !task.session) return { verdict: "IDENTITY_MISSING", exit: 4, lines: ["ההכרזה אינה נושאת מזהה טענה או סשן: בעלות אינה מאומתת לפי זהות (שם הסוכן ומפתח המשימה אינם זהות). להכריז מחדש עם --claim-id או --session"] };
  const claims = withLeases(board.claims || [], { activity: { logAgeMin: board.worklogAt ? (now - Date.parse(board.worklogAt)) / 6e4 : Infinity }, now, policy: LEASE_DEFAULTS });
  const v = freshOwnership({ claims, taskKey: task.task, actor: task.actor, session: task.session || null, claimId: task.claimId || null, overlaps, exportAt: board.worklogAt || null, now, policy: LEASE_DEFAULTS, unpushed, dirty, branch, head });
  return { verdict: v.verdict, exit: v.exit, lines: v.instructions || [] };
}

const git = (root, ...args) => { try { return execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch { return ""; } };
const lines = s => s.split("\n").filter(Boolean);

// Branches whose remote head moved after the picture was read (shared with the session-start reuse check; no answer = no drift reported here).
export const driftOf = (root, board) => boardDrift(root, board) || [];
export function pushedRefs(root, stdinText) {
  return lines(stdinText).map(l => l.split(" ")).filter(p => p.length >= 4).map(([localRef, localSha, remoteRef, remoteSha]) => {
    if (ZERO.test(localSha)) return { remoteBranch: remoteRef.replace(/^refs\/heads\//, ""), files: [], deletion: true };
    const base = ZERO.test(remoteSha) ? git(root, "merge-base", "origin/main", localSha) : remoteSha;
    return { remoteBranch: remoteRef.replace(/^refs\/heads\//, ""), files: base ? lines(git(root, "diff", "--name-only", `${base}..${localSha}`)) : lines(git(root, "diff", "--name-only", "origin/main..." + localSha)) };
  });
}

function main(argv) {
  const mode = argv[0], root = repoRoot();
  if (!root) return 0;
  const dirs = gateDirs(root);
  const board = readJson(join(dirs.board, "board.json")), task = readJson(join(dirs.task, "task.json"));
  let intent, paths = [], pushes = null;
  if (mode === "claude-pretool") {
    let payload = null; try { payload = JSON.parse(readFileSync(0, "utf8")); } catch { return 0; }
    intent = intentOf(payload, root, git(root, "rev-parse", "--abbrev-ref", "HEAD"));
  } else if (mode === "git-pre-commit") {
    paths = lines(git(root, "diff", "--cached", "--name-only")); intent = paths.length ? { kind: "commit", paths } : { kind: "none" };
  } else if (mode === "git-pre-push") {
    let text = ""; try { text = readFileSync(0, "utf8"); } catch { text = ""; }
    pushes = pushedRefs(root, text).filter(p => !p.deletion); intent = pushes.length ? { kind: "push" } : { kind: "none" };
  } else { console.error("שימוש: claude-pretool | git-pre-commit | git-pre-push"); return 1; }
  const heavy = intent.kind !== "none" && intent.kind !== "write";
  const isMerge = intent.kind === "merge";
  const d = decide({ intent, board, task, paths, pushes, drift: heavy && !isMerge ? driftOf(root, board) : [], branchNow: git(root, "rev-parse", "--abbrev-ref", "HEAD"), enforce: enforcing(root),
    receipts: isMerge ? readMergeReceipts(dirs.board) : {}, branchesNow: isMerge ? remoteBranchNames(root) : null });
  if (heavy && !isMerge && d.verdict !== "PUSH_TO_MAIN") {
    // Report-only notice; any failure inside it is silent so that it can never stop work.
    try {
      const upstream = task?.branch ? git(root, "rev-list", "--count", `origin/${task.branch}..HEAD`) : "";
      const n = ownershipNotice({ board, task, branch: git(root, "rev-parse", "--abbrev-ref", "HEAD"), head: git(root, "rev-parse", "HEAD"), unpushed: Number(upstream) || 0, dirty: git(root, "status", "--porcelain") !== "" });
      if (n && n.exit !== 0) console.error(`[שער הסגירה · אימות בעלות טרייה · דיווח בלבד] ${n.verdict}${n.lines.length ? "\n  " + n.lines.join("\n  ") : ""}`);
    } catch { /* never blocks */ }
  }
  if (d.report) { console.error(`[שער הסגירה · מצב דיווח, לא חוסם] ${d.message}`); return 0; }
  if (d.allow) { if (intent.kind === "branch" && d.notes?.length) console.error(`שער הסגירה: ${d.notes.join(" · ")}`); return 0; }
  console.error(d.message);
  return mode === "claude-pretool" ? 2 : 1;   // Claude Code blocks on exit 2; git blocks on any non-zero exit
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) process.exitCode = main(process.argv.slice(2));
