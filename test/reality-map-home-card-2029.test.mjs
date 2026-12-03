import test, { after } from "node:test";
import assert from "node:assert/strict";
import { readFile, rm } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import { JSDOM } from "jsdom";
import React, { act } from "react";
import { CONTENT_SERIES_2029 } from "../src/lib/research/contentSeries2029Identity.js";

// Real Home series components with a controlled catalog reader. No network, browser timing or product write.
// 4.12.2026: the same assertions, expressed on a jsdom DOM (react-dom/client + React's own act) instead of react-test-renderer, which is not an installed dependency.
const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/" });
for (const key of ["window", "document"]) Object.defineProperty(globalThis, key, { value: dom.window[key], configurable: true, writable: true });
// The bundled Home code imports the Supabase client, which opens a BroadcastChannel as soon as a `window` exists; it would keep the process alive and is not part of what is tested.
globalThis.BroadcastChannel = undefined;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const { createRoot } = await import("react-dom/client");
const source = await readFile(new URL("../src/components/experience2029/HomeComposition2029.jsx", import.meta.url), "utf8");
// The Home now shows the rolling cipher window in the sample's place (HOME_MAP_SAMPLE = false). These tests keep exercising the sample's own logic, so the harness switches it back on;
// the window's mode is tested in test/home-cipher-window-337-2029.test.mjs.
const components = source.slice(source.indexOf("// Latest published item of a series"), source.indexOf("function AvailabilityItem(")).replace("const HOME_MAP_SAMPLE = false;", "const HOME_MAP_SAMPLE = true;");
assert.ok(components.includes("function useHomeSeries") && components.includes("function HomeFlagshipRegion") && components.includes("function HomeOtherSeries") && components.includes("function PrimarySeriesCard"));
const outfile = resolve(`.test-reality-map-home-${process.pid}.mjs`);
await build({ stdin: { contents: `
  import React, {useState,useEffect,useMemo,useCallback,useRef} from 'react';
  import {CONTENT_SERIES_2029} from './src/lib/research/contentSeries2029Identity.js';
  import {seriesHomeTeaser2029, seriesHomeFamilies2029, seriesFamilyRows2029} from './src/lib/research/contentSeries2029Projection.js';
  const BRAND_LOCKUP_NAV_2029 = { src: '/brand/2029/canonical-lockup-128.webp', width: 128, height: 128, alt: 'x' };
  const fetchContentSeriesCatalog2029 = options => globalThis.__homeSeries.read(options);
  const fetchContentSeriesFamilyMembers2029 = () => Promise.resolve(globalThis.__homeSeries.familyItems || []);
  const Link = ({to,...props}) => React.createElement('a', {...props,href:to});
  const Media = ({src, className}) => React.createElement('img', {src, alt:'', className});
  const PublicationTime = () => React.createElement('time');
  const UpdatedTime = () => null;
  const nowModels = () => [];
  const SeriesBell2029 = ({seriesKey}) => React.createElement('i', {'data-bell': seriesKey});
  const Suspense = React.Suspense; const HomeMovieCipher2029 = () => null;
  const relativeTimeLabel = () => '';
  const Section = ({title, link, children, className}) => React.createElement('section', {className, 'aria-label': title}, link, children);
  ${components}
  // The Home composition renders the two areas from one shared read; this wrapper does the same for the test.
  const HomeSeriesCards = () => { const state = useHomeSeries(); return React.createElement(React.Fragment, null, React.createElement(HomeFlagshipRegion, {state}), React.createElement(HomeOtherSeries, {state})); };
  export {HomeSeriesCards, PrimarySeriesCard};
`, loader: "jsx", resolveDir: process.cwd() }, bundle: true, platform: "node", format: "esm", outfile, external: ["react"] });
const { HomeSeriesCards, PrimarySeriesCard } = await import(pathToFileURL(outfile));
after(async () => { await rm(outfile, { force: true }); delete globalThis.__homeSeries; dom.window.close(); });


