import test, { after } from "node:test";
import assert from "node:assert/strict";
import { readFile, rm } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import React from "react";
import Renderer, { act } from "react-test-renderer";
import { CONTENT_SERIES_2029 } from "../src/lib/research/contentSeries2029Identity.js";

// ZURIEL 2.12.2026: the newest Posts of "הצופן בסרטים" roll in the map card in the place of the sample. The card selects them (no request of its own), leaves them out of its own lists
// and out of anything the Home's "עדכונים אחרונים" shows, and does not draw the family row again. Real card code, controlled readers.
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const source = await readFile(new URL("../src/components/experience2029/HomeComposition2029.jsx", import.meta.url), "utf8");
const components = source.slice(source.indexOf("// Latest published item of a series"), source.indexOf("function AvailabilityItem("));
assert.match(components, /const HOME_MAP_SAMPLE = false;/, "the Home's mode is the window");
const outfile = resolve(`.test-movie-cipher-${process.pid}.mjs`);
await build({ stdin: { contents: `
  import React, {useState,useEffect,useMemo,useCallback,useRef} from 'react';
  import {CONTENT_SERIES_2029} from './src/lib/research/contentSeries2029Identity.js';
  import {seriesHomeTeaser2029, seriesHomeFamilies2029, seriesFamilyRows2029} from './src/lib/research/contentSeries2029Projection.js';
  const BRAND_LOCKUP_NAV_2029 = { src: '/x.webp', width: 1, height: 1, alt: 'x' };
  const fetchContentSeriesCatalog2029 = options => globalThis.__home.read(options);
  const fetchContentSeriesFamilyMembers2029 = () => Promise.resolve(globalThis.__home.familyItems || []);
  const Link = ({to,...props}) => React.createElement('a', {...props,href:to});
  const Media = ({src, className}) => React.createElement('img', {src, alt:'', className});
  const PublicationTime = () => React.createElement('time');
  const UpdatedTime = () => null;
  const nowModels = () => [];
  const SeriesBell2029 = () => null;
  const relativeTimeLabel = () => '';
  const Section = ({title, link, children, className}) => React.createElement('section', {className, 'aria-label': title}, link, children);
  const Suspense = React.Suspense;
  const HomeMovieCipher2029 = ({items, family, loading}) => React.createElement('div', {'data-movie-window': items.length, 'data-loading': loading || undefined, 'data-family': family.key}, items.map(item => React.createElement('a', {key: item.id, 'data-home-movie-item': item.id, href: item.href})));
  ${components}
  const Region = ({exclude}) => { const state = useHomeSeries(); return React.createElement(HomeFlagshipRegion, {state, exclude}); };
  export {Region};
`, loader: "jsx", resolveDir: process.cwd() }, bundle: true, platform: "node", format: "esm", outfile, external: ["react"] });
const { Region } = await import(pathToFileURL(outfile));
after(async () => { await rm(outfile, { force: true }); delete globalThis.__home; });

const deferred = () => { let resolve; const promise = new Promise(done => { resolve = done; }); return { promise, resolve }; };
const item = (id, categories, at, extra = {}) => ({ id, sourceRef: `posts:${id}`, href: `/post-${id}`, title: `פוסט ${id}`, author: "כותב", imageUrl: null, publishedAt: at, updatedAt: at, categories, ...extra });
const catalog = list => ({ series: CONTENT_SERIES_2029.map(spec => ({ key: spec.key, label: spec.label, priorityLane: spec.priorityLane, readState: "measured", total: spec.key === "reality-map" ? list.length : 1,
  items: spec.key === "reality-map" ? list : [], hasApprovedSources: false, sourcesRequested: false })) });
async function mount(list, { exclude = [], familyItems = [] } = {}) {
  const d = deferred(); globalThis.__home = { read: () => d.promise, familyItems };
  let root;
  await act(async () => { root = Renderer.create(React.createElement(Region, { exclude })); });
  const loading = root.root.findAll(node => node.props["data-movie-window"] !== undefined)[0]?.props["data-loading"];
  await act(async () => { d.resolve(catalog(list)); });
  return { root, loading };
}
const windowIds = root => (root.root.findAll(node => node.props["data-movie-window"] !== undefined)[0]?.findAll(node => node.props["data-home-movie-item"] !== undefined) || []).map(node => node.props["data-home-movie-item"]);
const allIds = root => root.root.findAll(node => node.type === "a" && node.props["data-home-rm-item"] !== undefined).map(node => node.props["data-home-rm-item"]);
const familyKeys = root => root.root.findAll(node => node.type === "div" && node.props["data-home-family"]).map(node => node.props["data-home-family"]);

const MOVIE = ["הצופן בסרטים"];
const members = [item(20, ["שבילי שפה"], "2026-12-02T09:00:00Z"), item(19, ["שבילי שפה"], "2026-12-02T08:00:00Z"), item(18, ["שבילי שפה"], "2026-12-01T09:00:00Z"),
  item(5004, ["מימד חמש", ...MOVIE], "2026-06-27T20:00:00Z"), item(5003, ["מימד חמש", ...MOVIE], "2026-06-26T07:00:00Z"), item(4, ["שבילי שפה"], "2026-10-01T09:00:00Z"), item(2, ["גימטריה מרחבית"], "2026-08-01T09:00:00Z")];

test("the window gets the movie-cipher Posts newest first; the card does not repeat them and does not draw their family row", async () => {
  const { root, loading } = await mount(members);
  assert.equal(loading, true, "while the card's data is on its way the window keeps its frame (loading)");
  assert.deepEqual(windowIds(root), [5004, 5003]);
  assert.ok(!familyKeys(root).includes("movies-cipher"), "the window's own link is its entrance");
  const listed = allIds(root);
  assert.ok(!listed.includes(5004) && !listed.includes(5003), "not drawn again in the card's lists");
  assert.equal(new Set(listed).size, listed.length, "no Post twice in the list");
  assert.deepEqual(familyKeys(root).slice(0, 2), ["sod-1820", "language-paths"].filter(key => familyKeys(root).includes(key)));
  await act(async () => { root.unmount(); });
});

test("a Post already shown in 'עדכונים אחרונים' (post:<id>) is left out of the window", async () => {
  const { root } = await mount(members, { exclude: [{ id: "post:5004" }] });
  assert.deepEqual(windowIds(root), [5003]);
  assert.ok(!allIds(root).includes(5004), "and it is not slipped into another list of the card either: the card shows it only where it already is");
  await act(async () => { root.unmount(); });
});

test("the family read can supply a movie-cipher Post older than the Home's window; with no movie Post there is no window and the row stays out", async () => {
  const older = item(61, MOVIE, "2025-01-01T09:00:00Z");
  const { root } = await mount(members.filter(m => ![5004, 5003].includes(m.id)), { familyItems: [older] });
  assert.deepEqual(windowIds(root), [61]);
  await act(async () => { root.unmount(); });
  const none = await mount(members.filter(m => ![5004, 5003].includes(m.id)));
  assert.deepEqual(windowIds(none.root), []);
  assert.ok(!familyKeys(none.root).includes("movies-cipher"));
  await act(async () => { none.root.unmount(); });
});
