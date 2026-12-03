// Acceptance of the overlap policy (337, 3.12.2026): scripts/lib/overlapProof2029.mjs and its wiring into scopeGate / afterGate.
// ZURIEL's rule: parallel work is allowed when the overlap is an import dependency ONLY and it is PROVEN that there is no write collision and no material change to a shared contract;
// a real dependency needs a compatibility re-check before release; where information is missing the gate keeps blocking. All of it only with the lease policy on (default off).
import test from "node:test";
import assert from "node:assert/strict";
import { afterGate, overlaps, scopeGate } from "../scripts/closure-gate-2029.mjs";
import { compatGate, contractDelta, exportSurface, importedNames, isBreaking, proveImportOnly, weakOverlapDecision } from "../scripts/lib/overlapProof2029.mjs";
import { leasePolicy } from "../scripts/lib/ownershipLease2029.mjs";

const resolve = (from, spec) => spec.replace(/^\.\//, from.replace(/[^/]*$/, "")).replace(/^\.\.\//, "");   // flat fixtures: './b.mjs' from 'lib/a.mjs' -> 'lib/b.mjs'
const BASE = "export function load(id, opts){}\nexport const LIMIT = 5\nexport const fmt = (x) => x\n";
const mk = (over = {}) => ({
  scope: ["lib/a.mjs"], files: ["lib/b.mjs"], overlaps, resolve,
  imports: new Map([["lib/a.mjs", new Set(["lib/b.mjs"])]]),
  readBase: f => ({ "lib/b.mjs": BASE })[f] ?? null,
  readRival: f => ({ "lib/b.mjs": BASE })[f] ?? null,
  readMine: f => ({ "lib/a.mjs": 'import { load, fmt } from "./b.mjs"\n' })[f] ?? null, ...over });
const prove = over => proveImportOnly(mk(over));

test("1 PROVEN: the other work touches a file I import without changing the names I use", () => {
  const p = prove();
  assert.equal(p.state, "PROVEN"); assert.deepEqual(p.reasons, []);
  assert.equal(weakOverlapDecision(p).open, true);
});

test("2 an export I do NOT import may change freely; an additive export is not a break", () => {
  assert.equal(prove({ readRival: () => BASE.replace("export const LIMIT = 5\n", "") }).state, "PROVEN", "LIMIT removed, but a.mjs imports only load and fmt");
  const add = prove({ readRival: () => BASE + "export function extra(){}\n" });
  assert.equal(add.state, "PROVEN_WITH_OBLIGATIONS"); assert.match(add.obligations.join(" "), /extra/);
  assert.equal(weakOverlapDecision(add).open, true);
});

test("3 NEGATIVE: the other work removes or re-shapes an export I import = CONTRACT_CHANGED, blocks", () => {
  for (const [why, after] of [["removed", BASE.replace("export const fmt = (x) => x\n", "")], ["signature", BASE.replace("load(id, opts)", "load(id)")], ["arrow signature", BASE.replace("(x) => x", "(x, y) => x")]]) {
    const p = prove({ readRival: () => after });
    assert.equal(p.state, "CONTRACT_CHANGED", why); assert.equal(weakOverlapDecision(p).open, false, why); assert.match(weakOverlapDecision(p).why, /חוזה משותף/);
  }
  assert.equal(prove({ readRival: () => null }).state, "CONTRACT_CHANGED", "the other work deletes the file I import");
});

test("4 NEGATIVE: information missing keeps the gate blocking — unreadable base, head or file, no edge found, no proof at all", () => {
  for (const over of [{ readBase: () => undefined }, { readRival: () => undefined }, { readMine: () => undefined }]) {
    const p = prove(over); assert.equal(p.state, "UNKNOWN"); assert.equal(weakOverlapDecision(p).open, false); assert.match(weakOverlapDecision(p).why, /מידע חסר/);
  }
  assert.equal(prove({ imports: new Map() }).state, "UNKNOWN", "no import edge found between the two: cannot prove");
  assert.equal(prove({ readMine: () => "const x = 1\n" }).state, "UNKNOWN", "cannot tell what I import from that file");
  assert.equal(weakOverlapDecision(undefined).open, false);
  assert.equal(prove({ readBase: () => null, readRival: () => null }).state, "UNKNOWN", "the file exists on neither side");
});

test("5 '*' is conservative: a namespace or dynamic import, or an edge that exists only as text, counts every export as used", () => {
  assert.deepEqual([...importedNames('import * as N from "./b.mjs"', "lib/b.mjs", s => s === "./b.mjs" ? "lib/b.mjs" : null)], ["*"]);
  assert.deepEqual([...importedNames('const m = await import("./b.mjs")', "lib/b.mjs", s => s === "./b.mjs" ? "lib/b.mjs" : null)], ["*"]);
  const star = prove({ readMine: () => 'import * as B from "./b.mjs"\n', readRival: () => BASE.replace("export const LIMIT = 5\n", "") });
  assert.equal(star.state, "CONTRACT_CHANGED", "with a namespace import the removed LIMIT may be used");
  const text = prove({ textImports: new Map([["lib/a.mjs", new Set(["lib/b.mjs"])]]), readRival: () => BASE.replace("export const LIMIT = 5\n", "") });
  assert.equal(text.state, "CONTRACT_CHANGED", "a text-only edge may be a generated-code dependency: not dropped");
});

test("6 THE OTHER DIRECTION: they import a file of mine — nothing to prove about their side, a duty on mine (checked at closing)", () => {
  const p = prove({ scope: ["lib/b.mjs"], files: ["lib/a.mjs"], imports: new Map([["lib/a.mjs", new Set(["lib/b.mjs"])], ["lib/b.mjs", new Set()]]) });
  assert.equal(p.state, "PROVEN_WITH_OBLIGATIONS"); assert.match(p.obligations.join(" "), /אסור לשנות את משטח הייצוא/);
});

test("7 the export surface understands what it claims and says so: names and function parameters, not behaviour", () => {
  const s = exportSurface('export async function a(x, y = 1){}\nexport class K {}\nexport let v = 1\nexport { p, q as r }\n// export function hidden(){}\n/* export const gone = 1 */');
  assert.deepEqual([...s.keys()].sort(), ["K", "a", "p", "r", "v"]);
  const d = contractDelta("export const v = 1", "export const v = 2");
  assert.equal(isBreaking(d), false, "a changed VALUE is invisible here (documented floor): the closing re-check and the tests are what see behaviour");
  assert.equal(contractDelta(null, "x").unknown, true);
});

// ---- the gate ---------------------------------------------------------------------------------------------------------------------------------------------------------------
const NOW = Date.parse("2026-12-04T12:00:00Z");
const other = { label: "codex/other", cls: "AWAITING_DECISION", branch: "codex/other", files: ["lib/b.mjs"], kind: "branch" };
const imports = new Map([["lib/a.mjs", new Set(["lib/b.mjs"])]]);
const gate = (over = {}) => scopeGate({ scope: ["lib/a.mjs"], taskKey: "NEW", actor: "CLAUDE", session: "S", items: [other], claims: [], worklogOk: true, now: NOW, imports, lease: { activity: { branches: {}, verified: "*" }, policy: leasePolicy() }, ...over });

test("8 GATE: opens only with a PROVEN proof; every other state, or none, keeps DECIDE_OR_FINISH_FIRST and says why", () => {
  assert.equal(gate({ proofs: new Map([[other.label, prove()]]) }).verdict, "OPEN");
  const withObl = gate({ proofs: new Map([[other.label, prove({ readRival: () => BASE + "export function extra(){}\n" })]]) });
  assert.equal(withObl.verdict, "OPEN"); assert.match(withObl.notes.join(" "), /extra/);
  for (const proofs of [undefined, new Map(), new Map([[other.label, prove({ readRival: () => null })]]), new Map([[other.label, prove({ readBase: () => undefined })]])]) {
    const v = gate({ proofs }); assert.equal(v.verdict, "DECIDE_OR_FINISH_FIRST"); assert.equal(v.exit, 3);
    assert.match(v.notes.join(" "), /חפיפת ייבוא בלבד, אך/);
  }
});

test("9 GATE: a proof never opens a real collision — common file, same surface, or another holder's claim on the scope", () => {
  const proofs = new Map([[other.label, prove()]]);
  assert.equal(gate({ proofs, items: [{ ...other, files: ["lib/a.mjs"] }] }).verdict, "DECIDE_OR_FINISH_FIRST", "common file");
  assert.equal(gate({ proofs, surfaces: new Map([["lib/a.mjs", new Set(["/x"])], ["lib/b.mjs", new Set(["/x"])]]) }).verdict, "DECIDE_OR_FINISH_FIRST", "same action-map surface");
  const rival = { id: "r1", ids: ["r1"], taskKey: "OTHER", actor: "GPT", session: null, at: new Date(NOW - 60000).toISOString(), firstAt: new Date(NOW - 3600000).toISOString(), paths: ["lib/a.mjs"], branches: [], expired: false };
  assert.equal(gate({ proofs, claims: [rival] }).verdict, "DECIDE_OR_FINISH_FIRST", "a live claim on my own scope");
});

test("10 GATE: with the policy off, or the lease off, nothing changes — the proof is not even consulted", () => {
  const proofs = new Map([[other.label, prove()]]);
  assert.equal(gate({ proofs, lease: { activity: { branches: {}, verified: "*" }, policy: leasePolicy({ weakOverlapOpens: false }) } }).verdict, "DECIDE_OR_FINISH_FIRST");
  assert.equal(gate({ proofs, lease: null }).verdict, "DECIDE_OR_FINISH_FIRST");
});

// ---- the closing block --------------------------------------------------------------------------------------------------------------------------------------------------
const NEW_SRC = "export function load(id){}\nexport const fmt = (x) => x\n";
const comp = (text, over = {}) => compatGate(text, { touchedFiles: ["lib/b.mjs"], readBase: () => BASE, readNow: () => NEW_SRC, dependents: () => [{ file: "lib/a.mjs", via: ["lib/b.mjs"], textOnly: false }], fileExists: f => f === "test/b.test.mjs", ...over });

test("11 CLOSING: a changed export contract with importers nobody touched needs 'תאימות: <file> · RECHECKED(<test>)' naming a real test", () => {
  const none = comp("הסגירה"); assert.equal(none.problems.length, 1); assert.match(none.problems[0], /תאימות: lib\/b\.mjs · RECHECKED/);
  assert.deepEqual(none.need[0].dependents, ["lib/a.mjs"]);
  assert.equal(comp("תאימות: lib/b.mjs · RECHECKED(test/b.test.mjs)").problems.length, 0);
  assert.match(comp("תאימות: lib/b.mjs · RECHECKED(test/ghost.test.mjs)").problems[0], /אינה במאגר/, "a test that does not exist is not a re-check");
  assert.equal(comp("תאימות: lib/other.mjs · RECHECKED(test/b.test.mjs)").problems.length, 1, "the line must name the changed file");
});

test("12 CLOSING: no problem when the contract is unchanged, only grew, the file is new, or the importers were updated in the same work", () => {
  assert.equal(comp("x", { readNow: () => BASE }).problems.length, 0, "unchanged");
  assert.equal(comp("x", { readNow: () => BASE + "export const more = 1\n" }).problems.length, 0, "additive");
  assert.equal(comp("x", { readBase: () => null }).problems.length, 0, "new file");
  assert.equal(comp("x", { touchedFiles: ["lib/b.mjs", "lib/a.mjs"] }).problems.length, 0, "the importer is part of the same change");
  assert.equal(comp("x", { dependents: () => [] }).problems.length, 0, "nobody imports it");
  const text = comp("x", { dependents: () => [{ file: "scripts/gen.mjs", via: ["lib/b.mjs"], textOnly: true }] });
  assert.equal(text.problems.length, 0); assert.match(text.notes.join(" "), /בטקסט בלבד/, "a text-only mention is reported, not required");
});

test("13 CLOSING NEGATIVE: a deleted file removes every export; unreadable sources are reported, never silently passed", () => {
  assert.equal(comp("x", { readNow: () => null }).problems.length, 1, "deleted file with a live importer");
  const unknown = comp("x", { readNow: () => undefined }); assert.equal(unknown.problems.length, 0); assert.match(unknown.notes.join(" "), /לא נבדקה תאימות/);
});

test("14 afterGate: the compatibility check is wired only when the policy supplies it (default: absent, same verdict as before)", () => {
  const block = "ענף: x\nהסגירה";
  const off = afterGate(block, null, { touchedFiles: ["lib/b.mjs"] });
  assert.equal(off.compat, null);
  const on = afterGate(block, null, { touchedFiles: ["lib/b.mjs"], overlapPolicy: { readBase: () => BASE, readNow: () => NEW_SRC, dependents: () => [{ file: "lib/a.mjs", textOnly: false }], fileExists: () => true } });
  assert.ok(on.problems.some(p => /תאימות: lib\/b\.mjs/.test(p)));
  assert.equal(off.problems.some(p => /תאימות: lib\/b\.mjs/.test(p)), false);
});

test("15 REAL GIT: overlapProofs reads the merge base and the other work's head; a head that cannot be read is UNKNOWN, not PROVEN", async () => {
  const { mkdtempSync, mkdirSync, writeFileSync } = await import("node:fs"), { tmpdir } = await import("node:os"), { join } = await import("node:path"), { execFileSync } = await import("node:child_process");
  const { overlapProofs, importsOf, importsTextOnlyOf } = await import("../scripts/closure-gate-2029.mjs");
  const d = mkdtempSync(join(tmpdir(), "ovp-")), g = (...a) => execFileSync("git", a, { cwd: d, encoding: "utf8", env: { ...process.env, GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@t", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@t" } }).trim();
  mkdirSync(join(d, "lib")); writeFileSync(join(d, "lib/b.mjs"), BASE); writeFileSync(join(d, "lib/a.mjs"), 'import { load, fmt } from "./b.mjs"\n');
  g("init", "-q", "-b", "main"); g("add", "."); g("commit", "-q", "-m", "base"); g("update-ref", "refs/remotes/origin/main", "HEAD");
  g("checkout", "-q", "-b", "other"); writeFileSync(join(d, "lib/b.mjs"), BASE + "export function extra(){}\n"); g("commit", "-qam", "additive"); const good = g("rev-parse", "HEAD");
  writeFileSync(join(d, "lib/b.mjs"), BASE.replace("load(id, opts)", "load(id)")); g("commit", "-qam", "breaking"); const bad = g("rev-parse", "HEAD");
  g("checkout", "-q", "main");
  const files = ["lib/a.mjs", "lib/b.mjs"], imports = importsOf(d, files), textImports = importsTextOnlyOf(d, files), lease = { activity: { branches: {}, verified: "*" }, policy: leasePolicy() };
  const item = (label, headFull) => ({ label, cls: "AWAITING_DECISION", kind: "branch", branch: label, files: ["lib/b.mjs"], headFull });
  const items = [item("good", good), item("bad", bad), item("ghost", "0123456789abcdef0123456789abcdef01234567"), item("nohead", null)];
  const p = overlapProofs(d, ["lib/a.mjs"], items, { imports, textImports, surfaces: new Map() }, lease);
  assert.equal(p.get("good").state, "PROVEN_WITH_OBLIGATIONS");
  assert.equal(p.get("bad").state, "CONTRACT_CHANGED");
  assert.equal(p.get("ghost").state, "UNKNOWN", "a commit that is not in the repository and cannot be fetched");
  assert.equal(p.get("nohead").state, "UNKNOWN", "no head recorded");
  assert.equal(overlapProofs(d, ["lib/a.mjs"], items, { imports, textImports, surfaces: new Map() }, null).size, 0, "lease off: nothing computed");
});
