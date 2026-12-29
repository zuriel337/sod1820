import test, { after } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { createServer } from "vite";
import { readFileSync } from "node:fs";

const server = await createServer({ logLevel: "silent", appType: "custom", server: { middlewareMode: true } });
after(() => server.close());
const host = readFileSync("src/components/research/WorldPeopleSources2029.jsx", "utf8");
const people = ["tzvi-opoc", "second"].map((slug, i) => ({
  slug, displayName: i ? "בוחן" : "צבי", href: "/community/researcher/" + slug,
}));
const realm = {
  topics: [{ slug: "one", name: "אור", value: 207, count: 3 }, { slug: "other", name: "רז", value: 207, count: 1 }],
  docs: [{ id: "d1", name: "תיעוד ראשון", primaries: [207], date: { iso: "2026-12-20" } }],
  series: [{ id: "s", name: "סדרה", numbers: [3, 6, 9] }],
};

async function render(search, data = realm, index = { people }) {
  const { WorldOrder } = await server.ssrLoadModule("/src/components/research/WorldHierarchyPreview2029.jsx");
  return renderToStaticMarkup(React.createElement(MemoryRouter, { initialEntries: ["/world?view=sources&order=" + search + "#world-order"] },
    React.createElement(WorldOrder, { realm: data, index })));
}

