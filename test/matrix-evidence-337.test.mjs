// The matrix guard refuses silent weakening, and a run that proved nothing is not a proof (ZURIEL 337, 30.12.2026).
// Every case below was accepted before: each is applied to a copy of the real matrix, or to the output of a real run, and the guard must object.
// The guard itself is scripts/lib/palaceMatrix2029.mjs, and the ledger of results is scripts/lib/matrixResults2029.mjs; the runs are
// test/helpers/nodeRuns337.mjs and test/helpers/browserRuns337.mjs. The cases marked A, B and C are the findings of the second independent review.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import * as ledger from "../scripts/lib/matrixResults2029.mjs";
import * as palace from "../scripts/lib/palaceMatrix2029.mjs";
import * as runs from "./helpers/nodeRuns337.mjs";

const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
const HEAD = "0123456789abcdef0123456789abcdef01234567", RUN = { 1: { workflow: "one.yml", conclusion: "success", jobs: { one: "success" } } };
/** A ledger in which every title of the matrix passed in every case: what a test below breaks is then the only thing that is wrong. */
const allPassed = (m) => ({ head: HEAD, collectedAt: "2026-12-30T00:00:00Z", runs: RUN, titles: Object.fromEntries(Object.entries(m.proofs).map(([entry, { cases }]) => [entry, Object.fromEntries((cases?.length ? cases : [""]).map((value) => [value, { state: "pass", run: "1", job: "one" }]))])) });
const written = JSON.parse(read(palace.MATRIX_FILE)), PASSED = allPassed(written); ledger.settle(written, PASSED);
const real = () => structuredClone(written);
// No base here: the first version has nothing on main to lean on, so every check below must hold without one unless it passes `before` itself.
const live = await palace.matrixSources({ base: null }), sources = { ...live, results: PASSED };
const problems = (change, more = {}) => { const m = real(); change(m); return palace.matrixProblems(m, { ...sources, ...more }); };
const says = (change, words, more) => { const found = problems(change, more); assert.ok(found.some((line) => line.includes(words)), `expected "${words}", got ${found.length}: ${found.slice(0, 3).join(" | ")}`); };
const room = (m, id) => m.rooms.find((r) => r.id === id), ability = (m, id) => m.abilities.find((a) => a.id === id);
const proven = (m) => m.rooms.flatMap((r) => Object.entries(r.cells).filter(([, c]) => c.state === "proven").map(([d, c]) => ({ r, d, c })));
const FOOTER = "test/royal-footer-337.browser.mjs", WALK = "test/palace-one-system-337.browser.mjs";
const entryOf = (m, start) => Object.keys(m.proofs).find((entry) => entry.startsWith(start));
const ACTIONS = { accept: "לקבל", close: "לא להחזיר", pause: "להשהות", lower: "להוריד", drop: "להסיר", move: "להעביר" };
/** A decision as the register and the plan hold it: `line` is the row the plan writes, in its table of decisions. */
const ruling = (id, x) => ({ id, x: { subject: "a decision of this test", action: "lower", version: "2026-12-30", quote: "the words that were said", ...x }, get line() { return `| \`${this.id}\` | ${this.x.subject} | ${ACTIONS[this.x.action] || this.x.action} | ${this.x.version} | ${this.x.applies.map((target) => `\`${target}\``).join(", ")} | ${this.x.quote} |`; } });
const HEADER = "| החלטה | על מה | פעולה | יום | חלה על | הנוסח ביומן |\n|---|---|---|---|---|---|\n", planWith = (line, plan = live.plan) => { assert.ok(plan.includes(HEADER)); return plan.replace(HEADER, () => `${HEADER}${line ? `${line}\n` : ""}`); };
const under = (rule, line = rule.line) => ({ before: real(), plan: planWith(line) });
const MAIL = "0d87ad12-1111-4111-8111-111111111111", RULE = "5e6f7a8b-2222-4222-8222-222222222222";

test("the real matrix has no problem, with its own ledger, with a base and without one", () => {
  assert.deepEqual(palace.matrixProblems(JSON.parse(read(palace.MATRIX_FILE)), live), []);
  assert.deepEqual(palace.matrixProblems(real(), sources), []);
  assert.deepEqual(palace.matrixProblems(real(), { ...sources, before: real() }), []);
});

test("1 · one unrelated running test cannot replace the evidence of the proven cells", () => {
  says((m) => { for (const { c } of proven(m)) c.evidence = [FOOTER]; }, "names no test");
  const title = palace.evidenceOf(entryOf(written, FOOTER)).title, all = (m) => { for (const { c } of proven(m)) c.evidence = [`${FOOTER} · ${title}`]; };
  says(all, `post / seo: "${title}" is not a proof of this cell. What it proves: ${real().proofs[`${FOOTER} · ${title}`].proves}`);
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
  // A decision that lowers exactly this ability lets it through; one about another ability, or for another action, does not.
  const decided = (x) => { const rule = ruling(RULE, x); return problems((m) => { ability(m, live.id).state = "gone"; delete ability(m, live.id).census; m.decisions[rule.id] = rule.x; }, under(rule)).filter((line) => line.startsWith(live.id)); };
  assert.deepEqual(decided({ applies: [`ability/${live.id}`] }), []);
  assert.deepEqual(decided({ applies: [`ability/${linked.id === live.id ? "LN-cube-01" : linked.id}`] }), [`${live.id}: was live and is now gone`]);
  assert.deepEqual(decided({ applies: [`ability/${live.id}`], action: "drop" }), [`${live.id}: was live and is now gone`]);
});

test("6 · a decision that closes is registered for this ability, and the main plan writes it", () => {
  const closed = real().abilities.find((a) => a.state === "closed"), other = Object.keys(real().decisions).find((id) => id !== closed.decisionId);
  for (const id of ["00000000", closed.decisionId.slice(0, 8), other]) says((m) => { ability(m, closed.id).decisionId = id; }, `${closed.id}: closed by ${id}, which is not a decision to close for ability/${closed.id}`);
  says((m) => { ability(m, closed.id).state = "gone"; }, `${closed.id}: gone by ${closed.decisionId}, which is not a decision to do that`);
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
  const page = (m) => palace.renderMatrix(m, PASSED), before = page(real()), after = (change) => { const m = real(); change(m); return page(m); };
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
    proves: (m) => { Object.values(m.proofs)[0].proves = "another sentence on what it proves"; },
    ruled: (m) => { Object.values(m.decisions)[0].applies = ["ability/LN-cube-01"]; },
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
  assert.deepEqual(runs.judgeRun(tap, { titles: ["no such title"], skips: ["the audit"] }).problems, ['"no such title" did not run']);
});

test("4b · a file without the name of a test is not evidence: the walk is cited by its title, where it proves the cell", () => {
  says((m) => { room(m, "books").cells.discoveries = { state: "proven", note: "x", evidence: [WALK] }; }, `books / discoveries: "${WALK}" names no test`);
  says((m) => { room(m, "books").cells.discoveries = { state: "proven", note: "x", evidence: [`${WALK} · a title that is not there`] }; }, "has no test called");
  for (const { r, d, c } of proven(real())) for (const e of c.evidence) assert.ok(palace.evidenceOf(e).title, `${r.id} / ${d}: ${e}`);
});

test("4c · a run in which no test passed is not a pass", () => {
  const skipped = "TAP version 13\n# Subtest: first\nok 1 - first # SKIP\n# Subtest: second\nok 2 - second # SKIP not here\n1..2\n# pass 0\n";
  assert.deepEqual(runs.judgeRun(skipped, { skips: ["first", "second"] }).problems, ["no test passed (2 skipped)"]);
  assert.deepEqual(runs.judgeRun("TAP version 13\n1..0\n").problems, ["no test passed (0 skipped)"]);
  // A suite or a parent whose children all skipped proved nothing; a todo is neither a pass nor a failure.
  const nested = "TAP version 13\n# Subtest: a suite\n    # Subtest: inner\n    ok 1 - inner # SKIP\n    1..1\nok 1 - a suite\n# Subtest: later\nnot ok 2 - later # TODO\n1..2\n";
  assert.deepEqual(runs.judgeRun(nested, { skips: ["inner"] }).problems, ["no test passed (1 skipped)"]);
  const mixed = "TAP version 13\n# Subtest: a parent\n    # Subtest: child passes\n    ok 1 - child passes\n    # Subtest: child \\# two\n    ok 2 - child \\# two # SKIP\n    1..2\nok 1 - a parent\n1..1\n";
  assert.deepEqual(runs.judgeRun(mixed, { titles: ["child passes"], skips: ["child # two"] }), { passed: 1, skipped: 1, failed: 0, problems: [] });
  assert.deepEqual(runs.judgeRun(mixed, { titles: ["child passes"] }).problems, ['"child # two" skipped']);
  assert.deepEqual(runs.judgeRun("TAP version 13\n# Subtest: a\nnot ok 1 - a\n# Subtest: b\nok 2 - b\n1..2\n", { code: 1, titles: ["a"] }).problems, ["1 failed", '"a" failed']);
  assert.deepEqual(runs.judgeRun("TAP version 13\n# Subtest: b\nok 1 - b\n1..1\n", { code: 1 }).problems, ["ended with code 1"]);
  // A plain script has no results to read, only its exit code and its words: in both runs a quiet end is not a pass.
  for (const said of ["route SEO behaviour: PASS", '{"passed":6,"mode":"offline"}', "PASS text appears while written", "RESULT: PASS (12 checks)"]) assert.deepEqual(runs.judgeRun(said, { tap: false }).problems, []);
  for (const quiet of ["", "nothing to do", '{"passed":0}', "0 checks passed"]) assert.deepEqual(runs.judgeRun(quiet, { tap: false }).problems, ["it did not say that it passed"]);
  assert.deepEqual(runs.judgeRun("boom", { tap: false, code: 1 }).problems, ["ended with code 1"]);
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

test("A · evidence belongs to its cell: a test proves only what the register says it asserts", () => {
  const SAVED = entryOf(written, "test/cipher-save-reopen-337.browser.mjs · a member saves privately"), ACCOUNT = entryOf(written, "test/live-account-acceptance-337.browser.mjs"), refuse = (id, d, entry) =>
    says((m) => { const c = room(m, id).cells[d]; room(m, id).cells[d] = { ...c, state: "proven", evidence: [...(c.evidence || []), entry] }; delete room(m, id).cells[d].package; }, `${id} / ${d}: "${palace.evidenceOf(entry).title}" is not a proof of this cell. What it proves: ${written.proofs[entry].proves}`);
  // That a cipher is saved says nothing on whether a search stays private; that the same account sees its own does not show that another one sees nothing.
  refuse("els", "privacy", SAVED); refuse("personal", "privacy", ACCOUNT);
  assert.ok(room(written, "els").cells.save.evidence.includes(SAVED) && room(written, "post").cells.sync.evidence.includes(ACCOUNT), "each stays a proof of what it does assert");
  assert.ok(room(written, "personal").cells.privacy.evidence.every((e) => e.startsWith("test/guest-keep-337.browser.mjs")), "the privacy of an account leans on the test that enters another one");
  // A cell leans only on registered tests, and the register holds nothing that no cell leans on.
  const list = Object.keys(written.proofs).find((key) => written.proofs[key].list), bare = Object.keys(written.proofs).find((key) => written.proofs[key].why && !written.proofs[key].list && written.proofs[key].cells.frame), file = (key) => palace.evidenceOf(key).file;
  says((m) => { delete m.proofs[list]; }, "`proofs` does not say what");
  says((m) => { m.proofs[SAVED].cells.els.push("privacy"); }, `${SAVED}: no cell leans on it at els / privacy`);
  says((m) => { m.proofs[SAVED].cells["no-such-room"] = ["save"]; }, "unknown room no-such-room");
  says((m) => { m.proofs[SAVED].cells.els.push("no-such-domain"); }, "unknown domain no-such-domain");
  says((m) => { m.proofs["test/no-such.test.mjs · title"] = { proves: "a sentence on a test that no cell uses", cells: {}, runs: "a job" }; }, "is a proof of no cell");
  says((m) => { m.proofs[SAVED].proves = "saved"; }, "does not say in a sentence what it proves");
  says((m) => { delete m.proofs[SAVED].runs; }, "does not say which job runs it");
  // A test that walks a list of rooms holds for the rooms of that list; one that never names its room says how it is about it.
  says((m) => { m.proofs[list].list = "docs/els-capability-register.json"; }, `${file(list)} walks docs/els-capability-register.json, which does not hold this room`);
  says((m) => { m.proofs[list].list = "docs/no-such-list.json"; }, "docs/no-such-list.json does not exist");
  says((m) => { m.proofs[bare].why = "short"; }, `${file(bare)} names none of the addresses or actions of this room`);
});

test("B · a proof counts only with its own result, in every case, on the head of the ledger", () => {
  const OPEN = entryOf(written, "test/post-open-scroll-337.browser.mjs"), [phone, desktop] = written.proofs[OPEN].cases, title = palace.evidenceOf(OPEN).title;
  const with_ = (change) => { const results = structuredClone(PASSED); change(results); return { results }; }, at = `post / design: "${title}" is not proven on ${HEAD.slice(0, 10)}: `;
  // 390 failed and 1440 passed: that is what the first matrix counted as proven.
  says(() => {}, `${at}נכשלה ב־״${phone}״ (ריצה 1)`, with_((r) => { r.titles[OPEN][phone].state = "fail"; }));
  says(() => {}, `${at}דילגה ב־״${phone}״`, with_((r) => { r.titles[OPEN][phone].state = "skip"; }));
  for (const change of [(r) => { delete r.titles[OPEN][phone]; }, (r) => { r.titles[OPEN][phone] = { state: "missing" }; }, (r) => { r.titles[OPEN][phone].run = "2"; }, (r) => { r.titles[OPEN][phone].job = "two"; }]) says(() => {}, `${at}אין לה תוצאה רשומה על הראש הזה ב־״${phone}״`, with_(change));
  says(() => {}, `${at}אין לה תוצאה רשומה על הראש הזה`, with_((r) => { delete r.titles[OPEN]; }));
  says(() => {}, `"${title}" is not proven on any head`, { results: null });
  // The register names every case, so that a width that never ran cannot be left out of it either.
  says((m) => { delete m.proofs[OPEN].cases; }, `${OPEN}: is a template and names none of its cases`);
  says((m) => { m.proofs[OPEN].cases = [phone, phone]; }, "names a case twice");
  assert.ok(phone !== desktop);

  // The ledger moves the cell, both ways, and the words of the reason are the ledger's.
  const failed = with_((r) => { r.titles[OPEN][phone].state = "fail"; }).results, m = real(), c = () => room(m, "post").cells.design;
  assert.deepEqual(ledger.settle(m, failed), { returned: [], suspended: ["post / design"] });
  assert.deepEqual([c().state, c().evidence, c().waiting], ["present-unproven", undefined, { [OPEN]: `נכשלה ב־״${phone}״ (ריצה 1)` }]);
  assert.deepEqual(palace.matrixProblems(m, { ...sources, results: failed }), []);
  assert.ok(palace.matrixProblems({ ...m, rooms: m.rooms.map((r) => (r.id === "post" ? { ...r, cells: { ...r.cells, design: { ...c(), waiting: { [OPEN]: "בדרך" } } } } : r)) }, { ...sources, results: failed }).some((line) => line.includes("waits for another reason")));
  assert.deepEqual(ledger.settle(m, PASSED), { returned: ["post / design"], suspended: [] }); assert.deepEqual(m, real());
  // A cell with two proofs waits while one of them does.
  const two = proven(real()).find(({ c: one }) => one.evidence.length === 2), n = real(), less = structuredClone(PASSED); for (const said of Object.values(less.titles[two.c.evidence[0]])) said.state = "missing";
  ledger.settle(n, less); assert.deepEqual([room(n, two.r.id).cells[two.d].state, room(n, two.r.id).cells[two.d].evidence, Object.keys(room(n, two.r.id).cells[two.d].waiting)], ["present-unproven", [two.c.evidence[1]], [two.c.evidence[0]]]);
});

test("B · a precondition that passed does not carry the scenario that skipped, and the allowed skips only shrink", () => {
  const tap = "TAP version 13\n# Subtest: the source file is here\nok 1 - the source file is here\n# Subtest: the real scenario\nok 2 - the real scenario # SKIP no source\n1..2\n";
  assert.deepEqual(runs.judgeRun(tap), { passed: 1, skipped: 1, failed: 0, problems: ['"the real scenario" skipped'] });
  assert.deepEqual(runs.judgeRun(tap, { skips: ["the real scenario"] }).problems, []);
  assert.deepEqual(runs.judgeRun(tap, { titles: ["the real scenario"], skips: ["the real scenario"] }).problems, ['"the real scenario" skipped'], "leave to skip does not make it a proof");
  // One case of a template is not the others.
  const wide = "TAP version 13\n# Subtest: opens at 1440px\nok 1 - opens at 1440px\n1..1\n", need = { title: "opens at ${width}px", cases: ["390", "1440"] };
  assert.deepEqual(runs.judgeRun(wide, { titles: [need] }).problems, ['"opens at 390px" did not run']);
  assert.deepEqual(runs.caseStates("[${name}] opens in ${light}", ["[390] opens in day"], [{ title: "[390] opens in day", state: "passed" }]), { "[390] opens in day": "passed" });
  // Every allowed skip is a real test of its file with a reason, and one that did not skip fails the run until it is taken off.
  for (const [key, why] of Object.entries(runs.skips())) { const { file, title } = palace.evidenceOf(key); assert.ok(palace.titlesIn(read(file)).some((one) => one.pattern.test(title)), key); assert.ok(why.length > 20, key); }
  assert.ok(Object.keys(runs.skips()).length <= 5, "the list only shrinks");
  const FILE = "test/post-open-scroll-337.browser.mjs", said = [], log = console.log; console.log = (line) => said.push(line);
  try {
    const judge = runs.fileJudge(new Map([[FILE, [{ entry: `${FILE} · the real scenario`, title: "the real scenario", needed: true }]]]), { [`${FILE} · the real scenario`]: "x", [`${FILE} · another`]: "x", "test/not-asked.mjs · one": "x" });
    assert.deepEqual(judge(FILE, tap, 0).problems, ['"the real scenario" skipped']); assert.deepEqual(judge.unused([FILE]), [`${FILE} · another`]);
  } finally { console.log = log; }
  assert.deepEqual(said, [`${runs.EVIDENCE_LINE}${JSON.stringify({ entry: `${FILE} · the real scenario`, case: "", state: "skipped" })}`]);
});

test("C · a decision holds for its own subject, action, place and version, in the words that the plan holds", () => {
  const lower = (m) => { room(m, "post").cells.design = { state: "present-unproven", note: "x" }; for (const x of Object.values(m.proofs)) if (x.cells.post) x.cells.post = x.cells.post.filter((d) => d !== "design"); }, still = "post / design: was proven and no longer is", target = "room/post/design";
  const found = (rule, line) => problems((m) => { lower(m); m.decisions[rule.id] = rule.x; }, under(rule, line)).filter((one) => one.startsWith("post / design") || one.startsWith("decision"));
  // The decision to pause the mail, as it was taken for the design of the post: it is not about it, whatever its id is.
  const mail = ruling(MAIL, { subject: "the newsletter mail", action: "pause", applies: ["ability/LR-signup-03"] });
  assert.ok(found(mail).includes(still));
  assert.ok(found(ruling(MAIL, { subject: "the newsletter mail", action: "pause", applies: [target] })).includes(still), "to pause is not to lower");
  // Written into the register for the post while the plan says something else about it.
  const bent = ruling(MAIL, { applies: [target] });
  assert.deepEqual(found(bent, mail.line).sort(), [`decision ${MAIL}: the plan does not say that it holds for ${target}`, `decision ${MAIL}: the plan also says that it holds for ability/LR-signup-03`,
    `decision ${MAIL}: the plan says "להשהות" (pause), and the register says lower`, `decision ${MAIL}: the plan is about "the newsletter mail", and the register is not`, still].sort());
  assert.ok(found(bent, "").some((one) => one.includes("the plan does not write it in its table of decisions")));
  assert.ok(found(bent, bent.line.replace("the words that were said", "other words")).some((one) => one.includes("the plan does not write it with these words")));
  assert.ok(found(bent, bent.line.replace("2026-12-30", "2026-12-01")).some((one) => one.includes("the plan names another version or day")));
  for (const [x, words] of [[{ action: "allow" }, "allow is not one of"], [{ version: "lately" }, "names neither a version nor the day"], [{ quote: "" }, "does not hold the words"], [{ subject: "" }, "does not say what was decided about"], [{ applies: [] }, "names no place"], [{ applies: ["room/no-such-room"] }, "room/no-such-room is not a place of the matrix"]]) {
    const rule = ruling(RULE, { applies: [target], ...x }), out = found(rule); assert.ok(out.some((one) => one.includes(words)), words); assert.ok(out.includes(still), words); }
  assert.ok(found(ruling("5e6f7a8b", { applies: [target] })).some((one) => one.includes("is not the full id of a journal row")));
  // The honest one: about this cell, to lower it, on its day, in the words of the plan.
  assert.deepEqual(found(ruling(RULE, { applies: [target] })), []);
  // What a decision closes says so itself, so that no decision stands in the register for nothing.
  const [id, closed] = Object.entries(real().decisions).find(([, x]) => x.action === "close");
  says((m) => { const a = ability(m, closed.applies[0].split("/")[1]); a.state = "gone"; delete a.decisionId; }, `decision ${id}: ${closed.applies[0]} does not lean on it`);
});

// The third review (journal 59fbb37a), gap 3: with 390 out of `cases` the cell went back to proven, 195 in place of 194, while 390 had failed.
test("gap 3 · a required case, a proof or its cell is not given up in silence, also while the cell waits", () => {
  const OPEN = entryOf(written, "test/post-open-scroll-337.browser.mjs"), { file, title } = palace.evidenceOf(OPEN), [phone, desktop] = written.proofs[OPEN].cases, at = "post / design";
  const failed = structuredClone(PASSED); failed.titles[OPEN][phone].state = "fail"; const held = real(); ledger.settle(held, failed); const without = structuredClone(failed); delete without.titles[OPEN][phone];
  const cellOf = (m) => room(m, "post").cells.design, found = (change, more = {}) => { const m = structuredClone(held); change(m); return palace.matrixProblems(m, { ...sources, results: failed, ...more }); };
  const refused = (change, more, words) => { const out = found(change, more); assert.ok(out.some((line) => line.includes(words)), `expected "${words}", got ${out.length}: ${out.slice(0, 4).join(" | ")}`); };
  const narrow = (m) => { m.proofs[OPEN].cases = [desktop]; }, back = (m, results) => { ledger.settle(m, results); return m; };
  assert.deepEqual(found(() => {}), []); assert.equal(cellOf(held).state, "present-unproven");

  // Exactly as it was found: the register loses 390 and the matrix is settled again, on the same ledger.
  const m = structuredClone(held); narrow(m); assert.deepEqual(ledger.settle(m, failed).returned, [], "the cell does not return: the ledger still knows that 390 failed"); assert.equal(cellOf(m).state, "present-unproven");
  // Each of the three refuses it alone: the test's own source, the base, and the ledger. Settled by hand or not makes no difference.
  const plain = structuredClone(sources.results); plain.titles[OPEN] = { [desktop]: PASSED.titles[OPEN][desktop] };
  refused((x) => { narrow(x); back(x, plain); }, { results: plain }, `${OPEN}: the test also runs as "${phone}", and \`cases\` does not ask for it`);
  refused(narrow, { before: held, read: (f) => (f === file ? sources.read(f).replace("for (const width of [390, 1440]) test(`${width}: the first", "for (const width of [1440]) test(`${width}: the first") : sources.read(f)), results: without }, `${OPEN}: the case "${phone}" was required, and no longer is`);
  refused(narrow, {}, `${OPEN}: the ledger of ${HEAD.slice(0, 10)} knows the case "${phone}", and \`cases\` does not ask for it`);
  // The matrix that was measured is a base too, for a copy of the repository where the base holds none.
  refused(narrow, { measured: held, results: without }, `${OPEN}: the case "${phone}" was required, and no longer is`);

  // One case in place of the test: the title is written out, so that it is no longer a template.
  const rename = (x, name) => { const { cases, ...claim } = x.proofs[OPEN]; delete x.proofs[OPEN]; x.proofs[`${file} · ${name}`] = claim; cellOf(x).state = "proven"; delete cellOf(x).waiting; cellOf(x).evidence = [`${file} · ${name}`]; };
  const alone = structuredClone(PASSED); delete alone.titles[OPEN]; alone.titles[`${file} · ${desktop}`] = { "": { state: "pass", run: "1", job: "one" } };
  refused((x) => rename(x, desktop), { results: alone }, `${at}: "${desktop}" is one case of "${title}"`);
  refused((x) => rename(x, desktop), { results: alone, before: held }, `${at}: the evidence "${OPEN}" was removed`);
  // Another proof in its place, the proof left out, and a cell that is moved to another state: the base holds the waiting proof as it holds a proven one.
  const drop = (x) => { delete x.proofs[OPEN]; delete cellOf(x).waiting; }, SIBLING = Object.keys(written.proofs).find((e) => e !== OPEN && written.proofs[e].cells.post?.includes("speed"));
  const sibling = (x) => { drop(x); x.proofs[SIBLING].cells.post.push("design"); cellOf(x).state = "proven"; cellOf(x).evidence = [SIBLING]; }, gone = structuredClone(failed); delete gone.titles[OPEN];
  for (const base of ["before", "measured"]) {
    refused(sibling, { [base]: held, results: gone }, `${at}: the evidence "${OPEN}" was removed`);
    for (const state of ["present-unproven", "gap", "not-applicable"]) refused((x) => { drop(x); cellOf(x).state = state; }, { [base]: held, results: gone }, `${at}: the evidence "${OPEN}" was removed`);
  }
  refused((x) => { drop(x); cellOf(x).state = "gap"; }, {}, `${OPEN}: the ledger of ${HEAD.slice(0, 10)} holds its result, and the register dropped it`);

  // The source is read as it runs: another loop with the same title, a list in a name, and a list that cannot be read here.
  const text = sources.read(file), as = (change) => ({ read: (f) => (f === file ? change(text) : sources.read(f)), results: plain }), loop = "for (const width of [390, 1440]) test(`${width}: the first"; assert.ok(text.includes(loop));
  const narrowed = (x) => { narrow(x); back(x, plain); }, says390 = `the test also runs as "${phone}"`;
  refused(narrowed, as((s) => s.replace(loop, "for (const width of [1440]) test(`${width}: the first document and the page look the same, and nothing in the body moves`, () => {});\n" + loop)), says390);
  refused(narrowed, as((s) => s.replace(loop, "const WIDTHS = { 390: { ...somewhere }, 1440: {} };\nfor (const width of Object.keys(WIDTHS)) test(`${width}: the first")), says390);
  refused(narrowed, as((s) => s.replace(loop, "for (const width of process.env.SHORT ? [1440] : [390, 1440]) test(`${width}: the first")), says390);
  for (const list of ["elsewhere", "[...elsewhere, 1440]", "Object.keys(elsewhere)", "[elsewhere.width, 1440]", "Object.keys({ ...elsewhere, 1440: 1 })"]) refused(narrowed, as((s) => s.replace("[390, 1440]) test(`${width}: the first", `${list}) test(\`\${width}: the first`)), "cannot be read from the source of the test");
  refused((x) => { x.proofs[OPEN].cases.push(phone.replace("390", "768")); }, {}, `\`cases\` asks for "${phone.replace("390", "768")}", which the test does not run`);

  // What is honest still passes. A wider test, with its results; a case written as its value; a proof that passed and returns.
  const wide = structuredClone(PASSED), third = phone.replace("390", "768"); wide.titles[OPEN][third] = { state: "pass", run: "1", job: "one" };
  assert.deepEqual(found((x) => { x.proofs[OPEN].cases = [phone, third, desktop]; back(x, wide); assert.equal(cellOf(x).state, "proven"); }, { before: held, measured: held, results: wide, read: (f) => (f === file ? text.replace(loop, loop.replace("[390, 1440]", "[390, 768, 1440]")) : sources.read(f)) }), []);
  const short = structuredClone(PASSED); short.titles[OPEN] = { 390: PASSED.titles[OPEN][phone], 1440: PASSED.titles[OPEN][desktop] };
  assert.deepEqual(found((x) => { x.proofs[OPEN].cases = ["1440", "390"]; back(x, short); assert.equal(cellOf(x).state, "proven"); }, { before: held, measured: held, results: short }), []);
  assert.deepEqual(found((x) => { back(x, PASSED); assert.equal(cellOf(x).state, "proven"); }, { before: held, measured: held, results: PASSED }), []);
  // A decision to lower exactly this cell gives the proof up. One about another cell does not, and none makes a case that failed into a proof.
  const lowered = (target, change) => { const rule = ruling(RULE, { applies: [target] }); return found((x) => { x.decisions[rule.id] = rule.x; change(x); }, { before: held, measured: held, plan: planWith(rule.line) }); }, away = (x) => { drop(x); cellOf(x).state = "gap"; };
  assert.deepEqual(lowered("room/post/design", away), []);
  assert.ok(lowered("room/post/speed", away).some((line) => line.includes(`the evidence "${OPEN}" was removed`)));
  assert.ok(lowered("room/post/design", (x) => { narrow(x); cellOf(x).state = "proven"; cellOf(x).evidence = [OPEN]; delete cellOf(x).waiting; }).some((line) => line.includes("is not proven on")));
  // Every template of the real register asks for exactly what its test runs, and none is unreadable.
  for (const [entry, { cases }] of Object.entries(written.proofs)) if (cases) assert.equal(palace.casesIn(read(palace.evidenceOf(entry).file), palace.evidenceOf(entry).title)?.size, cases.length, entry);
});

