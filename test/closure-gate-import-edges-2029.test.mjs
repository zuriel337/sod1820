// A false block found while closing 337 (3.12.2026): a gate test whose FIXTURE holds the text `import H from '../src/pages/Home2029Page.jsx'` was read as depending on that page,
// so a one-line fix to the test was stopped by seven unrelated branches that edit the page. Text that looks like an import is not always a dependency — and sometimes it is
// (generated code that is later run, e.g. an esbuild stdin or a module written to disk: test/public-reading-public-candidate.test.mjs). So the gate does not drop such edges.
// It LABELS them ("בטקסט בלבד"), and the policy for import-only overlap (off until ZURIEL adopts it) lets them open with obligations. A shared file always stops the write.
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, normalize } from "node:path";
import { importsOf, importsTextOnlyOf, insideStringOnItsLine, overlaps, scopeGate } from "../scripts/closure-gate-2029.mjs";
import { proveImportOnly } from "../scripts/lib/overlapProof2029.mjs";
import { leasePolicy } from "../scripts/lib/ownershipLease2029.mjs";

const repo = files => { const d = mkdtempSync(join(tmpdir(), "edges-")); for (const [f, t] of Object.entries(files)) { mkdirSync(join(d, f, ".."), { recursive: true }); writeFileSync(join(d, f), t); } return d; };
const edges = (files, f) => [...(importsOf(repo(files), [f]).get(f) || [])].sort();
const textOnly = (files, f) => [...(importsTextOnlyOf(repo(files), [f]).get(f) || [])].sort();

test("1 importsOf is UNCHANGED: every import-looking edge still counts, in code or in text (nothing real can be dropped)", () => {
  const src = [`import a from "./a.js";`, `import {`, `  b,`, `} from "./b.js";`, `export { c } from "./c.js";`, `const d = await import("./d.js");`, `import e from "./e.js"; import f from "./f.js";`, `const s = "import g from './g.js'";`, ``].join("\n");
  assert.deepEqual(edges({ "src/x.js": src, "src/a.js": "" }, "src/x.js"), ["src/a.js", "src/b.js", "src/c.js", "src/d.js", "src/e.js", "src/f.js", "src/g.js"]);
});

test("2 an edge that exists only as text is labelled; an edge that also exists as code is not", () => {
  const src = [`const ui = "import { r } from 'react-dom/server';\\nimport H from '../src/pages/Home2029Page.jsx'; import W from '../w.jsx'";`, "const t = `import Z from '../z.js'`;", `import real from "./real.js";`, `const again = "import real from './real.js'";`, `// import old from "./old.js"`].join("\n");
  assert.deepEqual(textOnly({ "t/a.test.mjs": src }, "t/a.test.mjs"), ["src/pages/Home2029Page.jsx", "t/old.js", "w.jsx", "z.js"].sort(), "real.js is also a code import, so it is not text-only");
  assert.equal(insideStringOnItsLine(`const s = "abc import x`, 15), true);
  assert.equal(insideStringOnItsLine(`const s = "abc"; import x`, 18), false, "after the string closed");
  assert.equal(insideStringOnItsLine(`const s = "a\\"b import x`, 17), true, "an escaped quote does not close the string");
  assert.equal(insideStringOnItsLine("line one\nimport x", 9), false, "a new line starts clean");
  assert.equal(insideStringOnItsLine(`const u = "http://x"; import y`, 23), false, "// inside a string is not a comment");
  assert.equal(insideStringOnItsLine(`go(); // import y`, 10), true);
  // what the scan cannot decide stays code: a template literal or a block comment opened on an earlier line
  assert.deepEqual(textOnly({ "src/m.js": ["const t = `", "import W from './w.js'", "`;"].join("\n") }, "src/m.js"), []);
  assert.deepEqual(textOnly({ "src/n.js": ["/*", "import V from './v.js'", "*/"].join("\n") }, "src/n.js"), []);
});

test("3 generated code is labelled, never dropped: the esbuild-stdin case from the repository is a text-only edge and is still in importsOf", () => {
  const src = "const built = await build({ stdin: { resolveDir: root, contents: `export * from './public-reading-deploy/authorization.js';` } });";
  const files = { "test/c.test.mjs": src };
  assert.deepEqual(edges(files, "test/c.test.mjs"), ["test/public-reading-deploy/authorization.js"], "still an edge for the gate");
  assert.deepEqual(textOnly(files, "test/c.test.mjs"), ["test/public-reading-deploy/authorization.js"], "and named as text, so the owner can see what it is");
});

