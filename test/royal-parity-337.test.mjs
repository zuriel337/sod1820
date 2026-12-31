// Capability guard (ZURIEL 337, package 3): a design approval is not an approval to give up something a visitor could do.
// The census (scripts/royal-parity-census-2029.mjs) compares this tree with the base of the change. SEO, budgets, engines and the frame's
// action identities already have their own gates; this one answers only "what can no longer be done, and from which address".
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import * as guard from "../scripts/royal-parity-census-2029.mjs";

const git = (...args) => execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
const has = (ref) => { try { git("rev-parse", "--verify", "-q", `${ref}^{commit}`); return true; } catch { return false; } };
// In a pull request the checkout is the merge of the change into main, so its first parent is exactly the main it will land on.
const BASE = process.env.CAPABILITY_BASE || (process.env.CI ? "HEAD^1" : "origin/main");

const fixture = (edit = {}) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "capability-fixture-"));
  const files = {
    "package.json": '{"type":"module"}',
    "src/main2029.jsx": 'import "./App2029.jsx";',
    "src/lib/publicReadingRelease2029.js": "export const NONE = [];",
    "src/App2029.jsx": 'import { NONE } from "./lib/publicReadingRelease2029.js"; import Number from "./Number.jsx"; const Post = lazy(() => import("./Post.jsx"));\nexport default () => <Routes><Route path="/number/:value" element={<Number/>}/><Route path="/post/:slug" element={<Post/>}/></Routes>;',
    "src/Number.jsx": 'import Save from "./Save.jsx"; export default () => <main><Save/><button onClick={() => navigate("/heichal")}>להיכל</button></main>;',
    "src/Post.jsx": 'import Save from "./Save.jsx"; export default () => <main><Save/><a href="/community">קהילה</a></main>;',
    "src/Save.jsx": 'export default () => <button aria-label={busy ? "שומר" : "שמירה לאזור האישי"} onClick={() => db.rpc("save_item")}>שמירה</button>;',
    ...edit,
  };
  for (const [f, text] of Object.entries(files)) if (text !== null) { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), text); }
  return dir;
};
const compare = async (edit) => {
  const dirs = [fixture(), fixture(edit)];
  try { const [a, b] = [await guard.readTree(dirs[0]), await guard.readTree(dirs[1])]; return { ...guard.compareTrees(a, b), headTokens: new Set([...b.tokens.values()].flatMap((s) => [...s])) }; }
  finally { for (const d of dirs) fs.rmSync(d, { recursive: true, force: true }); }
};
const OWNER = { decisionId: "7ab12cd3", approvedBy: "ZURIEL" };

test("removing one action from one address is found, even when another address still has it", async () => {
  const r = await compare({ "src/Number.jsx": 'export default () => <main><button onClick={() => navigate("/heichal")}>להיכל</button></main>;' });
  assert.deepEqual(r.lost.map((l) => l.token).sort(), ["button:שמירה", "name:שומר", "name:שמירה לאזור האישי", "server:rpc save_item"]);
  assert.ok(r.lost.every((l) => !l.gone && l.where.join() === "/number/:value"));
  assert.equal(guard.unapproved(r).lost.length, 4);
});

test("moving a control to another file, or loading it on demand, is not a loss", async () => {
  const r = await compare({ "src/Number.jsx": 'const Row = lazy(() => import("./Row.jsx")); export default () => <main><Row/></main>;',
    "src/Row.jsx": 'import Save from "./Save.jsx"; export default () => <div><Save/><button onClick={() => navigate("/heichal")}>להיכל</button></div>;' });
  assert.deepEqual(r.lost, []); assert.deepEqual(r.newlyUnreached, []);
});

test("an approved removal passes only with an exact owner entry, and only in the change that adds it", async () => {
  const r = await compare({ "src/Number.jsx": 'import Save from "./Save.jsx"; export default () => <main><Save/></main>;' });
  assert.deepEqual(r.lost.map((l) => l.token), ["button:להיכל", "nav:/heichal"]);
  const entry = (token, more = {}) => ({ kind: "removed", token, where: ["/number/:value"], ...OWNER, ...more });
  const both = [entry("button:להיכל"), entry("nav:/heichal")];
  assert.equal(guard.unapproved(r, both).lost.length, 0);
  assert.equal(guard.unapproved(r, both, both).lost.length, 2, "an entry already on the base was used");
  assert.equal(guard.unapproved(r, both.map((e) => ({ ...e, approvedBy: "CLAUDE" }))).lost.length, 2);
  assert.equal(guard.unapproved(r, both.map((e) => ({ ...e, decisionId: "" }))).lost.length, 2);
  assert.equal(guard.unapproved(r, both.map((e) => ({ ...e, where: ["/post/:slug"] }))).lost.length, 2, "another address is another decision");
});

