// Capability-preservation gate (task family 337, 3.12.2026). Behavioural acceptance of scripts/lib/capabilityGate2029.mjs and its wiring
// into the closure gate (afterGate). The first calibration cases are the number page and the world. Local test run; CI is separate.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { DOMAINS, domainsOfFiles, evidenceKind, sectionSurface, surfaceRegressions, capabilityGate, parseCapabilityLines } from "../scripts/lib/capabilityGate2029.mjs";
import { afterGate, mergeCheck } from "../scripts/closure-gate-2029.mjs";

const read = f => { try { return readFileSync(new URL(`../${f}`, import.meta.url), "utf8"); } catch { return null; } };
const map = JSON.parse(read("docs/site-action-map-2029.json"));
const baseline = JSON.parse(read("scripts/capability-baseline-2029.json"));
const clone = o => JSON.parse(JSON.stringify(o));
const UUID = "5e145c42-b82a-46c8-8dbf-1a864e37c38b";

test("1 the current action map still holds every recorded capability of the number page and the world", () => {
  assert.deepEqual(Object.keys(baseline.sections).sort(), ["gematria-numbers", "world-library"]);
  assert.deepEqual(surfaceRegressions(map, baseline), []);
  for (const sec of Object.keys(baseline.sections)) for (const [k] of [["routes"], ["rpcs"], ["writes"], ["labels"]]) assert.ok(baseline.sections[sec][k].length > 0, `${sec}.${k} is recorded`);
});

test("2 removing a route, an RPC, a write or a label is a regression; only a ZURIEL decision row retires it; a lower count is not a decision", () => {
  for (const [sec, route] of [["gematria-numbers", "/number"], ["world-library", baseline.sections["world-library"].routes[0]]]) {
    const m = clone(map); m.routes = m.routes.filter(r => !(r.section === sec && r.path === route));
    const reg = surfaceRegressions(m, baseline);
    assert.ok(reg.some(r => r.section === sec && r.kind === "routes" && r.item === route), `${sec}: the missing route ${route} is found`);
  }
  for (const [kind, field] of [["rpcs", "rpcs"], ["writes", "writes"], ["labels", "buttons"]]) {
    const sec = "gematria-numbers", gone = baseline.sections[sec][kind][0];
    const m = clone(map); for (const r of m.routes.filter(r => r.section === sec)) r[field] = (r[field] || []).filter(x => x !== gone);
    // a shared RPC may still be reachable from another route of the section: only assert when nothing in the section reaches it
    const still = sectionSurface(m, sec)[kind].includes(gone);
    if (!still) assert.ok(surfaceRegressions(m, baseline).some(r => r.kind === kind && r.item === gone), `${kind} ${gone} removal is found`);
  }
  const m = clone(map); m.routes = m.routes.filter(r => !(r.section === "gematria-numbers" && r.path === "/number"));
  const withText = { ...clone(baseline), retired: [{ section: "gematria-numbers", kind: "routes", item: "/number", decision: "approved by text, no row" }] };
  assert.ok(surfaceRegressions(m, withText).some(r => r.item === "/number"), "free text is not a decision");
  const decided = { ...clone(baseline), retired: [{ section: "gematria-numbers", kind: "routes", item: "/number", decision: UUID }] };
  assert.ok(!surfaceRegressions(m, decided).some(r => r.item === "/number"), "a decision row id retires exactly that item");
  assert.ok(surfaceRegressions(m, decided).length >= 0);
});

test("3 evidence kind is read from the test file, not from its name or from the law it cites", () => {
  assert.equal(evidenceKind("import { chromium } from 'playwright'; await page.goto(u)"), "BROWSER");
  assert.equal(evidenceKind("import { renderToStaticMarkup } from 'react-dom/server'"), "RENDER");
  assert.equal(evidenceKind("import { f } from '../src/lib/x.js'; assert.equal(f(1),2)"), "FUNCTION");
  assert.equal(evidenceKind("const s = readFileSync('src/a.jsx','utf8'); assert.match(s, /button/)"), "STRUCTURAL");
  // calibration on real files: the button ratchet is a source-text guard, the Mobile+A11y family is driven in a browser
  assert.equal(evidenceKind(read("test/button-family-guard-2029.test.mjs")), "STRUCTURAL");
  for (const [sec, ev] of Object.entries(baseline.evidence)) {
    assert.ok(ev.by_kind.STRUCTURAL > 0 && ev.by_kind.BROWSER > 0, `${sec} has both kinds, so the split is a measurement`);
    assert.ok(ev.behavioral_named_in_a_workflow.length > 0, `${sec} has behavioural evidence named in a workflow`);
  }
});

