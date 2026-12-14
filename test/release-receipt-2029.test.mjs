import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { isManifestPath, parseManifest, chooseBase, verifyManifest, staleCoverage, checkIdentity, renderReceipt } from "../scripts/release-receipt-2029.mjs";

const sha = (text) => createHash("sha256").update(text).digest("hex");
const H1 = "a".repeat(40), H2 = "b".repeat(40), H3 = "c".repeat(40);

// In-memory tree: path -> { mode, oid }, blobs by oid. No git, no network.
function fixture(files, modes = {}) {
  const tree = new Map(), blobs = new Map();
  for (const [path, text] of Object.entries(files)) {
    const oid = sha(path);
    blobs.set(oid, Buffer.from(text));
    tree.set(path, { mode: modes[path] || "100644", oid });
  }
  return { tree, readBlob: (oid) => blobs.get(oid) };
}

test("only SHA256SUMS and *.sha256 are manifests", () => {
  assert.equal(isManifestPath("docs/reviews/x/SHA256SUMS"), true);
  assert.equal(isManifestPath("docs/reviews/x/RELEASE-337.sha256"), true);
  assert.equal(isManifestPath("docs/reviews/x/a.sha256.txt"), false);
  assert.equal(isManifestPath("docs/reviews/x/receipt.json"), false);
});

test("parsing accepts the sha256sum forms and refuses malformed, escaped, absolute, escaping and empty manifests", () => {
  const h = "0".repeat(64);
  assert.deepEqual(parseManifest(`${h}  a.sql\n${h} *b.sql\r\n${h}  ./c.sql\n`).map((e) => e.path), ["a.sql", "b.sql", "./c.sql"]);
  assert.throws(() => parseManifest("not a line"), /malformed/);
  assert.throws(() => parseManifest(`\\${h}  a\\nb`), /malformed/);
  assert.throws(() => parseManifest(`${h}  /etc/passwd`), /escapes/);
  assert.throws(() => parseManifest(`${h}  ../outside`), /escapes/);
  assert.throws(() => parseManifest("\n\n"), /empty/);
});

test("the manifest base follows where its entries exist (directory or repository root); a tie goes to the directory", () => {
  const has = (set) => (p) => set.has(p);
  assert.equal(chooseBase("docs/r/SHA256SUMS", [{ path: "PROPOSAL.sql" }], has(new Set(["docs/r/PROPOSAL.sql"]))), "dir");
  assert.equal(chooseBase("docs/r/RELEASE.sha256", [{ path: "supabase/x.sql" }], has(new Set(["supabase/x.sql"]))), "root");
  assert.equal(chooseBase("docs/r/SHA256SUMS", [{ path: "a" }], has(new Set())), "dir");
});

test("verification passes on equal bytes and fails with path, expected and actual on a change, a missing file, a link or a conflicting duplicate", () => {
  const files = { "docs/r/a.sql": "select 1;\n", "docs/r/b.sql": "select 2;\n" };
  const { tree, readBlob } = fixture(files);
  const ok = `${sha(files["docs/r/a.sql"])}  a.sql\n${sha(files["docs/r/b.sql"])}  b.sql\n`;
  const pass = verifyManifest({ path: "docs/r/SHA256SUMS", bytes: Buffer.from(ok), tree, readBlob });
  assert.deepEqual([pass.ok, pass.total, pass.failures.length, pass.base, pass.sha256], [2, 2, 0, "dir", sha(ok)]);

  const flipped = `${sha("select 9;\n")}  a.sql\n`;
  const mismatch = verifyManifest({ path: "docs/r/SHA256SUMS", bytes: Buffer.from(flipped), tree, readBlob });
  assert.deepEqual(mismatch.failures[0], { path: "docs/r/a.sql", reason: "mismatch", expected: sha("select 9;\n"), actual: sha(files["docs/r/a.sql"]) });

  const missing = verifyManifest({ path: "docs/r/SHA256SUMS", bytes: Buffer.from(`${sha("x")}  a.sql\n${sha("y")}  gone.sql\n`), tree, readBlob });
  assert.equal(missing.failures.find((f) => f.path === "docs/r/gone.sql").reason, "missing");

  const linked = fixture(files, { "docs/r/a.sql": "120000" });
  assert.equal(verifyManifest({ path: "docs/r/SHA256SUMS", bytes: Buffer.from(`${sha(files["docs/r/a.sql"])}  a.sql\n`), ...linked }).failures[0].reason, "not-regular-file");

  const dup = `${sha(files["docs/r/a.sql"])}  a.sql\n${sha("other")}  a.sql\n`;
  assert.equal(verifyManifest({ path: "docs/r/SHA256SUMS", bytes: Buffer.from(dup), tree, readBlob }).failures[0].reason, "conflicting-duplicate");
});

