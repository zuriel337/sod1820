// The matrix guard refuses silent weakening, and a run that proved nothing is not a proof (ZURIEL 337, 30.12.2026).
// Every case below was accepted before: each is applied to a copy of the real matrix, or to the output of a real run, and the guard must object.
// The guard itself is scripts/lib/palaceMatrix2029.mjs; the runs are test/helpers/nodeRuns337.mjs and test/helpers/browserRuns337.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import * as palace from "../scripts/lib/palaceMatrix2029.mjs";
import * as runs from "./helpers/nodeRuns337.mjs";

const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
const real = () => JSON.parse(read(palace.MATRIX_FILE));
// No base here: the first version has nothing on main to lean on, so every check below must hold without one unless it passes `before` itself.
const sources = await palace.matrixSources({ base: null });
const problems = (change, more = {}) => { const m = real(); change(m); return palace.matrixProblems(m, { ...sources, ...more }); };
const says = (change, words, more) => { const found = problems(change, more); assert.ok(found.some((line) => line.includes(words)), `expected "${words}", got ${found.length}: ${found.slice(0, 3).join(" | ")}`); };
const room = (m, id) => m.rooms.find((r) => r.id === id), ability = (m, id) => m.abilities.find((a) => a.id === id);
const proven = (m) => m.rooms.flatMap((r) => Object.entries(r.cells).filter(([, c]) => c.state === "proven").map(([d, c]) => ({ r, d, c })));
const FOOTER = "test/royal-footer-337.browser.mjs", WALK = "test/palace-one-system-337.browser.mjs";

test("the real matrix has no problem, with a base and without one", () => {
  assert.deepEqual(palace.matrixProblems(real(), sources), []);
  assert.deepEqual(palace.matrixProblems(real(), { ...sources, before: real() }), []);
});

test("1 · one unrelated running test cannot replace the evidence of the proven cells", () => {
  says((m) => { for (const { c } of proven(m)) c.evidence = [FOOTER]; }, "names no test");
  const title = palace.titlesIn(read(FOOTER))[0].title, all = (m) => { for (const { c } of proven(m)) c.evidence = [`${FOOTER} · ${title}`]; };
  says(all, "post / seo: test/royal-footer-337.browser.mjs is not about this room");
  says(all, "was removed", { before: real() });
  assert.ok(problems(all).length > 150, "almost every proven cell objects");
  const one = proven(real())[0];
  says((m) => { room(m, one.r.id).cells[one.d] = { state: "present-unproven", note: "x" }; }, `${one.r.id} / ${one.d}: was proven and no longer is`, { before: real() });
});

test("2 · an ability that is in the code names what carries it, and a keep list is not removed", () => {
  says((m) => { for (const a of m.abilities) delete a.keep; }, "names no code file or census entry");
  says((m) => { for (const a of m.abilities) delete a.keep; }, "was removed from keep", { before: real() });
  says((m) => { ability(m, "LN-cube-01").keep = ["src/components/experience2029/royalContinuity2029.css"]; delete ability(m, "LN-cube-01").census; }, "LN-cube-01: is in the code and names no code file or census entry");
  says((m) => { ability(m, "LN-cube-01").census = ["action:no.such.action"]; }, "LN-cube-01: unknown census entry action:no.such.action");
  says((m) => { ability(m, "LN-cube-01").census = []; }, "was removed from census", { before: real() });
});

test("3 · a scenario leans on the end-to-end scenarios, or says that it is not tested yet", () => {
  says((m) => { for (const s of m.scenarios) s.uses = []; }, "S1: uses nothing and does not say that it is not tested yet");
  says((m) => { for (const s of m.scenarios) s.uses = []; }, "was removed from uses", { before: real() });
  says((m) => { m.scenarios.find((s) => s.id === "S11").untested = { why: "x" }; }, "S11: uses nothing and does not say that it is not tested yet");
});