// Gap 4: one register entry changed from pause to close, and nothing else, passed with no problem.
test("gap 4 · the action and the subject of a decision are the ones in its row of the plan", () => {
  const PAUSE = Object.keys(written.decisions).find((id) => written.decisions[id].action === "pause"), [target] = written.decisions[PAUSE].applies, id = target.split("/")[1], row = live.plan.split("\n").find((line) => line.startsWith(`| \`${PAUSE}\` |`));
  const close = (m) => { ability(m, id).state = "closed"; delete ability(m, id).package; }, bend = (m) => { close(m); m.decisions[PAUSE].action = "close"; };
  says(close, `${id}: closed by ${PAUSE}, which is not a decision to close for ability/${id}`);
  for (const more of [{}, { before: real() }]) {
    says(bend, `decision ${PAUSE}: the plan says "להשהות" (pause), and the register says close`, more);
    says(bend, `${id}: closed by ${PAUSE}, which is not a decision to close for ability/${id}`, more);
    says((m) => { m.decisions[PAUSE].subject = "הכפתור ״גלה הכל על״ במחשבון"; }, `decision ${PAUSE}: the plan is about "${written.decisions[PAUSE].subject}", and the register is not`, more);
  }
  // Only the table of decisions counts, with one row for each, in words that are known.
  const other = (cells) => ({ plan: live.plan.replace(row, cells) });
  for (const word of ["לסגור", "להשהות או לא להחזיר", "", "pause"]) says(() => {}, `decision ${PAUSE}: the plan writes the action "${word}", which is not one of`, other(row.replace("| להשהות |", `| ${word} |`)));
  says(bend, "which is not one of", other(row.replace("| להשהות |", "| לסגור |")));
  says(bend, `decision ${PAUSE}: the plan writes it 2 times`, other(`${row}\n${row.replace("| להשהות |", "| לא להחזיר |")}`));
  says(bend, `decision ${PAUSE}: the plan does not write it in its table of decisions`, { plan: `${live.plan.replace(row, "")}\n\n${row.replace("| להשהות |", "| לא להחזיר |")}` });
  says(() => {}, `decision ${PAUSE}: the plan does not write it in its table of decisions`, other(row.replace("| 2026-12-24 |", "|")));
  says(() => {}, `decision ${PAUSE}: the plan also says that it holds for ability/LN-cube-01`, other(row.replace(`\`${target}\``, `\`${target}\`, \`ability/LN-cube-01\``)));
  // The plan and the register bent together: a decision that the base holds does not change under its id.
  says(bend, `decision ${PAUSE}: was a decision to pause, and is now to close`, { before: real(), ...other(row.replace("| להשהות |", "| לא להחזיר |")) });
  // As they are, all of them pass, and so does each action in its own word.
  assert.deepEqual(problems(() => {}, { before: real() }), []);
  assert.deepEqual(palace.DECISIONS, ACTIONS);
  const mine = ruling(RULE, { action: "close", applies: ["ability/LN-cube-01"] });
  assert.deepEqual(problems((m) => { const a = ability(m, "LN-cube-01"); a.state = "closed"; a.decisionId = RULE; delete a.package; delete a.census; m.decisions[RULE] = mine.x; }, under(mine)), []);
});