test("an unchanged manifest that lists a changed file is a warning, and an unparsable old manifest is only noted", () => {
  const { tree } = fixture({ "supabase/x.sql": "a", "docs/old/RELEASE.sha256": "", "docs/legacy/SHA256SUMS": "" });
  const result = staleCoverage({ changed: ["supabase/x.sql"], tree, manifests: [
    { path: "docs/old/RELEASE.sha256", text: `${sha("a")}  supabase/x.sql\n` },
    { path: "docs/legacy/SHA256SUMS", text: "garbage" },
  ] });
  assert.deepEqual(result.stale, [{ manifest: "docs/old/RELEASE.sha256", files: ["supabase/x.sql"] }]);
  assert.equal(result.notes.length, 1);
});

test("identity: a PR run tests a two-parent merge whose second parent is the PR head; a stale payload base is a note only", () => {
  assert.deepEqual(checkIdentity({ event: "pull_request", parents: [H1, H2], prHeadSha: H2 }).failures, []);
  assert.match(checkIdentity({ event: "pull_request", parents: [H1, H3], prHeadSha: H2 }).failures[0], /is not the PR head/);
  assert.match(checkIdentity({ event: "pull_request", parents: [H1], prHeadSha: H2 }).failures[0], /fetch-depth: 2/);
  assert.match(checkIdentity({ event: "pull_request", parents: [], prHeadSha: H2 }).failures[0], /fetch-depth: 2/);
  const stale = checkIdentity({ event: "pull_request", parents: [H1, H2], prHeadSha: H2, prBaseSha: H3 });
  assert.deepEqual([stale.failures.length, stale.notes.length], [0, 1]);
  const push = checkIdentity({ event: "push", parents: [H1], pushBefore: H3 });
  assert.deepEqual([push.failures.length, push.notes.length], [0, 2]);
});

test("the receipt is one citable line with every identity value, and its table escapes paths", () => {
  const r = { event: "pull_request", pr: "1", commit: H3, tree: H1, parents: [H1, H2], payloadBase: H1, changed: 3,
    results: [{ manifest: "docs/a|b/SHA256SUMS", sha256: "f".repeat(64), base: "dir", ok: 2, total: 2, failures: [] }], stale: [], notes: [], failures: [] };
  const { notice, markdown } = renderReceipt(r);
  assert.equal(notice.includes("\n"), false);
  for (const value of [H1, H2, H3, "f".repeat(64), "2/2 OK", "PASS"]) assert.ok(notice.includes(value), value);
  assert.match(markdown, /docs\/a\\\|b\/SHA256SUMS/);
  assert.match(renderReceipt({ ...r, failures: ["x"] }).notice, /FAIL$/);
});

test("wiring: the required check keeps its name and read-only permission, fetches both parents and runs the receipt", () => {
  const wf = readFileSync(new URL("../.github/workflows/legacy-production-lock.yml", import.meta.url), "utf8");
  assert.match(wf, /\n  legacy-production-lock:\n    name: legacy-production-lock\n/);
  assert.match(wf, /\npermissions:\n  contents: read\n/);
  assert.doesNotMatch(wf, /:\s*write\b/);
  assert.match(wf, /fetch-depth: 2/);
  assert.match(wf, /node scripts\/release-receipt-2029\.mjs/);
  assert.match(wf, /node --test test\/release-receipt-2029\.test\.mjs/);
});

import { checkPackage } from "../scripts/release-receipt-2029.mjs";