test("4 · an address stays in its room: the frame holds none, and a room is not left without one", () => {
  const toFrame = (m) => { const frame = room(m, "frame"); for (const r of m.rooms) if (r !== frame) { frame.routes.push(...r.routes); r.routes = []; } };
  says(toFrame, "frame: is shown at frame and holds addresses of its own");
  says(toFrame, "post: has no address and does not say where it is shown");
  says((m) => { room(m, "home").routes.push("/post/:slug"); }, "/post/:slug: the address is in two rooms");
  says((m) => { room(m, "home").routes.push(...room(m, "post").routes.splice(0)); room(m, "post").at = "home"; }, "moved from post to home", { before: real() });
  says((m) => { room(m, "post").routes = []; room(m, "post").at = "nowhere"; }, "post: is shown at nowhere, which is not a room with addresses");
});

test("5 · an ability does not become weaker under the same id", () => {
  const live = real().abilities.find((a) => a.state === "live"), linked = real().abilities.find((a) => a.state === "live" && a.census?.some((id) => id.startsWith("action:")));
  says((m) => { ability(m, live.id).state = "gone"; }, `${live.id}: was live and is now gone`, { before: real() });
  says((m) => { ability(m, linked.id).state = "gone"; }, `${linked.id}: gone here, yet`);
  // An owner decision that the plan records lets it through; any other id does not.
  const decided = (decisionId) => problems((m) => { ability(m, live.id).state = "gone"; delete ability(m, live.id).census; m.decisions[live.id] = { approvedBy: "ZURIEL", decisionId }; }, { before: real() });
  assert.ok(decided("00000000").some((line) => line.includes("and is now gone")));
  assert.ok(!decided("d7eebee8").some((line) => line.includes("and is now gone")));
});

test("6 · a decision that closes is one the main plan records", () => {
  const closed = real().abilities.find((a) => a.state === "closed");
  says((m) => { ability(m, closed.id).decisionId = "00000000"; }, `${closed.id}: closed with 00000000, which the main plan does not record`);
  says((m) => { ability(m, closed.id).decisionId = "abcdef12"; }, "which the main plan does not record");
  says((m) => { ability(m, closed.id).decisionId = ""; }, "closed without a decision");
});

test("7 and 8 · the scenarios and the measures that the plan names are in the matrix", () => {
  says((m) => { m.scenarios = m.scenarios.filter((s) => s.id !== "S11"); }, "S11: the plan names this scenario and the matrix has none");
  says((m) => { m.scenarios = m.scenarios.filter((s) => s.id !== "S11"); }, "S11: the scenario was dropped", { before: real() });
  says((m) => { m.measures = []; }, "גילוי ראשון: the plan names this measure and the matrix has none");
  says((m) => { delete m.measures; }, "the plan names this measure");
  says((m) => { m.measures = m.measures.slice(1); }, "first: the measure was dropped", { before: real() });
  says(() => {}, "the plan no longer names the scenarios", { plan: sources.plan.replaceAll("`S11`", "") .replace(/`S\d+`/g, "") });
});

test("the document shows what the guard checks, so each of the eight changes the document", () => {
  const before = palace.renderMatrix(real()), after = (change) => { const m = real(); change(m); return palace.renderMatrix(m); };
  const changes = {
    evidence: (m) => { for (const { c } of proven(m)) c.evidence = [`${FOOTER} · x`]; },
    keep: (m) => { for (const a of m.abilities) delete a.keep; },
    uses: (m) => { for (const s of m.scenarios) s.uses = []; },
    addresses: (m) => { const frame = room(m, "frame"); for (const r of m.rooms) if (r !== frame) { frame.routes.push(...r.routes); r.routes = []; } },
    state: (m) => { m.abilities.find((a) => a.state === "live").state = "gone"; },
    decision: (m) => { m.abilities.find((a) => a.state === "closed").decisionId = "00000000"; },
    scenario: (m) => { m.scenarios = m.scenarios.filter((s) => s.id !== "S11"); },
    measures: (m) => { m.measures = []; },
    census: (m) => { for (const a of m.abilities) delete a.census; },
  };
  for (const [name, change] of Object.entries(changes)) assert.notEqual(after(change), before, name);
  const one = proven(real())[0]; assert.ok(before.includes(palace.evidenceOf(one.c.evidence[0]).title), "an evidence title is on the page");
});