const mount = async element => { const container = document.createElement("div"); document.body.appendChild(container); const root = createRoot(container);
  await act(async () => { root.render(element); });
  return { container, root, unmount: async () => { await act(async () => { root.unmount(); }); container.remove(); }, update: async next => { await act(async () => { root.render(next); }); } }; };
function deferred() { let resolve, reject; const promise = new Promise((a, b) => { resolve = a; reject = b; }); return { promise, resolve, reject }; }
function fixture() { const f = { calls: [], read(options) { const d = deferred(); f.calls.push({ ...d, ...options }); return d.promise; } }; globalThis.__homeSeries = f; return f; }
const item = (series, id, extra = {}) => ({ id, sourceRef: `posts:${id}`, href: `/post-${id}`, title: `פוסט ${id}`, author: "כותב", imageUrl: null, publishedAt: "2026-11-01T00:00:00Z", updatedAt: "2026-11-01T00:00:00Z", categories: [], ...extra });
// `members` = the reality-map members the reader returned (true = one member, or an explicit array of items, newest first).
const catalog = (members = false) => { const list = members === true ? [item("reality-map", 77)] : Array.isArray(members) ? members : [];
  return { series: CONTENT_SERIES_2029.map(spec => ({
    key: spec.key, label: spec.label, priorityLane: spec.priorityLane, writerLabel: spec.writerLabel, publisherLabel: spec.publisherLabel, readState: "measured",
    total: spec.key === "reality-map" ? list.length : 1,
    items: spec.key === "reality-map" ? list : [item(spec.key, spec.key.length)], hasApprovedSources: false, sourcesRequested: false })) }; };
const q = (scope, selector) => Array.from(scope.querySelectorAll(selector));
const cards = view => q(view.container, "article[data-home-series]");
const hrefs = node => q(node, "a").map(link => link.getAttribute("href"));
const nonFamilyHrefs = node => hrefs(node).filter(href => !href.startsWith("/2029/posts?category=") && !href.startsWith("/post-") && !href.startsWith("/2029/posts?series="));
const itemIds = scope => q(scope, "a[data-home-rm-item]").map(node => Number(node.getAttribute("data-home-rm-item")));

test("loading: the approved sample card is first and static; no series link and no empty card", async () => {
  const f = fixture();
  const view = await mount(React.createElement(HomeSeriesCards));
  const [primary, ...rest] = cards(view);
  assert.equal(rest.length, 0, "other series wait for their reader; skeletons only");
  assert.equal(primary.getAttribute("data-home-series"), "reality-map");
  assert.equal(primary.getAttribute("data-home-series-primary"), "true");
  assert.deepEqual(nonFamilyHrefs(primary), ["/post/chibur-bein-hasafot-mafteach-lagan"], "only the source Post link (besides the family entrances) while the series has no member");
  assert.equal(q(primary, "h3").length, 1, "the series name is not a link to an empty page");
  const skeletons = q(view.container, "div.h29-skel");
  assert.equal(skeletons.length, CONTENT_SERIES_2029.length - 1);
  assert.equal(f.calls[0].homeOnly, true); assert.equal(f.calls[0].homeDisplay, true, "each series shows its own explicit count (identity homeDisplay)");
  await view.unmount();
});

test("the sample renders the Post's own letter tiles and total, with an accessible text, and no free text beyond the quote", async () => {
  fixture();
  const view = await mount(React.createElement(HomeSeriesCards));
  const teaser = q(cards(view)[0], "a[data-home-series-teaser]")[0];
  const tiles = q(teaser, "i");
  assert.deepEqual(tiles.map(node => node.textContent), ["B2", "E5", "R18", "E5", "S19", "H8", "I9", "T20"]);
  assert.ok(q(teaser, "b").some(node => node.textContent === "= 86"));
  assert.match(teaser.getAttribute("aria-label"), /Bereshit = 86/); assert.match(teaser.getAttribute("aria-label"), /שבילי שפה/);
  assert.equal(q(teaser, '[aria-hidden="true"]').length >= 1, true, "decorative tiles are hidden from assistive tech");
  await view.unmount();
});