test("other words for the same button need the new words to be there, and cannot cover a server call or a link", async () => {
  const r = await compare({ "src/Number.jsx": 'import Save from "./Save.jsx"; export default () => <main><Save/><button onClick={() => navigate("/heichal")}>כניסה להיכל</button></main>;' });
  assert.deepEqual(r.lost.map((l) => l.token), ["button:להיכל"]);
  const renamed = { kind: "renamed", token: "button:להיכל", to: "button:כניסה להיכל", where: ["/number/:value"] };
  assert.equal(guard.unapproved(r, [renamed]).lost.length, 0);
  assert.equal(guard.unapproved(r, [{ ...renamed, to: "button:לא קיים" }]).lost.length, 1);
  const gone = await compare({ "src/Number.jsx": 'import Save from "./Save.jsx"; export default () => <main><Save/><button>להיכל</button></main>;' });
  assert.equal(guard.unapproved(gone, [{ kind: "renamed", token: "nav:/heichal", to: "nav:/community", where: "everywhere" }]).lost.length, 1);
});

test("a removed address, and a file that no address loads any more, are found", async () => {
  const r = await compare({ "src/App2029.jsx": 'import { NONE } from "./lib/publicReadingRelease2029.js"; import Number from "./Number.jsx";\nexport default () => <Routes><Route path="/number/:value" element={<Number/>}/></Routes>;' });
  assert.deepEqual(r.removedRoutes, ["/post/:slug"]); assert.deepEqual(r.newlyUnreached, ["src/Post.jsx"]);
  assert.deepEqual(guard.unapproved(r).routes, ["/post/:slug"]);
  assert.deepEqual(guard.undecided(r, { files: {} }).files, ["src/Post.jsx"]);
});

test("the entries are exact: a known kind, one token or address, no pattern", () => {
  for (const e of guard.readJson(guard.APPROVALS_FILE).approvals) {
    assert.ok(["removed", "renamed", "control"].includes(e.kind)); const key = e.token || e.route || e.control; assert.ok(key && !key.includes("*"));
    if (e.token) assert.ok(e.where === "everywhere" || (Array.isArray(e.where) && e.where.length));
    if (e.kind !== "renamed") { assert.equal(e.approvedBy, "ZURIEL"); assert.match(String(e.decisionId), /^[0-9a-f]{8}/i); }
  }
});

test("this change keeps every address and every action, and all unused code has a recorded decision", async (t) => {
  if (!has(BASE)) { if (process.env.CI) assert.fail(`the base ${BASE} is missing: the guard cannot answer`); t.skip(`${BASE} is not here`); return; }
  const r = await guard.census({ base: BASE, head: "HEAD" });
  const open = guard.unapproved(r, guard.readJson(guard.APPROVALS_FILE)?.approvals, guard.readJsonAt(BASE, guard.APPROVALS_FILE)?.approvals);
  assert.deepEqual(open.routes, [], "an address was removed");
  assert.deepEqual(open.lost.map((l) => `${l.token} | ${l.where.length > 4 ? "everywhere" : l.where.join(" ")}`), [], `bring it back, or add an exact entry to ${guard.APPROVALS_FILE}`);
  const decisions = guard.readJson(guard.UNREACHED_FILE);
  assert.deepEqual(guard.undecided(r, decisions), { files: [], functions: [] }, `connect it, or record what it is in ${guard.UNREACHED_FILE}`);
});

test("every address of the router belongs to a page family with a probe", () => {
  const map = JSON.parse(fs.readFileSync("docs/site-action-map-2029.json", "utf8")); const { families } = guard.loadFamilies();
  const mapped = new Set(families.flatMap((f) => f.routes));
  assert.deepEqual(map.routes.map((r) => r.path).filter((p) => !mapped.has(p)), []);
  for (const f of families) assert.ok(f.probes?.length || f.expect, f.id);
});

