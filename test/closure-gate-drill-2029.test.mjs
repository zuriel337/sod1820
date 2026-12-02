// Isolated drill (ZURIEL 1.12.2026): a throw-away git repository, real git facts and the gate run as a separate process, exactly as an
// agent runs it. Proves: overlapping undecided work is stopped, independent work is not, existing work continues, review is never
// blocked, nothing forces a release, a forged approval is rejected and a recorded one is accepted. No network, no GitHub, no database.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { APPROVAL_STATUS, gitFacts } from "../scripts/closure-gate-2029.mjs";

const GATE = new URL("../scripts/closure-gate-2029.mjs", import.meta.url).pathname;
const REQUIRED = ["legacy-production-lock", "live-contracts-2029"];
const green = REQUIRED.map(name => ({ name, conclusion: "success", completedAt: "2026-12-01T10:00:00Z" }));

function drillRepo() {
  const dir = mkdtempSync(join(tmpdir(), "closure-drill-"));
  const git = (...a) => execFileSync("git", a, { cwd: dir, encoding: "utf8", env: { ...process.env, GIT_AUTHOR_NAME: "drill", GIT_AUTHOR_EMAIL: "drill@example.invalid", GIT_COMMITTER_NAME: "drill", GIT_COMMITTER_EMAIL: "drill@example.invalid" } }).trim();
  const put = (f, t) => { mkdirSync(join(dir, f, ".."), { recursive: true }); writeFileSync(join(dir, f), t); };
  const commit = (m, files) => { for (const [f, t] of Object.entries(files)) put(f, t); git("add", "-A"); git("commit", "-q", "-m", m); return git("rev-parse", "HEAD"); };
  git("init", "-q", "-b", "main");
  commit("base", { "src/a.js": "export const a = 1;\n", "src/b.js": "export const b = 1;\n", "src/c.js": "export const c = 1;\n", "src/page.jsx": 'import { a } from "./a.js";\nexport default a;\n' });
  const branch = (name, from, files) => { git("checkout", "-q", "-b", name, from); const h = commit(name, files); git("checkout", "-q", "main"); return h; };
  const overlap = branch("gpt/overlap", "main", { "src/a.js": "export const a = 2;  // undecided change\n" });
  const mine = branch("claude/mine", "main", { "src/b.js": "export const b = 2;  // my continuing work\n" });
  const ready = branch("gpt/ready", "main", { "src/c.js": "export const c = 2;  // ready for approval\n" });
  const replaced = branch("codex/replaced", "main", { "src/d.js": "export const d = 1;  // landed in main by cherry-pick\n" });
  git("checkout", "-q", "-b", "claude/replacer", overlap); const replacer = commit("replacer", { "src/a.js": "export const a = 3;  // replaces #11 and contains it\n" }); git("checkout", "-q", "main");
  const textOnly = branch("gpt/text-only", "main", { "src/a.js": "export const a = 9;  // claims an exception in words only\n" });
  git("cherry-pick", replaced);
  return { dir, git, heads: { overlap, mine, ready, replaced, replacer, textOnly } };
}

function stateFor({ dir, git, heads }) {
  const main = git("rev-parse", "main");
  const item = (number, branchName, head, o = {}) => ({ kind: "pr", number, label: `#${number}`, branch: branchName, head: head.slice(0, 12), headFull: head, title: branchName,
    idleDays: 0, mergeable: "clean", dependsOn: [], checks: [], body: "", ...gitFacts(dir, main, head), ...o });
  return { readAt: "2026-12-01T20:00:00Z", main: main.slice(0, 9), required: REQUIRED, production: null, mergedSupersedes: {}, cwd: dir, actionMap: null, importsSnapshot: null,
    items: [
      item(11, "gpt/overlap", heads.overlap, { checks: green.slice(1) }),            // a required check never ran: undecided, not ready
      item(12, "claude/mine", heads.mine, { checks: green }),
      item(14, "gpt/ready", heads.ready, { checks: green }),
      item(13, "codex/replaced", heads.replaced, { checks: green }),
      item(15, "claude/replacer", heads.replacer, { checks: green, body: "מחליף את #11" }),
      item(16, "gpt/text-only", heads.textOnly, { checks: green, body: "חריגה מאושרת: דחוף · ZURIEL אישר בשיחה" }),
    ] };
}

const NOW_ISO = new Date().toISOString();
const until = new Date(Date.now() + 864e5).toISOString();
const baseRows = [{ id: "10000000-0000-4000-8000-000000000001", task_key: "MINE", from_actor: "CLAUDE", created_at: NOW_ISO, status: "BEFORE; IN_PROGRESS", what_we_did: "ענף claude/mine · #12 · תחום: src/b.js", open_threads: "המשך" }];

function gate(args, { dir, state, rows }) {
  const sf = join(dir, ".drill-state.json"); writeFileSync(sf, JSON.stringify(state));
  const extra = rows ? (writeFileSync(join(dir, ".drill-log.json"), JSON.stringify(rows)), ["--worklog", join(dir, ".drill-log.json")]) : [];
  const r = spawnSync(process.execPath, [GATE, ...args, "--state", sf, ...extra], { cwd: dir, encoding: "utf8" });
  return { code: r.status, out: r.stdout + r.stderr };
}