function releaseFixture() {
  const identity = {manager:"GPT",session:"s1",scope:"job",team:"team_vtfWHZfKvdbob8gvynQb5N89",project:"prj_43q7k7QFAcWnin1tcBjce5xOi7Cq",rollback:"dpl_old"};
  const steps = [{kind:"merge",pr:101,head:H2,tree:H3,paths:["a.js"]},{kind:"build"},{kind:"route"},{kind:"accept"}];
  const plan = {...identity,base:H1,domains:["sod1820.co.il"],rollbackOn:"failed-acceptance",steps,acceptance:sha("criteria")};
  const gates = {ownership:true,dependencies:true,ci:true,privacy:true,security:true,compatibility:true,recovery:true,
    platform:true,withinScope:true,noHold:true,notExecuted:true};
  const main = "d".repeat(40);
  const common = {id:"dpl_new",team:identity.team,project:identity.project,sha:main,target:"production"};
  const observed = {...identity,gates,main,failedAcceptance:false,next:steps[2],aliases:[["sod1820.co.il",identity.rollback]],
    completed:[{step:steps[0],commit:main,parents:[H1,H2],tree:H3,accepted:true,receipt:"r1"},
      {step:steps[1],id:common.id,accepted:true,receipt:"r2"}],
    request:{...common,actor:"release",tool:"Vercel MCP",sha256:sha("created")},
    build:{...common,repo:"zuriel337/sod1820",ref:"main",requestHash:sha("created"),manifest:sha("files"),pinned:main,budget:true},
    candidate:{...common,state:"READY",actor:"release",protected:true,count:1},
    files:{...common,manifest:sha("files"),dirty:false,matches:true,checked:36},
    activity:{status:"read",label:"via ChatGPT",actor:"release",id:common.id}};
  return {plan,observed};
}

test("cross-check the actual Activity label or recorded denial with creation + build + artifacts", () => {
  const {plan,observed:o} = releaseFixture();
  assert.equal(checkPackage(plan,o).ok,true);
  o.activity.label = "via Vercel MCP";
  assert.equal(checkPackage(plan,o).ok,true);
  o.activity = {status:"unavailable",reason:"403"};
  assert.equal(checkPackage(plan,o).ok,true);
  for (const patch of [{activity:null},{activity:{...o.activity,label:"via ChatGPT"}},{request:null},
    {candidate:{...o.candidate,count:2}},{candidate:{...o.candidate,protected:false}},
    {build:{...o.build,pinned:H1}},{files:{...o.files,dirty:true}},{files:{...o.files,manifest:sha("drift")}},
    {session:"other"},{manager:"other"},{main:H1},{aliases:[]},{next:{kind:"route",domains:["extra"]}},
    {next:{kind:"send"}},{failedAcceptance:true}])
    assert.equal(checkPackage(plan,{...o,...patch}).ok,false);
  for (const gate of Object.keys(o.gates))
    assert.equal(checkPackage(plan,{...o,gates:{...o.gates,[gate]:false}}).ok,false);
});

test("only tested parents/tree and the next unique step, no second build or implicit server work", () => {
  const {plan,observed:o} = releaseFixture();
  o.completed.pop();
  delete o.candidate;
  o.next = plan.steps[1];
  o.existingCandidates = 0;
  assert.ok(checkPackage(plan,o).ok);
  assert.ok(!checkPackage(plan,{...o,existingCandidates:1}).ok);
  assert.ok(!checkPackage({...plan,steps:[...plan.steps,plan.steps[1]]},o).ok);
  o.completed[0].tree = H1;
  assert.ok(!checkPackage(plan,o).ok);
  o.completed = [];
  o.main = H1;
  plan.steps = [plan.steps[0]];
  plan.rollbackOn = null;
  plan.domains = [];
  o.next = {...plan.steps[0]};
  assert.ok(checkPackage(plan,o).ok);
  for (const kind of ["sql","edge"]) {
    plan.steps = [{kind,target:"db1",version:"v3",hash:sha("bytes"),rollbackHash:sha("restore")}];
    assert.ok(!checkPackage(plan,o).ok);
    o.next = {...plan.steps[0]};
    o.gates.entitlement = false;
    assert.ok(!checkPackage(plan,o).ok);
    Object.assign(o.gates,{entitlement:true,rls:true,migration:true,restoreTest:true});
    assert.ok(checkPackage(plan,o).ok);
    o.next.hash = sha("changed");
    assert.ok(!checkPackage(plan,o).ok);
  }
});

test("rollback is conditional on an accepted route, actual failure and the agreed target", () => {
  const {plan,observed:o} = releaseFixture();
  o.completed.push({step:plan.steps[2],accepted:true,receipt:"r3",id:o.candidate.id});
  o.aliases[0][1] = o.candidate.id;
  o.next = {kind:"rollback",target:plan.rollback};
  assert.ok(!checkPackage(plan,o).ok);
  o.failedAcceptance = true;
  assert.ok(checkPackage(plan,o).ok);
  assert.ok(!checkPackage({...plan,rollbackOn:null},o).ok);
  assert.ok(!checkPackage(plan,{...o,next:{kind:"rollback",target:"dpl_other"}}).ok);
});
