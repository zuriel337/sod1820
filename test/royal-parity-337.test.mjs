// Royal Foundation permanent acceptance gate, part "parity" (ZURIEL 337, 17.12.2026).
// The live product (origin/main = the deployed baseline) is the protected baseline for every design change.
// A design approval is not an approval to change semantics, SEO or the truth engines.
// EXTEND_EXISTING: this is a plain node:test in the existing test directory, no second rule system. Its owners are the existing laws:
//   number_page_law v1, gematria_engine_law v2, gematria_db_first_and_enrich_law v3, canonical_methods_registry_law v6,
//   canonical_ui_components_law v13, mobile_acceptance_law v1, Design V2 §12.1.1, and the CLAUDE.md "Open Index Law" / "Speed Law".
// What it enforces, against ROYAL_PARITY_BASE (default origin/main):
//   1. SEO and truth-engine owner files are byte-identical to the baseline unless parity-approvals.json lists the exact file with a decision id.
//   2. The SEO-bearing lines of the number page and calculator pages (applySeo, H1, canonical, noindex, JSON-LD) are unchanged.
//   3. No existing acceptance test of these areas is deleted or weakened (modified/deleted needs an approval entry).
//   4. The runtime comparison (scripts/royal-parity-2029.mjs) is the second half: any gap there is a release blocker until approved.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";

const BASE = process.env.ROYAL_PARITY_BASE || "origin/main";
const APPROVALS_FILE = "docs/reviews/royal-unified-preview-20261217/parity-approvals.json";
const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });

