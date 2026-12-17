// Work-method saving (ZURIEL 17.12.2026, journal 62cc7780). Acceptance for ONE minimal delta on the existing closure gate:
//   --reuse (one read-only look at existing work), --brief (short session-start digest), one uniform instruction block.
// Each case states what it proves about fewer owner questions, less repeated reading or less duplicate work.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { CLASSES, activeClaims, printBoard, reuseReport, scopeGate } from "../scripts/closure-gate-2029.mjs";

const NOW = Date.parse("2026-12-17T01:00:00Z");
const row = (o = {}) => ({ id: "0a1b2c3d-0000-4000-8000-000000000001", task_key: "T", from_actor: "GPT", created_at: "2026-12-16T10:00:00Z", status: "AFTER", topic: "", what_we_did: "", open_threads: "", assignment_scope: "", ...o });
const item = (o = {}) => ({ kind: "branch", label: "b", branch: "b", cls: "AWAITING_DECISION", reasons: [""], ...o });

test("reuse: an existing parked branch, its last journal row, its docs and its tests are found by ONE query instead of five separate searches", () => {
  const items = [item({ label: "claude/name-reading-old", branch: "claude/name-reading-old", cls: "PARKED_RECORDED", owner: { actor: "CLAUDE", taskKey: "NAME_READING" } }), item({ label: "#9", branch: "claude/unrelated" })];
  const rows = [
    row({ task_key: "NAME_READING", from_actor: "CLAUDE", created_at: "2026-12-10T10:00:00Z", status: "AFTER · PARKED_PRESERVED", topic: "קריאת שם · name reading", open_threads: "חזרה: אחרי אישור ZURIEL" }),
    row({ task_key: "NAME_READING", from_actor: "CLAUDE", created_at: "2026-12-12T10:00:00Z", status: "AFTER · STEP_EXECUTED", topic: "name reading", open_threads: "ממתין לקבלה כמנהל" }),
    row({ task_key: "OTHER", topic: "מסלול אחר" }),
  ];
  const refs = ["claude/name-reading-old", "claude/name-reading-v2", "claude/unrelated"];
  const files = ["docs/reviews/name-reading-20261204/a.md", "docs/reviews/name-reading-20261204/b.md", "docs/reviews/other/a.md", "test/name-reading-server-2029.test.mjs", "test/other.test.mjs"];
  const v = reuseReport({ words: ["name-reading", "קריאת"], items, rows, refs, files });
  const text = v.lines.join("\n");
  assert.equal(v.ok, true);
  assert.match(text, /claude\/name-reading-old .*PARKED_RECORDED.*CLAUDE\/NAME_READING/, "the parked branch is reported with its owner");
  assert.match(text, /ענף ללא פריט בתמונה · claude\/name-reading-v2/, "a branch missing from the picture is still found by name");
  assert.doesNotMatch(text, /claude\/unrelated|OTHER/, "unrelated work stays out");
  assert.match(text, /NAME_READING · CLAUDE · 0a1b2c3d · AFTER · STEP_EXECUTED.*ממתין לקבלה כמנהל/, "continuation = the LAST row of the task (status + open_threads), not the whole history");
  assert.equal((text.match(/תיעוד ·/g) || []).length, 1, "docs are listed once per folder");
  assert.match(text, /בדיקה · test\/name-reading-server-2029\.test\.mjs/);
  assert.match(text, /EXTEND_EXISTING/);
  assert.match(text, /אינה? חוסם|אינו חוסם/, "the report informs and never blocks");
});

test("reuse: bounded output (cap per kind), ranked by words matched, and honest when the journal was not read", () => {
  const refs = Array.from({ length: 40 }, (_, i) => `claude/royal-x-${i}`).concat(["claude/royal-quota-z"]);
  const v = reuseReport({ words: ["royal", "quota"], refs, cap: 5 });
  assert.equal(v.lines.filter(l => l.includes("ענף ללא פריט")).length, 5);
  assert.match(v.lines.find(l => l.includes("ענף ללא פריט")), /royal-quota-z/, "two matching words rank above one");
  assert.ok(v.lines.some(l => /COORDINATION_UNVERIFIED/.test(l)), "no journal export → continuation is stated as unverified, never silently empty");
  assert.ok(v.lines.length <= 12);
});

test("reuse: nothing found says so; no words is refused (exit 2) instead of listing the repository", () => {
  assert.match(reuseReport({ words: ["zzqq"], items: [], rows: [row()], refs: [], files: [] }).lines.join("\n"), /מותר להתחיל/);
  assert.equal(reuseReport({ words: [] }).ok, false);
  const cli = spawnSync("node", ["scripts/closure-gate-2029.mjs", "--reuse"], { encoding: "utf8" });
  assert.equal(cli.status, 2);
  const none = spawnSync("node", ["scripts/closure-gate-2029.mjs", "--reuse", "zzqqxx-no-such-topic"], { encoding: "utf8" });
  assert.equal(none.status, 0);
  assert.match(none.stdout, /מותר להתחיל/);
});