test("4 the recorded behavioural evidence exists, is of the kind recorded, and its workflow really names it", () => {
  for (const ev of Object.values(baseline.evidence)) for (const row of ev.behavioral_named_in_a_workflow) {
    const [t, kind, wfs] = row.split(" · "); const text = read(t);
    assert.ok(text, `${t} exists`); assert.equal(evidenceKind(text), kind, `${t} kind`);
    assert.ok(wfs.split(",").some(w => (read(`.github/workflows/${w}`) || "").includes(t.replace(/^test\//, ""))), `${t} is named in ${wfs}`);
  }
});

test("5 every domain routes a representative changed file; a file outside every domain routes nowhere", () => {
  const sample = {
    design: "src/components/experience2029/Opening2029.jsx", colors: "src/components/experience2029/royal2029.css", buttons: "src/pages/Number2029Page.jsx",
    english: "src/lib/i18n/translationState.js", seo: "public-reading-deploy/build.mjs", research: "src/lib/research/homeLaunchPosts2029.js",
    permissions: "supabase/migrations/20261203_x.sql", speed: "src/components/experience2029/SystemFrame2029.jsx", number: "src/components/number2029/numberCore2029.css", world: "src/pages/world2029-human.css",
  };
  assert.deepEqual(Object.keys(sample).sort(), Object.keys(DOMAINS).sort(), "the sample covers every domain");
  for (const [d, f] of Object.entries(sample)) assert.ok(domainsOfFiles([f])[d], `${f} routes to ${d}`);
  assert.deepEqual(domainsOfFiles(["docs/notes/readme.md", "test/x.test.mjs"]), {});
});

const NUM_FILES = ["src/components/number2029/numberCore2029.css"];
const line = (d, status, detail) => `שימור יכולות: ${d} · ${status}(${detail})`;

test("6 number page: touching its files demands a behavioural line per touched domain, and a name or a count is not one", () => {
  const empty = capabilityGate("", { files: NUM_FILES, readFile: read });
  assert.ok(empty.domains.includes("number") && empty.problems.some(p => /דף המספר.*חסרה שורת שימור יכולות/.test(p)));
  assert.ok(empty.problems.some(p => /עיצוב/.test(p)) && empty.problems.some(p => /כפתורים/.test(p)), "design, buttons and colors apply to a css change under the number page");
  const countOnly = capabilityGate(line("number", "PRESERVED", "82 כפתורים נשמרו, חוק דף המספר"), { files: NUM_FILES, readFile: read });
  assert.ok(countOnly.problems.some(p => /דף המספר: PRESERVED בלי נתיב של בדיקה/.test(p)), "a count and a law name carry no test path");
  const structural = capabilityGate(line("number", "PRESERVED", "test/button-family-guard-2029.test.mjs"), { files: NUM_FILES, readFile: read });
  assert.ok(structural.problems.some(p => /STRUCTURAL.*אינו מוכיח התנהגות/.test(p)), "a source-text ratchet does not prove behaviour of the number page");
  const na = capabilityGate(line("number", "NOT_APPLICABLE", "אין שינוי בדף המספר עצמו"), { files: NUM_FILES, readFile: read });
  assert.ok(na.problems.some(p => /NOT_APPLICABLE אינו תקף/.test(p)));
  const missing = capabilityGate(line("number", "PRESERVED", "test/does-not-exist-2029.browser.mjs"), { files: NUM_FILES, readFile: read });
  assert.ok(missing.problems.some(p => /לא נמצאה במאגר/.test(p)));
  const changed = capabilityGate(line("number", "CHANGED", "test/footer-2029.test.mjs"), { files: NUM_FILES, readFile: read });
  assert.ok(changed.problems.some(p => /CHANGED בלי מזהה שורת יומן/.test(p)));
});

test("7 number page and world: a behavioural test that exists satisfies the line; the same text with a structural test does not", () => {
  const ok = n => capabilityGate([line("number", "PRESERVED", "test/footer-2029.test.mjs"), line("design", "PRESERVED", "test/footer-2029.test.mjs"), line("buttons", "PRESERVED", "test/footer-2029.test.mjs"), line("colors", "PRESERVED", "test/footer-2029.test.mjs")].join("\n"), { files: n, readFile: read });
  assert.equal(evidenceKind(read("test/footer-2029.test.mjs")), "RENDER");
  assert.deepEqual(ok(NUM_FILES).problems, []);
  const world = capabilityGate([line("world", "PRESERVED", "test/footer-2029.test.mjs"), line("design", "PRESERVED", "test/footer-2029.test.mjs"), line("buttons", "PRESERVED", "test/footer-2029.test.mjs"), line("colors", "PRESERVED", "test/footer-2029.test.mjs")].join("\n"), { files: ["src/pages/world2029-human.css"], readFile: read });
  assert.deepEqual(world.problems, []);
  const weak = capabilityGate(line("world", "PRESERVED", "test/button-family-guard-2029.test.mjs"), { files: ["src/pages/world2029-human.css"], readFile: read });
  assert.ok(weak.problems.some(p => /עולם.*STRUCTURAL/.test(p)));
});

test("8 other domains: English, SEO, research, permissions and speed each demand evidence of at least their minimum kind", () => {
  const cases = { english: "src/lib/i18n/translationState.js", seo: "public-reading-deploy/build.mjs", research: "src/lib/research/homeLaunchPosts2029.js", permissions: "supabase/migrations/20261203_x.sql", speed: "src/components/experience2029/SystemFrame2029.jsx" };
  for (const [d, f] of Object.entries(cases)) {
    const none = capabilityGate("", { files: [f], readFile: read });
    assert.ok(none.problems.some(p => p.includes(DOMAINS[d].he) && /חסרה שורת שימור יכולות/.test(p)), `${d}: missing line`);
    const weak = capabilityGate(line(d, "PRESERVED", "test/button-family-guard-2029.test.mjs"), { files: [f], readFile: read });
    assert.ok(weak.problems.some(p => p.includes(DOMAINS[d].he) && /STRUCTURAL/.test(p)), `${d}: a structural test is refused`);
    const good = capabilityGate(line(d, "PRESERVED", "test/footer-2029.test.mjs"), { files: [f], readFile: read });
    assert.ok(!good.problems.some(p => p.includes(DOMAINS[d].he)), `${d}: a behavioural test is accepted`);
  }
});

test("9 the closing gate applies it: no files → noted not failed; files + no line → INCOMPLETE; surface regression → INCOMPLETE", () => {
  const block = ["ענף: x@abc1234", "PR: אין", "בעלות: CLAUDE · T", "היסטוריה: המשך של T0", "מצב: IMPLEMENTED", "פעולת סגירה: אין", "חוזה: אין חוזה שחל · משימת בדיקה בלבד"].join("\n");
  const base = afterGate(block, null, {}); assert.equal(base.verdict, "OK");
  const touched = afterGate(block, null, { touchedFiles: ["docs/notes/a.md"], readFile: read }); assert.equal(touched.verdict, "OK", "a docs-only change needs no capability line");
  const num = afterGate(block, null, { touchedFiles: NUM_FILES, readFile: read });
  assert.equal(num.verdict, "INCOMPLETE"); assert.ok(num.problems.some(p => /דף המספר/.test(p)));
  const m = clone(map); m.routes = m.routes.filter(r => !(r.section === "world-library" && r.path === baseline.sections["world-library"].routes[0]));
  const reg = afterGate(block, null, { actionMap: m, capabilityBaseline: baseline });
  assert.equal(reg.verdict, "INCOMPLETE"); assert.ok(reg.problems.some(p => /שימור יכולות \(world-library\)/.test(p)));
  assert.ok(parseCapabilityLines("שימור יכולות: number · PRESERVED(test/x.test.mjs)").length === 1);
});

test("10 wiring: the baseline and the test are in the repository and the test is named in the required acceptance step", () => {
  assert.ok(existsSync(new URL("../scripts/capability-baseline-2029.json", import.meta.url)));
  assert.match(read(".github/workflows/legacy-production-lock.yml"), /test\/capability-gate-2029\.test\.mjs/);
});

test("11 the approval gate applies it to the PR's own files: no line, no exact-head approval; with a behavioural line it is ready", () => {
  const HEAD = "c".repeat(40), NOW = Date.parse("2026-12-03T10:00:00Z");
  const pr = body => [{ kind: "pr", number: 7, cls: "READY_FOR_APPROVAL", head: HEAD.slice(0, 12), headFull: HEAD, headTime: "2026-12-03T09:00:00Z", files: NUM_FILES, body, owner: { taskKey: "T", actor: "CLAUDE", claim: true }, reasons: [] }];
  const run = (body, capability) => mergeCheck({ number: 7, head: HEAD.slice(0, 12), items: pr(body), claims: [], worklogOk: true, worklogAt: new Date(NOW).toISOString(), approvals: {}, contains: () => false, now: NOW, capability });
  const cap = { readFile: read, actionMap: map, baseline };
  const none = run("", cap); assert.equal(none.verdict, "APPROVAL_BLOCKED"); assert.ok(none.problems.some(p => /דף המספר.*חסרה שורת שימור יכולות/.test(p)));
  const lines = ["number", "design", "buttons", "colors"].map(d => line(d, "PRESERVED", "test/footer-2029.test.mjs")).join("\n");
  const ok = run(lines + "\nחוזה: אין חוזה שחל · בדיקת שער בלבד", cap); assert.ok(!ok.problems.some(p => /שימור יכולות|דף המספר/.test(p)), JSON.stringify(ok.problems));
  assert.equal(run("", null).problems.some(p => /שימור יכולות/.test(p)), false, "without the option the approval gate behaves as before");
});