test("family rows (option C): three exact category links in the family order and one non-link 'soon'; no member needed", async () => {
  fixture();
  const view = await mount(React.createElement(HomeSeriesCards));
  const section = q(cards(view)[0], '[data-home-rm-products="true"]')[0];
  assert.ok(section, "family rows present even before any member exists");
  const rows = q(section, "div[data-home-family]");
  assert.deepEqual(rows.map(row => [row.getAttribute("data-home-family"), decodeURIComponent(q(row, "a")[0].getAttribute("href"))]), [
    ["sod-1820", "/2029/posts?category=סוד 1820"], ["movies-cipher", "/2029/posts?category=הצופן בסרטים"], ["language-paths", "/2029/posts?category=שבילי שפה"]]);
  const soon = q(section, 'span[data-home-family="redemption"]');
  assert.equal(soon.length, 1); assert.match(soon[0].className, /soon/);
  assert.equal(q(section, 'a[data-home-family="redemption"]').length, 0);
  await view.unmount();
});

test("loaded without a member: primary first, then the other series in their existing order", async () => {
  const f = fixture();
  const view = await mount(React.createElement(HomeSeriesCards));
  await act(async () => { f.calls[0].resolve(catalog(false)); });
  const found = cards(view);
  assert.deepEqual(found.map(node => node.getAttribute("data-home-series")), CONTENT_SERIES_2029.map(spec => spec.key));
  assert.deepEqual(found.slice(1).map(node => node.getAttribute("data-home-series")), ["mah-kore-habora", "dimension-five", "sod-hashmal", "messages-from-righteous"]);
  assert.deepEqual(nonFamilyHrefs(found[0]), ["/post/chibur-bein-hasafot-mafteach-lagan"]);
  for (const other of found.slice(1)) assert.ok(hrefs(other)[0].startsWith("/2029/posts?series="), "other series keep their own name link");
  assert.equal(q(view.container, ".h29-skel").length, 0);
  await view.unmount();
});

test("with a member the primary card links the series page, shows the latest item, and keeps the sample", async () => {
  const f = fixture();
  const view = await mount(React.createElement(HomeSeriesCards));
  await act(async () => { f.calls[0].resolve(catalog(true)); });
  const primary = cards(view)[0];
  const links = hrefs(primary);
  assert.equal(links[0], "/2029/posts?series=reality-map", "series name opens the series page");
  assert.ok(links.includes("/post/chibur-bein-hasafot-mafteach-lagan") && links.includes("/post-77"));
  assert.equal(links.filter(href => href === "/2029/posts?series=reality-map").length, 2, "name and 'to all posts in the series'");
  await view.unmount();
});

test("a failed catalog read keeps the static approved sample and reports the failure for the rest", async () => {
  const f = fixture();
  const view = await mount(React.createElement(HomeSeriesCards));
  await act(async () => { f.calls[0].reject(new Error("offline")); });
  assert.deepEqual(cards(view).map(node => node.getAttribute("data-home-series")), ["reality-map"]);
  assert.ok(q(view.container, '[role="alert"]').length >= 1);
  await view.unmount();
});

test("a primary card is never empty: no sample and no member renders nothing", async () => {
  const spec = CONTENT_SERIES_2029[0];
  const view = await mount(React.createElement(PrimarySeriesCard, { series: null, spec, teaser: null }));
  assert.equal(view.container.innerHTML, "");
  await view.update(React.createElement(PrimarySeriesCard, { series: { items: [] }, spec, teaser: null }));
  assert.equal(view.container.innerHTML, "");
  await view.unmount();
});

