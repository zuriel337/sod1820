// One map under the three doors of the palace (337): the name in the bar, the golden thread and the menu of the site.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createServer } from "vite";

const vite = await createServer({ configFile: false, logLevel: "error", server: { middlewareMode: true, hmr: false, ws: false }, appType: "custom", optimizeDeps: { noDiscovery: true, include: [] } });
const load = path => vite.ssrLoadModule(path);
const map = await load("/src/lib/palaceNav2029/palaceMap.js"), { inside } = await load("/src/lib/palaceNav2029/inside.js"), { litSections, lightsOf } = await load("/src/lib/palaceNav2029/lights.js");
test.after(() => vite.close());
const kingdom = map.buildKingdom({ number: "358", inside }), at = address => map.placeOf(kingdom, address);

test("every address of the menu and every room of the Hall stands in the map once", () => assert.deepEqual(map.kingdomGaps(kingdom), { missing: [], doubled: [] }));

test("an address finds its place, also when the menu does not list it", () => {
  const names = { "/heichal?lab=gatam": "gatam", "/heichal": "hall", "/heichal?lab=methods&v=one&q=אהבה&in=letters": "methods/letters", "/gematria?q=אהבה": "calculator", "/2029/gematria": "calculator", "/2029/glossary": "/beit-midrash", "/code": "cipher", "/number/358": "number:open", "/number/358#number-verses": "number:open/number-verses", "/book/ahavat-torah/museum": "/book/ahavat-torah/museum", "/world?view=connections": "/world?view=connections", "/post/some-article": "/post", "/some-article": "/post", "/tag/x": "/post", "/video/12": "/post", "/community": "people", "/researcher/x": "/community/researchers" };
  for (const [address, id] of Object.entries(names)) assert.equal(at(address).node?.id, id, address);
  for (const address of ["/login", "/2029/control", "/admin", "/start"]) assert.equal(at(address).node, null, address);
  assert.equal(at("/").node.kind, "gate"); assert.equal(at("/2029/me/saved").path[0].id, "hall");
});

test("from every place one can go up to the palace, and the small menu shows where one stands", () => {
  for (const node of kingdom.all.values()) { if (!node.href) continue; const place = at(node.href); assert.ok(place.node, node.href); let up = map.levelOf(kingdom, place.node), steps = 0; while (up && steps < 6) { up = map.upOf(kingdom, up); steps += 1; } assert.equal(up, null, node.href);
    if (["room", "tool"].includes(place.node.kind) && !place.node.number) assert.ok(map.levelRows(kingdom, map.levelOf(kingdom, place.node), place).some(r => r.lit), node.href); }
});

test("a closed room is not offered by the small menu", () => { for (const node of [kingdom.gate, ...kingdom.all.values()]) for (const row of map.levelRows(kingdom, node, { node: null, path: [] })) assert.equal(row.node.state, "open", row.title); });

test("the thread and the map work before the long lists arrive", () => { const bare = map.buildKingdom({}); assert.equal(map.placeOf(bare, "/heichal?lab=methods&v=one&in=letters").node.id, "methods"); assert.deepEqual(map.kingdomGaps(bare), { missing: [], doubled: [] }); });

test("a light comes only from a fresh answer of one day, and carries no figure", () => {
  const now = Date.parse("2026-12-26T10:00:00Z"), pulse = { version: 1, hours: 24, to: "2026-12-26T09:30:00Z", sections: [{ section: "heichal", views: 40 }, { section: "home", views: 90 }] };
  assert.deepEqual(litSections(pulse, now), ["hall"]); for (const bad of [null, { ...pulse, hours: 168 }, { ...pulse, to: "2026-12-25T09:30:00Z" }, { ...pulse, state: "refreshing" }]) assert.deepEqual(litSections(bad, now), []);
  const light = lightsOf(kingdom, at("/heichal"), [{ type: "number", value: 358 }], ["hall"]); assert.deepEqual(light(kingdom.all.get("hall")), { here: true, at: true, mine: 0, live: true, building: false }); assert.equal(light(kingdom.all.get("number:open")).mine, 1);
});

test("the seat of the frame is light: the thread, the small menu and the palace are asked for later", () => {
  const read = name => readFileSync(new URL(`../src/components/palaceNav2029/${name}`, import.meta.url), "utf8"), fixed = text => [...text.matchAll(/^import .*?from "([^"]+)"/gm)].map(m => m[1]);
  assert.deepEqual(fixed(read("PalaceNav2029.jsx")), ["react", "react-router-dom", "../../lib/publicReadingRelease2029.js"]);
  assert.ok(!fixed(read("PalaceThread2029.jsx")).some(x => /PalaceMenu|PalaceOver|PalaceMap2029|three|inside\.js/.test(x))); assert.ok(!/from "three"/.test(read("PalaceMap2029.jsx")));
});
