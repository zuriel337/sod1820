import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { CALCULATOR_PRO_SEO, CALCULATOR_PRO_EXPLAINER } from "../src/lib/research/calculatorProSeo2029.js";
import { COMMUNITY_CALCULATOR_SEO } from "../src/lib/research/communityCalculatorSeo2029.js";
import { SITE_NAME } from "../src/lib/seo.js";
import { firstWordsHtml2029, firstWordsStaticFacts2029 } from "../public-reading-deploy/first-words.js";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const SITE = ` · ${SITE_NAME}`;

test("both calculators open with the phrase people search, fit a result line, and are told apart by what follows", () => {
  for (const seo of [CALCULATOR_PRO_SEO, COMMUNITY_CALCULATOR_SEO]) {
    assert.ok(seo.title.startsWith("מחשבון גימטריה"), seo.title);
    assert.ok(seo.heading.startsWith("מחשבון גימטריה"), seo.heading);
    assert.ok(seo.description.startsWith("מחשבון גימטריה"), seo.description);
    assert.ok((seo.title + SITE).length <= 70, `${seo.title} (${(seo.title + SITE).length})`);
    assert.ok(seo.description.length >= 110 && seo.description.length <= 160, `${seo.description.length}`);
    assert.doesNotMatch(seo.title + seo.description, /SOD1820|סוד ?1820$/, "the site name is appended once, by the renderer");
    // no internal words, and no feature the page does not have
    assert.doesNotMatch(JSON.stringify(seo), /2029|קנוני|מנוע|פנקס|מצב מורחב|קיר הגימטריה|\bAI\b|בינה מלאכותית|8 שיטות/);
  }
  assert.notEqual(CALCULATOR_PRO_SEO.title, COMMUNITY_CALCULATOR_SEO.title);
  // ZURIEL 10.12.2026: the title is "מחשבון גימטריה — חישוב מקצועי בכל השיטות"; the heading and the description keep "מחשבון גימטריה מקצועי".
  assert.equal(CALCULATOR_PRO_SEO.title, "מחשבון גימטריה — חישוב מקצועי בכל השיטות");
  for (const text of [CALCULATOR_PRO_SEO.heading, CALCULATOR_PRO_SEO.description]) {
    assert.match(text, /^מחשבון גימטריה מקצועי/);
  }
  assert.match(COMMUNITY_CALCULATOR_SEO.description, /הקהילה/);
  assert.match(read("src/pages/CalculatorPro2029Page.jsx"), /to="\/community\/calculator">מחשבון הקהילה/);
  assert.match(read("src/pages/CommunityCalculator2029Page.jsx"), /to="\/gematria">למחשבון הגימטריה המקצועי/);
  const communityDocument = firstWordsHtml2029(firstWordsStaticFacts2029("/community/calculator"));
  assert.match(communityDocument, /<a href="\/gematria">מחשבון גימטריה מקצועי<\/a>/);
  assert.match(COMMUNITY_CALCULATOR_SEO.title, /לשמות/, "the community calculator owns the names searches");
  assert.doesNotMatch(CALCULATOR_PRO_SEO.title, /לשמות/, "the main calculator owns the general search");
});

test("the main calculator's server, page, shared-result page and first words read the one source", () => {
  const og = read("api/og.js");
  const branch = og.slice(og.indexOf("One wording for the server, the page and the first words"), og.indexOf("} else if (key === '/research')"));
  assert.match(branch, /title = CALCULATOR_PRO_SEO\.title \+ " · " \+ SITE_NAME;/);
  assert.match(branch, /desc = CALCULATOR_PRO_SEO\.description;/);
  for (const page of ["src/pages/CalculatorPro2029Page.jsx", "src/pages/Calculator2029Page.jsx"]) {
    const source = read(page);
    assert.match(source, /title: CALCULATOR_PRO_SEO\.title,/, page);
    assert.match(source, /description: CALCULATOR_PRO_SEO\.description,/, page);
  }
  // the page's heading is the shell title (the shell renders it as the page's H1); this test still looked for the retired inline <h1> (stale since the shell moved it)
  assert.match(read("src/pages/CalculatorPro2029Page.jsx"), /title=\{CALCULATOR_PRO_SEO\.heading\}/);
  assert.match(read("public-reading-deploy/first-words.js"), /<h1>\$\{esc\(CALCULATOR_PRO_SEO\.heading\)\}<\/h1><p>\$\{esc\(CALCULATOR_PRO_SEO\.lead\)\}<\/p>/);
});