// Gap 5: the same job ran twice on one head. The second run printed 1440 only, and 390 was taken from the first.
test("gap 5 · a job that ran again is read from its newest run alone; what it no longer says is missing", async () => {
  const ENTRY = entryOf(written, "test/research-add-receipt-337.browser.mjs · [${name}] a saved finding opens"), { file } = palace.evidenceOf(ENTRY), { cases } = written.proofs[ENTRY], [phone, desktop] = cases, proofs = { [ENTRY]: { cases } };
  const log = (...titles) => [`##[group]Run node --test ${file}`, `node --test ${file}`, "##[endgroup]", ...titles].join("\n"), ok = (title) => `✔ ${title} (12ms)`, bad = (title) => `✖ ${title} (12ms)`;
  const run = (id, jobs, more = {}) => ({ id, name: "Research Sync", path: ".github/workflows/research-sync-gate.yml", head_sha: HEAD, status: "completed", conclusion: "success", jobs: jobs.map((job, i) => ({ id: id * 10 + i, name: "journal-browser", conclusion: "success", run_attempt: 1, ...job })), ...more });
  const orders = (list) => (list.length < 2 ? [list] : list.flatMap((one, i) => orders([...list.slice(0, i), ...list.slice(i + 1)]).map((rest) => [one, ...rest])));
  /** What the ledger says, which must be the same in every order in which GitHub may list the runs and the jobs. */
  const said = async (...list) => {
    const jobs = new Map(list.flatMap((one) => one.jobs.map((job) => [String(job.id), job]))), all = [];
    for (const flip of [false, true]) for (const order of orders(list)) all.push((await ledger.collect({ head: HEAD, proofs, get: (url) => {
      if (url.startsWith("actions/runs?")) return { workflow_runs: order };
      if (url.includes("/jobs?")) { const mine = [...order.find((one) => String(one.id) === /runs\/(\d+)/.exec(url)[1]).jobs]; return { jobs: flip ? mine.reverse() : mine }; }
      return jobs.get(/jobs\/(\d+)/.exec(url)[1]).log; }, now: new Date(0) })).ledger);
    for (const one of all) assert.equal(ledger.writeResults(one), ledger.writeResults(all[0]), "the order of the list decides nothing"); return all[0].titles[ENTRY];
  };
  const why = (titles) => ledger.whyWaits({ head: HEAD, runs: { 1: { jobs: { "journal-browser": "success", other: "success" } }, 2: { jobs: { "journal-browser": "success", other: "success" } } }, titles: { [ENTRY]: titles } }, ENTRY, cases);
  const full = run(1, [{ log: log(ok(phone), ok(desktop)) }]), part = run(2, [{ log: log(ok(desktop)) }]), pass = (id, job = "journal-browser") => ({ state: "pass", run: String(id), job }), missing = { state: "missing" };

  const joined = await said(full, part); assert.deepEqual(joined, { [phone]: missing, [desktop]: pass(2) }); assert.equal(why(joined), `אין לה תוצאה רשומה על הראש הזה ב־״${phone}״`);
  // The same when the newer run says nothing at all, when it was stopped in the middle, and when it is a second attempt of the same run.
  assert.deepEqual(await said(full, run(2, [{ log: log() }])), { [phone]: missing, [desktop]: missing });
  assert.deepEqual(await said(full, run(2, [{ log: log(ok(desktop)), conclusion: "cancelled" }], { conclusion: "cancelled" })), { [phone]: missing, [desktop]: pass(2) });
  assert.deepEqual(await said(run(1, [{ log: log(ok(phone), ok(desktop)) }, { log: log(ok(desktop)), run_attempt: 2 }])), { [phone]: missing, [desktop]: pass(1) });
  // An older run that was started again after a newer one is the newest.
  assert.deepEqual(await said(run(1, [{ log: log(ok(desktop)), run_attempt: 2, started_at: "2026-12-31T09:00:00Z" }]), run(2, [{ log: log(ok(phone), ok(desktop)), started_at: "2026-12-31T08:00:00Z" }])), { [phone]: missing, [desktop]: pass(1) });
  // A failure that a full newer run no longer has is over, and a newer failure stands.
  assert.equal(why(await said(run(1, [{ log: log(bad(phone), ok(desktop)) }]), run(2, [{ log: log(ok(phone), ok(desktop)) }]))), "");
  assert.equal((await said(full, run(2, [{ log: log(bad(phone), ok(desktop)) }])))[phone].state, "fail");
  // Another job, or the same name in another workflow, is another part of the same head: they are still read together.
  const elsewhere = (id, titles, more) => run(id, [{ log: log(...titles), name: "other" }], more);
  assert.deepEqual(await said(run(1, [{ log: log(ok(phone)) }]), elsewhere(2, [ok(desktop)])), { [phone]: pass(1), [desktop]: pass(2, "other") });
  assert.deepEqual(await said(run(1, [{ log: log(ok(phone)) }]), run(2, [{ log: log(ok(desktop)) }], { path: ".github/workflows/another.yml" })), { [phone]: pass(1), [desktop]: pass(2) });
  assert.deepEqual(await said(full, elsewhere(2, [bad(phone)])), { [phone]: { state: "fail", run: "2", job: "other" }, [desktop]: pass(1) });
  // Two jobs of one name in the same attempt are one execution: neither hides a failure of the other.
  for (const [first, second] of [["2026-12-31T08:00:00Z", "2026-12-31T09:00:00Z"], ["2026-12-31T09:00:00Z", "2026-12-31T08:00:00Z"]]) assert.equal((await said(run(1, [{ log: log(bad(phone)), started_at: first }, { log: log(ok(phone), ok(desktop)), started_at: second }])))[phone].state, "fail");
  // A job that was skipped never ran, so it replaces nothing.
  assert.deepEqual(await said(full, run(2, [{ log: "", conclusion: "skipped" }])), { [phone]: pass(1), [desktop]: pass(1) });
});

