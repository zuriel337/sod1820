// The gauges under the World's tree (ZURIEL 337, 25.12.2026): the tree keeps its place, and the light moves only for real activity.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { hallLights, lightWords } from "../src/components/gauges2029/hallLights2029.js";
const read = f => readFileSync(new URL(`../src/components/${f}`, import.meta.url), "utf8");
const realm = read("research/WorldRealm2029.jsx"), css = read("gauges2029/worldRoots2029.css"), roots = read("gauges2029/WorldRoots2029.jsx"), slot = read("gauges2029/RoyalGaugeSlot2029.jsx");

test("the gauges stand after the whole tree and before the rooms, only while the whole tree is shown", () => {
  const tree = realm.indexOf('className="wr29-tree"'), end = realm.indexOf("</section> : null}", tree), seat = realm.indexOf('<RoyalGaugeSlot2029 screen="world" />'), rooms = realm.indexOf('className="wr29-rooms"');
  assert.ok(tree > 0 && end > tree && seat > end && rooms > seat);
  assert.match(realm, /\{tree && !room \? <RoyalGaugeSlot2029 screen="world" \/> : null\}/);
  assert.match(slot, /Roots = gaugeDrawing\(\(\) => import\("\.\/WorldRoots2029\.jsx"\)\)/, "loaded on demand");
});
test("the place is kept before the gauges load", () => {
  assert.match(slot, /world: "clamp\(76px, calc\(\(760px - 100vw\) \* 999\), 120px\)"/);
});
test("words and motion only for an activity the public reader names in the last day", () => {
  const now = Date.now(), day = { version: 1, state: "measured", hours: 24, to: new Date(now).toISOString(), sections: [{ section: "calculator", views: 29 }], totals: {} };
  const say = p => lightWords(hallLights(p, now), ["gematria", "cipher"]);
  assert.equal(say(day), "פעילות במחשבון ביממה האחרונה");
  assert.equal(say({ ...day, sections: [] }), null);
  assert.equal(say({ ...day, hours: 168 }), null);
  assert.equal(say({ ...day, to: new Date(now - 5 * 3600000).toISOString() }), null);
  assert.equal(say(null), null);
  assert.match(roots, /data-live=\{words \? "" : undefined\}/);
  const moving = css.split("\n").filter(l => /animation:|animation-name:/.test(l));
  assert.equal(moving.length, 3);
  for (const l of moving) assert.match(l, /data-frame-reduced-motion="true"[^{]*\.wt337\[data-live\]/);
  assert.ok(css.indexOf("prefers-reduced-motion:no-preference") < css.indexOf("animation:"));
});
