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

test("the existing reader owns deep links and opts in to comparison explicitly", () => {
  assert.match(host, /WorldHierarchyPreview2029/);
  assert.match(host, /!params\.has\("source"\)/);
  assert.ok(host.indexOf('params.get("read")') < host.indexOf("<WorldHierarchyPreview2029"));
});
test("three different first readings share the full paths and have no preferred writer", async () => {
  for (const [order, example] of [["branches", "סדרה"], ["story", "/reality#doc=d1"], ["lens", "/topic/one"]]) {
    const html = await render(order);
    assert.ok(html.includes(example));
    assert.doesNotMatch(html, /צבי|tzvi-opoc/);
    for (const path of ["topics", "people", "discoveries", "families", "sources"]) assert.ok(html.includes("path=" + path), path);
    for (const next of ["story", "branches", "lens"]) assert.ok(html.includes("order=" + next));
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
