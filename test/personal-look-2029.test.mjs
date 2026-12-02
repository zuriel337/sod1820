// PERSONAL_AREA_ROYAL_LOOK_337 — the Personal Area has ONE look (ב׳ sapphire + gold, ZURIEL 2.12.2026), one system.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PERSONAL_LOOK, personalLook } from "../src/lib/userCenter/personalLook2029.js";

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const css = read("src/components/experience2029/personalLook2029.css");

test("one look: sapphire + gold, no review switch, no stored setting", () => {
  assert.equal(PERSONAL_LOOK, "sapphire");
  assert.equal(personalLook(), "sapphire");
  assert.equal(personalLook({ search: "?look=a" }), "sapphire", "the old review query no longer changes anything");
  const code = read("src/lib/userCenter/personalLook2029.js");
  assert.doesNotMatch(code, /localStorage|URLSearchParams|PERSONAL_LOOK_KEY|warm/, "no switch and no remembered choice");
  assert.doesNotMatch(css, /data-pa29-look="warm"/, "the other alternative is gone from the stylesheet");
});

test("scope: only the two personal-area roots carry the look; nothing outside the area is styled", () => {
  assert.match(read("src/components/experience2029/PersonalHome2029.jsx"), /data-pa29-look="sapphire"/);
  assert.match(read("src/components/contributor2029/WriterPersonalViews2029.jsx"), /className="wp-layout r29"[^>]*data-pa29-look="sapphire"/);
  assert.equal(PERSONAL_LOOK, "sapphire", "the literal on the two roots is the documented look");
  for (const f of ["src/components/experience2029/PersonalHome2029.jsx", "src/components/contributor2029/WriterPersonalViews2029.jsx"]) assert.doesNotMatch(read(f), /personalLook2029\.js/, "no JS module import: a second importer would add a chunk to the entry preload map");
  for (const rule of css.replace(/\/\*[\s\S]*?\*\//g, "").split("}").map(r => r.split("{")[0].trim()).filter(Boolean)) {
    if (rule.startsWith("@") || /^(from|to|\d)/.test(rule)) continue;
    assert.match(rule, /\.pa29|\.wp-layout|\.wp-kicker|\.wp-ornament/, `selector stays inside the personal area: ${rule}`);
  }
});

test("one system: no new colour literal — every value is a mix of canonical --s29 / --r29 roles (the Royal registry is not edited)", () => {
  const code = css.replace(/\/\*[\s\S]*?\*\//g, "");
  assert.doesNotMatch(code, /#[0-9a-f]{3,8}\b/i, "no hex literal");
  assert.doesNotMatch(code, /\brgba?\(/i, "no rgb literal");
  assert.match(code, /--s29-brand-gold/); assert.match(code, /--s29-brand-sapphire/);
  const views = read("src/components/contributor2029/WriterPersonalViews2029.jsx");
  assert.match(views, /wp-btn wp-primary r29-btn is-primary/);
  assert.match(code, /\.pa29\[data-pa29-look\] \.r29-btn\{font:700 15px/);
});

test("speed: the look CSS is imported only by the lazy personal-area components, never by the shell", () => {
  for (const shell of ["src/App2029.jsx", "src/components/experience2029/SystemFrame2029.jsx", "src/components/experience2029/Sod2029Shell.jsx"]) assert.doesNotMatch(read(shell), /personalLook2029/);
});
