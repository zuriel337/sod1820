// ZURIEL 23.12.2026: serif Hebrew lettering (Frank Ruhl and its kind) is not wanted anywhere on the site, and it kept coming back with new
// designs. Every text stack in the shipped source ends in a sans family; this fails the moment a serif face is named again.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
const files = dir => readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? files(join(dir, entry.name))
  : /\.(css|jsx?|mjs)$/.test(entry.name) && !/\.test\./.test(entry.name) ? [join(dir, entry.name)] : []);
const NAMED = /Frank ?Ru[eh]+l|David Libre|Guttman|Noto Serif|Suez One|Bellefair|Times New Roman|Georgia\b\s*['",]/i;
const GENERIC = /(?:font(?:-family|Family)?\s*[:=][^;{}\n]*|px\s+)(?<![-\w])serif\b/i;
// The mail stack guard names these faces in order to refuse them; the post stylesheet names them in order to replace them.
const REFUSES = /\[style\*="/;

export const serifLines = text => text.split("\n").map((line, index) => [index + 1, line])
  .filter(([, line]) => !REFUSES.test(line) && (NAMED.test(line) || GENERIC.test(line))).map(([number]) => number);

test("the detector sees a serif face and leaves the site's own stacks alone", () => {
  for (const bad of [`h1{font-family:"Noto Serif Hebrew",serif}`, "ctx.font = `700 ${size}px serif`", `font:600 20px Frank,serif`, `fontFamily: "'Frank Ruhl Libre', serif"`]) assert.deepEqual(serifLines(bad), [1], bad);
  for (const good of [`font-family:Rubik,Arial,sans-serif`, "ctx.font = `700 ${size}px ${TYPEFACE.ui}`", `fontFamily: "'Rubik',Arial,sans-serif"`]) assert.deepEqual(serifLines(good), [], good);
});

test("no shipped style or component names a serif Hebrew face", () => {
  // src/data holds the words of source books, not styling.
  const found = files("src").filter(path => !path.startsWith(join("src", "data"))).flatMap(path => serifLines(readFileSync(join(ROOT, path), "utf8")).map(line => `${path}:${line}`));
  assert.deepEqual(found, []);
});

test("old post bodies that carry a serif face inline are shown in the reading face", () => {
  const css = readFileSync(join(ROOT, "src/pages/post2029-reading.css"), "utf8");
  assert.match(css, /\.sod29-reading-source :is\(\[style\*="Frank"\][^)]*\)\{font-family:inherit!important\}/);
});
