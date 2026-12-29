// The family of royal gauges (ZURIEL 337, 24.12.2026): a gauge shows only what a reader answered, counts a finding once, keeps the approval states apart, and is not loaded by the shell.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { GAUGE_FORMS, GAUGE_SCREENS, SCENE_READS, peopleFacts, trendFacts, sceneOrder, sceneReel, totalFacts, turnOf, wordFacts, activityFacts, searchFacts, clockFacts, formsFor, gaugeFacts, gaugeNote, gaugeSentence, monthFacts } from "../src/components/gauges2029/gaugeModels2029.js";

const DIR = new URL("../src/components/gauges2029/", import.meta.url), files = readdirSync(DIR), read = f => readFileSync(new URL(f, DIR), "utf8");
const STAGES = [["intake", "נקלטו", 21], ["calc", "החישוב אומת", 18], ["research", "אושרו מחקרית", 5], ["tree", "שולבו בעץ", 0], ["promo", "פורסמו", 5]].map(([id, label, count]) => ({ id, label, count }));
const findings = { ref: "1237", findings: 21, partly: 0, awaiting: 16, noReview: 0, stages: STAGES };
const pulse = JSON.parse(readFileSync(new URL("./fixtures/pulse-live-shape-20261208.json", import.meta.url), "utf8")).sample;
const hours = Array.from({ length: 7 }, () => Array.from({ length: 24 }, (_, h) => (h === 7 ? 9 : 1)));
const rhythm = { version: 1, after: "2026-10-31", through: "2026-12-24", total: 224, cal: { "2026-12-21": 12, "2026-12-22": 3, "2026-12-24": 12 }, hours };

