// Capability-preservation gate (task family 337, 3.12.2026, hardened after the review of 77700025e6). Behavioural acceptance of
// scripts/lib/capabilityGate2029.mjs and its wiring into the closure gate. The number page, the world and the home page are the calibration cases.
// Every negative case below is one thing the review found or the owner asked for: a test of something else, a file that exists but was not
// run on the commit, a decision that is not for THIS removal, a shrunk baseline, a weakened test, and a missing input that must close the gate.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { APPROVAL, DOMAINS, buildLocalRuns, capabilityGate, citedTests, decisionRow, domainsOfFiles, evidenceKind, integrity, jobsMentioning, parseCapabilityLines, proofOf,
  labelDrift, protectedTests, relevance, sectionSurface, surfaceRegressions, weakening } from "../scripts/lib/capabilityGate2029.mjs";
import { APPROVAL_STATUS, afterGate, mergeCheck } from "../scripts/closure-gate-2029.mjs";

const read = f => { try { return readFileSync(new URL(`../${f}`, import.meta.url), "utf8"); } catch { return null; } };
const map = JSON.parse(read("docs/site-action-map-2029.json"));
const baseline = JSON.parse(read("scripts/capability-baseline-2029.json"));
const clone = o => JSON.parse(JSON.stringify(o));
const NOW = Date.parse("2026-12-03T12:00:00Z"), FUTURE = "2026-12-04T12:00:00Z", PAST = "2026-12-02T12:00:00Z";
const HEAD = "a".repeat(40), OTHER = "b".repeat(40);
const D1 = "11111111-1111-4111-8111-111111111111", D2 = "22222222-2222-4222-8222-222222222222";

// Synthetic test files, so each case isolates one property.
const FS = {
  "test/n-browser.test.mjs": `import { chromium } from 'playwright';\nawait page.goto(BASE + '/number/1237'); /* numberCore2029 */ assert.ok(1); assert.ok(2);`,
  "test/n-render.test.mjs": `import { renderToStaticMarkup } from 'react-dom/server';\nimport x from '../src/components/number2029/numberCore2029.jsx'; assert.ok(x);`,
  "test/n-struct.test.mjs": `import { readFileSync } from 'node:fs';\nconst s = readFileSync('src/components/number2029/numberCore2029.css','utf8'); assert.match(s, /button/);`,
  "test/footer.test.mjs": `import { renderToStaticMarkup } from 'react-dom/server';\nimport F from '../src/components/Footer2029.jsx'; assert.ok(F);`,
  "test/other-browser.test.mjs": `import { chromium } from 'playwright';\nawait page.goto(BASE + '/post/12'); assert.ok(1);`,
};
const file = f => FS[f] ?? read(f);
const NUM = ["src/components/number2029/numberCore2029.css"];
const line = (d, status, detail) => `שימור יכולות: ${d} · ${status}(${detail})`;
const proof = (over = {}) => ({ head: HEAD, clean: true, local: { "test/n-browser.test.mjs": { head: HEAD, exit: 0 }, "test/n-render.test.mjs": { head: HEAD, exit: 0 } }, checks: [], jobsOf: () => [], ...over });
const gate = (text, over = {}) => capabilityGate(text, { files: NUM, readFile: file, actionMap: map, baseline, failClosed: true, claimedHead: HEAD.slice(0, 7), runProof: proof(), rows: [], baseBaseline: null, now: NOW, ...over });
const only = (text, domain, over) => gate(text, { actionMap: null, baseline: null, ...over }).problems.filter(p => p.includes(DOMAINS[domain].he));
const row = (over = {}) => ({ id: D1, status: APPROVAL, archived: false, superseded_by_id: null, what_we_did: `ציטוט: ״מאשר״\nסוג: גריעת-יכולת\nתחום: gematria-numbers/routes//number\nתוקף עד: ${FUTURE}`, ...over });

test("1 the baseline is held by the current action map; the status pin and the domain table agree with the closure gate", () => {
  assert.equal(APPROVAL, APPROVAL_STATUS);
  assert.deepEqual(surfaceRegressions(map, baseline), []);
  assert.deepEqual(Object.keys(baseline.sections).sort(), ["admin", "auth", "books", "ciphers", "community", "gematria-numbers", "home", "other", "personal", "posts", "services", "shell", "world-library"]);
  assert.deepEqual(Object.keys(DOMAINS).sort(), ["buttons", "colors", "design", "english", "home", "number", "permissions", "research", "seo", "shell", "speed", "surface", "world"]);
});

test("2 MATCH: a behavioural test of something else is not evidence (the footer for the number page), nor a browser test of another page, nor a structural one", () => {
  const footer = only(line("number", "PRESERVED", "test/footer.test.mjs"), "number");
  assert.ok(footer.some(p => /לא מתייחסת למה ששונה.*numberCore2029/.test(p)), footer.join("|"));
  assert.ok(only(line("number", "PRESERVED", "test/other-browser.test.mjs"), "number").some(p => /אינה מוכיחה את מה שהשתנה/.test(p)));
  assert.ok(only(line("number", "PRESERVED", "test/n-struct.test.mjs"), "number").some(p => /STRUCTURAL.*אינו מוכיח התנהגות/.test(p)));
  // real files, the review's own case: the footer test cited for a number-page change
  const real = capabilityGate(line("number", "PRESERVED", "test/footer-2029.test.mjs"), { files: NUM, readFile: read, failClosed: true, claimedHead: HEAD.slice(0, 7), runProof: proof(), rows: [], now: NOW });
  assert.ok(real.problems.some(p => /דף המספר.*לא מתייחסת למה ששונה/.test(p)), real.problems.join("|"));
  // positive: names the changed file (render), or drives the section's page in a browser
  assert.deepEqual(only(line("number", "PRESERVED", "test/n-render.test.mjs"), "number"), []);
  assert.deepEqual(only(line("number", "PRESERVED", "test/n-browser.test.mjs"), "number"), []);
  assert.equal(relevance({ domain: "world", touched: ["src/pages/world2029-human.css"], text: read(".github/workflows/release-visual-gate.yml"), path: ".github/workflows/release-visual-gate.yml", kind: "BROWSER" }).ok, false, "the visual gate drives the number page, not the world");
  assert.equal(relevance({ domain: "number", touched: NUM, text: read(".github/workflows/release-visual-gate.yml"), path: ".github/workflows/release-visual-gate.yml", kind: "BROWSER" }).ok, true);
});

