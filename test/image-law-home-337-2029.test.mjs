import test, { after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import { rm } from "node:fs/promises";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

// IMAGE LAW on the Home (ZURIEL 2.12.2026): a small card carries a small prepared image; it never falls back to the original (a 1,536 px original in a 209 px card cost 143 KB);
// the original stays whole for the primary image and the reading view; a slide that is not on show holds no image. This is the regression gate: it fails when a Home image surface
// regains an original-image fallback, so the problem cannot return in future Posts, series, galleries, windows or updates. (Real downloaded bytes were measured in a browser:
// docs/reviews/home-close-337-20261202/README.md.)
const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const original = "https://x.supabase.co/storage/v1/object/public/media/sod1820/agent/2029/image/2026/11/eilat/earthquake-original.jpg";
const outfile = resolve(`.test-image-law-${process.pid}.mjs`);
await build({ entryPoints: [resolve("src/components/experience2029/CanonicalMediaImage2029.jsx")], bundle: true, platform: "node", format: "esm", outfile, external: ["react"], loader: { ".css": "empty", ".jsx": "jsx" } });
const { default: CanonicalMediaImage2029 } = await import(pathToFileURL(outfile));
after(async () => { await rm(outfile, { force: true }); });
const srcOf = props => { const match = /<img[^>]* src="([^"]*)"/.exec(renderToStaticMarkup(React.createElement(CanonicalMediaImage2029, props))); return match ? match[1].replaceAll("&amp;", "&") : null; };

test("a card image is the ready thumbnail, else a bounded rendition, never the original", () => {
  assert.equal(srcOf({ item: { thumbUrl: "https://x.supabase.co/storage/v1/object/public/media/a/derivatives/thumb.jpg", imageUrl: original } }), "https://x.supabase.co/storage/v1/object/public/media/a/derivatives/thumb.jpg", "the prepared thumbnail wins");
  const rendition = srcOf({ item: { imageUrl: original } });
  assert.match(rendition, /\/storage\/v1\/render\/image\/public\/media\/.*width=480/);
  assert.doesNotMatch(rendition, /\/object\/public\//, "the card never receives the object itself");
  assert.match(srcOf({ item: { imageUrl: original }, thumbnail: true }), /width=160/, "a thumbnail slot gets the smallest rendition");
  assert.equal(srcOf({ item: { imageUrl: "https://elsewhere.example/a.jpg" } }), "https://elsewhere.example/a.jpg", "an external image is not ours to transform");
});

test("the original stays whole where the image IS the content (primary / the reading view)", () => {
  assert.equal(srcOf({ item: { imageUrl: original, thumbUrl: "https://x/t.jpg" }, primary: true }), original);
  assert.equal(srcOf({ src: original, item: null }), original, "an explicit source is the caller's decision");
});

const SURFACES = [
  "src/components/experience2029/CanonicalMediaImage2029.jsx", "src/components/experience2029/HomeComposition2029.jsx", "src/components/experience2029/HomeRollingWindow2029.jsx",
  "src/components/experience2029/LatestCipherRow2029.jsx", "src/components/experience2029/DimensionFiveRow2029.jsx", "src/components/experience2029/PostLatestUpdates2029.jsx",
  "src/components/experience2029/CipherCardDetails2029.jsx", "src/components/experience2029/HomeTreasureGematria2029.jsx", "src/components/experience2029/HomeOrGeulaStories2029.jsx", "src/components/experience2029/HomeExternalIntake2029.jsx", "src/components/research/RealityRiver2029.jsx",
];
test("no Home image surface falls back to an original after a failure", () => {
  for (const file of SURFACES) {
    const source = read(file);
    assert.doesNotMatch(source, /onError=\{[^}]*\.src\s*=/, `${file}: an error handler may hide the image, never set another source`);
    assert.doesNotMatch(source, /thumb\([^)]*\),\s*url\]/, `${file}: a source list may not end with the raw URL`);
    assert.doesNotMatch(source, /thumb\(row\.image_url, width\),\s*row\.image_url/, `${file}: the shared cipher card may not end its sources with the original`);
    assert.doesNotMatch(source, /\[item\.imageUrl\]\.flatMap\(url => url \? \[thumb\(url, \d+\), url\]/, `${file}: the old original fallback`);
  }
  assert.match(read("src/components/experience2029/HomeComposition2029.jsx"), /onError=\{event => \{ event\.currentTarget\.hidden = true; \}\}/);
});

test("the Home's bounded slots stay small", () => {
  const home = read("src/components/experience2029/HomeComposition2029.jsx");
  const slots = home.slice(home.indexOf("const HOME_MEDIA_SLOTS_2029"), home.indexOf("const homeMediaProps2029"));
  for (const width of [...slots.matchAll(/widths: \[([^\]]+)\]/g)].flatMap(match => match[1].split(",").map(Number))) assert.ok(width <= 480, `slot width ${width} stays at or under 480`);
  assert.match(read("src/components/experience2029/HomeRollingWindow2029.jsx"), /thumb\(item\.imageUrl, 480, 60\)/);
  assert.match(read("src/components/experience2029/DimensionFiveRow2029.jsx"), /thumb\(item\.imageUrl, 200\)/);
});
