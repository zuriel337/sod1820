import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const world = fs.readFileSync("src/pages/World2029Page.jsx", "utf8");
const types = fs.readFileSync("src/components/research/WorldKnowledgeTypes2029.jsx", "utf8");
const curation = fs.readFileSync("src/lib/research/curationProjection2029.js", "utf8");
const entityHub = fs.readFileSync("src/lib/research/entityHubProjection.js", "utf8");
const publicLibrary = fs.readFileSync("src/lib/research/publicLibraryContinuity2029.js", "utf8");

test("World loads the type browser lazily and only in its selected view", () => {
  assert.match(world, /React\.lazy\(\(\) => import\("\.\.\/components\/research\/WorldKnowledgeTypes2029\.jsx"\)\)/);
  assert.match(world, /activeView === WORLD_LANDING_VIEW\.EXPLORE \? <React\.Suspense/);
  assert.match(types, /useEffect\(\(\) => \{[\s\S]*loadKind\(kind\)/);
});

test("language and entity shelves reuse the canonical Explorer reader", () => {
  assert.match(types, /fetchExplorerFacetPage/);
  assert.match(types, /language_bridge/);
  assert.match(types, /foreign_word/);
  assert.doesNotMatch(types, /from\(["']nodes["']\)|from\(["']language_links["']\)/);
});

test("number browsing separates Human-Gate anchors from recently added active numbers", () => {
  assert.match(types, /fetchCurationCatalog2029/);
  assert.match(types, /label: "מספרים נבחרים"/);
  assert.match(types, /label: "נוספו לאחרונה"/);
  assert.match(types, /curationCatalog\?\.anchors/);
  assert.match(types, /kind === WORLD_KNOWLEDGE_KIND\.NUMBERS \? fetchCurationCatalog2029\(\)/);
  assert.match(types, /הבחירה היא אוצרות, לא ציון אמת/);
  assert.match(curation, /eq\("is_active", true\)/);
  assert.match(curation, /item\.kind === "gold_anchor" \|\| item\.kind === "crown_anchor"/);
  assert.doesNotMatch(types, /const\s+(FEATURED|SELECTED)_NUMBERS\s*=/);
});

test("cipher shelf reads public publications across sources without importing drafts", () => {
  assert.match(types, /fetchPublicLibrary2029\(\{ limit: 12 \}\)/);
  assert.doesNotMatch(types, /getDraftMatrices|getResearchMatrices|getMyMatrices/);
  const reader = publicLibrary.slice(publicLibrary.indexOf("export function publicLibraryQuery2029"), publicLibrary.indexOf("export async function readPublicLibraryRows2029"));
  assert.match(reader, /\.\.\.centralCipherPublication/);
  assert.match(types, /to=\{savedMatrixWorkspaceHref\(row\)\}/);
  assert.doesNotMatch(reader, /source\.neq\.research/);
});

test("media shelf uses one bounded public World projection and preserves source identity", () => {
  assert.match(types, /fetchPublicWorldMediaPage\(\{ limit: 12 \}\)/);
  assert.match(types, /CanonicalMediaFigure2029/);
  assert.match(types, /item\.sourceRef/);
  assert.doesNotMatch(types, /from\(["']gallery_images["']\)|supabase/);
  const reader = entityHub.slice(entityHub.indexOf("export async function fetchPublicWorldMediaPage"), entityHub.indexOf("export async function fetchEntityTypeDefinition"));
  assert.match(reader, /eq\("published", 1\)/);
  assert.match(reader, /eq\("min_tier", 0\)/);
  assert.match(reader, /curator_hidden\.is\.null,curator_hidden\.eq\.false/);
  assert.match(reader, /MEDIA_RELATION_KIND\.PUBLIC_CATALOG/);
  assert.doesNotMatch(reader, /\.(insert|update|upsert|delete)\(/);
});

test("spatial shelf labels the six curated models as a selection rather than the full corpus", () => {
  assert.match(types, /מבנים מאוצרים/);
  assert.match(types, /completeCorpus === false/);
  assert.match(types, /אינם מוצגים כאן כאילו אושרו/);
});

test("the type browser does not turn quality, OCR or publication into one truth score", () => {
  const cipherShelf = types.slice(types.indexOf("function CipherShelf"), types.indexOf("function LanguageShelf"));
  assert.doesNotMatch(cipherShelf, /quality|rarity|verified/);
  assert.match(types, /אינה הופכת OCR או כיתוב לממצא מאומת/);
  assert.doesNotMatch(types, /truthScore|truth_score|אמת:\s*\d/);
});
