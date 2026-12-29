// Closure gate — acceptance cases approved by ZURIEL (1.12.2026). Every decision is a pure function over read evidence, so a fresh agent
// with no memory gets the same answer as any other session or CI run.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { APPROVAL_STATUS, CLASSES, FREEZE_TASK_KEY, activeClaims, afterGate, claimRace, claimedStage, classifyItem, evaluate, liveGate, ownerRecord, parsePaths,
  prGate, readyGates, relationsOf, scopeGate, stageOf, surfaceIndex, verifyApproval } from "../scripts/closure-gate-2029.mjs";

const NOW = Date.parse("2026-12-01T20:00:00Z");
const REQUIRED = ["legacy-production-lock", "live-contracts-2029", "perf-contracts-2029"];
const green = () => REQUIRED.map(name => ({ name, conclusion: "success", completedAt: "2026-12-01T10:00:00Z" }));
const pr = (o = {}) => ({ kind: "pr", number: 100, label: "#100", branch: "claude/x", head: "aaaaaaaaaaaa", headFull: "a".repeat(40), files: ["src/a.js"], behind: 0, idleDays: 0,
  inMain: false, allPatchesInMain: false, absorbedPct: 0, checks: green(), mergeable: "clean", dependsOn: [], ...o });
const ctx = (o = {}) => ({ worklogOk: true, rows: [], required: REQUIRED, mergedSupersedes: {}, openNumbers: new Set([100, 200, 300]), ...o });
const at = h => new Date(NOW - h * 36e5).toISOString();
const row = (o = {}) => ({ id: "00000000-0000-4000-8000-000000000001", task_key: "T", from_actor: "CLAUDE", created_at: at(1), status: "IN_PROGRESS", topic: "", what_we_did: "", open_threads: "", ...o });
const evalItems = (items, rows = []) => evaluate({ items, rows, required: REQUIRED, mergedSupersedes: {} }, { now: NOW });

test("partial replacement: 95% line overlap or a merged PR's claim is an indication for review, never proof; proof is commits already in main", () => {
  assert.equal(classifyItem(pr({ absorbedPct: 99 }), ctx()).cls, "SUPERSEDED_CANDIDATE");
  assert.equal(classifyItem(pr(), ctx({ mergedSupersedes: { 100: 1546 } })).cls, "SUPERSEDED_CANDIDATE");
  assert.equal(classifyItem(pr({ absorbedPct: 100, allPatchesInMain: true }), ctx()).cls, "SUPERSEDED_PROVEN");
  assert.equal(classifyItem(pr({ inMain: true }), ctx()).cls, "SUPERSEDED_PROVEN");
  assert.equal(CLASSES.SUPERSEDED_CANDIDATE.blocks, true, "an undecided candidate still stops writing in its scope");
  assert.equal(CLASSES.SUPERSEDED_PROVEN.blocks, false);
  assert.match(CLASSES.SUPERSEDED_CANDIDATE.proof, /אינדיקציה/);
});

test("old work: age and silence are attributes, not abandonment; a recorded pause with reason, owner and return condition is decided", () => {
  const old = classifyItem(pr({ behind: 900, idleDays: 60, checks: [] }), ctx());
  assert.equal(old.cls, "AWAITING_DECISION");
  assert.deepEqual([old.attrs.behind, old.attrs.idleDays], [900, 60]);
  assert.ok(!Object.keys(CLASSES).some(k => /STALE|ABANDON/.test(k)), "no class infers abandonment");
  const parked = row({ status: "PARKED", what_we_did: "#100 מושהה\nסיבה: מחכה ל־#1621\nבעלים: GPT\nתנאי חזרה: אחרי מיזוג #1621" });
  assert.equal(classifyItem(pr({ checks: [] }), ctx({ rows: [parked] })).cls, "PARKED_RECORDED");
  const half = row({ status: "PARKED", what_we_did: "#100 מושהה\nסיבה: עומס" });
  assert.equal(classifyItem(pr({ checks: [] }), ctx({ rows: [half] })).cls, "AWAITING_DECISION", "a pause without owner and return condition is not a decision");
});