test("hierarchy: logo and identity, then the title, then the leading sample, then the flagship products, then the families", async () => {
  const f = fixture();
  const view = await mount(React.createElement(HomeSeriesCards));
  await act(async () => { f.calls[0].resolve(catalog([item("reality-map", 3, { publishedAt: "2026-11-05T00:00:00Z" }), item("reality-map", 2, { publishedAt: "2026-11-03T00:00:00Z" })])); });
  const article = q(view.container, 'article[data-home-series-primary="true"]')[0];
  const order = Array.from(article.children).filter(node => node.hasAttribute("data-home-rm-identity") || node.hasAttribute("data-home-series-teaser") || node.hasAttribute("data-home-rm-products") || node.hasAttribute("data-home-series-families") || /h29-series-head/.test(node.className))
    .map(node => node.hasAttribute("data-home-rm-identity") ? "identity" : node.hasAttribute("data-home-series-teaser") ? "sample" : node.hasAttribute("data-home-rm-products") ? "products" : node.hasAttribute("data-home-series-families") ? "families" : "title");
  assert.deepEqual(order, ["identity", "title", "sample", "products"]);
  const logo = q(article, "img.h29-rm-logo")[0];
  assert.ok(logo && /canonical-lockup-128\.webp$/.test(logo.getAttribute("src")), "the existing approved lockup, not a new mark");
  assert.equal(logo.getAttribute("width"), "128"); assert.equal(logo.getAttribute("height"), "128");
  assert.match(q(q(article, "[data-home-rm-identity]")[0], "b")[0].textContent, /כי לה׳ המלוכה/);
  await view.unmount();
});

test("the card shows the three newest first ('הכי חדש במפה'); each family then shows the newest of its OWN category among the REST (its own read reaches Posts older than the window); nothing appears twice; the sample stays outside", async () => {
  const f = fixture();
  // The family read (outside the Home's six-row window) found an old Post of "סוד 1820" that the catalog does not carry.
  f.familyItems = [item("reality-map", 5, { title: "סוד ישן", categories: ["סוד 1820"], publishedAt: "2024-09-29T09:00:00Z" })];
  const view = await mount(React.createElement(HomeSeriesCards));
  const members = [item("reality-map", 20, { title: "חדש א", categories: ["שבילי שפה"], publishedAt: "2026-12-02T09:00:00Z" }),
    item("reality-map", 19, { title: "חדש ב", categories: ["שבילי שפה"], publishedAt: "2026-12-02T08:00:00Z" }),
    item("reality-map", 18, { title: "חדש ג", categories: ["שבילי שפה"], publishedAt: "2026-12-01T09:00:00Z" }),
    item("reality-map", 9, { title: "מטריקס חדש", categories: ["הצופן בסרטים"], imageUrl: "https://example.test/9.jpg", publishedAt: "2026-11-05T09:00:00Z" }),
    item("reality-map", 8, { title: "דיונון ישן יותר", categories: ["הצופן בסרטים"], publishedAt: "2026-10-20T09:00:00Z" }),
    item("reality-map", 4, { title: "שבילי שפה", categories: ["שבילי שפה", "רמזים חזקים"], publishedAt: "2026-10-01T09:00:00Z" }),
    item("reality-map", 2, { title: "ברכת כהנים", categories: ["גימטריה מרחבית"], publishedAt: "2026-08-01T09:00:00Z" })];
  await act(async () => { f.calls[0].resolve(catalog(members)); });
  assert.equal(f.calls[0].homeDisplay, true); assert.equal(f.calls[0].homeOnly, true);
  const products = q(view.container, '[data-home-rm-products="true"]')[0];
  const latest = q(products, '[data-home-rm-latest="true"]')[0];
  assert.deepEqual(itemIds(latest), [20, 19, 18], "the three newest, newest first");
  const row = key => q(products, `div[data-home-family="${key}"]`)[0];
  const rowItem = key => q(row(key), "a[data-home-rm-item]")[0];
  assert.equal(rowItem("sod-1820").getAttribute("data-home-rm-item"), "5", "an old family member beyond the window now shows (the family read)");
  const cipher = rowItem("movies-cipher");
  assert.equal(cipher.getAttribute("data-home-rm-item"), "9"); assert.equal(cipher.getAttribute("href"), "/post-9", "the newest of the family among the rest");
  assert.ok(q(cipher, 'img[src="https://example.test/9.jpg"]').length === 1, "thumbnail when the data has one");
  assert.equal(q(cipher, "time").length, 1, "publication date");
  assert.equal(rowItem("language-paths").getAttribute("href"), "/post-4", "the newest language-paths Post not already in the newest three");
  const lists = q(products, "ul:not([data-home-rm-latest])");
  assert.deepEqual(itemIds(lists[0]), [8, 2], "not shown by a row, newest first");
  const all = itemIds(products);
  assert.equal(new Set(all).size, all.length, "no Post twice in the card");
  assert.equal(q(products, "[data-home-series-teaser]").length, 0, "the sample is not part of the rows");
  assert.equal(q(products, "h4").some(h4 => q(h4, "small").some(small => small.textContent === "7")), true, "member count");
  await view.unmount();
});

