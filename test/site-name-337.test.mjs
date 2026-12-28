import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SITE_BRAND, SITE_NAME, PUBLIC_HOME_SEO, composeSeoTitle } from "../src/lib/seo.js";
import { COMMUNITY_CHAT_SEO_TITLE } from "../src/lib/research/communityChatSeo2029.js";
import { siteLinkById } from "../supabase/functions/_shared/siteLinkRegistry.js";

// ZURIEL 28.12.2026 (journal 4af9eb65): the full official name is "סוד 1820 כי לה׳ המלוכה", the same everywhere the site names itself.
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const FULL = "סוד 1820 כי לה׳ המלוכה";

test("one full name, one short name, and the page title ends with the short one", () => {
  assert.equal(SITE_BRAND, FULL);
  assert.ok(SITE_BRAND.startsWith(SITE_NAME));
  assert.equal(composeSeoTitle("העולם"), `העולם · ${SITE_NAME}`);
  assert.ok(PUBLIC_HOME_SEO.fullTitle.startsWith(FULL));
  assert.ok(COMMUNITY_CHAT_SEO_TITLE.endsWith(FULL));
});

test("the browser, the server document and the installed app take the same name", () => {
  const seo = read("src/lib/seo.js"), og = read("api/og.js"), app = JSON.parse(read("public/site.webmanifest"));
  assert.match(seo, /"og:site_name", SITE_BRAND/);
  assert.match(og, /import \{[^}]*SITE_BRAND[^}]*SITE_NAME[^}]*\} from "\.\.\/src\/lib\/seo\.js"/, "the server has no name of its own");
  assert.match(og, /og:site_name" content="\$\{SITE_BRAND\}"/);
  assert.equal(app.name, FULL);
  assert.equal(app.short_name, SITE_NAME);
  assert.ok(read("src/components/experience2029/Footer2029.jsx").includes(FULL));
});

test("the older forms of the name are gone from the places that name the site", () => {
  for (const path of ["src/lib/seo.js", "api/og.js", "public/site.webmanifest", "src/lib/research/communityChatSeo2029.js", "src/lib/research/communityCalculatorSeo2029.js", "src/components/NameMultiSearch.jsx"]) {
    assert.doesNotMatch(read(path), /כי לה['׳] המלוכה — סוד 1820|· SOD1820/, path);
  }
});

test("the accessibility statement is a public page, reached from every page end, and claims no conformity", () => {
  const link = siteLinkById("accessibility");
  assert.deepEqual([link.href, link.defaultState, link.footer.group], ["/accessibility", "public", "info"]);
  assert.match(read("api/sitemap.js"), /loc: '\/accessibility'/);
  const page = read("src/pages/AccessibilityStatementPage.jsx");
  assert.match(page, /אין כאן הצהרה על עמידה בתקן/);
  assert.doesNotMatch(page, /5568|WCAG|עומד בתקן|עומד בדרישות|תואם לתקן/, "nothing that was not proven");
  assert.match(page, /openIssueReport\(\)/, "the site's one contact form");
  assert.doesNotMatch(page, /@|mailto:|tel:/, "no private address in the page");
});