test("no page hands applySeo a title that already carries the site name (it appends it: \"... · SOD1820 · SOD1820\", live 20.11.2026)", () => {
  const files = execFileSync("git", ["ls-files", "src"], { encoding: "utf8" }).split("\n").filter(file => /\.(jsx?|mjs)$/.test(file));
  const offenders = [];
  for (const file of files) {
    const source = readFileSync(new URL("../" + file, import.meta.url), "utf8");
    for (const match of source.matchAll(/applySeo\(\{[^}]*?\btitle: "([^"]*)"/gs)) if (/[·|—–] (?:SOD ?1820|סוד ?1820(?: כי לה[׳'] המלוכה)?)$/.test(match[1])) offenders.push(`${file}: ${match[1]}`);
  }
  assert.deepEqual(offenders, []);
});

test("no internal \"2029\" in what Google or a reader sees: titles, descriptions, preview cards, screen-reader labels", () => {
  const files = execFileSync("git", ["ls-files", "src", "api", "public-reading-deploy"], { encoding: "utf8" }).split("\n").filter(file => /\.(jsx?|mjs)$/.test(file) && !/\.test\.|\/dist\//.test(file));
  const offenders = [];
  for (const file of files) {
    const source = readFileSync(new URL("../" + file, import.meta.url), "utf8");
    for (const match of source.matchAll(/(?:title|description|desc|aria-label|w|sub|cap)\s*[:=]\s*(["'`])([^"'`]*?)\1/g)) {
      const text = match[2];
      if (/[\u0590-\u05FF]|SOD1820/.test(text) && /(SOD1820|סוד 1820|[\u0590-\u05FF])\s*2029\b|\b2029\s*(—|·)/.test(text)) offenders.push(`${file}: ${text}`);
    }
  }
  assert.deepEqual(offenders, []);
});

test("the main calculator shows no \"סידורי\" method and has no advanced mode (ZURIEL 21.11.2026)", () => {
  const page = read("src/pages/CalculatorPro2029Page.jsx");
  assert.match(page, /const HIDDEN_METHOD_KEYS = new Set\(\["סידורי"\]\);/);
  assert.match(page, /\.filter\(\(method\) => !HIDDEN_METHOD_KEYS\.has\(method\.methodKey\)\)/, "every view reads the filtered rows");
  assert.doesNotMatch(page, /\badvanced\b|setAdvanced|"מתקדם"|סגור מתקדם|next\.set\("mode", "adv"\)/);
  assert.doesNotMatch(page, /מצב מתקדם/);
  assert.doesNotMatch(read("src/lib/research/communityCalculatorSeo2029.js"), /הסידורי/, "the explanation no longer names it");
});

test("the main calculator's first words explain the main calculator, not the community one", () => {
  const proDocument = firstWordsHtml2029(firstWordsStaticFacts2029("/gematria"));
  assert.ok(proDocument.includes(`<h1>${CALCULATOR_PRO_SEO.heading}</h1>`));
  for (const paragraph of CALCULATOR_PRO_EXPLAINER.paragraphs) assert.ok(proDocument.includes(paragraph), paragraph);
  // the community explainer says the other methods "are in the professional calculator": false on the professional calculator itself
  assert.doesNotMatch(proDocument, /נמצאים במחשבון המקצועי|ארבע השיטות המרכזיות/);
  assert.match(proDocument, /<a href="\/community\/calculator">/, "the main calculator links to the community one");
  // only what the page does today (the letters, the methods, the verified phrases of the same value): no AI, no saving, no verse search
  assert.doesNotMatch(JSON.stringify(CALCULATOR_PRO_EXPLAINER), /\bAI\b|בינה מלאכותית|שמירה|פסוקים/);
});

test("public pages that mean the general calculator link to /gematria, not to the unindexed /2029/gematria preview address", () => {
  // /2029/gematria answers with X-Robots-Tag noindex,nofollow,noarchive (vercel.json): a link to it spends the page's link on an address
  // Google is told to leave. The home calculator preview and the learning area (open to search since 20.11.2026) link to the indexable address.
  assert.doesNotMatch(read("src/components/experience2029/HomeLiving2029.jsx"), /\/2029\/gematria/);
  assert.match(read("src/components/experience2029/HomeLiving2029.jsx"), /"\/gematria"/);
  assert.doesNotMatch(read("src/lib/research/beitMidrashLearningProjection.js"), /\/2029\/gematria/);
});