test("a case that ran and is not in the register is written into the ledger, so that collecting again does not hide it", async () => {
  const OPEN = entryOf(written, "test/post-open-scroll-337.browser.mjs"), { file, title } = palace.evidenceOf(OPEN), [phone, desktop] = written.proofs[OPEN].cases, narrow = { [OPEN]: { cases: [desktop] } };
  const collected = async (text) => (await ledger.collect({ head: HEAD, proofs: narrow, get: (url) => (url.startsWith("actions/runs?") ? { workflow_runs: [{ id: 1, path: ".github/workflows/perf-drift-2029.yml", head_sha: HEAD, status: "completed", conclusion: "failure" }] } : url.includes("/jobs?") ? { jobs: [{ id: 1, name: "one", conclusion: "failure" }] } : text) })).ledger;
  // From the reporter of the test itself, and from the line of the weekly run.
  const said = [], log = console.log; console.log = (line) => said.push(line); let judged;
  try { judged = runs.fileJudge(new Map([[file, [{ entry: OPEN, title, cases: [desktop], needed: true }]]]), {}); judged(file, `not ok 1 - ${phone}\nok 2 - ${desktop}\n1..2\n`, 1); } finally { console.log = log; }
  for (const text of [[`##[group]Run node --test ${file}`, `node --test ${file}`, "##[endgroup]", `✖ ${phone} (12ms)`, `✔ ${desktop} (12ms)`], ["##[group]Run node test/helpers/browserRuns337.mjs", "node test/helpers/browserRuns337.mjs", "##[endgroup]", ...said]]) {
    const one = await collected(text.join("\n")); assert.deepEqual(one.titles[OPEN], { [desktop]: { state: "pass", run: "1", job: "one" }, [phone]: { state: "fail", run: "1", job: "one" } });
    assert.equal(ledger.whyWaits(one, OPEN, [desktop]), `נכשלה ב־״${phone}״ (ריצה 1)`);
  }
});