test("3 RUN: a test file that exists is not a run. No proof, another commit, a failed run, a dirty tree, a CI run of another sha or a failed CI job all close the gate", () => {
  const L = line("number", "PRESERVED", "test/n-browser.test.mjs");
  assert.deepEqual(only(L, "number"), [], "a clean local pass on the exact commit is accepted");
  assert.ok(only(L, "number", { runProof: undefined }).some(p => /לא נמסרה ראיית הרצה/.test(p)), "no proof at all, in the gate path");
  assert.ok(only(L, "number", { runProof: proof({ head: OTHER }) }).some(p => /לא על הקומיט שנטען/.test(p)), "a run of another commit");
  assert.ok(only(L, "number", { runProof: proof({ local: { "test/n-browser.test.mjs": { head: HEAD, exit: 1 } } }) }).some(p => /נכשלה בהרצה/.test(p)), "a failed run");
  assert.ok(only(L, "number", { runProof: proof({ clean: false }) }).some(p => /העץ אינו נקי/.test(p)), "a dirty tree is not the commit");
  assert.ok(only(L, "number", { runProof: proof({ local: {} }) }).some(p => /אין הרצה מוצלחת/.test(p)), "nothing ran");
  const ci = (over) => proof({ local: {}, jobsOf: () => ["live-contracts-2029"], checks: [{ name: "live-contracts-2029", conclusion: "success", head_sha: HEAD, ...over }] });
  assert.deepEqual(only(L, "number", { runProof: ci({}) }), [], "a successful CI job of a workflow that names the test, on this sha");
  assert.ok(only(L, "number", { runProof: ci({ head_sha: OTHER }) }).some(p => /אין הרצה מוצלחת/.test(p)), "CI ran another sha");
  assert.ok(only(L, "number", { runProof: ci({ conclusion: "failure" }) }).some(p => /לא הצליחה/.test(p)), "CI failed");
  assert.ok(only(L, "number", { runProof: proof({ local: {}, jobsOf: () => ["live-contracts-2029"], checks: [{ name: "another-job", conclusion: "success", head_sha: HEAD }] }) }).some(p => /אין הרצה מוצלחת/.test(p)), "a green job that does not run the test proves nothing");
  assert.equal(only(L, "number", { runProof: undefined, failClosed: false }).length, 0, "outside the gate path the missing proof is a note, not a pass");
});

test("4 RUN helpers: workflow jobs are read by what they run; a local run needs a clean tree and skips browser tests", () => {
  const wf = { "a.yml": "jobs:\n  one:\n    name: Job One\n    steps:\n      - run: node --test test/x.test.mjs\n  two:\n    steps:\n      - run: echo hi\n" };
  assert.deepEqual(jobsMentioning(wf, "test/x.test.mjs"), ["Job One"]);
  assert.deepEqual(jobsMentioning(wf, "test/y.test.mjs"), []);
  const calls = [], exec = (c, a) => { calls.push(a.join(" ")); return { status: 0 }; };
  const tests = ["test/a.test.mjs", "test/n-browser.test.mjs", ".github/workflows/w.yml"];
  assert.deepEqual(buildLocalRuns({ head: HEAD, clean: false, tests, exec, kindOf: x => evidenceKind(file(x)) }), {}, "a dirty tree runs nothing");
  const local = buildLocalRuns({ head: HEAD, clean: true, tests, exec, kindOf: x => evidenceKind(file(x)) });
  assert.deepEqual(Object.keys(local), ["test/a.test.mjs"]); assert.equal(local["test/a.test.mjs"].head, HEAD);
  assert.deepEqual(calls, ["--test test/a.test.mjs"]);
  assert.equal(proofOf("t", null, null).ok, false);
  assert.deepEqual(citedTests(line("number", "PRESERVED", "test/a.test.mjs .github/workflows/w.yml and prose")), ["test/a.test.mjs", ".github/workflows/w.yml"]);
});

test("5 DECISION: a recorded decision is valid for THIS removal only: type, exact item, expiry, supersession, status and existence", () => {
  const ok = { type: "retire", scope: ["gematria-numbers/routes//number"], now: NOW };
  assert.equal(decisionRow([row()], D1, ok).ok, true);
  const bad = (r, why, o = ok) => { const v = decisionRow([r], D1, o); assert.equal(v.ok, false); assert.match(v.why, why); };
  bad(row({ what_we_did: row().what_we_did.replace("גריעת-יכולת", "אישור-מיזוג") }), /מסוג "אישור-מיזוג"/);
  bad(row(), /אינה מכסה/, { ...ok, scope: ["gematria-numbers/routes//number/:value"] });
  bad(row({ what_we_did: row().what_we_did.replace(FUTURE, PAST) }), /פג/);
  bad(row({ what_we_did: row().what_we_did.replace(/\nתוקף עד:.*/, "") }), /ללא תוקף/);
  bad(row({ superseded_by_id: D2 }), /בוטלה או הוחלפה/);
  bad(row({ archived: true }), /בוטלה או הוחלפה/);
  bad(row({ status: "AFTER_DONE", from_actor: "ZURIEL" }), /אינה החלטה רשומה/);
  assert.match(decisionRow([row({ id: D2 })], D1, ok).why, /לא נמצאה/);
  assert.match(decisionRow(null, D1, ok).why, /היומן לא נקרא/);
  assert.equal(decisionRow([row({ what_we_did: row().what_we_did.replace("gematria-numbers/routes//number", "gematria-numbers/") })], D1, ok).ok, true, "a directory-style scope covers what is under it");
});

