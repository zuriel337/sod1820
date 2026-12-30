import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";

const at = (path) => new URL(`../${path}`, import.meta.url);
const read = (path) => readFileSync(at(path), "utf8");
const scroll = read("src/components/research/WorldScroll2029.jsx"), css = read("src/components/research/worldScroll2029.css"), page = read("src/pages/World2029Page.jsx");

test("the scroll is decoration only: no word, link or data in it", () => {
  assert.match(scroll, /aria-hidden="true"/);
  assert.doesNotMatch(scroll, /<(a|Link|button|p|h\d|span)\b|fetch|useContext|supabase/i);
  const words = scroll.replace(/^\/\/.*$/gm, "");
  assert.doesNotMatch(words, /[֐-׿]/);
});

test("the words never wait for the scroll, and it opens once, by transform only, behind them", () => {
  assert.match(css, /\.ws29\{position:absolute;z-index:-1;[^}]*pointer-events:none/);
  const frames = [...css.matchAll(/@keyframes ws29-[a-z]+\{from\{([^}]*)\}\}/g)].map(([, rule]) => rule);
  assert.equal(frames.length, 2);
  for (const rule of frames) assert.match(rule, /^transform:translateX\(/);
  assert.match(css, /prefers-reduced-motion:no-preference[\s\S]*ws29-out/);
  assert.doesNotMatch(css, /animation:[^;}]*infinite/);
});

test("colours are the palette's roles", () => {
  assert.doesNotMatch(css.replace(/url\([^)]*\)/g, ""), /#[0-9a-f]{3,8}\b/i);
});

test("the ornament is light", () => {
  const files = readdirSync(at("src/components/research/worldScroll")), bytes = files.reduce((sum, name) => sum + statSync(at(`src/components/research/worldScroll/${name}`)).size, 0);
  assert.ok(files.every((name) => name.endsWith(".svg")));
  assert.ok(bytes < 24_000, `${bytes} bytes`);
});

test("a scale link says how many times apart its two numbers really are", () => {
  const body = page.match(/const RELATION_LABELS[\s\S]*?\}\);/)[0] + page.match(/function relationLabel\([\s\S]*?\n\}/)[0];
  const relationLabel = new Function(`${body}; return relationLabel;`)();
  assert.equal(relationLabel("scale_x10", "16", "160"), "קשר של ×10");
  assert.equal(relationLabel("scale_x10", "1600", "16"), "קשר של ×100");
  assert.equal(relationLabel("scale_x10", "14", "14000"), "קשר של ×1000");
  assert.equal(relationLabel("scale_x10", "16"), "קשר של שינוי קנה־מידה");
  assert.equal(relationLabel("equals"), "שוויון");
});

test("the place kept for a section is given back when its answer is short or failed", () => {
  for (const held of [".sod29-world-featured-connections", "div:has(>#world-public-updates)"]) assert.ok(css.includes(`& >${held}:not([data-short]){min-block-size:var(--ws-`), held);
  const short = new Function(`return ${page.match(/const shortAnswer = (.+);/)[1]}`)();
  assert.equal(short(false, false, null, [], 4), undefined, "not asked yet");
  assert.equal(short(true, true, null, [], 4), undefined, "still loading");
  assert.equal(short(true, false, null, [1, 2, 3, 4], 4), undefined, "the usual answer keeps the place, so nothing moves");
  assert.equal(short(true, false, null, [1], 4), "");
  assert.equal(short(true, false, new Error("x"), [], 4), "");
  assert.match(page, /shortAnswer\(wantsUpdates, landing\.discoveryLoading \|\| !\(landing\.discovery \|\| landing\.discoveryError\)/, "before the request leaves there is no answer yet");
});