// The acceptance matrix of the whole palace (ZURIEL 337, 30.12.2026): rooms x domains, every ability, and the tests that prove them.
const palace = await import("../scripts/lib/palaceMatrix2029.mjs");
const matrixNow = () => JSON.parse(fs.readFileSync(palace.MATRIX_FILE, "utf8"));
// Until main holds a matrix, what may not be given up is read from the matrix that was measured. A shallow copy, as in CI, does not have that commit,
// so it is brought here; with neither of the two the comparison would pass on nothing, and that is a failure in CI.
const measuredOn = JSON.parse(fs.readFileSync((await import("../scripts/lib/matrixResults2029.mjs")).RESULTS_FILE, "utf8")).head;
if (!has(measuredOn)) try { git("fetch", "--no-tags", "--depth=1", "origin", measuredOn); } catch { /* said below */ }
const compared = async () => { const sources = await palace.matrixSources({ base: BASE }); if (process.env.CI) assert.ok(sources.before || sources.measured, `neither ${BASE} nor ${measuredOn} holds a matrix: nothing to compare with`); return sources; };

test("the matrix is whole: every address has a room, every cell is proven by a test that runs or has a package, no ability is lost", async () => {
  const sources = await compared(), page = fs.readFileSync(palace.MATRIX_DOC, "utf8"); assert.deepEqual(palace.matrixProblems(matrixNow(), sources), []);
  assert.equal(palace.withoutAge(page), palace.withoutAge(palace.renderMatrix(matrixNow(), sources.results)), "node scripts/royal-parity-2029.mjs matrix --render");
  // On which head it was measured, and whether that was current when the page was written, stands on top; it is said and not compared.
  assert.ok(page.split("\n").slice(0, 6).some((line) => line.startsWith("**המדידה") && line.includes(sources.results.head)));
});

test("the matrix refuses what would let something be forgotten", async () => {
  const sources = await compared(); const clone = () => structuredClone(matrixNow());
  const says = (change, words, more = {}) => { const m = clone(); change(m); const found = palace.matrixProblems(m, { ...sources, ...more }); assert.ok(found.some((l) => l.includes(words)), `${words}: ${found.slice(0, 3)}`); };
  const room = (m, id) => m.rooms.find((r) => r.id === id); const [proven] = Object.entries(room(matrixNow(), "post").cells).find(([, c]) => c.state === "proven");
  says((m) => { delete room(m, "post").cells.save; }, "post / save: empty cell");
  says((m) => { room(m, "post").routes = []; }, "/post/:slug: an address without a room");
  says((m) => { room(m, "post").cells[proven].evidence = ["test/nothing-runs-this.test.mjs"]; }, "does not exist or does not run");
  says((m) => { room(m, "post").cells[proven] = { state: "gap", note: "x" }; }, "was proven and no longer is", { before: matrixNow() });
  says((m) => { m.abilities.shift(); }, "the ability was dropped from the list", { before: matrixNow() });
  says((m) => { m.abilities.find((a) => a.state === "live" && a.keep).keep = ["src/gone.jsx"]; }, "is gone, and the ability with it");
  says((m) => { const a = m.abilities.find((x) => x.state === "gone"); delete a.accept; delete a.plan; }, "nothing says what closes it");
  says((m) => { m.abilities.find((a) => a.state === "closed").decisionId = ""; }, "closed without a decision");
});

test("every node test and check runs, or has its reason, and the waiting lists only shrink", async () => {
  const { nodeRuns, waiting, placeProblems } = await import("./helpers/nodeRuns337.mjs"); const groups = Object.values(waiting()), files = groups.flatMap((g) => g.files);
  // By name: each waiting file exists, no workflow starts it, and it is listed once (test/matrix-evidence-337.test.mjs holds the cases).
  assert.deepEqual(placeProblems(), []);
  assert.equal(new Set(files).size, files.length); assert.deepEqual(files.filter((f) => !fs.existsSync(f)), []);
  assert.ok(files.length <= 47, `${files.length} are waiting; there were 47`); assert.ok(groups.every((g) => g.why.length > 20));
  assert.ok(nodeRuns().length > 500);
  assert.match(fs.readFileSync(".github/workflows/live-contracts-2029.yml", "utf8"), /node test\/helpers\/nodeRuns337\.mjs/);
});