test("4a · a title that needs a source file no run provides is not evidence, and a skipped title fails the run", () => {
  const AUDIT = "test/sefer-yetzirah-structure-acceptance-2029.browser.test.mjs · Sefer Yetzirah source/native-PDF/return/fallback audit across nine viewport presets";
  const PDF = "test/sefer-yetzirah-deep-learning-real-pdf-2029.browser.test.mjs · each deep learning route opens its precise page in the actual 220-page PDF and returns to its selection";
  const claims = [["exact-return", AUDIT], ["discoveries", PDF]], words = "needs SEFER_YETZIRAH_SOURCE_PDF, which no run of";
  // The weekly run as it was, without the file; and as it is, with it.
  const without = Object.assign((file) => sources.runs(file), sources.runs, { commands: (file) => sources.runs.commands(file).map((c) => ({ ...c, env: c.env.filter((name) => name !== "SEFER_YETZIRAH_SOURCE_PDF") })) });
  for (const [d, entry] of claims) {
    const change = (m) => { room(m, "books").cells[d] = { state: "proven", note: "x", evidence: [entry] }; };
    says(change, words, { runs: without }); assert.ok(!problems(change).some((line) => line.includes(words)), entry);
  }
  // A test that is declared as a todo, or as skipped, proves nothing either.
  const LATER = "test/cipher-save-reopen-337.browser.mjs · the matrix opened from the library shows its axis inside the matrix window";
  says((m) => { room(m, "codes-library").cells.states = { state: "proven", note: "x", evidence: [LATER] }; }, "as skipped or as a todo");
  // The run of that file, as the weekly helper reads it: one empty pass and the audit skipped.
  const tap = "TAP version 13\n# Subtest: requested Sefer Yetzirah acceptance has genuine browser and source-byte fixtures\nok 1 - requested Sefer Yetzirah acceptance has genuine browser and source-byte fixtures\n"
    + "# Subtest: the audit\nok 2 - the audit # SKIP\n1..2\n";
  assert.deepEqual(runs.judgeRun(tap, { titles: ["the audit"] }).problems, ['"the audit" skipped']);
  assert.deepEqual(runs.judgeRun(tap, { titles: ["no such title"] }).problems, ['"no such title" did not run']);
  assert.deepEqual(runs.judgeRun(tap).problems, []);
  assert.deepEqual(runs.judgeRun(tap), { passed: 1, skipped: 1, failed: 0, problems: [] });
});

test("4b · a file without the name of a test is not evidence: the walk is cited by its title, where it proves the cell", () => {
  says((m) => { room(m, "books").cells.discoveries = { state: "proven", note: "x", evidence: [WALK] }; }, `books / discoveries: "${WALK}" names no test`);
  says((m) => { room(m, "books").cells.discoveries = { state: "proven", note: "x", evidence: [`${WALK} · a title that is not there`] }; }, "has no test called");
  for (const { r, d, c } of proven(real())) for (const e of c.evidence) assert.ok(palace.evidenceOf(e).title, `${r.id} / ${d}: ${e}`);
});

