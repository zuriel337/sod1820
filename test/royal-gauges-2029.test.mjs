// The family of royal gauges (ZURIEL 337, 24.12.2026): a gauge shows only what a reader answered, counts a finding once, keeps the approval states apart, and is not loaded by the shell.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { GAUGE_FORMS, GAUGE_SCREENS, activityFacts, searchFacts, clockFacts, formsFor, gaugeFacts, gaugeNote, gaugeSentence, monthFacts } from "../src/components/gauges2029/gaugeModels2029.js";

const DIR = new URL("../src/components/gauges2029/", import.meta.url), files = readdirSync(DIR), read = f => readFileSync(new URL(f, DIR), "utf8");
const STAGES = [["intake", "נקלטו", 21], ["calc", "החישוב אומת", 18], ["research", "אושרו מחקרית", 5], ["tree", "שולבו בעץ", 0], ["promo", "פורסמו", 5]].map(([id, label, count]) => ({ id, label, count }));
const findings = { ref: "1237", findings: 21, partly: 0, awaiting: 16, noReview: 0, stages: STAGES };
const pulse = JSON.parse(readFileSync(new URL("./fixtures/pulse-live-shape-20261208.json", import.meta.url), "utf8")).sample;
const hours = Array.from({ length: 7 }, () => Array.from({ length: 24 }, (_, h) => (h === 7 ? 9 : 1)));
const rhythm = { version: 1, after: "2026-10-31", through: "2026-12-24", total: 224, cal: { "2026-12-21": 12, "2026-12-22": 3, "2026-12-24": 12 }, hours };