test("4 the gate by default is as strict as before, and says which kind of edge blocked", () => {
  const items = [{ kind: "branch", label: "codex/els-x", cls: "AWAITING_DECISION", branch: "codex/els-x", files: ["src/pages/Home2029Page.jsx"] }];
  const fixture = repo({ "test/g.test.mjs": `const u = "import H from '../src/pages/Home2029Page.jsx'";`, "src/pages/Home2029Page.jsx": "" });
  const real = repo({ "test/g.test.mjs": `import H from "../src/pages/Home2029Page.jsx";`, "src/pages/Home2029Page.jsx": "" });
  const files = ["test/g.test.mjs", "src/pages/Home2029Page.jsx"];
  const gate = (cwd, lease = null) => scopeGate({ scope: ["test/g.test.mjs"], taskKey: "T", actor: "CLAUDE", items, claims: [], worklogOk: true, imports: importsOf(cwd, files), textImports: importsTextOnlyOf(cwd, files), lease });
  const a = gate(fixture), b = gate(real);
  assert.equal(a.verdict, "DECIDE_OR_FINISH_FIRST", "unchanged: text that looks like an import still blocks by default"); assert.deepEqual(a.blocking[0].by, ["תלות ייבוא (בטקסט בלבד)"]);
  assert.equal(b.verdict, "DECIDE_OR_FINISH_FIRST"); assert.deepEqual(b.blocking[0].by, ["תלות ייבוא"]);
});

test("5 with the import-only policy (off until adopted) both open with obligations — the text-only one with the generated-code warning — and a shared file never opens", () => {
  const items = [{ kind: "branch", label: "codex/els-x", cls: "AWAITING_DECISION", branch: "codex/els-x", files: ["src/pages/Home2029Page.jsx"] }];
  const fixture = repo({ "test/g.test.mjs": `const u = "import H from '../src/pages/Home2029Page.jsx'";`, "src/pages/Home2029Page.jsx": "" });
  const real = repo({ "test/g.test.mjs": `import H from "../src/pages/Home2029Page.jsx";`, "src/pages/Home2029Page.jsx": "" });
  const files = ["test/g.test.mjs", "src/pages/Home2029Page.jsx"], on = { activity: { branches: {}, verified: "*" }, policy: leasePolicy() }, off = { activity: { branches: {}, verified: "*" }, policy: leasePolicy({ weakOverlapOpens: false }) };
  // Since the overlap proof (overlap-proof-2029.test.mjs) the policy opens an import-only overlap only with a PROVEN proof: here the other work leaves the file's export surface as it is.
  const gate = (cwd, lease, scope = ["test/g.test.mjs"]) => {
    const imports = importsOf(cwd, files), textImports = importsTextOnlyOf(cwd, files);
    const proof = proveImportOnly({ scope, files: items[0].files, imports, textImports, overlaps, readBase: () => "", readRival: () => "", readMine: f => readFileSync(join(cwd, f), "utf8"), resolve: (from, spec) => normalize(join(dirname(from), spec)) });
    return scopeGate({ scope, taskKey: "T", actor: "CLAUDE", items, claims: [], worklogOk: true, imports, textImports, lease, proofs: new Map([["codex/els-x", proof]]) });
  };
  const t = gate(fixture, on); assert.equal(t.verdict, "OPEN"); assert.match(t.notes.join(" "), /בטקסט בלבד/); assert.match(t.notes.join(" "), /esbuild/); assert.match(t.notes.join(" "), /להריץ שוב את בדיקות שני הצדדים/);
  const r = gate(real, on); assert.equal(r.verdict, "OPEN"); assert.doesNotMatch(r.notes.join(" "), /בטקסט בלבד/);
  assert.equal(gate(fixture, off).verdict, "DECIDE_OR_FINISH_FIRST", "policy off: as before");
  assert.equal(gate(fixture, on, ["src/pages/Home2029Page.jsx"]).verdict, "DECIDE_OR_FINISH_FIRST", "a shared FILE is a real write collision: it stops under every policy");
});

test("6 who imports a scope's files is named at declaration, and an edge that is only text says so", async () => {
  const { dependentsOf } = await import("../scripts/closure-gate-2029.mjs");
  const d = repo({ "src/a.js": "", "src/b.js": `import a from "./a.js";`, "src/c.js": `const s = "import a from './a.js'";` });
  const { execFileSync } = await import("node:child_process");
  execFileSync("git", ["init", "-q"], { cwd: d }); execFileSync("git", ["add", "."], { cwd: d });
  const r = dependentsOf(d, ["src/a.js"]).sort((x, y) => x.file.localeCompare(y.file));
  assert.deepEqual(r.map(x => [x.file, x.textOnly]), [["src/b.js", false], ["src/c.js", true]]);
  assert.deepEqual(dependentsOf(d, ["docs/readme.md"]), [], "a non-code scope has no importers");
});
