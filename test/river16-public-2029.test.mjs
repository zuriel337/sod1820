import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { createServer } from "vite";
import react from "@vitejs/plugin-react";

test("public frame presents the four River16 stories from the admitted feed only", async t => {
  const server = await createServer({
    configFile: false, plugins: [react()], appType: "custom",
    server: { middlewareMode: true, hmr: false, watch: null },
  });
  t.after(() => server.close());
  const load = file => server.ssrLoadModule("/src/components/experience2029/" + file);
  const { isPublicStoryRoute2029 } = await load("SystemFrame2029.jsx");
  const { default: Ticker } = await load("DiscoveryTicker2029.jsx");
  const { SystemFeedContext2029 } = await load("systemFeedContext2029.js");
  const row = { id: "fixture", family: true, href: "/gallery", cover: "/family.jpg" };
  const h = React.createElement;
  function render(pathname, surface, discoveryRows = [row], requested = true) {
    const storyRoute = isPublicStoryRoute2029({ pathname, search: "" }, surface);
    const value = { discoveryRows, siteUpdateSources: { requested } };
    return renderToStaticMarkup(h(MemoryRouter, { initialEntries: [pathname] },
      h(SystemFeedContext2029.Provider, { value }, h(Ticker, { compact: true, storyRoute }))));
  }
  for (const path of ["/", "/post/another", "/code", "/codes", "/community/chat", "/gematria", "/number/631", "/world", "/or-geula"]) {
    const html = render(path, "reader");
    assert.equal(html.match(/class="river16-story"/g)?.length, 1, path);
    assert.equal(html.match(/aria-pressed=/g)?.length, 4, path);
    assert.equal(html.match(/class="river-entry"/g)?.length, 1);
    assert.match(html, /class="river-entry" aria-expanded="false" aria-controls="r16-river"/);
    assert.match(html, /src="\/family.jpg"/);
    assert.match(html, /לכל נהר הרמזים/);
    assert.match(html, /משפחת 16 · 11 תיעודים/);
    assert.doesNotMatch(html, /class="r16-list"/);
    assert.doesNotMatch(html, /id="r16-stations"/);
  }
  const { FamilyRecords } = await load("media/river16/Family.jsx");
  const records = renderToStaticMarkup(h(FamilyRecords, { en:false }));
  assert.equal(records.match(/<details id="hint\d+"/g)?.length, 11);
  assert.doesNotMatch(records, /<img/);
  assert.match(render("/historical-slug", "post"), /river16-story/);
  assert.doesNotMatch(render("/", "control"), /river16-story/);
  for (const path of ["/login", "/unsubscribe", "/2029/me/profile", "/admin", "/invalid/path"]) {
    assert.doesNotMatch(render(path, "reader"), /river16-story/, path);
  }
  assert.match(render("/code", "reader", [], false), /r16-wait/);
  const empty = render("/code", "reader", []);
  assert.match(empty, /dt29-strip/);
  assert.doesNotMatch(empty, /river16-story/);
  assert.match(empty, /min-height:inherit/);
});