const PROTECTED_EXACT = [
  // SEO / indexing / addresses
  "src/lib/seo.js", "api/og.js", "api/sitemap.js", "api/sitemap-public.js", "route-legitimacy.js", "vercel.json", "scripts/gen-sitemap.mjs",
  "public-reading-deploy/vercel.json", "public-reading-deploy/middleware.js", "src/lib/publicReadingRelease2029.js", "src/lib/admittedNumbers2029.js",
  // truth engines, methods and results
  "src/lib/gematria.js", "src/lib/gematriaCore.js", "src/lib/englishGematria.js",
  "src/lib/research/canonicalGematria.js", "src/lib/research/canonicalGematriaProjection.js", "src/lib/research/compositeMethods.js",
  "src/lib/research/gematriaCalculationContract.js", "src/lib/research/gematriaMethodRegistry.js", "src/lib/research/gematriaMathFingerprint.js",
  "src/lib/research/gematriaRootGate2029.js", "src/lib/research/gematriaOpeningOperation.js", "src/lib/research/eventSystemMethodRuntime.js",
];
const PROTECTED_PREFIX = ["public-reading-deploy/api/", "scripts/gematria_calc_functions.sql"];
// Existing acceptance tests of the areas (SEO, gematria, number page, calculator, sitemap, index): never deleted or edited without approval.
const PROTECTED_TEST = /^test\/(?:.*(?:seo|canonical|sitemap|robots|index-review|gematria|number-|calculator|community-calculator|admitted-numbers|first-words|title).*)\.(?:mjs|cjs|js|py)$/i;
const PROTECTED_SCRIPT_TEST = /^scripts\/test-(?:2029-(?:route-seo|server-seo|number|canonical|module)|calculator-2029|number-method|route-legitimacy)[^/]*\.mjs$/;
// Pages whose SEO-bearing lines must not change (the rest of the page is design and is judged by the runtime comparison).
const SEO_BEARING_PAGES = ["src/pages/Number2029Page.jsx", "src/pages/CalculatorPro2029Page.jsx", "src/pages/NumberAddress2029Page.jsx", "src/pages/CommunityCalculator2029Page.jsx"];
const SEO_LINE = /applySeo\(|<h1\b|rel=["']canonical|canonicalUrl|canonicalHref|noindex|ld\+json|jsonLd|JsonLd|og:(?:title|description)|<title\b|document\.title|name=["']robots/;

const baseExists = () => { try { git("rev-parse", "--verify", "-q", BASE); return true; } catch { return false; } };
const approvals = () => { try { return JSON.parse(fs.readFileSync(APPROVALS_FILE, "utf8")).approvals || []; } catch { return []; } };
const approved = (file) => approvals().some((a) => a.file === file && /^[0-9a-f]{8}/i.test(String(a.decisionId || "")) && a.approvedBy === "ZURIEL");
const changed = () => git("diff", "--name-status", `${BASE}...HEAD`).split("\n").filter(Boolean).map((l) => { const [s, ...f] = l.split("\t"); return { status: s[0], file: f[f.length - 1], from: f[0] }; });

const needsBase = (name, fn) => test(name, (t) => {
  if (!baseExists()) {
    if (process.env.CI) assert.fail(`baseline ref ${BASE} is not available in CI: the parity gate fails closed`);
    t.skip(`baseline ref ${BASE} not available locally`); return;
  }
  fn();
});

needsBase("SEO and truth-engine owner files are identical to the live baseline", () => {
  const offenders = changed().filter(({ file }) => (PROTECTED_EXACT.includes(file) || PROTECTED_PREFIX.some((p) => file.startsWith(p))) && !approved(file));
  assert.deepEqual(offenders.map((o) => `${o.status} ${o.file}`), [], "a change to an SEO or engine owner needs an exact ZURIEL approval entry in " + APPROVALS_FILE);
});

needsBase("existing acceptance tests of the protected areas are not deleted or edited", () => {
  // Pure additions (zero removed lines, e.g. registering a new preview route in a decision table) keep every existing assertion intact.
  const removedLines = (file) => { try { return Number(git("diff", "--numstat", `${BASE}...HEAD`, "--", file).split("\t")[1]) || 0; } catch { return 1; } };
  const offenders = changed().filter(({ file, status }) => (PROTECTED_TEST.test(file) || PROTECTED_SCRIPT_TEST.test(file)) && status !== "A" && !(status === "M" && removedLines(file) === 0) && !approved(file));
  assert.deepEqual(offenders.map((o) => `${o.status} ${o.file}`), [], "added tests and purely additive edits are welcome; edits that remove lines and deletions need an approval entry");
});

needsBase("SEO-bearing lines of the number page and calculator pages are unchanged", () => {
  const problems = [];
  for (const file of SEO_BEARING_PAGES) {
    if (approved(file)) continue;
    let before = "";
    try { before = git("show", `${BASE}:${file}`); } catch { continue; }
    const now = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
    const pick = (s) => s.split("\n").filter((l) => SEO_LINE.test(l)).map((l) => l.trim());
    const a = pick(before); const b = pick(now);
    const removed = a.filter((l) => !b.includes(l)); const added = b.filter((l) => !a.includes(l));
    if (removed.length || added.length) problems.push({ file, removed, added });
  }
  assert.deepEqual(problems, [], "SEO-bearing lines differ from the baseline: a gap is a release blocker until ZURIEL approves it");
});

test("the approvals file, when present, is exact: file, decision id, ZURIEL", () => {
  for (const a of approvals()) {
    assert.equal(a.approvedBy, "ZURIEL"); assert.match(String(a.decisionId), /^[0-9a-f]{8}/i);
    // kinds: (default) a file; "token" a lost functional token; "mechanism" a new server call; "control" a runtime control of one probe;
    // "control-all" one exact control name on every probe; "bar-control" an exact bar control that moved into another one (movedTo).
    const key = { token: "token", mechanism: "token", control: "control", "control-all": "control", "bar-control": "label" }[a.kind] || "file";
    if (a.kind === "bar-control") assert.ok(typeof a.movedTo === "string" && a.movedTo, "a moved bar control names where it went");
    assert.ok(typeof a[key] === "string" && a[key] && !a[key].includes("*"), `exact ${key} only, no pattern`);
  }
});

test("the runtime parity tool exists and is wired to the existing read-only transport inventory", () => {
  const src = fs.readFileSync("scripts/royal-parity-2029.mjs", "utf8");
  assert.match(src, /rpc-read-inventory\.json/);
  assert.match(src, /BLOCKER|BLOCKED/);
  assert.doesNotMatch(src, /method === ["']POST["'][^;]*route\.continue\(\)[^;]*ingest_event/);
});

// --- census: functional preservation + page families (ZURIEL 337, 17.12.2026). Static, two git refs, no network. -----------------
import { census, loadFamilies, urlInventory } from "../scripts/royal-parity-census-2029.mjs";
let censusCache = null;
const getCensus = () => (censusCache ||= census({ base: BASE, head: "HEAD" }));
const approvedToken = (kind, token) => approvals().some((a) => a.kind === kind && a.token === token && /^[0-9a-f]{8}/i.test(String(a.decisionId || "")) && a.approvedBy === "ZURIEL");

needsBase("every route of the public router belongs to a declared page family, and none was removed", () => {
  const c = getCensus();
  assert.deepEqual(c.unmappedRoutes, [], "a new <Route> needs a family in parity-families.json (with probes)");
  assert.deepEqual(c.routeDiff.removed, [], "a route that existed at the baseline must still exist (addresses are permanent)");
});

needsBase("every affected page family has probes; a shared change affects all of them", () => {
  const c = getCensus();
  assert.deepEqual(c.uncoveredFamilies, [], "an affected family without probes cannot be accepted");
  for (const f of loadFamilies().families) assert.ok(f.probes.length || f.expect, `family ${f.id}: probes or an explicit expectation`);
});

needsBase("no functional capability disappeared: server calls, navigation targets, labels, persistence keys, permission gates", () => {
  const lost = getCensus().lostTokens.filter((t) => !approvedToken("token", t.token));
  assert.deepEqual(lost.map((t) => t.token), [], "a button, label, link, storage key or gate that existed at the baseline is gone from the whole product: restore it or add an exact ZURIEL approval {kind:'token'}");
});

needsBase("no parallel mechanism: a server call that did not exist at the baseline is a release blocker", () => {
  const added = getCensus().newMechanisms.filter((t) => !approvedToken("mechanism", t.token));
  assert.deepEqual(added.map((t) => t.token), [], "a new rpc/table/function/fetch call in the design change duplicates or replaces an existing mechanism");
});

needsBase("server, SEO, address and engine surface files are unchanged (sitemaps, robots, canonical, redirects, legitimacy)", () => {
  const surface = getCensus().surface.filter((l) => !approved(l.slice(2)));
  assert.deepEqual(surface, [], "api/, vercel.json, route legitimacy, sitemap, number/phrase identity and the engines are the same bytes as the baseline unless approved");
});

test("the families manifest keeps the guest probes read-only and declares the isolated-QA roles as unverified", () => {
  const m = loadFamilies();
  for (const f of m.families) for (const p of f.probes) assert.ok(p.url || p.discover, `${f.id}/${p.id}`);
  assert.ok(m.families.find((f) => f.id === "account-closed").rolesPending.includes("admin"));
  const src = fs.readFileSync("scripts/royal-parity-2029.mjs", "utf8");
  assert.match(src, /probe-not-rendered/, "an unrendered (404) probe must fail closed, not pass as parity");
});

test("the preview-only shell-budget exemption list is empty in a release candidate (a branch that lists itself cannot merge)", () => {
  const src = fs.readFileSync("public-reading-deploy/review-admission.js", "utf8");
  const m = src.match(/PREVIEW_BUDGET_REPORT_ONLY_BRANCHES\s*=\s*Object\.freeze\((\[[^\]]*\])\)/);
  assert.ok(m, "the list exists (introduced by the contract package)");
  assert.equal(m[1].replace(/\s/g, ""), "[]", "only a never-merged Preview branch may list itself; a release candidate keeps the list empty");
});

// ---- DESIGN IN PLACE enforcement (ZURIEL 337, journal cc9a1ef2): release-check ----------------------------------------------------------
// A capability that is lost, or not proven at the released head, blocks release. The check is the same gate, one more mode (no second system).
import { releaseCheck } from "../scripts/royal-parity-census-2029.mjs";
const cleanCensus = () => ({ headSha: "H1", routeDiff: { removed: [], added: [] }, unmappedRoutes: [], uncoveredFamilies: [], lostTokens: [], newMechanisms: [], surface: [], affectedFamilies: ["number-page"] });
const cleanFamilies = () => ({ blockers: [], covered: ["number-page/number-358/mobile", "number-page/number-358/desktop"] });
const manifestOf = (rolesPending = []) => ({ families: [{ id: "number-page", rolesPending }] });
const urlsOk = { kind: "urls", result: "PASS", uncovered: 0, head: "H1" };
const run = (over = {}) => releaseCheck({ census: cleanCensus(), families: cleanFamilies(), manifest: manifestOf(), approvals: [], evidence: [urlsOk], headSha: "H1", ...over });
const codes = (r) => r.blockers.map((b) => b.code);

test("release-check: a proven, unchanged capability set passes", () => assert.deepEqual(run().blockers, []));
test("release-check: a lost capability blocks until ZURIEL approves that exact token", () => {
  const lost = { ...cleanCensus(), lostTokens: [{ token: "button:ניתוח AI" }] };
  assert.deepEqual(codes(run({ census: lost })), ["capability-lost"]);
  const approval = { kind: "token", token: "button:ניתוח AI", decisionId: "e439c3ad", approvedBy: "ZURIEL" };
  assert.deepEqual(run({ census: lost, approvals: [approval] }).blockers, []);
  assert.deepEqual(codes(run({ census: lost, approvals: [{ ...approval, approvedBy: "CLAUDE" }] })), ["capability-lost"], "only ZURIEL approves");
});
test("release-check: a census older than a product change is stale (design must start from a fresh capability census)", () => {
  const stale = { ...cleanCensus(), headSha: "OLD" };
  assert.deepEqual(codes(run({ census: stale, changedSince: () => ["src/components/number2029/NumberCore2029.jsx"] })), ["census-stale"]);
  assert.deepEqual(run({ census: stale, changedSince: () => ["docs/reviews/x.md"] }).blockers, [], "documentation-only changes keep the census valid");
});
test("release-check: a family affected by the change must be probed on mobile and desktop", () => {
  assert.deepEqual(codes(run({ families: { blockers: [], covered: ["number-page/number-358/mobile"] } })), ["family-not-probed"]);
  assert.deepEqual(codes(run({ families: { blockers: [{ kind: "controls.removed" }], covered: cleanFamilies().covered } })), ["browser-parity-blocked"]);
});
test("release-check: registered/admin roles pending in the manifest need isolated-QA evidence at a fresh head; the URL inventory too", () => {
  const roles = manifestOf(["registered", "admin"]);
  assert.deepEqual(codes(run({ manifest: roles })), ["role-unverified", "role-unverified"]);
  const evidence = [urlsOk, ...["registered", "admin"].map((role) => ({ kind: "role", family: "number-page", role, result: "PASS", head: "H1" }))];
  assert.deepEqual(run({ manifest: roles, evidence }).blockers, []);
  assert.deepEqual(codes(run({ evidence: [] })), ["url-inventory-unverified"]);
  assert.deepEqual(codes(run({ evidence: [{ ...urlsOk, uncovered: 3 }] })), ["url-inventory-unverified"]);
});
test("release-check: unmapped, removed or uncovered pages and new server mechanisms block", () => {
  const c = { ...cleanCensus(), routeDiff: { removed: ["/old"], added: [] }, unmappedRoutes: ["/x"], uncoveredFamilies: ["y"], newMechanisms: [{ token: "rpc:new_thing" }], surface: ["M api/og.js"] };
  assert.deepEqual(codes(run({ census: c })), ["route-removed", "route-unmapped", "family-uncovered", "mechanism-added", "surface-changed"]);
});

// The address inventory (ZURIEL 337, decision 8): URL coverage is not the same as page-family coverage. Every class of address the sitemaps and
// the redirect table publish must still exist, resolve to a route of the router, and belong to a family that is probed.
needsBase("URL inventory: every sitemap address class is published, routed and probed; none removed; redirects intact", () => {
  const u = urlInventory({ base: BASE, head: "HEAD" });
  assert.deepEqual(u.removed, [], "an address class the sitemaps published at the baseline must still be published");
  assert.deepEqual(u.redirectsRemoved, [], "a redirect/rewrite source of the baseline must remain");
  assert.deepEqual(u.rows.filter((r) => r.status === "unmatched" || r.status === "route-without-family"), [], "every address class needs a route and a page family");
});
