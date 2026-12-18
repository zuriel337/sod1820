// ZURIEL 17.12.2026 (337): the shell budget may run REPORT-ONLY for one isolated, never-merged design Preview, and nowhere else.
// Main and every release candidate keep the list empty and the gate enforced; the baseline is never touched.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { PREVIEW_BUDGET_REPORT_ONLY_BRANCHES, previewBudgetReportOnly, REVIEW_BRANCHES, PRODUCTION_REVIEW_BRANCH } from "../public-reading-deploy/review-admission.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BRANCH = "claude/example-design-preview";
const preview = (over = {}) => ({ mode: "protected-preview-review", target: "preview", branch: BRANCH, productionAuthorized: false, ...over });

test("the list is empty here: main and release candidates never carry the exemption", () => {
  assert.deepEqual([...PREVIEW_BUDGET_REPORT_ONLY_BRANCHES], []);
  assert.ok(Object.isFrozen(PREVIEW_BUDGET_REPORT_ONLY_BRANCHES));
  assert.equal(previewBudgetReportOnly({ identity: preview() }), false, "an unlisted branch is never report-only");
});

test("report-only needs: isolated Preview identity + exact REVIEW_BRANCHES entry + exact listing + not production", () => {
  const listed = [BRANCH];
  const allowed = [...REVIEW_BRANCHES, BRANCH];
  assert.equal(previewBudgetReportOnly({ identity: preview(), listed }), false, "listed but not an exact Preview allowlist entry");
  const real = REVIEW_BRANCHES[1];
  assert.equal(previewBudgetReportOnly({ identity: preview({ branch: real }), listed: [real] }), true);
  assert.equal(previewBudgetReportOnly({ identity: preview({ branch: real, mode: "staged-production-review", target: "production" }), listed: [real] }), false);
  assert.equal(previewBudgetReportOnly({ identity: preview({ branch: real, productionAuthorized: true }), listed: [real] }), false);
  assert.equal(previewBudgetReportOnly({ identity: preview({ branch: real }), env: { VERCEL_ENV: "production" }, listed: [real] }), false);
  assert.equal(previewBudgetReportOnly({ identity: preview({ branch: PRODUCTION_REVIEW_BRANCH }), listed: [PRODUCTION_REVIEW_BRANCH] }), false, "main is never exempt");
  assert.equal(previewBudgetReportOnly({ identity: null, listed: [real] }), false);
  assert.ok(allowed.length > REVIEW_BRANCHES.length);
});

function fakeDist(artifact) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "budget-"));
  fs.mkdirSync(path.join(dir, ".vite"), { recursive: true }); fs.mkdirSync(path.join(dir, "assets"));
  fs.writeFileSync(path.join(dir, ".vite/manifest.json"), JSON.stringify({
    "2029.html": { isEntry: true, file: "assets/entry.js", imports: [] },
    shell: { name: "Sod2029Shell", file: "assets/shell.js", imports: [], css: ["assets/shell.css"] },
  }));
  fs.writeFileSync(path.join(dir, "assets/entry.js"), "x"); fs.writeFileSync(path.join(dir, "assets/shell.js"), "x");
  fs.writeFileSync(path.join(dir, "assets/shell.css"), crypto.randomBytes(120000));
  if (artifact) fs.writeFileSync(path.join(dir, "public-reading-artifact.json"), JSON.stringify(artifact));
  return dir;
}
const run = (dir, reportOnly = false, env = {}, profile = "public-reading") => spawnSync(process.execPath, ["scripts/test-2029-shell-budget.mjs", "--profile", profile, "--dist", dir], { cwd: root, encoding: "utf8", env: { ...process.env, ...env, VERCEL_ENV: env.VERCEL_ENV ?? "", SHELL_BUDGET_PREVIEW_REPORT_ONLY: reportOnly ? "1" : "" } });
const isolated = { protectedReview: { mode: "protected-preview-review", target: "preview", productionAuthorized: false }, productionReviewOnly: false };

test("the budget stays enforced without the signal; growth fails", () => {
  const r = run(fakeDist(isolated)); assert.equal(r.status, 1, r.stdout + r.stderr); assert.match(r.stderr, /frameCssGzip/);
});
test("with the signal and an isolated Preview artifact the growth is reported, not enforced", () => {
  const r = run(fakeDist(isolated), true); assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /REPORT-ONLY/); assert.match(r.stdout, /RELEASE BLOCKER/); assert.match(r.stdout, /frameCssGzip/);
});
test("the signal is refused for production targets, ambiguous artifacts, VERCEL_ENV=production and other profiles", () => {
  for (const [name, dir, env, profile] of [
    ["production review artifact", fakeDist({ protectedReview: { mode: "staged-production-review", target: "production", productionAuthorized: false }, productionReviewOnly: true }), {}, "public-reading"],
    ["production authorized", fakeDist({ protectedReview: { ...isolated.protectedReview, productionAuthorized: true }, productionReviewOnly: false }), {}, "public-reading"],
    ["no artifact", fakeDist(null), {}, "public-reading"],
    ["VERCEL_ENV=production", fakeDist(isolated), { VERCEL_ENV: "production" }, "public-reading"],
    ["default profile", fakeDist(isolated), {}, "default"],
  ]) {
    const r = run(dir, true, env, profile);
    assert.equal(r.status, 1, name + "\n" + r.stdout + r.stderr);
    assert.doesNotMatch(r.stdout, /REPORT-ONLY \(isolated/, name);
  }
});
test("the baseline file is not touched by the mechanism", () => {
  const baseline = fs.readFileSync(path.join(root, "scripts/2029-shell-budget-baseline.json"), "utf8");
  assert.match(baseline, /"frameCssGzip": 512/);
});
