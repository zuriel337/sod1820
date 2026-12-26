import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
const out = await build({ stdin: { contents: 'export * from "./src/components/gauges2029/hallLights2029.js"', resolveDir: process.cwd() }, bundle: true, write: false, format: "esm", platform: "node",
  plugins: [{ name: "s", setup(b) { b.onResolve({ filter: /supabase\.js$/ }, () => ({ path: "s", namespace: "s" })); b.onLoad({ filter: /.*/, namespace: "s" }, () => ({ contents: "export const supabase = {}" })); } }] });
const { hallLights, lightWords } = await import("data:text/javascript;base64," + Buffer.from(out.outputFiles[0].text).toString("base64"));
const now = Date.parse("2026-12-25T01:40:00Z"), pulse = { version: 1, hours: 24, to: "2026-12-25T01:33:00+00:00", sections: [{ section: "calculator", views: 23 }, { section: "number", views: 41 }] };
test("a room is lit only by the tool it opens to, with words and no figure", () => {
  const lit = hallLights(pulse, now); assert.deepEqual(Object.keys(lit), ["calculator"]); assert.equal(lightWords(lit, ["methods", "calculator", "cipher"]), "פעילות במחשבון ביממה האחרונה"); assert.equal(lightWords(lit, ["cipher"]), null);
  const both = hallLights({ ...pulse, sections: [...pulse.sections, { section: "els", views: 14 }] }, now); assert.equal(lightWords(both, ["calculator", "cipher"]), "פעילות במחשבון ובצופן ביממה האחרונה");
});
test("no list, another window, a refreshing answer or an old answer light nothing", () => {
  for (const bad of [null, { ...pulse, hours: 168 }, { ...pulse, state: "refreshing" }, { ...pulse, sections: { n: 1 } }, { ...pulse, to: "2026-12-24T20:00:00+00:00" }, { ...pulse, to: undefined }]) assert.deepEqual(hallLights(bad, now), {});
});
