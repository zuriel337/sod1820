// The community reader answers whole days, up to yesterday (community_rhythm_v1). The last day it gives is not "today" (audit, 29.12.2026).
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
const scratch = mkdtempSync(join(tmpdir(), "days337-")), out = join(scratch, "m.mjs");
test.after(() => rmSync(scratch, { recursive: true, force: true }));
await build({ entryPoints: ["src/components/gauges2029/gaugeModels2029.js"], bundle: true, format: "esm", platform: "node", outfile: out, logLevel: "silent", define: { "import.meta.env": "{}" }, external: ["react", "react-dom", "react-router-dom"] });
const { dayFacts, weekFacts, gaugeSentence, gaugeNote } = await import(pathToFileURL(out).href);
const rhythm = (through, asOf) => ({ version: 1, asOf, after: "2026-12-01", through, cal: { "2026-12-28": 28, "2026-12-27": 9, "2026-12-29": 3 } });
const say = (form, days, f = gaugeSentence) => f(form, { days, week: weekFacts(days) });
test("yesterday is called yesterday", () => {
  const days = dayFacts(rhythm("2026-12-28", "2026-12-29")), week = weekFacts(days);
  assert.match(say("pulse", days), /מהן 28 אתמול$/); assert.match(say("week", days), /: אתמול$/);
  assert.deepEqual(week.filter(d => d.word).map(d => [d.d, d.word, d.today]), [["2026-12-28", "אתמול", false]]);
  for (const form of ["pulse", "week"]) assert.doesNotMatch(say(form, days, gaugeNote), /עד היום|נמדד עד עכשיו/);
});
test("a day that is still running is called today", () => {
  const days = dayFacts(rhythm("2026-12-29", "2026-12-29"));
  assert.match(say("pulse", days), /מהן 3 היום$/); assert.equal(weekFacts(days).filter(d => d.today).length, 1);
});
test("the reader of the site says its day by the clock of Israel", async () => {
  const text = await readFile("src/components/gauges2029/gaugeReaders2029.js", "utf8");
  assert.match(text, /readCommunityRhythm\(rhythmAnchor\(\)\)\.then\(r => \(r \? \{ \.\.\.r, asOf: israelDay\(\) \} : r\)\)/);
  const day = new Function("return " + /israelDay = (.*);/.exec(text)[1])();
  assert.equal(day(new Date("2026-12-29T13:00:00Z")), "2026-12-29"); assert.equal(day(new Date("2026-12-29T22:30:00Z")), "2026-12-30");
});
test("the end of the pulse line carries the word of its last day, never a fixed today", async () => {
  const text = await readFile("src/components/gauges2029/RoyalGauges2029.jsx", "utf8"), body = text.slice(text.indexOf("function PulseGauge"), text.indexOf("export function", text.indexOf("function PulseGauge") + 9));
  assert.match(body, /\{lastWord\(days\)\}<\/text>/); assert.doesNotMatch(body, />היום</);
});