test("4c · a run in which no test passed is not a pass", () => {
  const skipped = "TAP version 13\n# Subtest: first\nok 1 - first # SKIP\n# Subtest: second\nok 2 - second # SKIP not here\n1..2\n# pass 0\n";
  assert.deepEqual(runs.judgeRun(skipped).problems, ["no test passed (2 skipped)"]);
  assert.deepEqual(runs.judgeRun("TAP version 13\n1..0\n").problems, ["no test passed (0 skipped)"]);
  // A suite or a parent whose children all skipped proved nothing; a todo is neither a pass nor a failure.
  const nested = "TAP version 13\n# Subtest: a suite\n    # Subtest: inner\n    ok 1 - inner # SKIP\n    1..1\nok 1 - a suite\n# Subtest: later\nnot ok 2 - later # TODO\n1..2\n";
  assert.deepEqual(runs.judgeRun(nested).problems, ["no test passed (1 skipped)"]);
  const mixed = "TAP version 13\n# Subtest: a parent\n    # Subtest: child passes\n    ok 1 - child passes\n    # Subtest: child \\# two\n    ok 2 - child \\# two # SKIP\n    1..2\nok 1 - a parent\n1..1\n";
  assert.deepEqual(runs.judgeRun(mixed, { titles: ["child passes"] }), { passed: 1, skipped: 1, failed: 0, problems: [] });
  assert.deepEqual(runs.judgeRun(mixed, { titles: ["child # two"] }).problems, ['"child # two" skipped']);
  assert.deepEqual(runs.judgeRun("TAP version 13\n# Subtest: a\nnot ok 1 - a\n# Subtest: b\nok 2 - b\n1..2\n", { code: 1, titles: ["a"] }).problems, ["1 failed", '"a" failed']);
  assert.deepEqual(runs.judgeRun("TAP version 13\n# Subtest: b\nok 1 - b\n1..1\n", { code: 1 }).problems, ["ended with code 1"]);
  // A check that is not a node test has no results to read: its exit code is all it says.
  assert.deepEqual(runs.judgeRun("route SEO behaviour: PASS", { tap: false }).problems, []);
  assert.deepEqual(runs.judgeRun("boom", { tap: false, code: 1 }).problems, ["ended with code 1"]);
  // In the weekly browser run a plain script must also say it: a quiet end is not a pass (run 52816304550 read these as "no test passed").
  for (const said of ['{"passed":6,"mode":"offline"}', "PASS text appears while written", "RESULT: PASS (12 checks)"]) assert.deepEqual(runs.judgeRun(said, { tap: false, spoken: true }).problems, []);
  for (const quiet of ["", "nothing to do", '{"passed":0}']) assert.deepEqual(runs.judgeRun(quiet, { tap: false, spoken: true }).problems, ["it did not say that it passed"]);
  assert.deepEqual(["test/number-ai-stream-2029.browser.mjs", "test/post-open-scroll-337.browser.mjs"].map(runs.reportsTests), [false, true]);
  assert.deepEqual(runs.judgeRun("route SEO behaviour: PASS", { tap: false, titles: ["route SEO behaviour: PASS", "another line"] }).problems, ['"another line" did not run']);
});