test("six alternatives or more, each with one name, and every screen names only forms that exist", () => {
  assert.ok(GAUGE_FORMS.length >= 6);
  assert.equal(new Set(GAUGE_FORMS.map(f => f.name)).size, GAUGE_FORMS.length);
  assert.deepEqual(Object.keys(GAUGE_SCREENS), ["calculator", "number", "els", "home", "homeTrends", "now", "world", "heichal", "community", "researcher", "movement", "ciphers", "stats"]);
  for (const s of Object.values(GAUGE_SCREENS)) for (const id of [s.top, ...(s.stage || []), ...s.deep]) assert.ok(GAUGE_FORMS.some(f => f.id === id), id);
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

test("the site speaks first about what people search: the trends and the searches lead on the Home and in Now, and the community leads only in the community", () => {
  for (const id of ["home", "now"]) {
    assert.equal(GAUGE_SCREENS[id].top, "trends"); assert.deepEqual(GAUGE_SCREENS[id].reads, id === "home" ? ["pulse", "trends", "words"] : ["pulse", "trends"], "three public reads on the Home, two in Now; the expressions of Now are read when its depth opens");
    assert.ok(GAUGE_SCREENS[id].stage.every(f => ["trends", "searches", "people", "total"].includes(f)), "findings and messages are not in the draw");
  }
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

const word = (phrase, ragil, more) => ({ phrase, ragil, created_at: "2026-12-24T17:31:56Z", ...more });
test("the latest gematrias: the letters of the canonical table add up to the value of the site, or the expression is not drawn", () => {
  const f = wordFacts([word("תיקון כל התיקונים", 1237), word("תיקון  כל התיקונים", 1237), word("משיח", 359), word("הימין נגד השמאל", 548, { other_method: "מסתתר" }), word("בחירות לכנסת", 1186, { other_method: "רגיל" })]);
  assert.deepEqual(f.map(w => [w.phrase, w.value]), [["תיקון כל התיקונים", 1237], ["בחירות לכנסת", 1186]], "once each, no wrong sum, and nothing of another method under its regular value");
  assert.equal(f[0].letters.reduce((n, l) => n + l.v, 0), 1237);
  assert.equal(f[0].letters.filter(l => l.gap).length, 2);
  assert.equal(wordFacts([]), null); assert.equal(wordFacts(null), null);
  assert.equal(gaugeSentence("word", gaugeFacts({ screen: "home", words: [word("משיח", 358)] })), "משיח = 358 בגימטריה רגילה");
});
test("people are shown only when the reader counted people, for the week, and never under five; an event is never called a person", () => {
  const p = { ...pulse, hours: 168 };
  assert.equal(peopleFacts(p), null, "the reader of today does not answer it");
  assert.deepEqual(peopleFacts({ ...p, researchers: { window: 50, hour: 7 } }), { value: 50, hour: 7 });
  assert.deepEqual(peopleFacts({ ...p, researchers: { window: 50, hour: 1 } }), { value: 50, hour: null }, "one person in the last hour is not told");
  assert.equal(peopleFacts({ ...p, researchers: { window: 4, hour: null } }), null);
  assert.equal(peopleFacts({ ...p, hours: 24, researchers: { window: 14, hour: null } }), null, "a day is not a week");
  assert.match(gaugeNote("people", { people: { value: 50, hour: null } }), /משני מכשירים נספר פעמיים/);
});
test("one total since the beginning, and a turn of the thread is a round number", () => {
  assert.deepEqual(totalFacts({ ...pulse, hours: 168, history: { gematria_total: 103380, gematria_since: "2026-06-16T16:12:27+00:00" } }), { value: 103380, since: "2026-06" });
  assert.equal(totalFacts({ ...pulse, history: { gematria_total: 103380 } }), null);
  for (const n of [1000, 9999, 103380, 4000000]) { const t = n / turnOf(n); assert.ok(t <= 6 && t > 2, `${n}: ${t}`); }
});
test("the Home draws a scene by lot and never the one before it; Now opens with the searches and then shows expressions between the figures", () => {
  const pool = GAUGE_SCREENS.home.stage;
  for (const last of [null, ...pool]) { const first = new Set(); for (let r = 0; r < 1; r += .01) { const o = sceneOrder(pool, last, r); assert.deepEqual([...o].sort(), [...pool].sort()); first.add(o[0]); } assert.ok(!first.has(last)); assert.equal(first.size, pool.length - (last ? 1 : 0)); }
  assert.deepEqual(sceneReel(["searches", "total"], [1, 2, 3, 4, 5]).map(s => s.word || s.id), ["searches", 1, 2, "total", 3, 4, 5]);
  assert.deepEqual(sceneReel([], null), []);
  assert.ok(GAUGE_SCREENS.now.stage.every(id => !SCENE_READS[id]), "the window that opens often reads nothing extra");
});
test("the changing window can be stopped, rests by itself for reduced motion, and takes no other pulse of its own", () => {
  const stage = read("RoyalGaugeStage2029.jsx");
  assert.match(stage, /לעצור את החלפת הנתונים/); assert.match(stage, /prefers-reduced-motion: reduce/); assert.match(stage, /IntersectionObserver/); assert.match(stage, /visibilitychange/);
  assert.doesNotMatch(stage, /aria-live|setInterval|supabase|fetch\(/);
});

const asked = { version: 1, state: "measured", hours: 336, floor: 3, numbers: [{ n: 358, place: 1, turn: 1 }, { n: 441, place: 2, turn: null }, { n: 0, place: 3 }], phrases: [{ phrase: "אמת", value: 441, place: 1, turn: 0 }] };
test("a public trend is drawn only from the reader that keeps the floor of three, and never from the reader of today", () => {
  const t = trendFacts(asked);
  assert.deepEqual(t.numbers, [{ n: 358, place: 1, turn: 1 }, { n: 441, place: 2, turn: null }]);
  assert.equal(t.phrases[0].turn, null);
  for (const bad of [null, { ...asked, hours: 24 }, { ...asked, floor: 2 }, { ...asked, floor: undefined }, { ...asked, state: "refreshing" }, { ...asked, numbers: [], phrases: [] }]) assert.equal(trendFacts(bad), null);
  assert.equal(formsFor(gaugeFacts({ screen: "home", pulse, trends: { ...asked, hours: 24 } })).some(f => f.id === "trends"), false);
  assert.doesNotMatch(JSON.stringify(trendFacts({ ...asked, numbers: [{ n: 358, place: 1, people: 11 }] })), /people|11/, "a count that slipped into the answer goes no further");
});
test("the trend says places and a direction, tells an expression that is missing, and names the number of the page only when it is there", () => {
  const f = gaugeFacts({ screen: "home", trends: asked });
  assert.equal(gaugeSentence("trends", f), "הנחקר ביותר ב־14 הימים האחרונים: 358");
  assert.match(gaugeNote("trends", gaugeFacts({ screen: "home", trends: { ...asked, phrases: [] } })), /עוד אין ביטוי/);
  assert.equal(gaugeFacts({ screen: "number", value: "358", trends: asked }).own.place, 1);
  assert.equal(gaugeFacts({ screen: "number", value: "999", trends: asked }).own, null);
  assert.equal(gaugeFacts({ screen: "home", value: "358", trends: asked }).own, null);
  assert.deepEqual(sceneReel(["searches"], [{ phrase: "פורסם" }], f.trends).map(s => s.word ? "published" : s.id), ["searches", "trends", "trends", "trends"], "searches and publications are never mixed");
});
test("one infrastructure for the whole site: a room chooses its drawing, and never its own reader, floor or loading", () => {
  const src = new URL("../src/", import.meta.url).pathname, walk = dir => readdirSync(dir, { withFileTypes: true }).flatMap(d => d.isDirectory() ? walk(`${dir}${d.name}/`) : /\.(jsx?|mjs)$/.test(d.name) ? [`${dir}${d.name}`] : []);
  for (const file of walk(src)) {
    const rel = file.slice(src.length), s = readFileSync(file, "utf8");
    if (rel.startsWith("components/gauges2029/")) { if (!rel.endsWith("useGaugeFacts2029.js")) assert.doesNotMatch(s, /readers\[|readers\??\.\w+\(/, `${rel}: facts come from useGaugeFacts`); continue; }
    // The seat, a room's own seat or light (the Hall, the command room), and the one shared answer of the latest expressions. Everything else of the family stays behind the seat.
    for (const [, name] of s.matchAll(/gauges2029\/(\w+)\.jsx?["']/g)) assert.ok(["RoyalGaugeSlot2029", "HallPulse2029", "PalacePulse2029"].includes(name) || name === "gaugeReaders2029" && /gaugeReaders2029\.js"\)\)\.latestWords/.test(s), `${rel} imports ${name}`);
  }
  assert.match(read("RoyalGaugeSlot2029.jsx"), /export const gaugeDrawing = load => lazy\(/);
  for (const f of ["RoyalGaugeTop2029.jsx", "RoyalGaugeStage2029.jsx"]) assert.match(read(f), /useGaugeFacts\(screen, \{/, f);
});
