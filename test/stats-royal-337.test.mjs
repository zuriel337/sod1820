import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readAdaptivePulse } from "../src/lib/researchPulse2029.js";
import { GAUGE_SCREENS, formsFor, gaugeFacts } from "../src/components/gauges2029/gaugeModels2029.js";
import { HALL_STATIONS, MAX_CANDLES, hallLabels, hallModel, hallWords } from "../src/components/stats2029/activityHallModel2029.js";

const read = p => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const page = read("src/pages/Stats2029Page.jsx"), css = read("src/pages/stats2029.css"), board = read("src/components/gauges2029/StatsBoard2029.jsx"), scene = read("src/components/stats2029/activityHallScene2029.js"), hall = read("src/components/stats2029/ActivityHall2029.jsx");
const SECTIONS = { community: "קהילה", calculator: "מחשבון", number: "דפי מספר" }, BOTS = { Googlebot: "Google" };
const pulse = (hours, more = {}) => ({ version: 1, state: "measured", hours, sections: [{ section: "community", views: 80 }, { section: "secret", views: 500 }, { section: "calculator", views: 29 }], crawlers: { served: 30, by_bot: [{ bot: "Googlebot", hits: 20 }, { bot: "Newbot", hits: 10 }] }, added: { community_messages: 6, posts: 0, codes: 0 }, history: { views_total: 8341475 }, ...more });
const trends = { version: 1, state: "measured", hours: 336, floor: 3, numbers: [{ n: 358, place: 1, turn: 1 }, { n: 345, place: 2 }, { n: 131, place: 4 }], phrases: [] };
const open = { version: 1, state: "measured", window: "week", families: { number: { items: 5, opens: 9, list: [{ href: "/number/358", n: 358, opens: 4, tier: "seen" }, { href: "/number/12", n: 12, opens: 1, tier: "seen" }] } } };

test("a round in which every window failed is said, with another try, and is never an endless wait", async () => {
  assert.equal(await readAdaptivePulse(() => Promise.reject(new Error("57014"))), null);
  assert.match(page, /setState\(r \? \{ result: r \} : \{ failed: true \}\)/);
  assert.match(page, /data-stats-retry="true" onClick=\{\(\) => setRound\(n => n \+ 1\)\}/); assert.match(page, /\}, \[manual, round\]\);/);
});

test("the board is one more seat of the one family: searches first, the community last, no reader of its own", () => {
  const spec = GAUGE_SCREENS.stats;
  assert.equal(spec.top, "searches"); assert.deepEqual([...spec.reads, ...spec.later], ["pulse", "trends", "findings", "rhythm"]);
  assert.deepEqual(formsFor(gaugeFacts({ screen: "stats" })), [], "nothing measured, nothing drawn");
  assert.match(page, /<RoyalGaugeSlot2029 key=\{round\} screen="stats" height="auto"/);
  const at = ["sb337-search", "sb337-asked", "sb337-found", "sb337-rhythm"].map(id => board.indexOf(`aria-labelledby="${id}"`));
  assert.ok(at.every(i => i > 0)); assert.deepEqual([...at].sort((a, b) => a - b), at);
  assert.match(board, /מחקר פרטי פעיל/);
});