test("4d · a comment, a step name and a path filter start nothing; every node test has one place, checked by name", () => {
  const flow = ["on:", "  pull_request:", "    paths:", "      - 'test/only-a-filter.test.mjs'", "jobs:", "  one:", "    name: one", "    env:", "      SHARED: yes", "    steps:",
    "      # test/in-a-comment.test.mjs is deliberately not here", "      - name: mentions test/in-a-name.test.mjs", "        env:", "          SOURCE_PDF: /tmp/book.pdf",
    "        run: node --test test/real.test.mjs", "      - run: |", "          # node --test test/commented-out.test.mjs", "          node --test --test-name-pattern='keyboard clearance' test/filtered.browser.mjs",
    "          LOCAL=1 node scripts/test-two.mjs \\", "            --flag", "  two:", "    steps:", "      - name: folded", "        run: >-", "          node --test", "          test/folded-a.test.mjs", "          test/folded-b.test.mjs"].join("\n");
  const found = runs.commandsOf(flow), text = found.map((c) => c.line).join("\n");
  for (const file of ["test/real.test.mjs", "test/filtered.browser.mjs", "scripts/test-two.mjs", "test/folded-a.test.mjs", "test/folded-b.test.mjs"]) assert.ok(text.includes(file), file);
  for (const file of ["test/only-a-filter.test.mjs", "test/in-a-comment.test.mjs", "test/in-a-name.test.mjs", "test/commented-out.test.mjs"]) assert.ok(!text.includes(file), file);
  const of = (file) => found.find((c) => c.line.includes(file));
  assert.deepEqual([of("test/real.test.mjs").job, of("test/folded-a.test.mjs").job], ["one", "two"]);
  assert.deepEqual(of("test/real.test.mjs").env.sort(), ["SHARED", "SOURCE_PDF"]);
  assert.deepEqual(of("scripts/test-two.mjs").env.sort(), ["LOCAL", "SHARED"]);
  assert.equal(of("test/filtered.browser.mjs").pattern, "keyboard clearance");
  // A gate may give the file in a variable; a value that is known only at run time stays a name.
  const given = runs.commandsOf(["jobs:", "  one:", "    steps:", "      - name: companion", "        env:", "          COMPANION: test/by-variable.test.mjs", "          OUT: ${{ runner.temp }}/out", "        run: node --test \"$COMPANION\" --out=${OUT}"].join("\n"));
  assert.deepEqual(given.map((c) => c.line), ['node --test "test/by-variable.test.mjs" --out=${OUT}']);
  assert.ok(runs.startedByWorkflows().includes("test/els-browser-cutover.test.mjs")); assert.ok(!runs.nodeRuns().includes("test/els-browser-cutover.test.mjs"));
  assert.equal(of("test/folded-a.test.mjs"), of("test/folded-b.test.mjs"));
  // The two files that only a comment named: no workflow starts them, so the preservation run does.
  const started = runs.startedByWorkflows(), queue = runs.nodeRuns();
  for (const file of ["test/number-fullpage-preview-guards-2029.test.mjs", "test/public-frame-access-2029.test.mjs"]) { assert.ok(!started.includes(file), file); assert.ok(queue.includes(file), file); }
  assert.deepEqual(runs.placeProblems(), []);
  // A test that writes over files of the repository runs last and alone; it is still one of this run.
  assert.ok(runs.alone().length); assert.deepEqual(runs.alone().filter((file) => !queue.includes(file)), []);
  // A file that waits runs nowhere, so it is not evidence.
  const waits = Object.values(runs.waiting()).flatMap((group) => group.files).find((file) => palace.titlesIn(read(file)).length), title = palace.titlesIn(read(waits))[0].title;
  says((m) => { room(m, "home").cells.states = { state: "proven", note: "x", evidence: [`${waits} · ${title}`] }; }, `home / states: ${waits} does not exist or does not run`);
  const lists = { candidates: ["test/a.test.mjs", "test/b.test.mjs", "scripts/test-c.mjs"], started: "node --test test/a.test.mjs", exists: (file) => file !== "test/gone.test.mjs" };
  assert.deepEqual(runs.placeProblems({ ...lists, waiting: { old: { why: "fails alone and without a network", files: ["test/gone.test.mjs", "test/a.test.mjs", "test/b.test.mjs", "test/b.test.mjs"] } }, through: {} }),
    ["test/gone.test.mjs: is waiting and does not exist", "test/a.test.mjs: is waiting and a workflow starts it", "test/b.test.mjs: is listed twice"]);
  assert.deepEqual(runs.placeProblems({ ...lists, waiting: { old: { why: "short", files: [] } }, through: { "scripts/test-c.mjs": "test/a.test.mjs", "test/b.test.mjs": "test/not-started.test.mjs" }, imports: () => false }),
    ["old: no reason, or no file", "scripts/test-c.mjs: test/a.test.mjs does not load it", "test/b.test.mjs: test/not-started.test.mjs is not started by a workflow"]);
});

