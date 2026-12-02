// Closure gate completion (ZURIEL 2.12.2026, from handoff 02cf459f): an exception in CI, ownership by claim, the claim pattern, the snapshot
// path, per-job permissions and the gate's own tests wired into the existing required check. Only the new cases.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { APPROVAL_STATUS, CLAIM_RE, activeClaims, classifyItem, evaluate, mergeCheck, ownerRecord, prGate } from "../scripts/closure-gate-2029.mjs";

const GATE = new URL("../scripts/closure-gate-2029.mjs", import.meta.url).pathname;
const NOW = Date.parse("2026-12-02T10:00:00Z");
const at = min => new Date(NOW - min * 6e4).toISOString();
const REQUIRED = ["legacy-production-lock", "live-contracts-2029"];
const green = REQUIRED.map(name => ({ name, conclusion: "success", completedAt: at(60) }));
const row = (o = {}) => ({ id: "00000000-0000-4000-8000-000000000001", task_key: "T", from_actor: "CLAUDE", created_at: at(10), status: "AFTER", topic: "", what_we_did: "", open_threads: "", ...o });
const pr = (o = {}) => ({ kind: "pr", number: 1627, label: "#1627", branch: "claude/release-gates-automation-337", head: "aaaaaaaaaaaa", headFull: "a".repeat(40), headTime: at(300), files: [".github/workflows/x.yml"],
  behind: 0, idleDays: 0, inMain: false, allPatchesInMain: false, absorbedPct: 0, checks: green, mergeable: "clean", dependsOn: [], body: "", ...o });

