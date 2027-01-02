import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(new URL(`../src/components/${path}`, import.meta.url), "utf8");
const gate = read("experience2029/HomeFallGate2029.jsx"), home = read("experience2029/HomeLiving2029.jsx");
const styles = read("experience2029/royalHome337.css"), river = read("research/RealityRiver2029.jsx");

test("the Home opens the waterfall of hints itself, in one door", () => {
  assert.match(gate, /HOME_FALL_PATH = "\/reality#look=book&family=16&view=river"/);
  assert.equal(gate.match(/<Link /g).length, 1);
  assert.match(home, /riverEntry, h\('div',\{className:'beside337',children:\[thisTime,fallGate\]\}\), newest/);
});

test("the entrance is lazy, its place is held, and its water is the river's own painter", () => {
  assert.match(home, /const HomeFallGate2029 = lazy\(/);
  assert.match(gate, /lazy\(\(\) => import\("\.\.\/research\/RiverWater2029\.jsx"\)\)/);
  assert.match(gate, /near \? <Suspense/);
  assert.match(styles, /\.fallgate337\{--hfg-place:\d+px;min-height:var\(--hfg-place\)/);
});

test("the full stream opens as the open book, and the picture is remembered for the way back", () => {
  assert.match(river, /to:'\/reality#look=book',onClick:rememberImage,children:'לזרם המלא ←'/);
});