test("the ledger reads the words of a reporter, and only under the command that starts the file", () => {
  const T = "test/a.test.mjs", W = "test/w.browser.mjs", P = "scripts/test-p.mjs", S = "tests/s.spec.cjs", G = ".github/workflows/gate.yml", files = { [T]: 'import test from "node:test"; test("one", f); test("two", f);', [W]: 'import test from "node:test"; test(`at ${w}px`, f);', [P]: "console.log()", [S]: 'require("@playwright/test")' };
  const proofs = Object.fromEntries([[`${T} · one`], [`${W} · at \${w}px`, ["390", "1440"]], [`${P} · route check: PASS`], [`${S} · opens`], [`${G} · inside`]].map(([entry, cases]) => [entry, cases ? { cases } : {}]));
  const log = (...steps) => steps.flatMap(([run, ...out]) => [`##[group]Run ${run}`, run, "env:", "  CI: true", "##[endgroup]", ...out]).map((line) => `2026-12-30T10:00:00.1234567Z ${line}`).join("\n");
  const job = (...steps) => JSON.parse(JSON.stringify(ledger.readJob(ledger.stepsOf(log(...steps), { "check:p": `node ${P}` }), proofs, { read: (file) => files[file] ?? null, flow: "gate.yml" })));
  const state = (entry, ...steps) => job(...steps)[entry]?.[""];
  // The two reporters of node, colours and all.
  assert.equal(state(`${T} · one`, [`node --test ${T}`, "\u001b[32m✔ one \u001b[90m(1.5ms)\u001b[39m\u001b[39m"]), "pass");
  assert.equal(state(`${T} · one`, [`node --test ${T}`, "✖ one (1.5ms)", "✔ one (2ms)"]), "fail");
  assert.equal(state(`${T} · one`, [`node --test ${T}`, "﹣ one (0.1ms) # SKIP"]), "skip");
  assert.equal(state(`${T} · one`, [`node --test --test-reporter=tap ${T}`, "# Subtest: one", "ok 1 - one", "1..1"]), "pass");
  assert.equal(state(`${T} · one`, [`node --test ${T}`, "▶ one", "  ﹣ inner (0.1ms) # SKIP", "✔ one (1ms)"]), "skip", "a parent whose tests all skipped");
  // A printed copy is not a result: another command, a comment, or the title without the words of a reporter.
  assert.equal(state(`${T} · one`, ["echo done", "✔ one (1.5ms)", "ok 1 - one"]), undefined);
  assert.equal(state(`${T} · one`, [`# node --test ${T}`, "✔ one (1.5ms)"]), undefined);
  assert.equal(state(`${T} · one`, [`node --test ${T}`, "one", "a line that says one passed"]), "missing");
  assert.equal(state(`${T} · one`, ["cat report.txt", `${runs.EVIDENCE_LINE}${JSON.stringify({ entry: `${T} · one`, case: "", state: "passed" })}`]), undefined);
  // Every case is looked for by its own title.
  assert.deepEqual(job([`node --test ${W}`, "✔ at 1440px (9ms)"])[`${W} · at \${w}px`], { 390: "missing", 1440: "pass" });
  // A plain script by its own line, also when a package script starts it.
  assert.equal(state(`${P} · route check: PASS`, ["npm run check:p", "route check: PASS (12 addresses)"]), "pass");
  assert.equal(state(`${P} · route check: PASS`, [`node ${P}`, "route check"]), "missing");
  // The two runs print one line for each case; of a file that failed, also its own output.
  const RUNNER = "node test/helpers/browserRuns337.mjs", said = (state_, value) => `${runs.EVIDENCE_LINE}${JSON.stringify({ entry: `${W} · at \${w}px`, case: value, state: state_ })}`;
  assert.deepEqual(job([RUNNER, said("passed", "390"), said("failed", "1440")])[`${W} · at \${w}px`], { 390: "pass", 1440: "fail" });
  assert.deepEqual(job([RUNNER, `===== ${W}: 1 failed`, "not ok 1 - at 390px", "ok 2 - at 1440px"])[`${W} · at \${w}px`], { 390: "fail", 1440: "pass" });
  // Playwright's line reporter names a test when it starts; it counts only when the whole run ended without a skip or a failure.
  const start = "[1/2] [phone] › tests/s.spec.cjs:9:1 › opens", play = (...end) => state(`${S} · opens`, [`npx playwright test ${S} --reporter=line`, "Running 2 tests using 1 worker", start, "[2/2] [phone] › tests/s.spec.cjs:20:1 › closes", ...end]);
  assert.equal(play("  2 passed (3s)"), "pass"); assert.equal(play("  1 skipped", "  1 passed (3s)"), "missing"); assert.equal(play("  1 failed", "    [phone] › tests/s.spec.cjs:9:1 › opens ────", "  1 passed (3s)"), "fail");
});

