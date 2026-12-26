// Package 17, one search. Acceptance: "358" offers the number page first and "היכל" the Hall; a closed room is not offered; the header, the Home and the
// Hall read the same results. The browser part is test/one-search-337.browser.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";
import { siteSearchPlaces, siteSearchGematriaHref } from "../src/lib/research/siteSearchPlaces2029.js";
import { publicMapGroups2029 } from "../src/lib/publicMap2029.js";
import { SITE_LINKS } from "../supabase/functions/_shared/siteLinkRegistry.js";

const root = fileURLToPath(new URL("..", import.meta.url));
const at = (term, rooms) => siteSearchPlaces(term, { production: true, rooms }).map(item => item.href);

test("a number leads to its own page, alone and first", () => {
  assert.deepEqual(siteSearchPlaces("358"), [{ id: "number:358", kind: "places", title: "358", label: "דף המספר", detail: "", href: "/number/358" }]);
  assert.deepEqual(at("7"), ["/number/7"]); assert.deepEqual(at("007"), ["/number/7"]);
  for (const term of ["0", "1234567890", "35.8", "-358"]) assert.ok(at(term).every(href => !href.startsWith("/number/")), term);
});

test("a room and a page of the site come by their name or by a name the registry knows", () => {
  for (const [term, href] of [["היכל", "/heichal"], ["ההיכל", "/heichal"], ["עולם", "/world"], ["מחשבון", "/gematria"], ["גימטריה", "/gematria"], ["צפנים", "/codes"], ["הצופן התנ\"כי", "/code"],
    ["ספרים", "/books"], ["זרם המציאות", "/reality"], ["צ׳אט", "/community/chat"], ["פרטיות", "/privacy"], ["דף המספר", "/number"], ["הגלריות", "/gallery"]]) assert.equal(at(term)[0], href, term);
  assert.deepEqual(at("משיח"), []); assert.deepEqual(at("א"), []); assert.deepEqual(at(""), []); assert.deepEqual(at("״״"), []);
});

test("nothing outside the site map and the registry, nothing closed or external, no address twice, and a series stays a series", () => {
  const map = new Set(publicMapGroups2029(true).flatMap(group => group.links.map(([href]) => href)));
  const open = new Set(SITE_LINKS.filter(link => !link.external && link.defaultState !== "closed").map(link => link.href));
  for (const term of ["מחקר", "סוד", "פוסט", "קהילה", "מספר", "וואטסאפ", "whatsapp", "סביבת המחקר", "פעולות מחקר", "ציר", "של", "מימד"]) {
    const hrefs = at(term);
    assert.equal(new Set(hrefs).size, hrefs.length, term); assert.ok(hrefs.length <= 5, term);
    for (const href of hrefs) assert.ok(map.has(href) || open.has(href), `${term} ${href}`);
  }
  assert.deepEqual(at("וואטסאפ"), []); assert.deepEqual(at("סביבת המחקר"), []); assert.deepEqual(at("סוד החשמל"), []);
});

test("a word also continues to the calculator, by the rule of the Home field; a number does not", () => {
  assert.equal(siteSearchGematriaHref("משיח"), `/gematria?q=${encodeURIComponent("משיח")}`); assert.equal(siteSearchGematriaHref("358"), null);
});

test("the Hall offers only rooms a visitor can enter, and only by what is there today", async () => {
  const out = await build({ stdin: { resolveDir: root, loader: "js", contents: `export * from "./src/components/heichal/royal20/destinations.js"; export { allRooms } from "./src/components/heichal/royal20/map.js";` },
    bundle: true, write: false, format: "esm", platform: "node", define: { "import.meta.env": JSON.stringify({ VITE_PUBLIC_READING_RELEASE: "public-reading-20261101" }), __SOD_2029_BUILD__: "true", __SOD_PUBLIC_READING_PRODUCTION_ARTIFACT__: "true" } });
  const file = join(mkdtempSync(join(tmpdir(), "one-search-")), "hall.mjs"); writeFileSync(file, out.outputFiles[0].text);
  const hall = await import(pathToFileURL(file).href);
  const offered = new Set();
  for (const room of hall.allRooms) for (const word of [room.title, ...room.parts, ...room.extra]) for (const item of hall.suggestions(word)) offered.add(item.id.slice("heichal-".length));
  assert.ok(offered.size >= 8);
  for (const id of offered) assert.ok(hall.roomOpen(id) && (hall.labOpen(id) || hall.roomLive({ id }) || id === "me"), id);
  for (const id of ["journeys", "mirrors", "builder", "automatic", "intelligence", "raziel", "atlas", "treasury", "library", "life", "return"]) assert.ok(!offered.has(id), `${id} is closed`);
  assert.deepEqual(hall.suggestions("גן האותיות"), [], "a plan for later is not a result");
  const mixed = siteSearchPlaces("היכל", { production: true, rooms: hall.suggestions("היכל") });
  assert.equal(mixed[0].href, "/heichal");
  assert.ok(siteSearchPlaces("אותיות", { production: true, rooms: hall.suggestions("אותיות") }).some(item => item.kind === "hall" && item.href.startsWith("/heichal?room=")));
});

test("one source: the three fields draw the results of one hook, and no page keeps a list of its own", () => {
  const files = readdirSync(join(root, "src"), { recursive: true }).map(String).filter(f => /\.jsx?$/.test(f) && !/\.test\./.test(f));
  const having = text => files.filter(f => readFileSync(join(root, "src", f), "utf8").includes(text)).sort();
  assert.deepEqual(having("useSiteSearch2029(query"), ["components/experience2029/SiteSearch2029.jsx", "components/experience2029/useSiteSearch2029.js"]);
  assert.deepEqual(having("SiteSearchInline2029"), ["components/experience2029/HomeSearch2029.jsx", "components/experience2029/SiteSearch2029.jsx", "components/heichal/royal20/Hall.jsx"]);
  assert.deepEqual(having("siteSearchPlaces("), ["components/experience2029/useSiteSearch2029.js", "lib/research/siteSearchPlaces2029.js"]);
});
