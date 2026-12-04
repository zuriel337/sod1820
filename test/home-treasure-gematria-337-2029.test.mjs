import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { treasureGematriaItem, fetchHomeTreasureGematria2029, HOME_TREASURE_GEMATRIA_LIMIT } from "../src/lib/research/homeTreasureGematria2029.js";

// ZURIEL 2.12.2026: "באוצר המלוכה ... הגימטריות האחרונות ... בתוך הגלריה ... את התמונות". The latest public gematria images of the gallery, ready thumbnails only, exact links, brown.
const id = n => `10000000-0000-4000-8000-00000000000${n}`;
const row = (n, extra = {}) => ({ id: id(n), name: `גימטריה ${n}`, thumb_url: `https://x.supabase.co/storage/v1/object/public/gallery/thumbs/${n}.jpg`, published: 1, min_tier: 0, curator_hidden: false,
  occurred_at: `2026-07-${10 + n}`, created_at: "2026-08-26", primary_value: 786, image_type: "gematria", gallery_id: id(9), galleries: { id: id(9), wp_gallery_id: 105 }, ...extra });

test("a card: the ready thumbnail, a title (or the plain word 'גימטריה' with its value), the exact gallery link; nothing that is not public", () => {
  const item = treasureGematriaItem(row(1));
  assert.equal(item.thumb, "https://x.supabase.co/storage/v1/object/public/gallery/thumbs/1.jpg");
  assert.equal(item.href, `/world?view=gallery&gallery=105&image=${id(1)}#gallery-source-${id(1)}`);
  assert.equal(item.value, 786);
  assert.equal(treasureGematriaItem(row(2, { name: null })).title, "גימטריה", "an empty name becomes the plain word, with the value on the card");
  assert.equal(treasureGematriaItem(row(3, { name: "עדכון 23/4/2026 נוספו 3 תמונות חדשות" })).title, "גימטריה", "an admin note is not a title");
  assert.equal(treasureGematriaItem(row(4, { name: null, primary_value: null })), null, "no title and no value: not shown");
  for (const bad of [{ thumb_url: null }, { thumb_url: "http://x/a.jpg" }, { published: 0 }, { min_tier: 1 }, { curator_hidden: true }, { image_type: "hint" }, { galleries: { id: id(8), wp_gallery_id: 105 } }, { galleries: { id: id(9), wp_gallery_id: 0 } }, { id: "nope" }])
    assert.equal(treasureGematriaItem(row(5, bad)), null, JSON.stringify(bad));
  assert.doesNotMatch(JSON.stringify(item), /image_url/, "the original image is never carried");
});

test("one bounded read, public admission in the query, newest finding first, no duplicates, never the original image column", async () => {
  const calls = [];
  const rows = [row(1), row(1), row(2), row(3, { thumb_url: null }), row(4)];
  const b = { select(c) { calls.push(["select", c]); return b; }, eq(a, v) { calls.push(["eq", a, v]); return b; }, not(a, o, v) { calls.push(["not", a, o, v]); return b; }, gt(a, v) { calls.push(["gt", a, v]); return b; },
    order(a, o) { calls.push(["order", a, o.ascending, o.nullsFirst]); return b; }, abortSignal() { return b; }, limit(n) { calls.push(["limit", n]); return Promise.resolve({ data: rows, error: null }); } };
  const items = await fetchHomeTreasureGematria2029({ client: { from: t => { calls.push(["from", t]); return b; } } });
  assert.deepEqual(items.map(i => i.id), [id(1), id(2), id(4)]);
  assert.deepEqual(calls.find(c => c[0] === "from"), ["from", "gallery_images"]);
  assert.ok(!/image_url/.test(calls.find(c => c[0] === "select")[1]), "the select does not even ask for the original");
  for (const need of [["eq", "image_type", "gematria"], ["eq", "published", 1], ["eq", "min_tier", 0], ["not", "curator_hidden", "is", true], ["gt", "galleries.wp_gallery_id", 0]]) assert.ok(calls.some(c => JSON.stringify(c) === JSON.stringify(need)), JSON.stringify(need));
  assert.deepEqual(calls.filter(c => c[0] === "order").map(c => c.slice(1, 3)), [["occurred_at", false], ["id", false]]);
  assert.equal(calls.find(c => c[0] === "limit")[1], HOME_TREASURE_GEMATRIA_LIMIT + 4);
  const failing = {}; for (const k of ["select", "eq", "not", "gt", "order", "abortSignal"]) failing[k] = () => failing; failing.limit = () => Promise.resolve({ data: null, error: new Error("down") });
  await assert.rejects(() => fetchHomeTreasureGematria2029({ client: { from: () => failing } }));
});

test("the Home: inside the treasury, after the featured post, on approach, brown tiles, one image per card and no original", () => {
  const home = readFileSync(new URL("../src/components/experience2029/HomeComposition2029.jsx", import.meta.url), "utf8");
  assert.match(home, /<HomeFeaturedPost2029 state=\{featured\} mediaFor=\{homeMediaProps2029\} \/>\s*\{!corePublic \? <Suspense fallback=\{null\}><HomeTreasureGematria2029 enabled=\{treasuryAdmitted\} \/>/);
  const component = readFileSync(new URL("../src/components/experience2029/HomeTreasureGematria2029.jsx", import.meta.url), "utf8");
  assert.match(component, /<img src=\{item\.thumb\}/);
  assert.doesNotMatch(component, /image_url|imageUrl|onError/, "no original and no source swap");
  const css = readFileSync(new URL("../src/components/experience2029/homeComposition2029.css", import.meta.url), "utf8");
  // the contract is "its place is reserved while it loads" (CLS stays <= 0.1), not the number of pixels: the exact 214px was a design pin without a contract (independent review of 9649f0195c).
  assert.match(css, /\.h29-treasure-gem \{[^}]*min-block-size: \d+px/, "its place is reserved while it loads");
});