test("6 DECISION on a real removal: the row must name the removed item; a row for another item, an unverifiable log and free text do not retire it", () => {
  const m = clone(map); m.routes = m.routes.filter(r => !(r.section === "gematria-numbers" && r.path === "/number"));
  const b = (decision) => ({ ...clone(baseline), retired: [{ section: "gematria-numbers", kind: "routes", item: "/number", decision }] });
  assert.ok(surfaceRegressions(m, baseline).some(r => r.item === "/number"), "no record: a regression");
  assert.ok(surfaceRegressions(m, b("approved by text")).some(r => /בלי מזהה שורת יומן/.test(r.why)), "text is not a decision");
  assert.deepEqual(surfaceRegressions(m, b(D1)).filter(r => r.item === "/number"), [], "structure only (CI): a decision id of the right shape");
  assert.ok(surfaceRegressions(m, b(D1), { rows: [], now: NOW }).some(r => /לא נמצאה/.test(r.why)), "the log has no such row");
  assert.ok(surfaceRegressions(m, b(D1), { rows: null, now: NOW }).some(r => /היומן לא נקרא/.test(r.why)), "an unreadable log verifies nothing");
  const other = row({ what_we_did: row().what_we_did.replace("routes//number", "routes//number/:value") });
  assert.ok(surfaceRegressions(m, b(D1), { rows: [other], now: NOW }).some(r => /אינה מכסה/.test(r.why)), "a decision for /number/:value does not retire /number");
  assert.deepEqual(surfaceRegressions(m, b(D1), { rows: [row()], now: NOW }).filter(r => r.item === "/number"), [], "the exact, valid, unexpired row retires exactly that route");
  const m2 = clone(m); m2.routes = m2.routes.filter(r => !(r.section === "gematria-numbers" && r.path === "/number/:value"));
  assert.ok(surfaceRegressions(m2, b(D1), { rows: [row()], now: NOW }).some(r => r.item === "/number/:value"), "one decision does not cover a second removal");
  for (const [kind, field] of [["rpcs", "rpcs"], ["writes", "writes"]]) {
    const gone = baseline.sections["gematria-numbers"][kind][0], mm = clone(map);
    for (const r of mm.routes.filter(r => r.section === "gematria-numbers")) r[field] = (r[field] || []).filter(x => x !== gone);
    if (!sectionSurface(mm, "gematria-numbers")[kind].includes(gone)) assert.ok(surfaceRegressions(mm, baseline).some(r => r.kind === kind && r.item === gone), `${kind} ${gone}`);
  }
});

test("7 INTEGRITY: the baseline cannot shrink, a retirement record cannot be erased, a protected test cannot be weakened, all measured against the base commit", () => {
  const ig = (cur, base = baseline, o = {}) => integrity({ baseBaseline: base, baseline: cur, readBase: file, readHead: file, rows: undefined, now: NOW, ...o });
  assert.deepEqual(ig(baseline).problems, [], "unchanged");
  const shrunk = clone(baseline); shrunk.sections["gematria-numbers"].routes = shrunk.sections["gematria-numbers"].routes.filter(r => r !== "/number");
  assert.ok(ig(shrunk).problems.some(p => /קו הבסיס הוקטן.*\/number/.test(p)), "the same change that removes the route cannot also lower the bar");
  const retiredShrunk = { ...clone(shrunk), retired: [{ section: "gematria-numbers", kind: "routes", item: "/number", decision: D1 }] };
  assert.deepEqual(ig(retiredShrunk).problems, [], "with a recorded decision the shrink is allowed structurally");
  assert.ok(ig(retiredShrunk, baseline, { rows: [] }).problems.some(p => /לא נמצאה/.test(p)), "and is verified against the log in the approval gate");
  assert.deepEqual(ig(retiredShrunk, baseline, { rows: [row()] }).problems, []);
  const had = { ...clone(baseline), retired: clone(retiredShrunk.retired) };
  assert.ok(ig({ ...clone(shrunk), retired: [] }, had).problems.some(p => /רשומת retired.*נמחקה/.test(p)), "a decision record cannot be deleted later");
  const noSection = clone(baseline); delete noSection.sections["world-library"];
  assert.ok(ig(noSection).problems.some(p => /world-library הוסר/.test(p)));
  const unreadable = failClosed => integrity({ baseBaseline: undefined, baseline, readBase: file, readHead: file, rows: undefined, now: NOW, failClosed });
  assert.equal(unreadable(true).problems.length, 1, "an unreadable base closes the gate"); assert.equal(unreadable(false).problems.length, 0);
  assert.deepEqual(ig(baseline, null).problems, [], "introduced by this change: nothing to compare");
  assert.ok(protectedTests(baseline).length > 20 && protectedTests(baseline).every(p => existsSync(new URL(`../${p}`, import.meta.url))), "every protected test exists");
});

