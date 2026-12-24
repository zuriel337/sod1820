// Package 16, second scope: the lists of posts, writers, sources and ciphers stand open on the page (Design V2 §14.17).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = (file) => readFileSync(new URL(`../src/pages/${file}`, import.meta.url), "utf8");
const rule = (css, selector) => {
  const line = css.split("\n").find((text) => { const at = text.indexOf(`${selector}{`); return at !== -1 && !/[:[]/.test(text.slice(0, at)); });
  assert.ok(line, `${selector} is styled`);
  const at = line.indexOf(`${selector}{`);
  return line.slice(at, line.indexOf("}", at));
};

test("an item of a list is open on the page: the picture carries the frame, not a box around everything", () => {
  for (const [file, item, picture] of [
    ["posts2029.css", ".sod29-posts-series-card", ".sod29-posts-series-image"],
    ["posts2029.css", ".sod29-library-post-card", ".sod29-library-post-visual"],
    ["publicContinuity2029.css", ".continuity-source-card", ".continuity-source-cover"],
    ["publicContinuity2029.css", ".continuity-person-card", ".continuity-person-avatar"],
    ["publicLibraryContinuity2029.css", ".public-library29-card", ".public-library29-card-art"],
  ]) {
    const css = read(file);
    assert.doesNotMatch(rule(css, item), /background:var\(--s29-panel\)|border:1px|border-radius/, item);
    assert.match(rule(css, picture), /border:1px solid color-mix\(in srgb,var\(--s29-brand-gold\)/, picture);
  }
  assert.doesNotMatch(rule(read("posts2029.css"), ".sod29-posts-library-hero"), /var\(--s29-panel\)|border:1px/);
});

test("a select and a details row show the palace arrow, not the browser's", () => {
  for (const [file, selector] of [["posts2029.css", ".sod29-lecture-facet-controls select"], ["publicLibraryContinuity2029.css", ".public-library29-sort select"]]) {
    const css = rule(read(file), selector);
    assert.match(css, /appearance:none/); assert.match(css, /var\(--s29-brand-gold\)/); assert.match(css, /min-height:44px/);
  }
  const library = read("publicLibraryContinuity2029.css");
  assert.match(rule(library, ".public-library29-locator summary"), /list-style:none/);
  assert.match(library, /\.public-library29-locator summary::-webkit-details-marker\{display:none\}/);
});

test("keyboard focus and reduced motion stay", () => {
  assert.match(read("posts2029.css"), /summary:focus-visible\{outline:2px/);
  assert.match(read("publicContinuity2029.css"), /:is\(a,button,input\):focus-visible\{outline:2px/);
  assert.match(read("publicLibraryContinuity2029.css"), /:is\(button,input,a,summary\):focus-visible\{outline:3px/);
  for (const file of ["posts2029.css", "publicLibraryContinuity2029.css"]) assert.match(read(file), /prefers-reduced-motion:reduce/);
});