test("adding the tag adds a Post to the list and removing it removes the Post (membership is read, never remembered)", async () => {
  const read = async members => { const f = fixture();
    const view = await mount(React.createElement(HomeSeriesCards));
    await act(async () => { f.calls[0].resolve(catalog(members)); });
    const ids = itemIds(view.container);
    const hasProducts = q(view.container, '[data-home-rm-products="true"]').length > 0;
    await view.unmount(); return { ids, hasProducts }; };
  assert.deepEqual(await read([]), { ids: [], hasProducts: true }, "no member: only the family links (no Post, no series link)");
  assert.deepEqual((await read([item("reality-map", 5)])).ids, [5], "tag added to 5");
  assert.deepEqual((await read([item("reality-map", 6), item("reality-map", 5)])).ids, [6, 5], "tag added to 6: newest first");
  assert.deepEqual((await read([item("reality-map", 6)])).ids, [6], "tag removed from 5: it leaves the list");
  assert.deepEqual(await read([]), { ids: [], hasProducts: true }, "tag removed from the last member: the Post disappears");
});

test("the sample is attached under its source Post's family row (שבילי שפה, post 5018): that row first, the sample inside it, no standalone sample", async () => {
  const f = fixture();
  const view = await mount(React.createElement(HomeSeriesCards));
  // Three newer Posts take the "הכי חדש במפה" block; the family rows (and the sample's attachment) work on the rest.
  const members = [301, 302, 303].map((id, index) => item("reality-map", id, { title: `חדש ${id}`, categories: ["גימטריה מרחבית"], publishedAt: `2026-12-0${3 - index}T09:00:00Z` })).concat([
    item("reality-map", 92, { title: "סוד", categories: ["סוד 1820"], publishedAt: "2026-11-05T09:00:00Z" }),
    item("reality-map", 5018, { title: "שבילי שפה", categories: ["שבילי שפה"], publishedAt: "2026-07-09T09:00:00Z" })]);
  await act(async () => { f.calls[0].resolve(catalog(members)); });
  const article = q(view.container, 'article[data-home-series-primary="true"]')[0];
  assert.match(article.className, /is-attached/);
  const rows = q(article, "div[data-home-family]");
  assert.deepEqual(rows.map(row => row.getAttribute("data-home-family")).slice(0, 2), ["language-paths", "sod-1820"], "the example's family first");
  assert.match(rows[0].className, /is-lead/);
  const samples = scope => q(scope, "a[data-home-series-teaser]");
  assert.equal(samples(rows[0]).length, 1, "the sample sits inside that row");
  assert.equal(samples(article).length, 1, "and nowhere else");
  assert.match(q(article, "span.h29-teaser-kicker")[0].textContent, /דוגמה משבילי שפה/);
  await view.unmount();
});