test("when no gauge answers, one screen of height is kept, so what stands below does not jump into view", () => {
  assert.match(css, /\.stats29-board\[data-board=none\]\{min-block-size:100vh;min-block-size:100lvh\}/); assert.doesNotMatch(css, /\[data-board=none\]\{min-block-size:0/);
  assert.match(css, /\.stats29-board>\.stats29-retry\{position:absolute;/, "the words stand where the wait stood");
});

test("the hall is built from the public answers only: known sections, places and never counts for what is researched", () => {
  const data = hallModel({ pulses: { 24: pulse(24), 168: null, 720: pulse(720) }, trends, open, latest: [{ value: 358, phrase: "משיח" }, { value: 573, phrase: "ביטוי" }], sections: SECTIONS, bots: BOTS });
  assert.deepEqual(data.hours, [24, 720], "a window without an answer is not offered");
  assert.deepEqual(data.sections, [["קהילה", "/community"], ["מחשבון", "/gematria"]], "a section without a public name is left out");
  assert.deepEqual(data.bots, ["Google", "Newbot"]); assert.deepEqual(data.windows[24].bots, [20, 10]);
  assert.deepEqual(data.globes.map(g => [g.n, g.place, g.level, g.words]), [[358, 1, 0, ["משיח"]], [345, 2, 1, []], [131, 4, 2, []], [573, null, null, ["ביטוי"]]]);
  assert.equal(data.open.total, 5); assert.equal(data.open.items.length, 2);
  assert.deepEqual(hallWords(data, 24, "globe", 0), ["358", "הנחקר ביותר בשבועיים האחרונים. חדש: משיח", "/number/358"]);
  assert.equal(hallWords(data, 24, "candle", 4)[2], null, "an item outside the list has no invented name or address");
  assert.equal(hallModel({}), null);
  for (const [id] of HALL_STATIONS) for (const label of hallLabels(data, 24, id)) assert.ok(label[2]);
  const many = hallModel({ pulses: { 24: pulse(24) }, open: { ...open, families: { number: { items: 5000, opens: 5000, list: [] } } }, sections: SECTIONS });
  assert.equal(many.open.total, MAX_CANDLES); assert.equal(many.open.all, 5000, "the figure stays whole");
});

test("the 3D hall comes only after a press, only where the device can draw it, and leaves nothing behind", () => {
  assert.match(page, /lazy\(\(\) => import\("\.\.\/components\/stats2029\/ActivityHall2029\.jsx"\)\)/); assert.match(page, /evaluateS4Capability\(\)\.ok/);
  assert.doesNotMatch(page + board, /activityHallScene2029/, "the scene is reached only through the lazy hall"); assert.match(hall, /made\?\.dispose\(\)/); assert.match(scene, /renderer\.dispose\(\); renderer\.forceContextLoss\(\)/);
  assert.match(hall, /made\.run\(seen && !document\.hidden\)/, "out of sight it does not draw");
  assert.doesNotMatch(scene, /IcosahedronGeometry|OctahedronGeometry/, "no gemstones");
  assert.doesNotMatch(scene, /https?:\/\//);
});

test("the page has no brown fallback and no box around its blocks", () => {
  assert.doesNotMatch(css, /#[0-9a-f]{6}\b/i);
  assert.match(css, /\.stats29-block,\.stats29-hall\{[^}]*padding:28px 0 0;background:linear-gradient/); assert.doesNotMatch(css, /\.stats29-block\{[^}]*border:/);
});

test("the site layer lets the public reader of what was opened through, for its three windows only", () => {
  assert.match(read("public-reading-deploy/transport.js"), /rpc === "research_open_activity_2029" && !url\.search[\s\S]{0,160}=== "p_window" && \["day","week","month"\]\.includes\(body\.p_window\)/);
});

test("the short page (25.12.2026): four details wait closed, nothing is removed, and there is one trend", () => {
  for (const id of ["stats29-sections", "stats29-writers", "stats29-bots", "stats29-opened"]) assert.match(page, new RegExp(`<Fold id="${id}"`), id);
  assert.doesNotMatch(page, /<details[^>]* open/, "closed at first");
  assert.match(page, /state === "failed" \? <p className="stats29-retry"[\s\S]{0,260}state === "ready" \? children : <CanonicalProgress/); assert.match(page, /onOpen=\{load\}/, "what was opened is asked for only after a press");
  assert.match(page, /filter\(w => !w\.siteAccount && w\.name\)/, "the account of the site is not named in the line of the fold");
  assert.doesNotMatch(board, /form="trend"/); assert.ok(!GAUGE_SCREENS.stats.deep.includes("trend")); assert.match(page, /className="stats29-pair"/);
});

test("a slow answer never holds a quick one (ZURIEL 25.12.2026: why was the page slow)", () => {
  const read = p => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");
  const models = read("components/gauges2029/gaugeModels2029.js"), hook = read("components/gauges2029/useGaugeFacts2029.js"), board = read("components/gauges2029/StatsBoard2029.jsx"), page = read("pages/Stats2029Page.jsx");
  assert.match(models, /stats: \{[^}]*reads: \["pulse", "trends"\], later: \["findings", "rhythm"\]/);
  assert.ok(hook.indexOf("(spec.later || [])") < hook.indexOf("await read(spec.reads)"), "the slow reads leave together with the quick ones");
  for (const band of ["findings", "rhythm"]) assert.match(board, new RegExp(`waiting\\.includes\\("${band}"\\) \\? <Waiting`));
  // The discoveries (two to eight seconds on the server) are asked for on the way to them, and a failure is said with another try.
  assert.match(page, /useDiscoveryCenter\(wanted\)/);
  assert.match(page, /rootMargin: "1600px"/);
  assert.match(page, /!center\.model \? <p className="stats29-retry"[\s\S]{0,200}center\.reload/);
});