test("8 INTEGRITY: weakening a protected test is caught — deleted, downgraded, skipped, fewer assertions, fewer cases, dropped from the list", () => {
  const a = `import { chromium } from 'playwright';\ntest('x', async () => { await page.goto(u); assert.ok(1); assert.ok(2); });\ntest('y', () => { assert.ok(3); });`;
  assert.deepEqual(weakening(a, a), []);
  assert.deepEqual(weakening(a, null), ["נמחקה"]);
  assert.ok(weakening(a, a.replace("import { chromium } from 'playwright';", "").replace("await page.goto(u);", "")).some(w => /סוג הבדיקה ירד/.test(w)));
  assert.ok(weakening(a, a.replace("test('x'", "test.skip('x'")).some(w => /skip/.test(w)));
  assert.ok(weakening(a, a.replace("assert.ok(2);", "")).some(w => /הטענות ירדו/.test(w)));
  assert.ok(weakening(a, a.replace(/\ntest\('y'.*$/s, "")).some(w => /מקרי הבדיקה ירדו/.test(w)));
  assert.deepEqual(weakening(a, a + "\ntest('z', () => { assert.ok(4); });"), [], "strengthening is free");
  const p = protectedTests(baseline)[0], base = clone(baseline);
  const deleted = integrity({ baseBaseline: base, baseline, readBase: x => x === p ? a : file(x), readHead: x => x === p ? null : file(x), rows: undefined, now: NOW });
  assert.ok(deleted.problems.some(x => x.includes(p) && /נמחקה/.test(x)));
  const allowed = { ...clone(baseline), weakened_allowed: [{ path: p, decision: D2 }] };
  const wrongType = integrity({ baseBaseline: base, baseline: allowed, readBase: x => x === p ? a : file(x), readHead: x => x === p ? null : file(x), rows: [row({ id: D2 })], now: NOW });
  assert.ok(wrongType.problems.some(x => /מסוג "גריעת-יכולת" ולא "החלשת-בדיקה"/.test(x)), "a retirement decision does not allow weakening a test");
  const good = integrity({ baseBaseline: base, baseline: allowed, readBase: x => x === p ? a : file(x), readHead: x => x === p ? null : file(x),
    rows: [row({ id: D2, what_we_did: `סוג: החלשת-בדיקה\nתחום: ${p}\nתוקף עד: ${FUTURE}` })], now: NOW });
  assert.deepEqual(good.problems, []);
  const dropped = clone(baseline); for (const e of Object.values(dropped.evidence)) { e.behavioral_named_in_a_workflow = e.behavioral_named_in_a_workflow.filter(x => !x.startsWith(p + " ")); e.behavioral_not_named_in_any_workflow = e.behavioral_not_named_in_any_workflow.filter(x => !x.startsWith(p + " ")); }
  assert.ok(integrity({ baseBaseline: base, baseline: dropped, readBase: file, readHead: file, rows: undefined, now: NOW }).problems.some(x => /הוצאה מרשימת הבדיקות המוגנות/.test(x)));
});

test("9 CLOSED: in the gate path every missing mandatory input is a problem; outside it, a note", () => {
  const L = line("number", "PRESERVED", "test/n-browser.test.mjs");
  const closed = o => capabilityGate(L, { files: NUM, readFile: file, actionMap: map, baseline, runProof: proof(), rows: [], baseBaseline: null, claimedHead: HEAD.slice(0, 7), failClosed: true, now: NOW, ...o }).problems;
  assert.deepEqual(closed({}).filter(p => /דף המספר/.test(p)), []);
  assert.ok(closed({ files: null }).some(p => /רשימת הקבצים ששונו לא נקראה/.test(p)));
  assert.ok(closed({ baseline: null }).some(p => /קו הבסיס של היכולות.*לא נקרא/.test(p)));
  assert.ok(closed({ actionMap: null }).some(p => /מפת הפעולות.*לא נקראה/.test(p)));
  assert.ok(closed({ readFile: null }).some(p => /סוג הבדיקה והתאמתה לא נקראו/.test(p)));
  assert.ok(closed({ baseBaseline: undefined }).some(p => /בסיס ההשוואה.*לא נקרא/.test(p)));
  assert.ok(capabilityGate(line("number", "CHANGED", `test/n-browser.test.mjs; ${D1}`), { files: NUM, readFile: file, runProof: proof(), claimedHead: HEAD.slice(0, 7), failClosed: true, now: NOW }).problems.some(p => /היומן לא נקרא/.test(p)), "a cited decision with no log");
  const open = capabilityGate(L, { files: null, failClosed: false });
  assert.deepEqual(open.problems, []); assert.ok(open.notes.length >= 3, "the same gaps are only notes outside the gate path");
});

test("10 CHANGED needs a decision row that covers the touched files; and the usual lines still hold", () => {
  const dec = (over = {}) => row({ id: D1, what_we_did: `סוג: שינוי-יכולת\nתחום: src/components/number2029/\nתוקף עד: ${FUTURE}`, ...over });
  const L = line("number", "CHANGED", `test/n-browser.test.mjs; ${D1}`);
  assert.deepEqual(only(L, "number", { rows: [dec()] }), []);
  const accepted = gate(L, { actionMap: null, baseline: null, rows: [dec()] });
  assert.ok(accepted.notes.some(n => /רשומת סוכן לא חתומה \(G15\)/.test(n)), "an accepted decision is labelled as an unsigned agent record until the signature step");
  assert.ok(only(L, "number", { rows: [dec({ what_we_did: `סוג: שינוי-יכולת\nתחום: src/pages/\nתוקף עד: ${FUTURE}` })] }).some(p => /אינה מכסה/.test(p)));
  assert.ok(only(line("number", "CHANGED", "test/n-browser.test.mjs"), "number").some(p => /CHANGED בלי מזהה/.test(p)));
  assert.ok(gate("").problems.some(p => /חסרה שורת שימור יכולות/.test(p)));
  assert.ok(only(line("number", "PRESERVED", "82 כפתורים נשמרו, חוק דף המספר"), "number").some(p => /בלי נתיב של בדיקה/.test(p)), "a count and a law name carry no test");
  assert.ok(only(line("number", "NOT_APPLICABLE", "אין שינוי"), "number").some(p => /NOT_APPLICABLE אינו תקף/.test(p)));
  assert.ok(only(line("number", "PRESERVED", "test/gone-2029.test.mjs"), "number").some(p => /לא נמצאה במאגר/.test(p)));
  assert.equal(parseCapabilityLines("שימור יכולות: x\nשימור יכולות: number · PRESERVED(test/a.test.mjs)").length, 2);
});

test("11 every domain routes a representative changed file and demands a matching, passing, behavioural test", () => {
  const sample = { design: "src/components/experience2029/Opening2029.jsx", colors: "src/components/experience2029/royal2029.css", buttons: "src/pages/Number2029Page.jsx", english: "src/lib/i18n/translationState.js",
    seo: "public-reading-deploy/sitemapBuilder2029.mjs", research: "src/lib/research/homeLaunchPosts2029.js", permissions: "supabase/migrations/20261203_x.sql", speed: "src/components/experience2029/SystemFrame2029.jsx",
    number: "src/components/number2029/numberCore2029.css", world: "src/pages/world2029-human.css", home: "src/pages/Home2029Page.jsx", shell: "src/components/experience2029/SurfaceContextRail2029.jsx" };
  // `surface` is routed by the action map (the entry files of the routes of every other section), not by a file pattern: see test/shell-landmarks-2029.test.mjs
  assert.deepEqual(Object.keys(sample).sort(), Object.keys(DOMAINS).filter(d => d !== "surface").sort());
  for (const [d, f] of Object.entries(sample)) assert.ok(domainsOfFiles([f])[d], `${f} routes to ${d}`);
  assert.deepEqual(domainsOfFiles(["docs/notes/readme.md", "test/x.test.mjs"]), {});
  // review evidence documents do not route by a word in their name; code and supabase with the same word still do (narrow exemption, not a bypass)
  assert.deepEqual(domainsOfFiles(["docs/reviews/closure-gate-20261201/permission-separation/PERMISSION-SEPARATION-PLAN-20261203.md", "docs/reviews/x/ruleset-protect-main-BEFORE.json"]), {});
  assert.ok(domainsOfFiles(["src/lib/permissionPolicy.js"]).permissions, "src code with the word still routes");
  assert.ok(domainsOfFiles(["supabase/migrations/20261203_policy.sql"]).permissions, "supabase still routes");
  // ZURIEL 3.12.2026: pure evidence and planning only. A binding contract or a preview served for product acceptance keeps routing, even under docs/reviews
  assert.ok(domainsOfFiles(["docs/reviews/x/permission-contract-v2.md"]).permissions, "a contract still routes");
  assert.ok(domainsOfFiles(["docs/reviews/x/permission-law-amendment.md"]).permissions, "a law text still routes");
  assert.ok(domainsOfFiles(["docs/reviews/x/preview/permission-admin.md"]).permissions, "a preview folder still routes");
  assert.ok(domainsOfFiles(["docs/reviews/x/admin-preview-policy.json"]).permissions, "a preview file still routes");
  const stem = f => f.split("/").pop().replace(/\.[^.]+$/, "");
  for (const d of ["english", "seo", "research", "permissions", "speed"]) {
    const f = sample[d], named = { [`test/${d}-named.test.mjs`]: `import { x } from '../src/lib/x.js'; /* ${stem(f)} */ assert.ok(x);` };
    const run = (path, over) => capabilityGate(line(d, "PRESERVED", path), { files: [f], readFile: p => named[p] ?? file(p), failClosed: true, claimedHead: HEAD.slice(0, 7), baseBaseline: null, now: NOW,
      runProof: proof({ local: { [`test/${d}-named.test.mjs`]: { head: HEAD, exit: 0 } } }), rows: [], ...over }).problems.filter(p => p.includes(DOMAINS[d].he));
    assert.deepEqual(run(`test/${d}-named.test.mjs`), [], `${d}: a test that names the changed file, runs and passes`);
    assert.ok(run("test/footer.test.mjs").some(p => /לא מתייחסת למה ששונה/.test(p)), `${d}: the footer test proves nothing here`);
    assert.ok(run(`test/${d}-named.test.mjs`, { runProof: proof({ local: {} }) }).some(p => /אין הרצה מוצלחת/.test(p)), `${d}: not run`);
  }
});

test("12 the closing gate applies it: unknown files close it; a domain file with no matching proof is INCOMPLETE; the surface and the baseline are checked", () => {
  const block = ["ענף: x@" + HEAD.slice(0, 7), "PR: אין", "בעלות: CLAUDE · T", "היסטוריה: המשך של T0", "מצב: IMPLEMENTED", "פעולת סגירה: אין", "חוזה: אין חוזה שחל · משימת בדיקה בלבד"].join("\n");
  assert.equal(afterGate(block, null, {}).verdict, "OK", "a pure call without the gate options stays open (report path)");
  assert.equal(afterGate(block, null, { failClosed: true, readFile: file, actionMap: map, capabilityBaseline: baseline, rows: [], baseBaseline: null }).problems.some(p => /רשימת הקבצים ששונו לא נקראה/.test(p)), true);
  const docs = afterGate(block, null, { failClosed: true, touchedFiles: ["docs/a.md"], readFile: file, actionMap: map, capabilityBaseline: baseline, rows: [], baseBaseline: null });
  assert.equal(docs.verdict, "OK", JSON.stringify(docs.problems));
  const num = afterGate(block, null, { failClosed: true, touchedFiles: NUM, readFile: file, actionMap: map, capabilityBaseline: baseline, rows: [], baseBaseline: null });
  assert.equal(num.verdict, "INCOMPLETE"); assert.ok(num.problems.some(p => /דף המספר/.test(p)));
  const uiBlock = block.replace("חוזה: אין חוזה שחל · משימת בדיקה בלבד", "חוזה: canonical_ui_components_law v13 §3 · IMPLEMENTED(test/n-render.test.mjs)");
  const withLines = [uiBlock, ...["number", "design", "buttons", "colors"].map(d => line(d, "PRESERVED", "test/n-render.test.mjs"))].join("\n");
  const lazy = { failClosed: true, touchedFiles: NUM, readFile: file, actionMap: map, capabilityBaseline: baseline, rows: [], baseBaseline: null, runProofFor: tests => { assert.deepEqual(tests, ["test/n-render.test.mjs"]); return proof(); } };
  assert.deepEqual(afterGate(withLines, null, lazy).problems, [], "proof is requested for exactly the cited tests, and a passing one satisfies the gate");
  assert.ok(afterGate(withLines, null, { ...lazy, runProofFor: () => proof({ local: {} }) }).problems.some(p => /אין הרצה מוצלחת/.test(p)));
  const m = clone(map); m.routes = m.routes.filter(r => !(r.section === "world-library" && r.path === baseline.sections["world-library"].routes[0]));
  assert.ok(afterGate(block, null, { actionMap: m, capabilityBaseline: baseline }).problems.some(p => /שימור יכולות \(world-library\)/.test(p)));
});

test("13 the approval gate: findings are problems only when enforcement is on, notes otherwise, so an approved release of another agent is never delayed by a gate that is off", () => {
  const items = body => [{ kind: "pr", number: 7, cls: "READY_FOR_APPROVAL", head: HEAD.slice(0, 12), headFull: HEAD, headTime: "2026-12-03T09:00:00Z", files: NUM, body, owner: { taskKey: "T", actor: "CLAUDE", claim: true }, reasons: [] }];
  const run = (body, capability) => mergeCheck({ number: 7, head: HEAD.slice(0, 12), items: items(body), claims: [], worklogOk: true, worklogAt: new Date(NOW).toISOString(), approvals: {}, contains: () => false, now: NOW, capability });
  const cap = enforce => ({ enforce, readFile: file, actionMap: map, baseline, baseBaseline: null, runProof: proof() });
  const off = run("", cap(false));
  assert.equal(off.verdict, "APPROVAL_READY", "report mode never blocks"); assert.ok(off.notes.some(n => /שימור יכולות \(דיווח, האכיפה כבויה\).*דף המספר/.test(n)));
  const on = run("", cap(true));
  assert.equal(on.verdict, "APPROVAL_BLOCKED"); assert.ok(on.problems.some(p => /דף המספר.*חסרה שורת שימור יכולות/.test(p)));
  const lines = ["number", "design", "buttons", "colors"].map(d => line(d, "PRESERVED", "test/n-render.test.mjs")).join("\n");
  assert.deepEqual(run(lines, cap(true)).problems.filter(p => /דף המספר|שימור יכולות/.test(p)), []);
  assert.equal(run(lines, { ...cap(true), readFile: null }).problems.some(p => /לא נקראו/.test(p)), true, "a checkout that is not the PR head cannot read the cited tests: closed");
  assert.equal(run("", null).problems.some(p => /שימור יכולות/.test(p)), false, "without the option the approval gate behaves as before");
});

test("14 baseline evidence stays true: the recorded behavioural tests exist, have the recorded kind, and a workflow names them", () => {
  const wfs = Object.fromEntries(readdirSync(new URL("../.github/workflows/", import.meta.url)).map(f => [f, read(`.github/workflows/${f}`)]));
  for (const ev of Object.values(baseline.evidence)) for (const r of ev.behavioral_named_in_a_workflow) {
    const [t, kind, w] = r.split(" · "); assert.equal(evidenceKind(read(t)), kind, t);
    assert.ok(w.split(",").some(x => (wfs[x] || "").includes(t.replace(/^test\//, ""))), `${t} named in ${w}`);
  }
  assert.match(read(".github/workflows/legacy-production-lock.yml"), /test\/capability-gate-2029\.test\.mjs/);
});

// CI + local: the baseline and the protected tests against the BASE COMMIT, so a change cannot lower the bar it is measured against.
// In CI (fetch-depth 2) HEAD is the merge commit and HEAD^1 is the base; locally the base is origin/main. A base that cannot be read fails closed.
function baseRevision() {
  const git = (...a) => execFileSync("git", a, { cwd: new URL("../", import.meta.url).pathname, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
  try { git("rev-parse", "--verify", "HEAD^2"); return git("rev-parse", "HEAD^1"); } catch { /* not a merge commit */ }
  try { return git("rev-parse", "--verify", "origin/main^{commit}"); } catch { /* no origin/main */ }
  try { return process.env.GITHUB_ACTIONS ? git("rev-parse", "HEAD^1") : null; } catch { return null; }
}
test("15 against the base commit: the committed baseline did not shrink and no protected test was weakened without a decision record", () => {
  const rev = baseRevision();
  assert.ok(rev, "the base commit cannot be read: closed (a shallow checkout needs fetch-depth 2, a local one needs origin/main)");
  const git = (...a) => { try { return execFileSync("git", a, { cwd: new URL("../", import.meta.url).pathname, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 64 << 20 }); } catch { return null; } };
  const baseText = git("show", `${rev}:scripts/capability-baseline-2029.json`);
  const ig = integrity({ baseBaseline: baseText == null ? null : JSON.parse(baseText), baseline, readBase: p => git("show", `${rev}:${p}`), readHead: read, rows: undefined, now: NOW, failClosed: true });
  assert.deepEqual(ig.problems, []);
});

test("16 APPEARANCE IS NOT A CAPABILITY (ZURIEL 3.12.2026): a renamed or removed label, with the route, RPC and write kept, is a note and never a problem; a lost action still is", () => {
  const m = clone(map);
  for (const r of m.routes.filter(r => r.section === "gematria-numbers")) r.buttons = (r.buttons || []).map(l => `${l} ✦ חדש`);
  assert.deepEqual(surfaceRegressions(m, baseline), [], "renaming every button label is not a regression");
  const drift = labelDrift(m, baseline);
  assert.ok(drift.length && drift[0].count > 0, "the drift is reported");
  const g = capabilityGate("", { files: ["docs/x.md"], readFile: file, actionMap: m, baseline, rows: undefined, failClosed: false });
  assert.deepEqual(g.problems.filter(p => /שימור יכולות/.test(p)), []);
  assert.ok(g.notes.some(n => /תוויות כפתור השתנו או נעלמו/.test(n) && /אינה גריעת יכולת/.test(n)), "a note says so");
  const gone = baseline.sections["gematria-numbers"].rpcs[0], m2 = clone(m);
  for (const r of m2.routes.filter(r => r.section === "gematria-numbers")) r.rpcs = (r.rpcs || []).filter(x => x !== gone);
  assert.ok(surfaceRegressions(m2, baseline).some(r => r.kind === "rpcs" && r.item === gone), "the action itself is still protected");
  // trimming recorded labels in the baseline is not a shrinking of the baseline; trimming an RPC is
  const trimmed = clone(baseline); trimmed.sections["gematria-numbers"].labels = trimmed.sections["gematria-numbers"].labels.slice(1);
  assert.deepEqual(integrity({ baseBaseline: baseline, baseline: trimmed, readBase: file, readHead: file, rows: undefined, now: NOW }).problems, []);
  const trimmedRpc = clone(baseline); trimmedRpc.sections["gematria-numbers"].rpcs = trimmedRpc.sections["gematria-numbers"].rpcs.slice(1);
  assert.ok(integrity({ baseBaseline: baseline, baseline: trimmedRpc, readBase: file, readHead: file, rows: undefined, now: NOW }).problems.length, "trimming an RPC is");
  // a protected test may be re-pointed at new wording: same cases, same assertions, same kind is not a weakening
  assert.deepEqual(weakening('test("a", () => { assert.equal(x, "ישן"); });', 'test("a", () => { assert.equal(x, "חדש"); });'), []);
  assert.ok(weakening('test("a", () => { assert.equal(x, 1); assert.equal(y, 2); });', 'test("a", () => { assert.equal(x, 1); });').length, "dropping an assertion still is");
});

test("17 THE HOME PAGE (first acceptance case, ZURIEL 3.12.2026): actions, data and access are preserved; looks are free; only the home surface is routed; the recorded evidence is true", () => {
  const he = DOMAINS.home.he, sec = baseline.sections.home;
  // routing: the home surface and nothing else
  for (const f of ["src/pages/Home2029Page.jsx", "src/components/experience2029/HomeFrame2029.jsx", "src/components/experience2029/homeComposition2029.css", "src/lib/research/home2029Projection.js", "src/components/experience2029/Opening2029.jsx"])
    assert.ok(domainsOfFiles([f]).home, `${f} routes to the home page`);
  for (const f of ["src/components/experience2029/PersonalHome2029.jsx", "src/components/gematria2029/CalculatorOpening2029.jsx", "src/pages/Number2029Page.jsx", "docs/reviews/x/home-notes.md"])
    assert.equal(domainsOfFiles([f]).home, undefined, `${f} is not the home page`);
  // what is recorded: the two home routes, their RPCs and writes, labels as an indication, and NOTHING about appearance
  assert.deepEqual(Object.keys(sec).sort(), ["labels", "routes", "rpcs", "writes"]);
  assert.deepEqual(sec.routes, ["/", "/2029"]);
  assert.ok(sec.rpcs.length >= 40 && sec.writes.length >= 20, "the home surface is not a stub");
  assert.deepEqual(surfaceRegressions(map, baseline).filter(r => r.section === "home"), []);
  // looks are free: every label changed is a note; losing a route, an RPC or a write is a regression
  const m = clone(map);
  for (const r of m.routes.filter(r => r.section === "home")) r.buttons = (r.buttons || []).map(l => `${l} ✦`);
  assert.deepEqual(surfaceRegressions(m, baseline).filter(r => r.section === "home"), [], "re-wording every button is not a regression");
  assert.ok(labelDrift(m, baseline).some(d => d.section === "home"), "but it is reported");
  for (const [kind, key] of [["rpcs", sec.rpcs[0]], ["writes", sec.writes[0]]]) {
    const m2 = clone(map); for (const r of m2.routes.filter(r => r.section === "home")) r[kind] = (r[kind] || []).filter(x => x !== key);
    assert.ok(surfaceRegressions(m2, baseline).some(r => r.section === "home" && r.kind === kind && r.item === key), `losing ${kind} ${key} is caught`);
  }
  const m3 = clone(map); m3.routes = m3.routes.filter(r => !(r.section === "home" && r.path === "/2029"));
  assert.ok(surfaceRegressions(m3, baseline).some(r => r.kind === "routes" && r.item === "/2029"), "losing a home route is caught");
  // MATCH for a change to the home page: a structural test, a function test and a test of another page do not prove it; its own browser test and a browser test that opens "/" do
  const F = { "test/home-synth-struct.test.mjs": `import { readFileSync } from 'node:fs';\nreadFileSync('src/components/experience2029/HomeFrame2029.jsx','utf8'); assert.ok(1);`,
    "test/home-synth-fn.test.mjs": `import { x } from '../src/lib/homeMotion2029.js'; /* HomeFrame2029 */ assert.ok(x);`,
    "test/other-page.browser.mjs": `import { chromium } from 'playwright';\nawait page.goto(BASE + '/post/12'); /* test/home-order-337-2029.test.mjs */ assert.ok(1);`,
    "test/opens-root.browser.mjs": `import { chromium } from 'playwright';\nawait page.goto(BASE + '/'); assert.ok(1);`,
    "test/opens-2029.browser.mjs": `import { chromium } from 'playwright';\nawait page.goto(\`\${BASE}/2029\`); assert.ok(1);`,
    "test/home-synth-render.test.mjs": `import { renderToStaticMarkup } from 'react-dom/server';\nimport H from '../src/components/experience2029/HomeFrame2029.jsx'; assert.ok(H);` };
  const files = ["src/components/experience2029/HomeFrame2029.jsx"];
  const run = t => capabilityGate(line("home", "PRESERVED", t), { files, readFile: p => F[p] ?? read(p), actionMap: null, baseline: null, failClosed: true, claimedHead: HEAD.slice(0, 7), baseBaseline: null, now: NOW, rows: [],
    runProof: proof({ local: Object.fromEntries(Object.keys(F).map(k => [k, { head: HEAD, exit: 0 }])) }) }).problems.filter(p => p.includes(he));
  assert.ok(run("test/home-synth-struct.test.mjs").some(p => /אינו מוכיח התנהגות/.test(p)), "a structural test is not behaviour");
  assert.ok(run("test/home-synth-fn.test.mjs").some(p => /אינו מוכיח התנהגות|RENDER/.test(p)), "a function test is below the RENDER floor for a page");
  assert.ok(run("test/other-page.browser.mjs").some(p => /לא מתייחסת למה ששונה/.test(p)), "a word in a test's text does not make it the home page's test");
  assert.deepEqual(run("test/opens-root.browser.mjs"), [], "a browser test that opens / is relevant");
  assert.deepEqual(run("test/opens-2029.browser.mjs"), [], "a browser test that opens /2029 is relevant");
  assert.deepEqual(run("test/home-synth-render.test.mjs"), [], "a render test that names the changed file");
  // the recorded evidence is true: every file exists, its kind is the recorded one, the lists add up
  const ev = baseline.evidence.home, listed = [...ev.behavioral_named_in_a_workflow, ...ev.behavioral_not_named_in_any_workflow];
  assert.equal(listed.length + ev.structural_only, ev.tests);
  assert.equal(Object.values(ev.by_kind).reduce((a, b) => a + b, 0), ev.tests);
  for (const r of listed) { const [t, kind] = r.split(" · "); assert.ok(read(t), `${t} exists`); assert.equal(evidenceKind(read(t)), kind, t); assert.notEqual(kind, "STRUCTURAL"); }
  assert.ok(protectedTests(baseline).includes("test/home-first-words-2029.browser.mjs") && protectedTests(baseline).includes("test/home-featured-post-2029.test.mjs"), "home behaviour tests are protected from weakening");
  // a protected home test cannot lose assertions without a decision
  const base = 'test("a", () => { assert.ok(a); assert.ok(b); });', head = 'test("a", () => { assert.ok(a); });';
  const ig = integrity({ baseBaseline: baseline, baseline, readBase: () => base, readHead: () => head, rows: undefined, now: NOW, failClosed: true });
  assert.ok(ig.problems.some(p => /home-/.test(p) && /הטענות ירדו/.test(p)), "weakening a protected home test is caught");
});

test("18 the briefing at declaration names, before work, what the closing gate will ask for (step 2): domain, owner laws, protected tests, the line to bring", async () => {
  const { briefing } = await import("../scripts/lib/capabilityGate2029.mjs");
  const baseline = { evidence: { home: { tests: 3, behavioral_named_in_a_workflow: ["test/home-a.test.mjs · FUNCTION · live.yml"], behavioral_not_named_in_any_workflow: ["test/home-b.browser.mjs · BROWSER", "test/home-c.test.mjs · RENDER"] } } };
  const actionMap = { routes: [{ section: "home", path: "/", rpcs: ["r1", "r2"], writes: ["t1"], buttons: ["כפתור"] }, { section: "home", path: "/2029", rpcs: ["r1"], writes: [] }] };
  const b = briefing(["src/pages/Home2029Page.jsx", "scripts/x.mjs"], { baseline, actionMap }), home = b.find(d => d.id === "home");
  assert.ok(home); assert.equal(home.min, "RENDER"); assert.ok(home.owners.includes("canonical_ui_components_law"));
  assert.deepEqual(home.surface, { routes: 2, rpcs: 2, writes: 1 }, "what is preserved, from the action map");
  assert.deepEqual({ tests: home.baseline.tests, named: home.baseline.named, unnamed: home.baseline.unnamed }, { tests: 3, named: 1, unnamed: 2 });
  assert.ok(home.baseline.sample.every(t => /^test\//.test(t)), "tests are named by path only");
  assert.match(home.line, /^שימור יכולות: home · PRESERVED\(/, "the line shape the closing gate parses");
  assert.deepEqual(briefing(["scripts/x.mjs", "docs/plan.md"], { baseline, actionMap }), [], "a file in no domain gets nothing");
  assert.equal(briefing(["src/pages/Home2029Page.jsx"]).find(d => d.id === "home").surface, null, "without an action map it says nothing instead of inventing numbers");
});