test("a ledger holds one head: runs of another head are left out, a later run replaces an earlier one, and a failure elsewhere outweighs a pass", async () => {
  const T = "test/matrix-evidence-337.test.mjs · the real matrix has no problem, with its own ledger, with a base and without one", title = palace.evidenceOf(T).title, proofs = { [T]: {} };
  const line = (mark) => `##[group]Run node --test ${palace.evidenceOf(T).file}\n##[endgroup]\n${mark} ${title} (1ms)`;
  const made = (id, flow, more = {}) => ({ id, name: flow, path: `.github/workflows/${flow}`, head_sha: HEAD, status: "completed", conclusion: "success", ...more });
  const read_ = async (list, logs) => (await ledger.collect({ head: HEAD, proofs, get: (url) => (url.startsWith("actions/runs?") ? { workflow_runs: list } : url.includes("/jobs?") ? { jobs: [{ id: Number(/runs\/(\d+)/.exec(url)[1]), name: "one", conclusion: "success" }] } : line(logs[/jobs\/(\d+)/.exec(url)[1]])) })).ledger;
  assert.deepEqual((await read_([made(1, "a.yml")], { 1: "✔" })).titles, { [T]: { "": { state: "pass", run: "1", job: "one" } } });
  assert.deepEqual((await read_([made(1, "a.yml", { head_sha: "f".repeat(40) })], { 1: "✔" })).titles, { [T]: { "": { state: "missing" } } });
  assert.deepEqual((await read_([made(2, "a.yml"), made(1, "a.yml")], { 1: "✖", 2: "✔" })).titles[T][""], { state: "pass", run: "2", job: "one" });
  const both = await read_([made(1, "a.yml"), made(2, "b.yml")], { 1: "✖", 2: "✔" }); assert.equal(both.titles[T][""].state, "fail"); assert.deepEqual(Object.keys(both.runs), ["1"]); assert.equal(both.head, HEAD);
  // What is written is read back as it was.
  assert.deepEqual(JSON.parse(ledger.writeResults(both)), both); assert.equal(ledger.writeMatrix(JSON.parse(read(palace.MATRIX_FILE))), read(palace.MATRIX_FILE));
});

