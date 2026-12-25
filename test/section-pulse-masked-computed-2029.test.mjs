// Incident 8.12.2026: every /number/<n> page rendered "משהו השתבש בטעינת הדף" for visitors because the public pulse RPC answers
// `computed` as a masked total ({ mask, events }) and the number strip called computed.find(...) on it. The strip reads only the shapes
// it was promised (lists are lists), and a failure inside it can no longer take the page down.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";

// Bundled next to the installed packages (so react resolves), removed afterwards.
const cache = fileURLToPath(new URL("../node_modules/.cache/", import.meta.url));
mkdirSync(cache, { recursive: true });
const dir = mkdtempSync(join(cache, "section-pulse-"));
const out = join(dir, "pulse.mjs");
await build({ entryPoints: [new URL("../src/components/experience2029/SectionPulse2029.jsx", import.meta.url).pathname], bundle: true, format: "esm", platform: "node",
  outfile: out, external: ["react", "react/jsx-runtime", "react-router-dom"], loader: { ".css": "empty" }, jsx: "automatic", logLevel: "silent" });
const { sectionPulseItems2029 } = await import(pathToFileURL(out).href);
test.after(() => rmSync(dir, { recursive: true, force: true }));

// The live answer, as fn_ti_activity_pulse2029 returns it since the measurement window of 7.12.2026 (shape only, no real counts).
const live = { version: 1, state: "measured", computed: { mask: "*****", events: 221 }, numbers: [{ n: 631, events: 4, last_at: "2026-12-08T10:00:00Z" }, { n: 12, events: 2, last_at: "2026-12-08T09:00:00Z" }],
  history: { combined: true, top_values: [{ n: 631, count: 50 }] }, sections: [{ section: "els", views: 9 }], totals: { human: { calculator: 3, computes: 2, els_searches: 2 } } };

test("a masked `computed` object does not throw in the number strip, and a number's own opens still show", () => {
  const items = sectionPulseItems2029("number", live, 631);
  assert.ok(items.some(x => x.key === "self"), "own opens");
  assert.ok(items.some(x => x.key === "ever"), "history total");
  assert.ok(!items.some(x => x.key === "computed"), "the masked total is never shown as a per-value count");
  assert.ok(items.some(x => x.key === "n12"), "another recently opened number");
});

test("a masked `computed` object does not throw in the calculator strip", () => {
  const items = sectionPulseItems2029("calculator", live);
  assert.ok(!items.some(x => String(x.key).startsWith("c")), "no per-value rows from a masked total");
  // ZURIEL 24.12.2026: the strip names computations, not every calculator action.
  assert.deepEqual(items.filter(x => x.key === "a").map(x => [x.s, String(x.b)]), [["חישובים", "2"]], "the computation total stays");
});

test("a list `computed` (the earlier answer) still shows its per-value rows", () => {
  const list = { ...live, computed: [{ n: 631, events: 5 }, { n: 7, events: 3 }] };
  assert.ok(sectionPulseItems2029("number", list, 631).some(x => x.key === "computed"));
  assert.ok(sectionPulseItems2029("calculator", list).some(x => x.key === "c7"));
});

test("any non-list in any list position is 'no list', never an error", () => {
  const broken = { version: 1, computed: 5, numbers: { a: 1 }, history: { top_values: "x" }, sections: null };
  for (const section of ["number", "els", "calculator"]) assert.doesNotThrow(() => sectionPulseItems2029(section, broken, 631), section);
});

test("the strip sits inside the incident boundary with an empty fallback, so a failure leaves the page", () => {
  const slot = readFileSync(new URL("../src/components/experience2029/SectionPulseSlot2029.jsx", import.meta.url), "utf8");
  assert.match(slot, /<ErrorBoundary2029 fallback=\{null\}><Suspense fallback=\{null\}><Strip /);
});
