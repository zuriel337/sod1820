import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { fixtureView } from "../src/components/contributor2029/publicContributor2029Fixtures.js";
import { growTree, project, treeFrame, LEAVES_MOST } from "../src/components/tree2029/treeShape2029.js";
import { contributorWings, courseOf, daysOf, monthsOf } from "../src/components/contributor2029/tree/contributorWings2029.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const TREE = "src/components/tree2029", PAGE = "src/components/contributor2029/tree";
const files = [TREE, PAGE].flatMap((dir) => readdirSync(new URL(`../${dir}`, import.meta.url)).map((name) => `${dir}/${name}`));
const wing = (id, count, fruits = []) => ({ id, count, w: 84, h: 52, fruits: fruits.map((key) => ({ key, w: 56, h: 48 })) });

test("one tree: the writer's page and the World stand on the same stage, the same walk and the same trunk", () => {
  for (const page of [`${PAGE}/ContributorTree2029.jsx`, "src/components/research/WorldRealm2029.jsx"]) {
    const source = read(page);
    for (const part of ["<TreeStage2029", "<TreeWalk2029", "<TreeTrunk2029"]) assert.ok(source.includes(part), `${page} ${part}`);
  }
  assert.match(read(`${TREE}/TreeWalk2029.jsx`), /from "\.\.\/heichal\/Steps2029\.jsx"/, "right and left are the Hall's own steps, never a copy");
});

