// The World's tree (ZURIEL 337, 25.12.2026): one stage, one walk, one trunk. The tree keeps its place, its names stay readable, and it asks for nothing from outside.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { growTree, project, treeFrame } from "../src/components/tree2029/treeShape2029.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const TREE = "src/components/tree2029", files = readdirSync(new URL(`../${TREE}`, import.meta.url)).map((name) => `${TREE}/${name}`);
const wing = (id, count, fruits = []) => ({ id, count, w: 84, h: 52, fruits: fruits.map((key) => ({ key, w: 56, h: 48 })) });

test("the World stands on the one stage, the one walk and the one trunk", () => {
  const source = read("src/components/research/WorldRealm2029.jsx");
  for (const part of ["<TreeStage2029", "<TreeWalk2029", "<TreeTrunk2029"]) assert.ok(source.includes(part), part);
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

test("a name is never covered: the higher branch stands over the medallion below it", () => {
  assert.match(read(`${TREE}/TreeStage2029.jsx`), /node\.style\.zIndex = String\(Math\.max\(0, 900 - Math\.round\(spot\.y\)\)\)/);
  assert.match(read(`${TREE}/tree2029.css`), /\.tree-stage ul\{[^}]*isolation:isolate\}/, "the order stays inside the tree and never rises over the walk or the bars");
});

test("the World's room is in its address, and no room is dropped", () => {
  const view = read("src/components/research/WorldRealm2029.jsx");
  for (const id of ["stream", "river", "time", "series", "topics", "numbers", "community", "journeys"]) assert.match(view, new RegExp(`<Room(?: ref=\\{\\w+\\})? id="${id}"`), id);
  for (const [, id, title] of view.matchAll(/<Room(?: ref=\{\w+\})? id="(\w+)" title="([^"]+)"/g)) assert.ok(view.includes(`${id}: ["${title}", `), `${id}: the branch and its room carry one name`);
  assert.match(view, /params\.get\("room"\)/);
  assert.match(view, /hidden=\{Boolean\(at\) && at !== id\}/, "a closed room is hidden, never removed: its door and its reads stay");
});
