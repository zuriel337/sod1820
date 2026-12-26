// The pulse of the Hall (ZURIEL 337, 25.12.2026): what must stay true wherever the light and the thread stand.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = f => readFileSync(new URL(`../src/components/${f}`, import.meta.url), "utf8");
const hall = read("heichal/royal20/Hall.jsx"), seat = read("gauges2029/HallPulse2029.jsx"), css = read("gauges2029/hallPulse2029.css");
test("the Hall loads the thread only after its readable content, and takes no new read", () => {
  // the seat and the facts of the whole site; only the drawing is the Hall's own
  assert.match(seat, /gaugeDrawing\(\(\) => import\("\.\/TrendThread2029\.jsx"\)\)/); assert.match(seat, /<RoyalGaugeSlot2029 screen="heichal" drawing=\{Thread\}/);
  assert.match(read("gauges2029/TrendThread2029.jsx"), /useGaugeFacts\("heichal", \{/);
  assert.doesNotMatch(hall, /TrendThread2029|royalGauges2029|RoyalGauge/);
  assert.deepEqual([...seat.matchAll(/readResearchPulse\((\d+)\)/g)].map(m => m[1]), ["24"]);
  assert.doesNotMatch(seat + read("gauges2029/TrendThread2029.jsx"), /supabase|\.rpc\(|fetch\(|ingest/);
});
test("a light never stands without its words", () => {
  const lights = hall.match(/<HallLight /g).length, words = hall.match(/<HallWords /g).length;
  assert.equal(lights, 3); assert.equal(words, 3);
});
test("the light takes the colours of the one palette and stands still for whoever asked for no motion", () => {
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b/i);
  const moving = css.slice(css.indexOf("prefers-reduced-motion:no-preference"));
  assert.doesNotMatch(css.slice(0, css.indexOf("prefers-reduced-motion:no-preference")), /animation:/);
  for (const line of moving.split("\n").filter(l => /animation:/.test(l))) assert.match(line, /data-frame-reduced-motion/);
});