test("isolated drill: the gate stops overlapping undecided work and nothing else", t => {
  const repo = drillRepo(); t.after(() => rmSync(repo.dir, { recursive: true, force: true }));
  const state = stateFor(repo), env = { dir: repo.dir, state, rows: baseRows };
  const transcript = [];
  const step = (label, args, expectCode, opts = env) => { const r = gate(args, opts); transcript.push(`${label}: exit ${r.code} · ${r.out.trim().split("\n").pop()}`); assert.equal(r.code, expectCode, `${label}\n${r.out}`); return r; };

  // classes from real git facts
  const board = JSON.parse(gate(["--board", "--json"], env).out);
  const cls = Object.fromEntries(board.map(i => [i.number, i.cls]));
  assert.deepEqual(cls, { 11: "AWAITING_DECISION", 12: "READY_FOR_APPROVAL", 14: "READY_FOR_APPROVAL", 13: "SUPERSEDED_PROVEN", 15: "READY_FOR_APPROVAL", 16: "READY_FOR_APPROVAL" });

  step("overlapping undecided work (#11 on src/a.js)", ["--scope", "src/a.js", "--task", "NEW", "--actor", "CLAUDE"], 3);
  step("import dependency (src/page.jsx imports src/a.js)", ["--scope", "src/page.jsx", "--task", "NEW", "--actor", "CLAUDE"], 3);
  step("independent work while READY PRs exist elsewhere", ["--scope", "src/new-feature.js", "--task", "NEW", "--actor", "CLAUDE"], 0);
  step("continuing my own work (#12, task MINE)", ["--scope", "src/b.js", "--task", "MINE", "--actor", "CLAUDE"], 0);
  step("read-only review of the contested scope", ["--scope", "src/a.js", "--task", "NEW", "--actor", "GPT", "--mode", "READ_ONLY"], 0);
  step("superseded-proven work does not block (src/d.js)", ["--scope", "src/d.js", "--task", "NEW", "--actor", "CLAUDE"], 0);
  const r = step("work log unreadable: this scope only", ["--scope", "src/new-feature.js", "--task", "NEW", "--actor", "CLAUDE"], 4, { ...env, rows: null });
  assert.match(r.out, /COORDINATION_UNVERIFIED/);

  // exceptions: words and a vague record are rejected; the agreed record for this task and scope is accepted
  const vague = { id: "20000000-0000-4000-8000-000000000002", task_key: "NEW", from_actor: "CLAUDE", created_at: NOW_ISO, status: APPROVAL_STATUS, what_we_did: `סוג: חריגה-דחוף\nמשימה: NEW\nתחום: src/a.js\nתוקף עד: ${until}` };
  step("forged approval (no quote)", ["--scope", "src/a.js", "--task", "NEW", "--actor", "CLAUDE"], 3, { ...env, rows: [...baseRows, vague] });
  const recorded = { ...vague, id: "20000000-0000-4000-8000-000000000003", what_we_did: `ציטוט: "מאשר חריגה דחופה בתחום src/a.js"\n${vague.what_we_did}` };
  step("recorded approval for task NEW on src/a.js", ["--scope", "src/a.js", "--task", "NEW", "--actor", "CLAUDE"], 0, { ...env, rows: [...baseRows, recorded] });

  // parallel writers on one scope: the earlier claim wins, the later stops
  const claimA = { id: "30000000-0000-4000-8000-00000000000a", task_key: "A", from_actor: "CLAUDE", created_at: new Date(Date.now() - 60000).toISOString(), status: "BEFORE", what_we_did: "תחום: src/zone/" };
  const claimB = { ...claimA, id: "30000000-0000-4000-8000-00000000000b", task_key: "B", from_actor: "GPT", created_at: NOW_ISO, what_we_did: "תחום: src/zone/x.js" };
  step("second claim on the same scope", ["--scope", "src/zone/x.js", "--task", "B", "--actor", "GPT", "--claim-id", claimB.id], 3, { ...env, rows: [...baseRows, claimA, claimB] });
  step("first claim keeps the scope", ["--scope", "src/zone/x.js", "--task", "A", "--actor", "CLAUDE", "--claim-id", claimA.id], 0, { ...env, rows: [...baseRows, claimA, claimB] });

  // CI: overlap is resolved by commits, not by words
  step("#15 replaces #11 and contains its commits", ["--pr", "15"], 0);
  step("#16 claims an exception in words only", ["--pr", "16"], 3);

  // declaration for the hooks: only an open scope is declared (written to .git/closure-gate/task.json, local, never committed)
  const declared = join(repo.dir, ".git/closure-gate/task.json");
  step("declare a task on overlapping undecided work", ["--declare", "--task", "NEW", "--actor", "CLAUDE", "--scope", "src/a.js"], 3);
  assert.equal(existsSync(declared), false, "a blocked scope is not declared");
  step("declare a task on independent work", ["--declare", "--task", "NEW", "--actor", "CLAUDE", "--scope", "src/new-feature.js"], 0);
  assert.equal(existsSync(declared), true);

  // the gate never asks to release: READY items are reported with a decision to present, independent work stays open
  assert.ok(!transcript.some(l => /merge now|חייב למזג/.test(l)));
  writeFileSync(join(repo.dir, ".drill-transcript.txt"), transcript.join("\n"));
  if (process.env.CLOSURE_DRILL_OUT) writeFileSync(process.env.CLOSURE_DRILL_OUT, transcript.join("\n") + "\n");
});