test("nothing heavy and nothing from outside: no library, no store, no write, and the light is loaded apart", () => {
  for (const file of files) {
    const source = read(file);
    assert.doesNotMatch(source, /from "(three|gsap|d3|@react-three)[^"]*"|https?:\/\/(?!www\.w3\.org)|localStorage|sessionStorage|\.(insert|update|upsert|rpc)\(/, file);
    if (file.endsWith(".css")) assert.doesNotMatch(source, /#[0-9a-f]{3,8}\b(?=[;\s,)}])(?<!#root|#000)/i, `${file}: colours come from the page's roles only`);
  }
  assert.match(read(`${TREE}/TreeStage2029.jsx`), /import\("\.\/treeLight2029\.js"\)/);
  const size = files.filter((file) => file.startsWith(TREE)).reduce((sum, file) => sum + gzipSync(read(file)).length, 0);
  assert.ok(size < 20000, `the whole tree is ${size} bytes`);
});

test("motion stops for a reader who asked for less of it, and the tree is still there without a graphics program", () => {
  const stage = read(`${TREE}/TreeStage2029.jsx`), light = read(`${TREE}/treeLight2029.js`);
  assert.match(stage, /prefers-reduced-motion: reduce/); assert.match(stage, /document\.hidden/);
  assert.match(light, /if \(!gl\) return drawnTree\(canvas\)/);
});

test("the middle stays deep under the names: strands cover instead of adding up to white, and the letters keep a quiet edge", () => {
  const light = read(`${TREE}/treeLight2029.js`), css = read(`${TREE}/tree2029.css`);
  for (const [, cover] of light.matchAll(/a\*mix\((\.\d+),1\.,uDay\)\)/g)) assert.ok(Number(cover) >= .8, `a strand covers what is behind it (${cover})`);
  assert.match(css, /--tree-tone:color-mix\([^;]*--s29-brand-sapphire/, "the light is sapphire, not the pale ink of a link");
  assert.match(css, /\.tree-names li span[^{]*\{text-shadow:[^}]*--tree-ground/);
  assert.match(read(`${TREE}/TreeStage2029.jsx`), /real \/ 1000 \* \(state\.ready/, "the tree grows by the clock, so a slow device is not left without it");
});

test("the words of a phone never leave the stage and never cover one another", () => {
  const frame = treeFrame(390, 410), wings = Array.from({ length: 8 }, (_, i) => wing(`w${i}`, 40));
  const tree = growTree({ wings, frame, seed: "a" }), spots = tree.names.map((name, i) => { const tip = project(tree.all, tree.tips[i]); return { x: tip.x + name.x, y: tip.y + name.y }; });
  spots.forEach((a, i) => { assert.ok(a.x - 42 >= -1 && a.x + 42 <= 391, `name ${i} at ${a.x}`);
    spots.slice(i + 1).forEach((b) => assert.ok(Math.abs(a.x - b.x) > 80 || Math.abs(a.y - b.y) > 50, "two names meet")); });
  const world = growTree({ frame: treeFrame(390, 470), seed: "1820", wings: wings.map((one) => ({ ...one, count: 0, w: 92, h: 98 })) });
  const marks = world.names.map((name, i) => { const tip = project(world.all, world.tips[i]); return { x: tip.x + name.x, y: tip.y + name.y }; });
  marks.forEach((a, i) => marks.slice(i + 1).forEach((b) => assert.ok(Math.abs(a.x - b.x) >= 88 || Math.abs(a.y - b.y) >= 92, "a medallion covers a name on a short phone")));
  assert.equal(JSON.stringify(growTree({ wings, frame, seed: "a" }).tips), JSON.stringify(tree.tips), "the same person has the same tree every time");
});

test("a few pictures stand in rows, whole and apart; the leaves of a rich writer stay within the budget of a phone", () => {
  const pictures = growTree({ frame: treeFrame(390, 440), seed: "c", wings: [{ ...wing("stream", 54), fruits: [1, 2, 3, 4].map((key) => ({ key, w: 104, h: 116 })) }, wing("river", 54)] });
  const spots = pictures.leaves.filter((leaf) => leaf.wing === 0 && leaf.kind).map((leaf) => project(pictures.cams[0], leaf.at));
  assert.equal(spots.length, 4);
  spots.forEach((a, i) => spots.slice(i + 1).forEach((b) => assert.ok(Math.abs(a.x - b.x) >= 100 || Math.abs(a.y - b.y) >= 112, "two pictures meet")));
  assert.ok(spots[0].x > spots[1].x, "the newest stands on the right");
  const tree = growTree({ wings: [wing("all", 5000)], frame: treeFrame(390, 410), seed: "b" });
  assert.ok(tree.leaves.length <= LEAVES_MOST.narrow + 1);
});

test("a branch says a number only when it is known", () => {
  const sections = [["sources", "מקורות"], ["findings", "ממצאים"], ["gematria", "גימטריות"]], view = fixtureView();
  const known = contributorWings(view, sections), waiting = contributorWings({ ...view, opening: true }, sections);
  assert.ok(known.length > 0);
  for (const one of known) if (one.countText) assert.equal(Number(one.countText.replace(/\D/g, "")), one.count);
  for (const one of waiting) assert.equal(one.countText, "", "nothing is counted before it is read");
});

test("the river keeps every item once, newest first, and undated material is not given a date", () => {
  const rows = [["a", "2026-12-20T10:00:00Z"], ["b", "2026-12-20T08:00:00Z"], ["c", "2026-11-02T08:00:00Z"], ["d", null]].map(([id, publishedAt]) => ({ id, publishedAt, date: publishedAt, title: id }));
  const days = daysOf(rows, "newest"), flat = days.flatMap((day) => day.items.map((item) => item.id));
  assert.deepEqual([...flat].sort(), ["a", "b", "c", "d"]);
  const wide = courseOf(days, true).flatMap((part) => part.run ? part.run : [part.day]).flatMap((day) => day.items.map((item) => item.id));
  assert.deepEqual([...wide].sort(), ["a", "b", "c", "d"], "two columns drop nothing");
  assert.ok(Array.isArray(monthsOf(rows, 6, true)));
});

test("returning from a branch also closes its links to pointer and keyboard input", () => {
  const stage = read("src/components/tree2029/TreeStage2029.jsx");
  const css = read("src/components/research/worldRealm2029.css");
  assert.match(stage, /list\.style\.visibility = show < \.04 \? "hidden" : "visible"/);
  assert.match(css, /\.wr29 \.tree-fruits > ul > li\s*\{visibility:inherit!important\}/,
    "a previously visible leaf inherits the hidden list even when its last inline style is visible");
});

test("the World's room is in its address, a legacy comparison cannot replace the tree, and no room is dropped", () => {
  const view = read("src/components/research/WorldRealm2029.jsx");
  for (const id of ["stream", "river", "time", "series", "topics", "numbers", "community", "journeys"]) assert.match(view, new RegExp(`<Room(?: ref=\\{\\w+\\})? id="${id}"`), id);
  for (const [, id, title] of view.matchAll(/<Room(?: ref=\{\w+\})? id="(\w+)" title="([^"]+)"/g)) assert.ok(view.includes(`${id}: ["${title}", `), `${id}: the branch and its room carry one name`);
  assert.match(view, /params\.get\("room"\)/); assert.doesNotMatch(view, /params\.get\("tree"\)/);
  assert.match(view, /className="wr29-tree"/);
  assert.match(view, /hidden=\{Boolean\(at\) && at !== id\}/, "a closed room is hidden, never removed: its door and its reads stay");
});

test("what the earlier page gave is still given: the whole history by number at its known address, the way back to everything, and the links about the person", () => {
  const page = read(`${PAGE}/ContributorTree2029.jsx`);
  assert.match(page, /WHOLE = "pc-discoveries-title"/); assert.match(page, /place\.hash !== `#\$\{WHOLE\}`/);
  assert.match(page, /writerDiscoveryGroups2029\(history, \{ window: history\.length \}\)/, "the whole history, never only its newest part");
  for (const words of ["כל היסטוריית הגילויים", "לכל הכתבים", "סגירת הפרטים", "ממצאים וכתבים", "הממצאים בעולם", "כל הכתבים"]) assert.ok(page.includes(words), words);
});

test("the public words are the site's voice", () => {
  for (const file of files.filter((name) => name.endsWith(".jsx"))) assert.doesNotMatch(read(file), /בעלים|בעל האתר/, file);
  assert.ok(existsSync(new URL("../src/components/contributor2029/hall/hallSwitch2029.js", import.meta.url)), "the seven directions stay for comparison");
});