test("the existing reader owns deep links and opts in to the hierarchy explicitly", () => {
  assert.match(host, /WorldHierarchyPreview2029/);
  assert.match(readFileSync("src/components/research/WorldBranchTrail2029.jsx", "utf8"), /!params\.has\("source"\)/);
  assert.ok(host.indexOf('params.get("read")') < host.indexOf("<WorldHierarchyPreview2029"));
});
test("three different first readings share the full paths and have no preferred writer", async () => {
  for (const [order, example] of [["branches", "סדרה"], ["story", "/reality#doc=d1"], ["lens", "/topic/one"]]) {
    const html = await render(order);
    assert.ok(html.includes(example));
    assert.doesNotMatch(html, /צבי|tzvi-opoc/);
    for (const path of ["topics", "people", "discoveries", "families", "sources"]) assert.ok(html.includes("path=" + path), path);
    assert.ok(html.includes("order=branches"));
  }
});
test("writer search retains attribution, the complete library and the guided methods", async () => {
  const html = await render("branches&path=people&writer=צבי");
  assert.match(html, /community\/researcher\/tzvi-opoc/);
  assert.match(html, /#guide-methods/);
  assert.match(html, /source=tzvi-opoc#world-contributor-material/);
  assert.doesNotMatch(html, /בוחן/);
  assert.doesNotMatch(await render("story&path=people", realm, { people: [people[1]] }), /tzvi-opoc/);
});
test("selection is by slug, not equal value, and missing links never change identity", async () => {
  const html = await render("lens&item=other");
  assert.match(html, /href="\/topic\/other"/);
  assert.match(html, /number-material.*number=207/);
  assert.doesNotMatch(await render("lens&item=obsolete"), /href="\/topic\/one"/);
  assert.doesNotMatch(await render("story&item=obsolete"), /reality#doc=d1/);
  assert.match(await render("branches&path=families"), /room=series/);
  assert.match(await render("branches&path=topics", {}), /view=connections/);
});

test("one hierarchy links into the current evidence and into an identified research topic", async () => {
  const root = await render("branches");
  assert.doesNotMatch(root, /השוואת שלוש חלופות|wo29-switch/);
  assert.match(root, /order=story&amp;item=d1#/);
  assert.match(root, /order=lens&amp;item=one#/);
  assert.match(root, /תיעוד ראשון/);
  const topics = await render("branches&path=topics");
  assert.match(topics, /order=lens&amp;item=other#/);
  assert.match(topics, /href="\/topic\/other"/);
  const sources = await render("branches&path=sources");
  assert.match(sources, /order=story&amp;item=d1#/);
  assert.match(sources, /reality#doc=d1/);
  assert.match(sources, /#world-public-content-map/);
});
test("the research step keeps a record distinct from both topics of the same value", async () => {
  const first = await render("story&item=d1");
  assert.match(first, /order=lens&amp;record=d1#/);
  const read = await render("lens&record=d1");
  assert.match(read, /reality#doc=d1/);
  assert.match(read, /order=story&amp;item=d1#/);
  assert.match(read, /number-material.*number=207/);
  assert.doesNotMatch(read, /href="\/topic\/(one|other)"/);
  const missing = await render("lens&record=missing");
  assert.doesNotMatch(missing, /reality#doc=d1|number-material|href="\/topic\/one"/);
});
test("when a branch has no preview its underlying reader is still reachable", async () => {
  const html = await render("branches", {});
  assert.match(html, /href="\/reality"/);
  assert.match(html, /href="\/world\?view=connections"/);
  assert.doesNotMatch(html, /תיתיעודים|undefined#/);
  const noValue = { ...realm, docs: [{ id: "t", primaries: [], name: "מקור מילולי" }] };
  const text = await render("story&item=t", noValue);
  assert.match(text, /reality#doc=t/);
  assert.doesNotMatch(text, /number-material|order=lens&amp;record=t/);
});
test("an explicit reading never takes over a source locator or an existing saved filter", async () => {
  const { isWorldInterior2029 } = await server.ssrLoadModule("/src/components/research/WorldPeopleSources2029.jsx");
  const route = (more, hash = "#world-order") => isWorldInterior2029(new URLSearchParams("view=sources&order=lens" + more), hash);
  assert.ok(route("&record=d1"));
  assert.ok(route("&item=one", ""));
  assert.ok(route("&path=people&writer=צבי&page=2"));
  for (const suffix of ["&source=tzvi-opoc", "&q=חיפוש", "&sourceRef=source", "&read=message",
    "&subjectSource=topic", "&passage=part", "&order=story", "&record=d1&item=one"]) {
    assert.equal(route(suffix), false, suffix);
  }
  assert.equal(route("", "#world-public-content-map"), false);
  assert.equal(route("", "#world-contributor-material"), false);
});

test("an older authorized document still opens by id, even outside the four stream leads", async () => {
  const html = await render("lens&record=older", { ...realm, axis: [{ id: "older", primaries: [14], name: "תיעוד שמור" }] });
  assert.match(html, /reality#doc=older/);
  assert.match(html, /number-material.*number=14/);
  assert.doesNotMatch(html, /number-material.*number=207/);
});

test("the same document opened via its image and text has distinct return controls", async () => {
  const html = await render("story&item=d1", { ...realm, docs: [{ ...realm.docs[0], url: "/example.webp" }] });
  assert.match(html, /data-world-return-anchor/);
  const sameDocument = html.match(/<a [^>]*href="\/reality#doc=d1"[^>]*>/g);
  assert.equal(sameDocument.length, 2);
  const controls = sameDocument.map(a => a.match(/data-world-return-control="([^"]+)"/)?.[1] || "/reality#doc=d1");
  assert.notEqual(controls[0], controls[1]);
});

async function trail(branch, returnTo) {
  const { WorldBranchTrail } = await server.ssrLoadModule("/src/components/research/WorldBranchTrail2029.jsx");
  return renderToStaticMarkup(React.createElement(MemoryRouter, {
    initialEntries: [{ pathname: "/world", state: { returnTo } }],
  }, React.createElement(WorldBranchTrail, { branch })));
}

test("the five reading paths reuse the branch index with one parent per path", async () => {
  const root = await render("branches");
  for (const branch of ["people", "topics", "families", "sources", "discoveries"]) {
    const nav = await trail(branch);
    const parent = "order=branches&amp;path=" + branch + "#world-order";
    assert.ok(nav.includes(parent) && root.includes(parent));
    assert.equal(nav.match(/<a /g)?.length, 2);
    assert.doesNotMatch(nav, /צבי|tzvi-opoc/);
  }
});
test("reading a number can retrace the selected topic, document or writer without trusting an arbitrary return link", async () => {
  for (const [url, label] of [["lens&item=one", "חזרה לנושא"], ["lens&record=d1", "חזרה לתיעוד"], ["branches&path=people&writer=writer", "חזרה לחוקרים"]]) {
    const nav = await trail("discoveries", "/world?view=sources&order=" + url + "#world-order");
    assert.ok(nav.includes(label));
    assert.ok(nav.includes(url.replaceAll("&", "&amp;")));
  }
  for (const bad of ["//outside.test", "/world?view=sources&order=lens&source=hidden#world-order",
    "/world?view=sources&order=lens&item=one&record=d1#world-order", "/world?view=sources&order=lens&item=one&item=two#world-order"]) {
    const html = await trail("topics", bad);
    assert.doesNotMatch(html, /outside|source=hidden|item=|record=/);
  }
});
