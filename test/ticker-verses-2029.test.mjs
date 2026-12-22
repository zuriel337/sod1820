import test, { after } from "node:test";
import assert from "node:assert/strict";
import { rm } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import React from "react";
import Renderer, { act } from "react-test-renderer";
import { MemoryRouter } from "react-router-dom";
import { TICKER_VERSES, VERSE_STEP_MS, versesForHour } from "../src/components/experience2029/tickerVerses2029.js";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const outfile = resolve(`.test-ticker-verses-${process.pid}.mjs`);
await build({ entryPoints: ["src/components/experience2029/River16Story2029.jsx"], bundle: true, platform: "node", format: "esm", outfile, packages: "external",
  loader: { ".css": "empty", ".js": "jsx" }, define: { "import.meta.env": '{"VITE_ROYAL_FOUNDATION_PREVIEW":"true"}' }, jsx: "automatic" });
after(() => rm(outfile, { force: true }));
const { default: River } = await import(pathToFileURL(outfile));
const text = node => node == null ? "" : Array.isArray(node) ? node.map(text).join("") : typeof node === "string" ? node : text(node.children);
const tree = hidden => React.createElement(MemoryRouter, null, React.createElement(River, { family: { id: "f", href: "/g" }, hidden, browse() {} }));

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

test("the closed bar rotates verses, holds when asked, and still opens the whole stream", async t => {
  t.mock.timers.enable({ apis: ["setInterval"] });
  let root;
  await act(async () => { root = Renderer.create(tree(false), { createNodeMock: () => ({ getContext: () => null }) }); });
  const bar = () => root.root.findByProps({ className: "r16-fold" });
  const shown = () => text(root.root.findByProps({ className: "r16-verse" }).children.map(c => typeof c === "string" ? c : c.children));
  const list = versesForHour(new Date().getHours());
  assert.ok(shown().startsWith(list[0].text));
  await act(async () => t.mock.timers.tick(VERSE_STEP_MS));
  assert.ok(shown().startsWith(list[1].text));
  await act(async () => bar().props.onPointerEnter({ pointerType: "mouse" }));
  await act(async () => t.mock.timers.tick(VERSE_STEP_MS * 2));
  assert.ok(shown().startsWith(list[1].text));
  await act(async () => bar().props.onPointerLeave());
  await act(async () => root.update(tree(true)));
  await act(async () => t.mock.timers.tick(VERSE_STEP_MS * 2));
  assert.ok(shown().startsWith(list[1].text));
  await act(async () => bar().props.onClick());
  assert.equal(bar().props["aria-expanded"], true);
  assert.equal(root.root.findAllByProps({ className: "r16-verse" }).length, 0);
  assert.match(JSON.stringify(root.toJSON()), /11 תיעודים/);
  await act(async () => root.unmount());
});
