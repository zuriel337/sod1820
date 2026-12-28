import { readFileSync } from "node:fs";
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
    const storyRoute = isPublicStoryRoute2029({ pathname: pathname.split("#")[0], search: "" }, surface);
    const value = { discoveryRows, siteUpdateSources: { requested } };
    return renderToStaticMarkup(h(MemoryRouter, { initialEntries: [pathname] },
      h(SystemFeedContext2029.Provider, { value }, h(Ticker, { compact: true, storyRoute }))));
  }
  for (const path of ["/", "/post/another", "/code", "/codes", "/community/chat", "/gematria", "/number/631", "/world", "/or-geula"]) {
    // ZURIEL 28.12.2026: every page shows one running bar; the stream opens at its own address.
    const running = render(path, "reader");
    assert.equal(running.match(/class="river16-story"/g)?.length, 1, path);
    assert.match(running, /data-discovery-ticker="running"/, path);
    assert.doesNotMatch(running, /aria-expanded|river-entry/, path);
    const html = render(path + "#river16", "reader");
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
  // The control desk has no ticker at all (the frame leaves the slot out); private pages have the running bar and never the stream.
  assert.match(readFileSync("src/components/experience2029/SystemFrame2029.jsx", "utf8"), /surface !== "control" \? <div className=\{storyRoute \? "sod29-discovery-slot/);
  for (const path of ["/login", "/unsubscribe", "/2029/me/profile", "/admin", "/invalid/path"]) {
    const html = render(path + "#river16", "reader");
    assert.match(html, /data-discovery-ticker="running"/, path);
    assert.doesNotMatch(html, /river-entry/, path);
  }
  for (const html of [render("/code", "reader", [], false), render("/code", "reader", []), render("/code#river16", "reader", [])]) {
    assert.match(html, /data-discovery-ticker="running"/);
    assert.doesNotMatch(html, /dt29-strip|r16-wait/);
  }
});