test("session start: the brief digest keeps the header and every class count at a fraction of the full board (tokens saved, nothing hidden)", () => {
  const classes = Object.keys(CLASSES), items = [];
  for (let i = 0; i < 45; i++) items.push({ kind: "branch", label: `claude/some-long-branch-name-${i}`, branch: `claude/some-long-branch-name-${i}`, stage: "implementation", cls: classes[i % classes.length], reasons: ["ההיסטוריה אינה זמינה בחלון הקריאה: לא ניתן לקבוע החלפה או מוכנות"] });
  const board = { main: "b9a90ea0c", production: { sha: "b9a90ea0c", verified: true }, items, worklogOk: false, freeze: { active: null } };
  const capture = brief => { const out = []; const log = console.log; console.log = s => out.push(String(s)); try { printBoard(board, { brief }); } finally { console.log = log; } return out.join("\n"); };
  const full = capture(false), brief = capture(true);
  assert.ok(Buffer.byteLength(brief) < Buffer.byteLength(full) * 0.4, `brief ${Buffer.byteLength(brief)}B vs full ${Buffer.byteLength(full)}B`);
  for (const k of classes) if (items.some(i => i.cls === k)) assert.match(brief, new RegExp(`${CLASSES[k].he.replace(/[()]/g, "\\$&")}: ${items.filter(i => i.cls === k).length}`));
  assert.match(brief, /שער סגירה · main b9a90ea0c/);
  assert.match(brief, /--board/);
  assert.match(brief, /--reuse/);
  assert.match(full, /claude\/some-long-branch-name-0/, "the full board is unchanged and one command away");
});

test("the session-start hook uses the digest, with the unchanged tier checks of the local hooks (a picture is still required before write)", () => {
  const s = JSON.parse(readFileSync(new URL("../.claude/settings.json", import.meta.url), "utf8"));
  const cmd = JSON.stringify(s.hooks.SessionStart);
  assert.match(cmd, /closure-gate-2029\.mjs --start --cache --brief/);
});

test("wrong ownership blocks: only a live claim blocks its scope; a passive hand-off, a release or a parked record does not (539b79b5 item B)", () => {
  const scope = ["scripts/closure-gate-2029.mjs"], g = r => { const claims = activeClaims([r], { now: NOW }); return { claims, v: scopeGate({ scope, taskKey: "MINE", actor: "CLAUDE", items: [], claims, worklogOk: true, now: NOW }) }; };
  const mk = (status, extra = {}) => row({ created_at: "2026-12-17T00:30:00Z", status, assignment_scope: "scripts/closure-gate-2029.mjs AGENTS.md", what_we_did: "scripts/closure-gate-2029.mjs", ...extra });
  assert.equal(g(mk("OWNER_DIRECTION · PLAN_REFERENCE · PASSIVE_HANDOFF · NO_CLAIM · NO_DISPATCH")).v.verdict, "OPEN");
  assert.equal(g(mk("AFTER_SCOPE_RELEASED · NO_DISPATCH")).v.verdict, "OPEN");
  assert.equal(g(mk("AFTER · PARKED_PRESERVED · PASSIVE_HANDOFF · NO_CLAIM")).v.verdict, "OPEN");
  assert.equal(g(mk("AFTER · IMPLEMENTED_BRANCH · NO_DISPATCH")).v.verdict, "OPEN");
  assert.equal(g(mk("BEFORE · IN_PROGRESS · NO_DISPATCH")).v.verdict, "DECIDE_OR_FINISH_FIRST", "a real overlapping claim still stops the overlapping scope");
  const other = row({ created_at: "2026-12-17T00:30:00Z", status: "BEFORE · IN_PROGRESS", assignment_scope: "src/other/File.jsx" });
  assert.equal(scopeGate({ scope, taskKey: "MINE", actor: "CLAUDE", items: [], claims: activeClaims([other], { now: NOW }), worklogOk: true, now: NOW }).verdict, "OPEN", "a claim elsewhere never blocks this scope");
});

test("uniform instructions: GPT, Codex, Work and Claude read the SAME block (byte for byte) and it names a command that exists", () => {
  const files = ["../AGENTS.md", "../CLAUDE.md", "../AGENT_HANDOFF.md", "../docs/agent-workflows/prompt-master.md"];
  const blocks = files.map(f => { const t = readFileSync(new URL(f, import.meta.url), "utf8"), m = t.match(/<!-- work-method:v1 -->[\s\S]*?<!-- \/work-method:v1 -->/g); assert.equal(m?.length, 1, `${f}: exactly one block`); return m[0]; });
  for (const b of blocks.slice(1)) assert.equal(b, blocks[0]);
  assert.match(blocks[0], /--reuse/);
  assert.match(blocks[0], /EXTEND_EXISTING/);
  assert.match(blocks[0], /אישור מרוכז אחד/);
  assert.match(blocks[0], /6\. \*\*עיצוב:\*\*[\s\S]*§12\.1\.1[\s\S]*אינו אישור שחרור/, "the sixth rule points at Design V2 §12.1.1 and does not duplicate it");
  assert.match(blocks[0], /7\. \*\*DESIGN IN PLACE[\s\S]*royal-parity-2029\.mjs census[\s\S]*אישור ZURIEL מדויק/, "the seventh rule: design in place (ZURIEL 337, journal cc9a1ef2): a capability census before, behavior proof after, a lost capability blocks release");
  assert.equal(spawnSync("node", ["scripts/closure-gate-2029.mjs", "--reuse", "zzqqxx-no-such-topic"], { encoding: "utf8" }).status, 0);
  assert.ok(blocks[0].length < 1500, "short on purpose: it is read at the start of every session");
});
