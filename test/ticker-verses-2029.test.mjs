import test, { after } from "node:test";
import assert from "node:assert/strict";
import { rm } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import React from "react";
import Renderer, { act } from "react-test-renderer";
import { MemoryRouter } from "react-router-dom";
import { TICKER_PROMO, TICKER_VERSES, VERSE_SETS, tickerGreeting, versesForHour, versesForPeriod } from "../src/components/experience2029/tickerVerses2029.js";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const PUBLIC = { "import.meta.env": '{"VITE_ROYAL_FOUNDATION_PREVIEW":"true","VITE_PUBLIC_READING_RELEASE":"public-reading-20261101"}', "__SOD_2029_BUILD__": "true" };
const load = async (name, define) => {
  const outfile = resolve(`.test-ticker-verses-${name}-${process.pid}.mjs`);
  after(() => rm(outfile, { force: true }));
  await build({ entryPoints: ["src/components/experience2029/River16Story2029.jsx"], bundle: true, platform: "node", format: "esm", outfile, packages: "external",
    loader: { ".css": "empty", ".js": "jsx", ".webp": "empty" }, define, jsx: "automatic" });
  return (await import(pathToFileURL(outfile))).default;
};
// The public release opens the Books to everyone. Without it nothing answers for their lock, and an unanswered lock is closed.
const River = await load("public", PUBLIC);
const Closed = await load("closed", { "import.meta.env": '{"VITE_ROYAL_FOUNDATION_PREVIEW":"true"}' });
const tree = (hidden, still = false, View = River) => React.createElement(MemoryRouter, null, React.createElement(View, { family: { id: "f", href: "/g" }, hidden, still, browse() {} }));

test("verses: unique, sourced, the Name is written ה׳, no leftover section marks", () => {
  assert.equal(new Set(TICKER_VERSES.map(v => v.ref)).size, TICKER_VERSES.length);
  for (const v of TICKER_VERSES) {
    assert.match(v.ref, /^[א-ת]+ [א-ת]+, [א-ת]+$/);
    assert.doesNotMatch(v.text, /יהוה| [פס]$/);
  }
});

test("morning and evening verses keep to their hours", () => {
  const parts = hour => new Set(versesForHour(hour).map(v => v.part).filter(Boolean));
  assert.deepEqual([...parts(8)], ["morning"]);
  assert.deepEqual([...parts(14)], []);
  assert.deepEqual([...parts(22)], ["evening"]);
  assert.deepEqual([...parts(2)], ["evening"]);
});

test("the greeting follows the visitor's clock, in the wording of the earlier ticker", () => {
  const start = h => tickerGreeting(h).split(" — ")[0].replace(/^\S+ /, "");
  assert.deepEqual([4, 5, 11, 12, 16, 17, 20, 21].map(start), ["לילה טוב", "בוקר טוב", "בוקר טוב", "צהריים טובים", "צהריים טובים", "ערב טוב", "ערב טוב", "לילה טוב"]);
});

test("the verses change every three days, and every verse of the hour gets its turn", () => {
  const refs = day => versesForPeriod(new Date(2027, 0, day, 14)).map(v => v.ref);
  const sets = Array.from({ length: VERSE_SETS * 3 }, (_, i) => refs(i + 1));
  assert.equal(new Set(sets.map(String)).size, VERSE_SETS);
  assert.ok(sets.every(set => set.length >= 3 && set.length < versesForHour(14).length));
  assert.deepEqual([...new Set(sets.flat())].sort(), versesForHour(14).map(v => v.ref).sort());
});

test("the closed bar runs the verses, holds when asked, stands still under reduced motion, and still opens the whole stream", async () => {
  let root;
  await act(async () => { root = Renderer.create(tree(false), { createNodeMock: () => ({ getContext: () => null }) }); });
  const bar = () => root.root.findByProps({ className: "r16-fold" });
  const track = () => root.root.findByProps({ className: "r16-run" }).props.style;
  const refs = () => new Set(root.root.findAllByProps({ className: "r16-verse" }).flatMap(node => node.findAllByType("cite")).map(node => node.children[0]));
  assert.deepEqual([...refs()], versesForPeriod(new Date()).map(v => v.ref));
  assert.doesNotMatch(JSON.stringify(root.toJSON().children[0].children), /זרם המציאות/);
  assert.notEqual(track().animationPlayState, "paused");
  await act(async () => bar().props.onPointerEnter({ pointerType: "mouse" }));
  assert.equal(track().animationPlayState, "paused");
  await act(async () => bar().props.onPointerLeave());
  assert.notEqual(track().animationPlayState, "paused");
  await act(async () => root.update(tree(true)));
  assert.equal(track().animationPlayState, "paused");
  await act(async () => root.update(tree(true, true)));
  // Reduced motion (ZURIEL 28.12.2026, the owner's line must stay readable): nothing runs, the whole line stands once and is scrolled by hand.
  assert.equal(root.root.findAllByProps({ className: "r16-run" }).length, 0);
  assert.equal(root.root.findAllByProps({ className: "r16-verse" }).filter(node => node.findAllByType("cite").length).length, versesForPeriod(new Date()).length);
  await act(async () => bar().props.onClick());
  assert.equal(bar().props["aria-expanded"], true);
  assert.equal(root.root.findAllByProps({ className: "r16-verse" }).length, 0);
  assert.match(JSON.stringify(root.toJSON()), /11 תיעודים/);
  await act(async () => root.unmount());
});

test("the book's line runs among the verses, and a press on it goes to the book without opening the stream", async () => {
  let root, scrolled = 0;
  const old = globalThis.document;
  globalThis.document = { getElementById: id => id === TICKER_PROMO.anchor ? { scrollIntoView: () => { scrolled += 1; } } : null };
  try {
    await act(async () => { root = Renderer.create(tree(false), { createNodeMock: () => ({ getContext: () => null }) }); });
    const bar = () => root.root.findByProps({ className: "r16-fold" });
    assert.equal(root.root.findAllByProps({ className: "r16-verse r16-promo" }).length, 2, "once in each copy of the line");
    await act(async () => bar().props.onClick({ target: { closest: s => s === ".r16-promo" ? {} : null } }));
    assert.equal(scrolled, 1);
    assert.equal(bar().props["aria-expanded"], false);
    await act(async () => bar().props.onClick({ target: { closest: () => null } }));
    assert.equal(bar().props["aria-expanded"], true);
    assert.equal(scrolled, 1);
    await act(async () => root.unmount());
  } finally { globalThis.document = old; }
});

test("while the Books are closed the ticker does not invite to them", async () => {
  let root;
  await act(async () => { root = Renderer.create(tree(false, false, Closed), { createNodeMock: () => ({ getContext: () => null }) }); });
  assert.equal(root.root.findAllByProps({ className: "r16-verse r16-promo" }).length, 0);
  assert.ok(root.root.findAllByProps({ className: "r16-verse" }).length > 0);
  await act(async () => root.unmount());
});
