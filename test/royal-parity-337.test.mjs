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
    assert.equal(a.approvedBy, "ZURIEL"); assert.match(String(a.decisionId), /^[0-9a-f]{8}/i); assert.ok(typeof a.file === "string" && !a.file.includes("*"), "exact file only, no pattern");
  }
});

test("the runtime parity tool exists and is wired to the existing read-only transport inventory", () => {
  const src = fs.readFileSync("scripts/royal-parity-2029.mjs", "utf8");
  assert.match(src, /rpc-read-inventory\.json/);
  assert.match(src, /BLOCKER|BLOCKED/);
  assert.doesNotMatch(src, /method === ["']POST["'][^;]*route\.continue\(\)[^;]*ingest_event/);
});
