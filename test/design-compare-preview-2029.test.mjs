// DESIGN_COMPARE_PREVIEW_337_20261204 — the comparison entry page is a protected-Preview-only surface of one exact branch.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { DESIGN_COMPARE_PREVIEW_BRANCH, REVIEW_BRANCHES } from "../public-reading-deploy/review-admission.js";

const read = (file) => fs.readFileSync(file, "utf8");
const app = read("src/App2029.jsx");
const page = read("src/pages/DesignComparePreview2029Page.jsx");
const css = read("src/pages/designComparePreview2029.css");
const build = read("scripts/build-public-reading-production.mjs");
const doc = read("public-reading-deploy/api/public-document.js");
const auth = read("public-reading-deploy/authorization.js");
const designs = "docs/reviews/design-compare-preview-20261204/designs";

test("one exact branch, admitted once, Preview-only: the build flag and the shell route follow that branch and nothing else", () => {
  assert.equal(DESIGN_COMPARE_PREVIEW_BRANCH, "claude/design-compare-preview-337-20261204");
  assert.equal(REVIEW_BRANCHES.filter(name => name === DESIGN_COMPARE_PREVIEW_BRANCH).length, 1);
  assert.match(build, /const designComparePreview = previewReviewMode && reviewTarget === "preview" && protectedReview\?\.branch === DESIGN_COMPARE_PREVIEW_BRANCH;/);
  assert.match(build, /"import\.meta\.env\.VITE_DESIGN_COMPARE_PREVIEW": JSON\.stringify\(designComparePreview \? "true" : "false"\)/);
  assert.match(build, /if \(designComparePreview\) \{[\s\S]*?cp\(resolve\(designsDir, id\), resolve\(output, "design-compare", id\)/);
  assert.match(auth, /designCompareReviewBuild\(\)[\s\S]*?mode === "protected-preview-review"[\s\S]*?branch === DESIGN_COMPARE_PREVIEW_BRANCH/);
  // the document is answered 200 + noindex ("closed" classification) only for that build and only for the entry addresses
  assert.match(doc, /designCompareReviewBuild\(\) && \/\^\\\/2029\\\/design-compare/);
  assert.match(doc, /heichalShell \|\| designCompareShell \? "closed"/);
});

test("the page is lazy, flag-gated and never a static import of the shell or the entry", () => {
  assert.match(app, /const designComparePreviewEnabled = import\.meta\.env\.VITE_DESIGN_COMPARE_PREVIEW === "true";/);
  assert.match(app, /designComparePreviewEnabled\s*\? lazy\(\(\) => import\("\.\/pages\/DesignComparePreview2029Page\.jsx"\)\) : null/);
  assert.ok(!/^import .*DesignComparePreview2029Page/m.test(app), "no static import");
  assert.match(app, /\{designComparePreviewEnabled && \["\/2029\/design-compare", "\/2029\/design-compare\/:view"\]/);
  assert.match(app, /PublicContributorFrame2029 surface="community" title="השוואת עיצובים"/);
  for (const file of ["src/components/experience2029/SystemFrame2029.jsx", "src/pages/Home2029Page.jsx"])
    assert.ok(!read(file).includes("design-compare"), `${file} does not link the comparison page`);
});

test("noindex, read-only, layout-only stylesheet, Royal buttons", () => {
  assert.match(page, /noindex, nofollow, noarchive/);
  assert.ok(!/from "\.\.\/lib\/seo\.js"/.test(page), "the shared SEO module stays out of the page (it would become an eager shell chunk)");
  assert.doesNotMatch(page, /\.(insert|update|upsert|delete|rpc)\(|supabase|fetch\(/);
  assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}\b/);
  assert.doesNotMatch(css, /rgba?\(|hsla?\(/);
  assert.match(page, /r29-btn/);
  assert.doesNotMatch(page, /style=\{\{[^}]*(?:background|borderRadius|color)/);
});

test("the three static works are byte-identical to the reviewed sources recorded in the manifest", () => {
  const manifest = JSON.parse(read("docs/reviews/design-compare-preview-20261204/MANIFEST.json"));
  assert.equal(manifest.works.length, 3);
  let files = 0;
  for (const work of manifest.works) {
    for (const [rel, sha] of Object.entries(work.sha256)) {
      const file = path.join(designs, work.folder, rel);
      assert.equal(crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex"), sha, `${work.folder}/${rel} was changed`);
      files++;
    }
    const onDisk = fs.readdirSync(path.join(designs, work.folder), { recursive: true, withFileTypes: true }).filter(entry => entry.isFile()).length;
    assert.equal(onDisk, Object.keys(work.sha256).length, `${work.folder}: a file was added or removed`);
  }
  assert.ok(files === 77, "the manifest covers every file of the three works");
});

test("the Post work is the real code of the exact reviewed lineage, not a copy", () => {
  for (const file of ["src/lib/research/realityMapHero2029.js", "src/lib/research/realityMapLiveUnits2029.js", "src/pages/post2029-reality-map-units.css"])
    assert.ok(fs.existsSync(file), `${file} is part of the candidate`);
  const manifest = JSON.parse(read("docs/reviews/design-compare-preview-20261204/MANIFEST.json"));
  assert.equal(manifest.posts.head, "0ee825cc18c8");
});
