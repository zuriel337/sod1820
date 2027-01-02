// The one running bar of the site (ZURIEL 28.12.2026): the owner's lines come from the manual table, stay 48 hours unless a row was given longer,
// keep their words, are read aloud to screen readers, and the bar holds on a press without opening anything.
import test, { after } from "node:test";
import assert from "node:assert/strict";
import { rm } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import React from "react";
import Renderer, { act } from "react-test-renderer";
import { MemoryRouter } from "react-router-dom";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const rows = [{ id: 40, text: "שורה ראשונה\nשורה שנייה ", link_url: null, priority: 500, is_active: true, created_at: new Date(Date.now() - 3600000).toISOString() }];
globalThis.__TICKER_ROWS__ = rows;
const stub = { name: "stub", setup(b) {
  b.onResolve({ filter: /lib\/supabase\.js$|\.\/supabase\.js$/ }, () => ({ path: "db", namespace: "stub" }));
  b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: `const q={select:()=>q,eq:()=>q,order:()=>q,limit:()=>Promise.resolve({data:globalThis.__TICKER_ROWS__,error:null})};export const supabase={from:()=>q};export default supabase;`, loader: "js" }));
  b.onResolve({ filter: /lib\/featureState\.js$/ }, () => ({ path: "flags", namespace: "stub2" }));
  b.onLoad({ filter: /.*/, namespace: "stub2" }, () => ({ contents: `export const useFeatureState=()=>({loading:false,allowed:globalThis.__BOOKS_OPEN__===true}),useLiveLocks=read=>read(globalThis.__LOCKS__||null);`, loader: "js" }));
} };
const load = async (entry, name) => {
  const outfile = resolve(`.test-running-ticker-${name}-${process.pid}.mjs`);
  after(() => rm(outfile, { force: true }));
  await build({ entryPoints: [entry], bundle: true, platform: "node", format: "esm", outfile, packages: "external", plugins: [stub], loader: { ".css": "empty", ".js": "jsx" }, define: { "import.meta.env": "{}" }, jsx: "automatic" });
  return import(pathToFileURL(outfile));
};
const { liveTickerMessages, TICKER_LONGER_HOURS } = await load("src/lib/tickerMessages2029.js", "lib");
const { default: Ticker } = await load("src/components/experience2029/RunningTicker2029.jsx", "view");

const at = hours => Date.parse("2027-01-01T00:00:00Z") + hours * 3600000;
const row = (id, extra = {}) => ({ id, text: "שורה", created_at: "2027-01-01T00:00:00Z", is_active: true, priority: 1, ...extra });

test("a line stays 48 hours; the line on 683 was given four days; hidden and future lines never show", () => {
  assert.equal(TICKER_LONGER_HOURS[12], 96);
  const ids = now => liveTickerMessages([row(40), row(12, { priority: 2 }), row(41, { is_active: false }), row(42, { created_at: "2027-03-01T00:00:00Z" })], now).map(m => m.id);
  assert.deepEqual(ids(at(47)), [12, 40]);
  assert.deepEqual(ids(at(49)), [12]);
  assert.deepEqual(ids(at(95)), [12]);
  assert.deepEqual(ids(at(97)), []);
});

test("the words are kept, a line break becomes a dot, and only a path of this site can be a link", () => {
  const [one, two] = liveTickerMessages([row(1, { text: " אלף\nבית ", link_url: "/number/7", priority: 9 }), row(2, { link_url: "//other.example" })], at(1));
  assert.deepEqual([one.text, one.to, two.to], ["אלף · בית", "/number/7", null]);
});

test("the bar shows the greeting and the line, names the line to a screen reader, and a press holds it instead of opening", async () => {
  let root;
  await act(async () => { root = Renderer.create(React.createElement(MemoryRouter, null, React.createElement(Ticker, {})), { createNodeMock: () => ({}) }); });
  const bar = () => root.root.findByProps({ "data-action-id": "ticker.hold" });
  const track = () => root.root.findByProps({ className: "r16-run" }).props.style.animationPlayState;
  assert.equal(root.root.findAllByProps({ className: "r16-verse r16-word" }).length, 2, "once in each copy of the line");
  assert.equal(root.root.findAllByProps({ className: "r16-verse r16-greet" }).length, 2);
  assert.match(bar().props["aria-label"], /שורה ראשונה · שורה שנייה/);
  assert.equal(bar().props["aria-expanded"], undefined);
  assert.equal(track(), "running");
  await act(async () => bar().props.onClick({ target: { closest: () => null } }));
  assert.equal(track(), "paused");
  assert.equal(bar().props["aria-pressed"], true);
  await act(async () => bar().props.onClick({ target: { closest: () => null } }));
  assert.equal(track(), "running");
  await act(async () => root.unmount());
});

test("the line of the book is there only while the Books and the book itself are open", async () => {
  const promos = async (house, own) => {
    Object.assign(globalThis, { __BOOKS_OPEN__: house, __LOCKS__: own === null ? null : { lock_book_ahavat_torah: { enabled: own } } }); let root;
    await act(async () => { root = Renderer.create(React.createElement(MemoryRouter, null, React.createElement(Ticker, {})), { createNodeMock: () => ({}) }); });
    const seen = root.root.findAllByProps({ className: "r16-verse r16-promo" }).length; await act(async () => root.unmount()); return seen;
  };
  try { assert.deepEqual([await promos(true, false), await promos(true, null), await promos(true, true), await promos(false, false), await promos(false, true)], [2, 2, 0, 0, 0]); }
  finally { delete globalThis.__BOOKS_OPEN__; delete globalThis.__LOCKS__; }
});

test("the year window renders and moves only by its arrows: one thing runs on the site, the bar", async () => {
  const { default: Window } = await load("src/components/experience2029/TimeWindow2029.jsx", "window");
  let root, timers = 0;
  const real = globalThis.setInterval;
  globalThis.setInterval = (...args) => { timers += 1; return real(...args); };
  try {
    await act(async () => { root = Renderer.create(React.createElement(MemoryRouter, null, React.createElement(Window))); });
    assert.equal(timers, 0);
    const first = root.root.findByProps({ className: "tw29" }).props["data-time-window"];
    await act(async () => root.root.findByProps({ "aria-label": "הגילוי הבא" }).props.onClick());
    assert.notEqual(root.root.findByProps({ className: "tw29" }).props["data-time-window"], first);
    assert.equal(root.root.findAll(node => /החלפה אוטומטית/.test(node.props["aria-label"] || "")).length, 0);
    await act(async () => root.unmount());
  } finally { globalThis.setInterval = real; }
});
