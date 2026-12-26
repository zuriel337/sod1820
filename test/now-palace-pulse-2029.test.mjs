// The pulse of the palace in the "Now" sheet (ZURIEL 337, 25.12.2026): the measures of the statistics page, one at a time, over the publications and never in their place.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { GAUGE_SCREENS, nowMeasures } from "../src/components/gauges2029/gaugeModels2029.js";

const read = path => readFile(new URL(`../src/components/${path}`, import.meta.url), "utf8");
const facts = {
  trends: { numbers: [{ n: 358, place: 1, turn: 1 }, { n: 345, place: 2, turn: null }, { n: 441, place: 3, turn: 1 }], phrases: [] },
  searches: { total: 1216, calc: { value: 1009 }, els: { value: 207 } }, people: { value: 53, hour: null }, activity: { halves: { recent: 574, earlier: 435 } },
  total: { value: 103513, since: "2026-06" }, added: { posts: 7, messages: 46, convergences: 204, ciphers: 91 },
};

test("the measures speak of the research and of the palace in turn, and the research opens", () => {
  const list = nowMeasures(facts, { reality: { title: "תיעוד", at: "2026-12-25T10:00:00Z", source: "reality" } }), ids = list.map(m => m.id);
  assert.equal(ids[0], "trends"); assert.equal(ids[1], "reality"); assert.equal(new Set(ids).size, ids.length, "each measure once");
  for (const id of ["searches", "rising", "people", "trend", "total", "community", "posts", "published"]) assert.ok(ids.includes(id), id);
  assert.equal(list.find(m => m.id === "rising").value, 441, "a number that rises and is not the first one");
  for (const m of list) assert.ok(m.press.depth || m.press.source || m.press.href, `${m.id} opens something`);
});

test("a part that nobody measured has no measure: never a zero and never an invented one", () => {
  assert.deepEqual(nowMeasures({}, {}), []);
  assert.deepEqual(nowMeasures({ added: { posts: 0, messages: null, convergences: null, ciphers: null } }, {}), []);
  const still = nowMeasures({ trends: { numbers: [{ n: 358, place: 1, turn: 1 }], phrases: [] } }, {});
  assert.deepEqual(still.map(m => m.id), ["trends"], "the first number is not told a second time as a rising one");
});

test("no names, and nothing about journeys or visits, which have no public measure", () => {
  const words = JSON.stringify(nowMeasures(facts, {}));
  assert.doesNotMatch(words, /מסע|מבקר|גולש|בעלים/);
});

test("opening the sheet costs the two reads of the statistics page; the drawing reads, stores and polls nothing by itself", async () => {
  assert.deepEqual(GAUGE_SCREENS.now.reads, ["pulse", "trends"]);
  const pulse = await read("gauges2029/NowPalacePulse2029.jsx");
  assert.doesNotMatch(pulse, /supabase|fetch\(|setInterval|localStorage/);
  assert.match(pulse, /useGaugeFacts\("now"/);
  assert.match(await read("gauges2029/RoyalGaugeSlot2029.jsx"), /Pulse = gaugeDrawing\(\(\) => import\("\.\/NowPalacePulse2029\.jsx"\)\)/, "loaded when the sheet opens, not with the page");
});

test("the sheet keeps every tool of the stream, in one fold, and the publications start under one line of the pulse", async () => {
  const sheet = await read("experience2029/NowPublications2029.jsx"), fold = sheet.slice(sheet.indexOf("now337-order"), sheet.indexOf("</details>", sheet.indexOf("now337-order")));
  for (const tool of ["NowSourcePicker2029", "הכול · כרונולוגי", "לפי מקורות", "סדרה", "מדיה"]) assert.ok(fold.includes(tool), tool);
  const bar = sheet.slice(sheet.indexOf("now337-bar"), sheet.indexOf("now337-state")).replace(fold, "");
  assert.match(bar, /<a className="now337-stats" href="\/stats"/, "the way to all the statistics stands in the bar, and does not wait for the pulse");
});