test("1 an exception in CI: reported, never failed on, never silently passed; the approval gate decides against the log", () => {
  const ref = "88888888-8888-4888-8888-888888888888";
  const older = pr({ number: 1500, label: "#1500", branch: "gpt/old", headFull: "b".repeat(40), files: [".github/workflows/x.yml"], checks: [] });
  const items = evaluate({ items: [older, pr({ body: `חריגה מאושרת: ${ref}` })], rows: null, required: REQUIRED }, { now: NOW }).items;
  const withRef = prGate({ number: 1627, body: `חריגה מאושרת: ${ref}`, items, contains: () => false });
  assert.deepEqual([withRef.verdict, withRef.exit, withRef.deferred], ["EXCEPTION_NEEDS_LOG_CHECK", 0, true], "a real approval must not fail the required check");
  assert.ok(withRef.problems.length, "the overlap is still listed");
  assert.equal(prGate({ number: 1627, body: "", items, contains: () => false }).exit, 3, "no exception: unresolved overlap still fails");
  assert.equal(prGate({ number: 1627, body: "חריגה מאושרת: דחוף · ZURIEL", items, contains: () => false }).exit, 3, "words without a log id still fail");
  // a made-up id passes CI and is stopped at the approval gate
  const rows = [row({ id: "99999999-9999-4999-8999-999999999999", task_key: "REL", status: "BEFORE; IN_PROGRESS", what_we_did: "ענף claude/release-gates-automation-337 · #1627", had_claim: true })];
  const e = evaluate({ items: [pr({ body: `חריגה מאושרת: ${ref}` })], rows, required: REQUIRED, worklogAt: at(2) }, { now: NOW });
  const check = mergeCheck({ number: 1627, head: "a".repeat(12), items: e.items, claims: e.claims, worklogOk: true, worklogAt: e.worklogAt, approvals: e.approvals, now: NOW });
  assert.equal(check.verdict, "APPROVAL_BLOCKED"); assert.match(check.problems.join(" "), /אינה תקפה/);
  const approval = row({ id: ref, status: APPROVAL_STATUS, created_at: at(1), what_we_did: `ציטוט: "מאשר חריגה"\nסוג: חריגה-דחוף\nPR: #1627\nראש: ${"a".repeat(12)}\nתחום: .github/workflows\nתוקף עד: ${new Date(NOW + 864e5).toISOString()}` });
  const e2 = evaluate({ items: [pr({ body: `חריגה מאושרת: ${ref}` })], rows: [...rows, approval], required: REQUIRED, worklogAt: at(2) }, { now: NOW });
  assert.equal(mergeCheck({ number: 1627, head: "a".repeat(12), items: e2.items, claims: e2.claims, worklogOk: true, worklogAt: e2.worklogAt, approvals: e2.approvals, now: NOW }).verdict, "APPROVAL_READY");
  // the CI step: the deferral is a visible notice, in report-only and in enforcement
  const step = readFileSync(new URL("../docs/reviews/closure-gate-20261201/ci-1627/closure-step.yml", import.meta.url), "utf8");
  const run = step.split("run: |\n")[1].split("\n").map(l => l.replace(/^ {10}/, "")).join("\n");
  for (const enforce of ["0", "1"]) {
    const dir = mkdtempSync(join(tmpdir(), "closure-ex-"));
    try {
      mkdirSync(join(dir, "scripts")); writeFileSync(join(dir, "scripts/closure-gate-2029.mjs"), 'console.log("  חריגה מפנה לשורת יומן"); console.log("שער סגירה ל־PR: EXCEPTION_NEEDS_LOG_CHECK"); process.exit(0);');
      const r = spawnSync("bash", ["-c", run], { cwd: dir, encoding: "utf8", env: { ...process.env, PR_NUMBER: "1627", CLOSURE_GATE_ENFORCE: enforce, GITHUB_STEP_SUMMARY: join(dir, "s.md") } });
      assert.equal(r.status, 0, `enforce=${enforce}`); assert.match(r.stdout, /::notice title=Closure gate::an exception is claimed/);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  }
});

test("1b a mention of the phrase is not a claim: only a declaration line is read as an exception (the first real CI run flagged #1635 for describing the feature)", () => {
  const items = evaluate({ items: [pr({ number: 1500, label: "#1500", branch: "gpt/old", headFull: "b".repeat(40), checks: [] }), pr({ number: 1635, label: "#1635", files: [".github/workflows/x.yml"] })], rows: null, required: REQUIRED }, { now: NOW }).items;
  const prose = "## ממצאים\n1. חריגה מאושרת ב־CI מדווחת בהודעה (exit 0).\nהסבר על approved exception בלי נקודתיים.";
  const quiet = evaluate({ items: [pr({ number: 1500, label: "#1500", branch: "gpt/old", headFull: "b".repeat(40), files: ["other.js"], checks: [] }), pr({ number: 1635, label: "#1635", files: [".github/workflows/x.yml"] })], rows: null, required: REQUIRED }, { now: NOW }).items;
  assert.equal(prGate({ number: 1635, body: prose, items: quiet, contains: () => false }).verdict, "OK", "prose that mentions the phrase passes when nothing overlaps");
  const overlapping = evaluate({ items: [pr({ number: 1500, label: "#1500", branch: "gpt/old", headFull: "b".repeat(40), checks: [] }), pr({ number: 1635, label: "#1635" })], rows: null, required: REQUIRED }, { now: NOW }).items;
  assert.equal(prGate({ number: 1635, body: prose, items: overlapping, contains: () => false }).problems.some(p => /טקסט אינו אישור/.test(p)), false, "a mention adds no 'exception without a log id' problem");
  assert.equal(prGate({ number: 1635, body: "חריגה מאושרת: דחוף · ZURIEL", items: overlapping, contains: () => false }).problems.some(p => /טקסט אינו אישור/.test(p)), true, "a declaration without a log id is still refused");
  assert.equal(prGate({ number: 1635, body: "שורה ראשונה\n- חריגה מאושרת : דחוף", items: overlapping, contains: () => false }).problems.some(p => /טקסט אינו אישור/.test(p)), true, "also on a later line, with a list marker");
  assert.ok(items.length === 2);
});

test("2 ownership is a claim, not a mention: a report of another task, a 'do not touch' line and a handoff do not become the owner", () => {
  const item = pr();
  const claim = row({ id: "11111111-1111-4111-8111-111111111111", task_key: "RELEASE_GATES", status: "BEFORE; IN_PROGRESS", created_at: at(300), what_we_did: "ענף claude/release-gates-automation-337 · #1627" });
  const laterReport = row({ id: "22222222-2222-4222-8222-222222222222", task_key: "BRANCH_CLOSURE", status: "AFTER; BRANCH-ONLY", created_at: at(20), what_we_did: "סדרת טלאים ל־#1627, מוכנה" });
  const handoff = row({ id: "33333333-3333-4333-8333-333333333333", task_key: "AUDIT", from_actor: "GPT", status: "AFTER_REVIEW", created_at: at(5), what_we_did: "ביקורת על #1627" });
  assert.equal(ownerRecord(item, [claim, laterReport, handoff]).taskKey, "RELEASE_GATES", "the claiming task, although others mention the PR later (the #1627 case)");
  assert.equal(ownerRecord(item, [claim, laterReport, handoff]).claim, true);
  const doNotTouch = row({ id: "44444444-4444-4444-8444-444444444444", task_key: "CLOSURE", status: "BEFORE; IN_PROGRESS", created_at: at(10), what_we_did: "תחום: scripts/\nלא נוגע: הענף של #1627 (בעליו אחר)" });
  assert.equal(ownerRecord(item, [claim, doNotTouch]).taskKey, "RELEASE_GATES", "a 'do not touch' line is not a claim");
  assert.equal(ownerRecord(item, [doNotTouch]), null, "and alone it names no owner");
  const onlyMentions = ownerRecord(item, [laterReport, handoff]);
  assert.equal(onlyMentions.claim, false, "mentions only: reported, but not an owner with a claim");
  const exported = row({ id: "55555555-5555-4555-8555-555555555555", task_key: "REL", status: "AFTER; MERGED", had_claim: true, what_we_did: "ענף claude/release-gates-automation-337" });
  assert.equal(ownerRecord(item, [exported]).claim, true, "the export flag says this task's group once claimed the work");
  const e = evaluate({ items: [item], rows: [laterReport, handoff], required: REQUIRED, worklogAt: at(2) }, { now: NOW });
  const check = mergeCheck({ number: 1627, head: "a".repeat(12), items: e.items, claims: e.claims, worklogOk: true, worklogAt: e.worklogAt, approvals: {}, now: NOW });
  assert.match(check.problems.join(" "), /אזכור אינו בעלות/, "the approval gate asks for a claim or a recorded handoff of ownership");
});

test("3 a claim is a word of its own: DEPLOY_IN_PROGRESS is not a claim", () => {
  for (const ok of ["BRANCH-ONLY; IN_PROGRESS", "BEFORE", "CLAIMED_WRITE_GPT", "WORKING", "IN_PROGRESS"]) assert.equal(CLAIM_RE.test(ok), true, ok);
  for (const no of ["MERGED; DEPLOY_IN_PROGRESS; WINDOW_SQL_ONLY_SCHEDULED", "AFTER; MERGED", "NOT_IN_PROGRESS_YET"]) assert.equal(CLAIM_RE.test(no), false, no);
  const deploy = row({ task_key: "REL", status: "MERGED; DEPLOY_IN_PROGRESS", what_we_did: "תחום: src/x/" });
  assert.equal(activeClaims([deploy], { now: NOW }).length, 0, "a deploy status does not hold a scope");
  const ctx = { worklogOk: true, rows: [deploy], required: REQUIRED, mergedSupersedes: {}, openNumbers: new Set() };
  assert.notEqual(classifyItem(pr({ checks: [], branch: "x", body: "", files: ["src/x/a.js"] }), { ...ctx, rows: [{ ...deploy, what_we_did: "#1627" }] }).cls, "IN_PROGRESS");
});

test("4 --snapshot writes only a .js file inside the repository", t => {
  const dir = mkdtempSync(join(tmpdir(), "closure-snap-")); t.after(() => rmSync(dir, { recursive: true, force: true }));
  execFileSync("git", ["init", "-q", "-b", "main"], { cwd: dir });
  const state = join(dir, "state.json"); writeFileSync(state, JSON.stringify({ readAt: new Date().toISOString(), main: "abc", required: REQUIRED, items: [], rows: null }));
  const snap = out => spawnSync(process.execPath, [GATE, "--snapshot", out, "--state", state], { cwd: dir, encoding: "utf8" });
  for (const bad of ["../escape.js", join(tmpdir(), "closure-escape.js"), ".git/hooks/post-commit.js", "board.txt", ".github/x.yml"]) assert.equal(snap(bad).status, 1, bad);
  assert.equal(existsSync(join(dir, "..", "escape.js")), false);
  const good = snap("src/board.js"); assert.equal(good.status, 0, good.stdout + good.stderr); assert.match(readFileSync(join(dir, "src/board.js"), "utf8"), /CLOSURE_BOARD/);
});

test("5 wiring: the gate's own tests run in the existing required check, with permissions for that job only", () => {
  const wf = readFileSync(new URL("../.github/workflows/legacy-production-lock.yml", import.meta.url), "utf8");
  const files = readdirSync(new URL("../test/", import.meta.url)).filter(f => /^closure-gate-.*\.test\.mjs$/.test(f));
  assert.ok(files.length >= 5);
  for (const f of files) assert.ok(wf.includes(`test/${f}`), `${f} is run by legacy-production-lock`);
  const top = wf.split("\njobs:")[0], job = wf.split("\njobs:")[1];
  assert.doesNotMatch(top, /pull-requests:|checks:/, "no extra permission at the workflow level");
  assert.match(job, /permissions:\n\s+contents: read\n\s+pull-requests: read[^\n]*\n\s+checks: read/, "extra read permissions on the job");
  assert.doesNotMatch(wf, /permissions:[\s\S]{0,200}(write|admin)/i, "no write permission anywhere in this workflow");
  const step = readFileSync(new URL("../docs/reviews/closure-gate-20261201/ci-1627/closure-step.yml", import.meta.url), "utf8");
  assert.ok(wf.includes(step), "the workflow carries exactly the tested step");
});