test("six alternatives or more, each with one name, and every screen names only forms that exist", () => {
  assert.ok(GAUGE_FORMS.length >= 6);
  assert.equal(new Set(GAUGE_FORMS.map(f => f.name)).size, GAUGE_FORMS.length);
  assert.deepEqual(Object.keys(GAUGE_SCREENS), ["calculator", "number", "els", "home", "now", "world", "community", "researcher"]);
  for (const s of Object.values(GAUGE_SCREENS)) for (const id of [s.top, ...s.deep]) assert.ok(GAUGE_FORMS.some(f => f.id === id), id);
});
test("no answer is no gauge: nothing is invented for a reader that failed", () => {
  for (const screen of Object.keys(GAUGE_SCREENS)) assert.deepEqual(formsFor(gaugeFacts({ screen })), []);
  assert.deepEqual(formsFor(gaugeFacts({ screen: "number", findings: { ...findings, findings: 0, stages: STAGES.map(s => ({ ...s, count: 0 })), awaiting: 0 } })), [], "a number without findings has no ring at zero");
});
test("the screen's own gauge comes first, then its depth in the order it asked for", () => {
  const f = gaugeFacts({ screen: "number", findings });
  assert.deepEqual(formsFor(f, ["ring", "stages", "states", "trend"]).map(x => x.id), ["ring", "stages", "states"], "no list, no trend");
});
test("intake, calculation, approval, tree and publication stay five separate measures; the four approval states are one whole", () => {
  const f = gaugeFacts({ screen: "number", findings }).findings;
  assert.deepEqual(f.stages.map(s => s.count), [21, 18, 5, 0, 5]);
  assert.equal(f.states.reduce((n, s) => n + s.count, 0), f.total);
  assert.match(gaugeNote("stages", { findings: f }), /אין לחבר/);
  assert.equal(gaugeSentence("ring", { findings: f }), "5 מתוך 21 ממצאים אושרו מחקרית");
});
test("states that do not add up to the total are not drawn", () => {
  assert.equal(gaugeFacts({ screen: "number", findings: { ...findings, awaiting: 3 } }).findings, null);
});
test("a trend by months needs the whole list; one page of it is not a trend", () => {
  const items = ["2026-10-02", "2026-10-04", "2026-12-01"].map((at, i) => ({ id: i, at }));
  assert.deepEqual(monthFacts({ items, findings: 3, next: null }, "2026-12"), [{ m: "2026-10", n: 2 }, { m: "2026-11", n: 0 }, { m: "2026-12", n: 1 }]);
  assert.equal(monthFacts({ items, findings: 46, next: null }, "2026-12"), null);
  assert.equal(monthFacts({ items, findings: 3, next: "x" }, "2026-12"), null);
});
test("the privacy floor of the pulse is kept: a masked count is no figure, and halves add up to the week", () => {
  const f = gaugeFacts({ screen: "calculator", pulse }).activity;
  assert.equal(f.value, 40);
  assert.equal(f.halves.recent + f.halves.earlier, f.value);
  assert.equal(gaugeFacts({ screen: "calculator", pulse: { ...pulse, trend: [{ ...pulse.trend[0], recent: 26 }] } }).activity.halves, null, "halves of something else are not shown");
  assert.equal(gaugeFacts({ screen: "calculator", pulse: { ...pulse, totals: { human: { computes: 9 } } } }).activity, null);
  assert.equal(gaugeFacts({ screen: "calculator", pulse: { ...pulse, state: "refreshing" } }).activity, null);
  assert.doesNotMatch(read("gaugeModels2029.js"), /visitor|user_id|session/i);
});
test("a clock needs a hundred messages before it names an hour, and a grid that adds up to its total", () => {
  assert.equal(clockFacts(rhythm).peak, 7);
  assert.equal(clockFacts({ ...rhythm, total: 312 }), null);
  const few = hours.map(row => row.map((n, h) => (h === 7 ? 9 : 0)));
  assert.equal(clockFacts({ ...rhythm, hours: few, total: 63 }), null);
});
test("two days that share the top are both named, and the figure beside the drawing is the figure of the drawing", () => {
  const f = gaugeFacts({ screen: "home", pulse, rhythm });
  assert.match(gaugeSentence("week", f), /^27 הודעות בקהילה השבוע\. הימים הפעילים ביותר: יום שני והיום$/);
  assert.match(gaugeSentence("pulse", f), /^27 הודעות בקהילה ב־7 הימים האחרונים, מהן 12 היום$/);
  assert.match(read("RoyalGaugeTop2029.jsx"), /form === "pulse" \|\| form === "week"\) return \[\[he\(f\.week/);
});
test("the family has no colour, reader, cache or timer of its own", () => {
  for (const f of files) {
    const s = read(f).replace(/\/\*[\s\S]*?\*\/|^\/\/.*$/gm, "");
    assert.doesNotMatch(s, /#[0-9a-f]{3,8}\b(?=[;"',)\s])/i, `${f}: a literal colour`);
    assert.doesNotMatch(s, /\.rpc\(|supabase|localStorage|setInterval/, `${f}: a reader or a timer of its own`);
  }
});
test("nothing heavy at the top: 3D sits behind the open sheet, and the shell does not import the family", () => {
  for (const f of ["RoyalGauges2029.jsx", "RoyalGaugeTop2029.jsx", "gaugeModels2029.js"]) assert.doesNotMatch(read(f), /three|StagesHall3D|spatial/, f);
  assert.match(read("RoyalGaugeDepth2029.jsx"), /lazy\(\(\) => import\("\.\/StagesHall3D2029\.jsx"\)\)/);
  for (const f of ["Sod2029Shell.jsx", "SystemFrame2029.jsx"]) assert.doesNotMatch(readFileSync(new URL(`../src/components/experience2029/${f}`, import.meta.url), "utf8"), /gauges2029/);
});
test("motion rests for whoever asked for it, and forced colours keep the drawing", () => {
  const css = read("royalGauges2029.css");
  assert.match(css, /prefers-reduced-motion:no-preference/); assert.match(css, /data-frame-reduced-motion="true"/); assert.match(css, /forced-colors:active/);
  assert.match(css, /\.rg29-arc\{stroke:Highlight\}/, "the arc of the ring stays apart from its channel");
  assert.equal(css.replace(/@media \(prefers-reduced-motion:no-preference\)\{[\s\S]*?\n\}/, "").match(/animation:/g), null);
});

test("night has no brown: gold is a line, a digit or a light, and is never mixed with the blue", () => {
  const css = readFileSync(new URL("../src/components/gauges2029/royalGauges2029.css", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  for (const mix of css.match(/color-mix\([^;{}]*\)/g) || [])
    assert.ok(!(/gold|warm/i.test(mix) && /sapphire|blue|depth|card/i.test(mix)), `gold over blue turns brown: ${mix}`);
});

test("the site speaks first about its searches: calculators and cipher lead on the Home and in Now, and the community leads only in the community", () => {
  for (const id of ["home", "now"]) { assert.equal(GAUGE_SCREENS[id].top, "searches"); assert.deepEqual(GAUGE_SCREENS[id].reads, ["pulse"], "the top line costs one read"); }
  for (const id of ["calculator", "els"]) assert.ok(GAUGE_SCREENS[id].deep.includes("searches"));
  const community = ["pulse", "clock", "week"];
  assert.deepEqual(Object.keys(GAUGE_SCREENS).filter(id => community.includes(GAUGE_SCREENS[id].top)), ["community"]);
});
test("the arc of the searches holds the calculators and the cipher apart, adds them once, and is not drawn when one of them is masked", () => {
  const p = { ...pulse, hours: 168, totals: { ...pulse.totals, human: { ...pulse.totals.human, computes: 994, els_searches: 206 } } };
  const day = { ...p, hours: 24, totals: { ...p.totals, human: { ...p.totals.human, computes: 139, els_searches: 36 } } };
  assert.deepEqual(searchFacts(p, day), { total: 1200, calc: { value: 994, today: 139 }, els: { value: 206, today: 36 } });
  assert.equal(searchFacts(p).calc.today, null, "no answer for the day is no figure, not zero");
  assert.equal(searchFacts(p, p).calc.today, null, "a week is never shown as a day");
  assert.equal(searchFacts({ ...p, totals: { ...p.totals, human: { ...p.totals.human, els_searches: null } } }), null);
  assert.equal(activityFacts(p).label, "חיפושים במחשבונים");
  assert.equal(gaugeSentence("searches", gaugeFacts({ screen: "home", pulse: p })), "1,200 חיפושים ב־7 הימים האחרונים: 994 במחשבונים ו־206 בצופן");
});
