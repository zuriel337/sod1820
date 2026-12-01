// PERSONAL_AREA_ROYAL_LOOK_337 — two looks for the Personal Area only, one system.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PERSONAL_LOOKS, PERSONAL_LOOK_DEFAULT, PERSONAL_LOOK_KEY, normalizePersonalLook, personalLook } from "../src/lib/userCenter/personalLook2029.js";

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const css = read("src/components/experience2029/personalLook2029.css");

const memory = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), m }; };

test("the look is chosen by ?look=a|b, remembered, and defaults to one of the two", () => {
  assert.deepEqual(PERSONAL_LOOKS, ["warm", "sapphire"]);
  assert.ok(PERSONAL_LOOKS.includes(PERSONAL_LOOK_DEFAULT));
  assert.equal(normalizePersonalLook("A"), "warm");
  assert.equal(normalizePersonalLook("ב"), "sapphire");
  assert.equal(normalizePersonalLook("purple"), null);
  const store = memory();
  assert.equal(personalLook({ search: "", store }), PERSONAL_LOOK_DEFAULT);
  assert.equal(personalLook({ search: "?look=b", store }), "sapphire");
  assert.equal(store.m.get(PERSONAL_LOOK_KEY), "sapphire");
  assert.equal(personalLook({ search: "", store }), "sapphire", "remembered in this browser");
  assert.equal(personalLook({ search: "?look=x", store: { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); } } }), PERSONAL_LOOK_DEFAULT, "blocked storage never breaks the page");
});

test("scope: only the two personal-area roots carry the look; nothing outside the area is styled", () => {
  assert.match(read("src/components/experience2029/PersonalHome2029.jsx"), /data-pa29-look=\{look\}/);
  assert.match(read("src/components/contributor2029/WriterPersonalViews2029.jsx"), /className="wp-layout r29"[^>]*data-pa29-look=\{look\}/);
  for (const rule of css.replace(/\/\*[\s\S]*?\*\//g, "").split("}").map(r => r.split("{")[0].trim()).filter(Boolean)) {
    if (rule.startsWith("@") || /^(from|to|\d)/.test(rule)) continue;
    assert.match(rule, /\.pa29|\.wp-layout|\.wp-kicker|\.wp-ornament/, `selector stays inside the personal area: ${rule}`);
  }
});

test("one system: no new colour literal — every value is a mix of canonical --s29 / --r29 roles", () => {
  const code = css.replace(/\/\*[\s\S]*?\*\//g, "");
  assert.doesNotMatch(code, /#[0-9a-f]{3,8}\b/i, "no hex literal");
  assert.doesNotMatch(code, /\brgba?\(/i, "no rgb literal");
  assert.match(code, /--s29-brand-gold/); assert.match(code, /--s29-brand-sapphire/); assert.match(code, /--s29-warm-accent/);
  // The approved main action stays royal blue (Design V2 §14.2) in both looks.
  const views = read("src/components/contributor2029/WriterPersonalViews2029.jsx");
  assert.match(views, /wp-btn wp-primary r29-btn is-primary/);
  assert.doesNotMatch(views, /className="wp-btn"/, "every personal-area button is the Royal family");
  // The frame reset ".sod29-root button{font:inherit}" no longer flattens the Royal button inside the area.
  assert.match(code, /\.pa29\[data-pa29-look\] \.r29-btn\{font:700 15px/);
});

test("speed: the look CSS is imported only by the lazy personal-area components, never by the shell", () => {
  for (const shell of ["src/App2029.jsx", "src/components/experience2029/SystemFrame2029.jsx", "src/components/experience2029/Sod2029Shell.jsx"]) assert.doesNotMatch(read(shell), /personalLook2029/);
});