test("ready for release needs every required check of main's ruleset green on the exact head, nothing failing or pending, no conflict, no open dependency", () => {
  assert.equal(classifyItem(pr(), ctx()).cls, "READY_FOR_APPROVAL");
  assert.equal(classifyItem(pr({ checks: green().slice(1) }), ctx()).cls, "AWAITING_DECISION", "a required check that did not run on this head");
  assert.deepEqual(readyGates(green().slice(1), REQUIRED).missing, ["legacy-production-lock"]);
  assert.equal(classifyItem(pr({ checks: [...green(), { name: "els-gate", conclusion: "failure" }] }), ctx()).cls, "BLOCKED", "an advisory failure blocks too");
  assert.equal(classifyItem(pr({ checks: [...green(), { name: "els-gate", conclusion: null }] }), ctx()).cls, "IN_PROGRESS");
  assert.equal(classifyItem(pr({ mergeable: "dirty" }), ctx()).cls, "BLOCKED");
  assert.equal(classifyItem(pr({ dependsOn: [200] }), ctx()).cls, "BLOCKED");
  assert.equal(classifyItem(pr({ dependsOn: [999] }), ctx()).cls, "READY_FOR_APPROVAL", "a merged dependency is not open");
  assert.equal(classifyItem(pr({ draft: true }), ctx()).cls, "READY_FOR_APPROVAL", "draft is presentation, not a gate");
  const stale = classifyItem(pr({ behind: 840 }), ctx());
  assert.equal(stale.cls, "AWAITING_DECISION", "green checks on a base 840 commits old are not today's gates");
  assert.match(stale.reasons[0], /יישור והרצה חוזרת/);
});

test("stages are separate: plan, implementation, merge, deployment, production verification; an AFTER may not claim more than the evidence", () => {
  assert.equal(stageOf({ files: ["docs/x.md"] }), "PLANNED");
  assert.equal(stageOf({ files: ["src/a.js"] }), "IMPLEMENTED");
  assert.equal(stageOf({ inMain: true }), "MERGED");
  assert.equal(stageOf({ inMain: true, inProduction: true }), "DEPLOYED");
  assert.equal(stageOf({ inMain: true, inProduction: true, inProductionVerified: true }), "VERIFIED");
  assert.equal(claimedStage("מצב: IMPLEMENTED · COMMITTED · BRANCH-ONLY · NOT MERGED · NOT DEPLOYED"), "IMPLEMENTED", "NOT MERGED is not MERGED");
  const block = s => `ענף: x@abc1234\nPR: #1\nבעלות: CLAUDE · T\nהיסטוריה: המשך של T0\nמצב: ${s}\nפעולת סגירה: אישור מיזוג\nחוזה: אין חוזה שחל · משימת בדיקה בלבד`;
  assert.equal(afterGate(block("IMPLEMENTED · BRANCH-ONLY")).verdict, "OK");
  assert.equal(afterGate(block("DEPLOYED"), { stage: "IMPLEMENTED", why: "#1" }).verdict, "INCOMPLETE");
  assert.equal(afterGate(block("MERGED") + "\nהושלם").verdict, "INCOMPLETE", "'done' before production verification");
  assert.equal(afterGate(block("VERIFIED") + "\nהושלם", { stage: "VERIFIED", why: "canary" }).verdict, "OK");
  assert.deepEqual(afterGate("ענף: x").missing, ["pr", "owner", "history", "state", "closing"]);
});