test("a ledger speaks of the tree it was measured on: anything else that changed makes it old, and that is said and not failed", () => {
  const at = fs.mkdtempSync(path.join(os.tmpdir(), "matrix-age-")), git = (...args) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.invalid", "-c", "core.hooksPath=/dev/null", ...args], { cwd: at, encoding: "utf8" }).trim();
  const put = (file, text) => { fs.mkdirSync(path.dirname(path.join(at, file)), { recursive: true }); fs.writeFileSync(path.join(at, file), text); }, commit = () => { git("add", "-A"); git("commit", "-q", "-m", "x"); return git("rev-parse", "HEAD"); };
  try {
    git("init", "-q"); const m = { proofs: { "test/a.test.mjs · one": {} } }; put("test/a.test.mjs", "1"); put("src/b.js", "1"); const head = commit(), age = () => palace.matrixAge({ head }, m, at);
    assert.deepEqual(age(), { changed: [], tests: [] });
    for (const file of [ledger.RESULTS_FILE, palace.MATRIX_FILE, palace.MATRIX_DOC, palace.PLAN_FILE]) put(file, "x"); commit(); assert.deepEqual(age(), { changed: [], tests: [] }, "the commit of the measurement itself");
    put("src/b.js", "2"); put("test/a.test.mjs", "2"); assert.deepEqual(age(), { changed: ["src/b.js", "test/a.test.mjs"], tests: ["test/a.test.mjs"] });
    assert.equal(palace.matrixAge({ head: HEAD }, m, at), null, "a head that is not here");
  } finally { fs.rmSync(at, { recursive: true, force: true }); }
  const page = (age) => palace.renderMatrix(real(), PASSED, age), old = page({ changed: ["a", "test/b"], tests: ["test/b"] });
  assert.match(old.split("\n").slice(0, 6).join("\n"), new RegExp(`המדידה ישנה.*${HEAD}`)); assert.match(page({ changed: [], tests: [] }).split("\n").slice(0, 6).join("\n"), /המדידה עדכנית/);
  // For an acceptance the measurement is current, and there is something to compare with: a copy without a base cannot say what was given up.
  const now = { changed: [], tests: [] }, m = real(); assert.equal(palace.readyToAccept([], now, { before: m }), true); assert.equal(palace.readyToAccept([], now, { measured: m }), true);
  for (const [found, age, base] of [[[], now, {}], [["a problem"], now, { before: m }], [[], { changed: ["a"], tests: [] }, { before: m }], [[], null, { before: m }]]) assert.equal(palace.readyToAccept(found, age, base), false);
  assert.equal(palace.withoutAge(old), palace.withoutAge(page(null))); assert.notEqual(old, page(null));
  // A stale ledger is not a problem of the guard.
  assert.deepEqual(problems(() => {}, { results: { ...PASSED, head: "f".repeat(40) } }), []);
});