test("4e · a name pattern leaves the other tests of a file out, and they are not evidence", () => {
  const FILE = "test/personal-area-browser-2029.browser.mjs", KEYS = `${FILE} · [desktop] personal area: guest, sign-in, destinations, keyboard, refresh, sign-out and account switch`;
  says((m) => { room(m, "personal").cells.accessibility = { state: "proven", note: "x", evidence: [KEYS] }; }, "is started with the name pattern 'keyboard clearance preserves', which leaves");
  // The title that the pattern does start is not refused for the pattern.
  assert.ok(!problems((m) => { room(m, "personal").cells.accessibility = { state: "proven", note: "x", evidence: [`${FILE} · [390] keyboard clearance preserves manual scrolling and returns the bottom bar after dismissal`] }; }).some((line) => /name pattern|has no test called/.test(line)));
  assert.ok(!(room(real(), "personal").cells.accessibility.evidence || []).some((e) => e.startsWith(FILE) && !/keyboard clearance preserves/.test(e)), "the personal area no longer leans on what the pattern leaves out");
});

test("4f · the plan names the job that really runs the preservation run", () => {
  const command = runs.commandsOf(read(".github/workflows/live-contracts-2029.yml")).find((c) => c.line.includes("node test/helpers/nodeRuns337.mjs"));
  assert.equal(command.job, "release-contracts-2029");
  const line = read(palace.PLAN_FILE).split("\n").find((text) => text.includes("ACCEPTANCE_MATRIX.md") && text.includes("route-seo-decision-2029"));
  assert.ok(line.includes(`\`${command.job}\``), "the plan names the job");
  for (const other of ["live-contracts-2029", "perf-contracts-2029", "security-sql-contracts"]) assert.ok(!line.includes(`\`${other}\``), other);
});

test("evidence belongs to its room: by what the test names, by the list it walks, or by a written decision", () => {
  const shared = real().shared, entry = Object.keys(shared).find((key) => shared[key].list), alone = Object.keys(shared).find((key) => shared[key].rooms), file = (key) => palace.evidenceOf(key).file;
  // A test that walks a list of rooms holds for the rooms of that list, and only for the domains it is declared for.
  says((m) => { m.shared[entry].list = "docs/els-capability-register.json"; }, `${file(entry)} walks docs/els-capability-register.json, which does not hold this room`);
  says((m) => { m.shared[entry].list = "docs/no-such-list.json"; }, "docs/no-such-list.json does not exist");
  says((m) => { m.shared[entry].domains = ["seo"]; }, `\`shared\` says ${file(entry)} for seo, not for ${shared[entry].domains[0]}`);
  says((m) => { delete m.shared[entry].domains; }, `\`shared\` says ${file(entry)} for no domain`);
  says((m) => { m.shared[entry].why = "short"; }, "says in too few words why it is a proof there");
  says((m) => { delete m.shared[entry]; }, "is not about this room");
  // A declaration for named rooms holds there and nowhere else.
  says((m) => { m.shared[alone].rooms = ["stats"]; }, `\`shared\` says ${file(alone)} for stats, not for this room`);
  says((m) => { m.shared[alone].rooms = ["no-such-room"]; }, "unknown room no-such-room");
  says((m) => { m.shared[alone].domains = ["no-such-domain"]; }, "unknown domain no-such-domain");
  says((m) => { m.shared["test/no-such.test.mjs · title"] = { domains: ["seo"], why: "a decision that no proven cell uses any more" }; }, "no proven cell leans on it");
  // One declaration cannot carry a blanket replacement: it is tied to its own title, its domains and its rooms.
  says((m) => { for (const { c } of proven(m)) c.evidence = [entry]; }, `not for`);
  for (const [key, value] of Object.entries(shared)) { assert.ok(value.why.length > 20, key); assert.ok(value.domains.length, key); }
});