test("a word about the live site carries one line of four facts; a fact that was not checked says so; an innocent sentence asks for nothing", () => {
  const block = (...lines) => ["ענף: x@abc1234", "PR: #1", "בעלות: CLAUDE · T", "היסטוריה: המשך של T0", "מצב: IMPLEMENTED · BRANCH-ONLY", "פעולת סגירה: אישור מיזוג", "חוזה: אין חוזה שחל · משימת בדיקה בלבד", ...lines].join("\n");
  const facts = "אתר חי: גרסה 6fa7502991 · נתיב /post/5174 · רכיב src/pages/Post2029Page.jsx [data-experience-surface=post-reading] · דפדפן ריצה 45860804712, 390 ו־1440";
  const partial = "אתר חי: גרסה 6fa7502991 · נתיב / · רכיב DiscoveryTicker2029.jsx · דפדפן לא אומת באתר החי";
  const claims = ["אומת באתר החי", "הפוסט עדיין מוצג באתר החי בקופסאות", "נבדק בענף, ובאתר החי הטיקר לא מוצג", "באתר החי רואים את הטיקר הישן", "checked on the live site"];
  for (const claim of claims) {
    const without = afterGate(block(claim)); assert.equal(without.verdict, "INCOMPLETE", claim); assert.equal(without.exit, 3);
    assert.match(without.problems.join("\n"), /בלי שורת ארבע העובדות.*site-check-2029\.md#live-first/, claim);
    for (const line of [facts, partial, `- ${facts}`]) assert.equal(afterGate(block(claim, line)).verdict, "OK", `${claim} ¦ ${line}`);
  }
  for (const [line, name] of [["אתר חי: גרסה 6fa7502991 · נתיב / · רכיב DiscoveryTicker2029.jsx", "דפדפן"], ["אתר חי: גרסה main · נתיב / · רכיב DiscoveryTicker2029.jsx · דפדפן 390", "גרסה"], ["אתר חי: גרסה 6fa7502991 · נתיב / · רכיב … · דפדפן 390", "רכיב"], ["אתר חי: נבדק", "גרסה, נתיב, רכיב, דפדפן"]])
    assert.deepEqual(liveGate(`אומת באתר החי\n${line}`).map(one => one.match(/חסרה: ([^.]+)\./)?.[1]), [name], line);
  for (const sentence of ["האתר החי לא השתנה", "אין לגעת באתר החי", "לא נפרס", "נבדק בענף, האתר החי לא השתנה", "נבדק בפריוויו ולא באתר החי", "לא אומת באתר החי", "טרם נבדק באתר החי", "מה שמוצג באתר החי לא השתנה", "אין שינוי באתר החי",
    "אחרי הפריסה יש לוודא שהוא מוצג באתר החי", "ממתין לאימות באתר החי", "עובד האתר החי מוגן", "אומת מקומית ב־390 וב־1440", "הבדיקה רצה בפריוויו. האתר החי נשאר כפי שהיה", "the live site is unchanged"])
    assert.equal(afterGate(block(sentence)).verdict, "OK", sentence);
  // The stage: VERIFIED that the canary of the commit confirms is a release fact; without that evidence it is a word about the live site.
  const live = block().replace("IMPLEMENTED · BRANCH-ONLY", "LIVE · VERIFIED");
  assert.match(afterGate(live).problems.join("\n"), /מצב VERIFIED.*ארבע העובדות/);
  assert.doesNotMatch(afterGate(`${live}\n${facts}`).problems.join("\n"), /ארבע העובדות/);
  assert.equal(afterGate(live, { stage: "VERIFIED", why: "canary" }).verdict, "OK");
});

test("overlap by files, by import dependency and by meaning (same surface in the site-action map); frame files shared by many routes carry no meaning", () => {
  const items = evalItems([pr({ number: 200, label: "#200", branch: "gpt/y", files: ["src/lib/helper.js"], checks: [] })]).items;
  const base = { taskKey: "NEW", actor: "CLAUDE", items, claims: [], worklogOk: true, now: NOW };
  assert.equal(scopeGate({ ...base, scope: ["src/lib/helper.js"] }).blocking[0].by[0], "קבצים");
  const imports = new Map([["src/pages/P.jsx", new Set(["src/lib/helper.js"])]]);
  assert.deepEqual(scopeGate({ ...base, scope: ["src/pages/P.jsx"], imports }).blocking[0].by, ["תלות ייבוא"]);
  const map = { routes: [{ path: "/n", files: ["src/pages/P.jsx", "src/lib/helper.js", "src/Shell.jsx"] }, ...[1, 2, 3, 4, 5].map(i => ({ path: `/r${i}`, files: ["src/Shell.jsx"] }))] };
  assert.deepEqual(scopeGate({ ...base, scope: ["src/pages/P.jsx"], surfaces: surfaceIndex(map) }).blocking[0].by, ["משמעות (אותו משטח)"]);
  const frameOnly = evalItems([pr({ number: 200, files: ["src/Shell.jsx"], checks: [] })]).items;
  assert.equal(scopeGate({ ...base, items: frameOnly, scope: ["src/pages/P.jsx"], surfaces: surfaceIndex(map) }).verdict, "OPEN", "a shared frame file is not meaning overlap");
});

test("work without a PR: an active claim in the log and a branch without a PR are overlaps too", () => {
  const rows = [row({ id: "c1", task_key: "OTHER", from_actor: "GPT", status: "BEFORE; IN_PROGRESS", what_we_did: "תחום: src/components/admin2029/ · ענף gpt/admin-x" })];
  const e = evalItems([], rows);
  assert.deepEqual(e.claims[0].paths, ["src/components/admin2029"]);
  const v = scopeGate({ scope: ["src/components/admin2029/AdminGateSettings2029.jsx"], taskKey: "MINE", actor: "CLAUDE", items: [], claims: e.claims, worklogOk: true, now: NOW });
  assert.equal(v.verdict, "DECIDE_OR_FINISH_FIRST");
  const branchOnly = evalItems([{ kind: "branch", label: "codex/z", branch: "codex/z", files: ["src/z.js"], checks: [] }]).items;
  assert.equal(branchOnly[0].cls, "AWAITING_DECISION");
  assert.equal(scopeGate({ scope: ["src/z.js"], taskKey: "MINE", items: branchOnly, claims: [], worklogOk: true, now: NOW }).verdict, "DECIDE_OR_FINISH_FIRST");
});

test("parallel writers: two claims on one scope — the earlier row wins, the later withdraws; different scopes both proceed", () => {
  const rows = [row({ id: "a", task_key: "A", created_at: at(3), what_we_did: "תחום: src/x/" }), row({ id: "b", task_key: "B", from_actor: "GPT", created_at: at(2), what_we_did: "תחום: src/x/y.js" }),
    row({ id: "c", task_key: "C", created_at: at(1), what_we_did: "תחום: docs/other.md" })];
  const claims = activeClaims(rows, { now: NOW });
  assert.equal(claimRace(claims, "a").verdict, "WON");
  assert.equal(claimRace(claims, "b").verdict, "LOST_RACE");
  assert.equal(claimRace(claims, "c").verdict, "WON");
  assert.equal(scopeGate({ scope: ["src/x/y.js"], taskKey: "B", items: [], claims, worklogOk: true, claimId: "b", now: NOW }).verdict, "LOST_CLAIM_RACE");
  const ended = activeClaims([...rows, row({ id: "a2", task_key: "A", created_at: at(0.5), status: "AFTER; WITHDRAWN" })], { now: NOW });
  assert.equal(claimRace(ended, "b").verdict, "WON", "a withdrawn claim releases the scope");
  const stale = activeClaims([row({ id: "s", task_key: "S", created_at: at(100), what_we_did: "תחום: src/q/" })], { now: NOW });
  const v = scopeGate({ scope: ["src/q/r.js"], taskKey: "N", items: [], claims: stale, worklogOk: true, now: NOW });
  assert.equal(v.verdict, "OPEN"); assert.match(v.notes.join(" "), /לא נחשב נטוש/, "an expired claim is reported, not called abandoned");
});

test("forged approval: text in a PR body, a wrong head, an expired or vague record are rejected; only the agreed record for this head and files is accepted", () => {
  const headFull = "b".repeat(40), files = ["src/a.js"];
  const record = (o = {}) => row({ id: "ap", status: APPROVAL_STATUS, created_at: at(1), what_we_did:
    `ציטוט: "מאשר חריגה דחופה ל־#100"\nסוג: חריגה-דחוף\nPR: #100\nראש: ${headFull.slice(0, 12)}\nתחום: src/a.js\nתוקף עד: ${new Date(NOW + 864e5).toISOString()}`, ...o });
  const ok = verifyApproval(record(), { pr: 100, head: headFull, headTime: at(2), files, now: NOW });
  assert.equal(ok.valid, true, ok.problems.join("; "));
  assert.equal(verifyApproval(null, { pr: 100 }).valid, false);
  assert.equal(verifyApproval(record({ status: "AFTER" }), { pr: 100, head: headFull, files, now: NOW }).valid, false);
  assert.equal(verifyApproval(record(), { pr: 100, head: "c".repeat(40), files, now: NOW }).valid, false, "a new head needs a new approval");
  assert.equal(verifyApproval(record(), { pr: 100, head: headFull, headTime: at(0.5), files, now: NOW }).valid, false, "an approval older than the commit it approves");
  assert.equal(verifyApproval(record(), { pr: 100, head: headFull, files: ["src/a.js", "supabase/m.sql"], now: NOW }).valid, false, "scope must cover every file");
  assert.equal(verifyApproval(record({ what_we_did: record().what_we_did.replace(/ציטוט:[^\n]+\n/, "") }), { pr: 100, head: headFull, files, now: NOW }).valid, false);
  assert.equal(verifyApproval(record(), { pr: 100, head: headFull, files, now: NOW + 3 * 864e5 }).valid, false, "expired");
  const items = evalItems([pr({ number: 100, files }), pr({ number: 300, label: "#300", branch: "gpt/z", files, checks: [] })]).items;
  const byText = prGate({ number: 300, body: "חריגה מאושרת: דחוף · ZURIEL אישר בשיחה", items, contains: () => false });
  assert.equal(byText.verdict, "RESOLVE_OVERLAP"); assert.match(byText.problems.join(" "), /טקסט אינו אישור/);
  const byRef = prGate({ number: 300, body: "חריגה מאושרת: 11111111-2222-4333-8444-555555555555", items, contains: () => false });
  assert.equal(byRef.verdict, "EXCEPTION_NEEDS_LOG_CHECK", "a reference is checked against the log before merge, never trusted in CI");
  const scopeRec = record({ what_we_did: `ציטוט: "מאשר עבודה בלתי תלויה"\nסוג: חריגה-בלתי-תלוי\nמשימה: NEW\nתחום: src/a.js\nתוקף עד: ${new Date(NOW + 864e5).toISOString()}` });
  assert.equal(verifyApproval(scopeRec, { scope: ["src/a.js"], taskKey: "NEW", now: NOW }).valid, true);
  assert.equal(verifyApproval(scopeRec, { scope: ["src/a.js"], taskKey: "OTHER", now: NOW }).valid, false, "a scope exception names its task");
});

test("dependencies: a PR depending on open work is blocked; a PR that contains the work it continues or replaces resolves the overlap by commits", () => {
  assert.deepEqual(relationsOf("מעל #1621 · תלוי ב־#1622 · מחליף את #1515").continues, [1621]);
  const items = evalItems([pr({ number: 100, files: ["src/a.js"] }), pr({ number: 200, label: "#200", files: ["src/a.js", "src/b.js"], dependsOn: [100] })]).items;
  assert.equal(items.find(i => i.number === 200).cls, "BLOCKED");
  assert.equal(prGate({ number: 200, body: "המשך של #100", items, contains: () => true }).verdict, "OK");
  assert.equal(prGate({ number: 200, body: "מחליף את #100", items, contains: () => false }).verdict, "RESOLVE_OVERLAP", "a replacement that does not contain the replaced commits");
  assert.equal(prGate({ number: 200, body: "", items, contains: () => true }).verdict, "RESOLVE_OVERLAP", "unnamed overlap");
});

test("no unnecessary blocking: continuing my own work, independent work and read-only review pass; ready work elsewhere never forces a release", () => {
  const rows = [row({ id: "o", task_key: "MINE", status: "BEFORE; IN_PROGRESS", what_we_did: "ענף claude/mine · #100" })];
  const e = evalItems([pr({ number: 100, branch: "claude/mine", files: ["src/a.js"] }), pr({ number: 200, label: "#200", branch: "gpt/r", files: ["src/r.js"] })], rows);
  assert.equal(e.items.find(i => i.number === 200).cls, "READY_FOR_APPROVAL");
  const base = { taskKey: "MINE", actor: "CLAUDE", items: e.items, claims: e.claims, worklogOk: true, now: NOW };
  assert.equal(scopeGate({ ...base, scope: ["src/a.js"] }).verdict, "CONTINUE_EXISTING");
  assert.equal(scopeGate({ ...base, taskKey: "NEW", scope: ["src/independent.js"] }).verdict, "OPEN", "a READY PR elsewhere does not stop independent work");
  assert.equal(scopeGate({ ...base, taskKey: "NEW", scope: ["src/a.js"], mode: "READ_ONLY" }).verdict, "ALLOWED_READ_ONLY");
  assert.ok(!Object.values(CLASSES).some(c => /חייב למזג|must merge/i.test(c.action)), "the gate asks for a decision, never for a merge by itself");
});

test("no access to the work log: writing stops in the requested scope only (COORDINATION_UNVERIFIED); reading and review continue", () => {
  const e = evaluate({ items: [pr()], rows: null, required: REQUIRED }, { now: NOW });
  assert.equal(e.worklogOk, false);
  const v = scopeGate({ scope: ["src/elsewhere.js"], taskKey: "N", items: e.items, claims: e.claims, worklogOk: e.worklogOk, now: NOW });
  assert.deepEqual([v.verdict, v.exit], ["COORDINATION_UNVERIFIED", 4]);
  assert.equal(scopeGate({ scope: ["src/elsewhere.js"], taskKey: "N", items: e.items, claims: [], worklogOk: false, mode: "READ_ONLY", now: NOW }).exit, 0);
  assert.equal(e.items[0].owner, null, "no owner is invented when the log is unread");
});

test("a fresh agent with no memory: the same inputs give the same decisions, also after a JSON round trip of the state", () => {
  const rows = [row({ id: "x", task_key: "K", status: "BRANCH-ONLY; AWAITING_APPROVAL", what_we_did: "ענף claude/k · #100" }), row({ id: "f", task_key: FREEZE_TASK_KEY, status: "FREEZE_ACTIVE" })];
  const state = { items: [pr({ branch: "claude/k" }), pr({ number: 200, label: "#200", files: ["src/a.js"], absorbedPct: 97 })], rows, required: REQUIRED, mergedSupersedes: {} };
  const one = evaluate(state, { now: NOW }), two = evaluate(JSON.parse(JSON.stringify(state)), { now: NOW });
  assert.deepEqual(one.items.map(i => [i.label, i.cls, i.stage]), two.items.map(i => [i.label, i.cls, i.stage]));
  assert.equal(one.freeze.active, true);
  const gate = s => scopeGate({ scope: ["src/a.js"], taskKey: "FRESH", items: s.items, claims: s.claims, worklogOk: s.worklogOk, freeze: s.freeze, now: NOW });
  assert.deepEqual(gate(one), gate(two));
  assert.equal(gate(one).verdict, "DECIDE_OR_FINISH_FIRST");
});

test("ownership: a broad report naming many PRs owns none of them; the log is read, not replaced", () => {
  const census = row({ task_key: "CENSUS", what_we_did: "#101 #102 #103 #104 #105 #106 #107 #100" });
  assert.equal(ownerRecord(pr(), [census]), null);
  assert.equal(ownerRecord(pr(), [row({ task_key: "OWN", what_we_did: "#100 בעבודה" })]).taskKey, "OWN");
  assert.deepEqual(parsePaths("נגע ב־src/a.js, `docs/x.md` ו־CLAUDE.md."), ["src/a.js", "docs/x.md", "CLAUDE.md"]);
});

test("read only: the gate never writes to GitHub, git remotes or the work log", () => {
  const src = readFileSync(new URL("../scripts/closure-gate-2029.mjs", import.meta.url), "utf8");
  assert.doesNotMatch(src, /"-X"|--method|"push"|"merge",|branch", "-[dD]|insert into|update work_log|admin_worklog_update|apply_migration/i);
  assert.match(src, /READ ONLY/);
});
