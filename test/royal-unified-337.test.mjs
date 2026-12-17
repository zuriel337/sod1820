import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = (p) => fs.readFileSync(p, "utf8");
const code = (p) => read(p).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

test("experience mode store: royal default, observatory persists, invalid falls back, attribute follows", async () => {
  const data = new Map();
  const attrs = new Map();
  globalThis.localStorage = { getItem: (k) => (data.has(k) ? data.get(k) : null), setItem: (k, v) => data.set(k, String(v)) };
  globalThis.document = { documentElement: { setAttribute: (k, v) => attrs.set(k, v) } };
  const mod = await import(`../src/lib/experiencePreset2029.js?case=${Math.random()}`);
  assert.equal(mod.getExperienceMode(), "royal");
  assert.equal(attrs.get("data-experience-2029"), "royal");
  mod.setExperienceMode("observatory");
  assert.equal(data.get("sod2029:experience-mode"), "observatory");
  assert.equal(attrs.get("data-experience-2029"), "observatory");
  mod.setExperienceMode("nonsense");
  assert.equal(mod.getExperienceMode(), "royal");
  delete globalThis.localStorage; delete globalThis.document;
});

test("the experience mode is independent of the lighting preset and never starts work", () => {
  const store = code("src/lib/experiencePreset2029.js");
  assert.doesNotMatch(store, /themePreset2029|supabase|fetch\(|navigate|rpc\(/, "presentation preference only");
  const palace = code("src/components/experience2029/MyPalace2029.jsx");
  assert.match(palace, /setExperienceMode/); assert.match(palace, /setThemePreset/);
  assert.doesNotMatch(palace, /supabase|fetch\(|useNavigate|applySeo|localStorage/, "writes only through the two existing preference owners");
});

test("number page and calculator read the one site-wide mode (the local style switch is replaced)", () => {
  const number = read("src/pages/Number2029Page.jsx");
  assert.match(number, /useExperienceMode\(\)/);
  assert.doesNotMatch(number, /<RoyalLooks\b/); assert.doesNotMatch(number, /sod29\.number\.look/);
  const calc = read("src/pages/CalculatorPro2029Page.jsx");
  assert.match(calc, /data-rf-look=\{experienceLook\}/);
});

test("speed law: the observatory layer is a lazy stylesheet and the palace lives in the lazy More panel", () => {
  const store = read("src/lib/experiencePreset2029.js");
  assert.match(store, /import\("\.\.\/components\/experience2029\/experienceObservatory2029\.css"\)/);
  const frame = read("src/components/experience2029/SystemFrame2029.jsx");
  assert.doesNotMatch(frame, /experiencePreset2029|MyPalace2029|experienceObservatory2029/, "no new static import in the frame");
  const more = read("src/components/experience2029/MorePanel2029.jsx");
  assert.match(more, /<MyPalace2029 \/>/);
  assert.match(frame, /React\.lazy\(\(\) => import\("\.\/MorePanel2029\.jsx"\)\)/);
  assert.match(read("src/lib/themePreset2029.js"), /import "\.\/experiencePreset2029\.js";/);
});

test("roles only: the new stylesheets introduce no literal colour", () => {
  for (const f of ["src/components/experience2029/experienceObservatory2029.css", "src/components/experience2029/myPalace2029.css", "src/pages/royalFoundationPreview2029.css"]) {
    assert.deepEqual(read(f).match(/#[0-9a-fA-F]{3,8}\b/g) || [], [], `${f} must use the canonical roles only`);
  }
});

test("the live component library is preview-only, noindex and lists the real owners that exist", () => {
  const app = read("src/App2029.jsx");
  assert.match(app, /VITE_ROYAL_FOUNDATION_PREVIEW === "true"/);
  assert.match(app, /\{royalFoundationPreviewEnabled && <Route path="\/2029\/royal-foundation"/);
  const page = read("src/pages/RoyalFoundationPreview2029Page.jsx");
  assert.match(page, /noindex: true/);
  for (const m of page.matchAll(/owner: "([^"]+)"/g)) assert.ok(fs.existsSync(m[1]), `library owner ${m[1]} must exist`);
});

test("canonical AI labels and names are untouched by the design work", () => {
  for (const f of ["src/components/gematria2029/CalculatorAiAnalysis2029.jsx", "src/components/number2029/NumberAiAnalysis2029.jsx"]) assert.doesNotMatch(read(f), /בינה מלכותית/);
});
