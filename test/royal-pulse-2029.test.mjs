import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  royalPulseMetrics2029, royalPulseFeed2029, royalPulseDelta2029, royalPulseRecency2029, buildRoyalPulse2029,
  ROYAL_PULSE_SECTIONS_2029, ROYAL_PULSE_FEED_TITLES_2029,
} from "../src/lib/research/royalPulseModel2029.js";

const read = rel => readFileSync(new URL("../" + rel, import.meta.url), "utf8");
const code = text => text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");

// The shape of a real research_pulse_2029 answer (captured 9.12.2026, 720h; values are test inputs, not product data).
const PULSE = Object.freeze({
  version: 1, state: "measured", hours: 720, computed_at: "2026-12-09T19:00:00Z",
  totals: { human: { actions: 7332, computes: 3009, calculator: 5280, page_views: 11626, els_searches: 540 }, unknown: { computes: 16 } },
  sections: [{ section: "community", views: 2387 }, { section: "posts", views: 2172 }, { section: "number", views: 2136 }, { section: "home", views: 1995 }, { section: "calculator", views: 676 }, { section: "other", views: 617 }, { section: "els", views: 575 }, { section: "world", views: 471 }],
  trend: [{ surface: "activity_2029", event_type: "compute", recent: 2325, earlier: 684 }, { surface: "activity_2029", event_type: "search", recent: 355, earlier: 54 }],
  numbers: [{ n: 345, events: 111, last_at: "2026-12-09T18:00:00+00:00" }, { n: 10, events: 24, last_at: "2026-12-09T17:00:00+00:00" }, { n: 631, events: 27, last_at: "2026-12-06T02:00:00+00:00" }],
  phrases: [{ phrase: "אהבה", value: 13, events: 40 }, { phrase: "שלום", value: 376, events: 12 }],
  content: [{ title: "בנט והמלח", href: "/post/bennett-melach-631-78", events: 105 }, { title: "טיוטה פנימית", href: "/admin/draft", events: 99 }],
});
const NOW = Date.parse("2026-12-09T19:30:00Z");

test("metrics come only from fields the reader returned: no zero, no invented section", () => {
  const metrics = royalPulseMetrics2029(PULSE);
  assert.deepEqual(metrics.map(m => m.id), ["calculator", "number", "posts", "community", "els", "world"]);
  assert.equal(metrics.find(m => m.id === "calculator").value, 3009);
  assert.equal(metrics.find(m => m.id === "els").value, 540);
  assert.equal(metrics.find(m => m.id === "community").value, 2387);
  // the design had a seventh "בית המדרש" metric with a demo figure: the classifier has no such section, so nothing is shown for it
  assert.ok(!metrics.some(m => m.id === "study"));
  assert.ok(ROYAL_PULSE_SECTIONS_2029.every(s => s.id !== "study"));
  // a section the reader did not return (below its privacy floor) is absent, never 0 or "—"
  const sparse = royalPulseMetrics2029({ version: 1, totals: { human: { computes: 12 } }, sections: [] });
  assert.deepEqual(sparse.map(m => m.id), ["calculator"]);
  assert.deepEqual(royalPulseMetrics2029({ version: 2, totals: { human: { computes: 12 } } }), []);
  assert.deepEqual(royalPulseMetrics2029(null), []);
});

test("the only comparison is the server's own recent-vs-earlier trend, and only with a positive earlier half", () => {
  const delta = royalPulseDelta2029(PULSE, "compute");
  assert.deepEqual(delta, { recent: 2325, earlier: 684, percent: 240 });
  assert.equal(royalPulseDelta2029(PULSE, "save"), null);
  assert.equal(royalPulseDelta2029({ trend: [{ event_type: "compute", recent: 5, earlier: 0 }] }, "compute"), null);
  const calc = royalPulseMetrics2029(PULSE).find(m => m.id === "calculator");
  assert.equal(calc.delta.percent, 240);
  assert.equal(royalPulseMetrics2029(PULSE).find(m => m.id === "els").delta, null);
});

test("the feed has searches, recently opened numbers, content and sections: eligible public items only, a level and never a count", () => {
  const feed = royalPulseFeed2029(PULSE, PULSE, NOW);
  const kinds = new Set(feed.map(x => x.kind));
  assert.deepEqual([...kinds].sort(), ["content", "number", "search", "section"]);
  // searches are the server-eligible phrases, linked to the calculator
  assert.deepEqual(feed.filter(x => x.kind === "search").map(x => x.label), ["אהבה", "שלום"]);
  assert.ok(feed.find(x => x.kind === "search").href.startsWith("/gematria?q="));
  // numbers newest first, with hour-level recency
  const numbers = feed.filter(x => x.kind === "number");
  assert.deepEqual(numbers.map(x => x.href), ["/number/345", "/number/10", "/number/631"]);
  assert.equal(numbers[0].recency, "בשעה האחרונה");
  assert.equal(numbers[2].recency, "בשבוע האחרון");
  // content: public posts only
  assert.deepEqual(feed.filter(x => x.kind === "content").map(x => x.href), ["/post/bennett-melach-631-78"]);
  // sections: public sections only ("other" and "home" metrics are not content); never "other"
  assert.ok(!feed.some(x => x.kind === "section" && x.label === "other"));
  // privacy: no count, no id of a person, no raw event number leaves the model
  for (const item of feed) {
    assert.deepEqual(Object.keys(item).filter(k => !["id", "kind", "label", "href", "recency", "level"].includes(k)), [], item.id);
    assert.ok(!("events" in item) && !("sessions" in item) && !("views" in item));
    assert.ok(item.level === null || ["הכי הרבה", "בינוני", "פחות"].includes(item.level), item.id);
  }
  // interleaved: the first four items are four different kinds, so the rotation never shows one kind for long
  assert.equal(new Set(feed.slice(0, 4).map(x => x.kind)).size, 4);
  assert.ok(feed.length <= 12);
});

test("no data is no feed: nothing demo, nothing invented", () => {
  assert.deepEqual(royalPulseFeed2029(null, null, NOW), []);
  assert.deepEqual(royalPulseFeed2029({ version: 1, phrases: [], numbers: [], content: [], sections: [] }, null, NOW), []);
  const pulse = buildRoyalPulse2029(null, null, NOW);
  assert.deepEqual(pulse.metrics, []);
  assert.deepEqual(pulse.feed, []);
  assert.equal(pulse.period, null);
});

test("a hostile or changed shape never throws (incident 8.12.2026 pattern)", () => {
  const bad = [null, undefined, 7, "x", [], {}, { version: 1 }, { version: 1, phrases: "x", numbers: 5, content: {}, sections: null, totals: [], trend: "t" },
    { version: 1, phrases: [null, 3, { phrase: 7 }], numbers: [null, { n: "x" }, { n: -4 }], content: [{ title: "a", href: 3 }], sections: [{ section: "world" }, null] }];
  for (const d of bad) {
    assert.doesNotThrow(() => royalPulseMetrics2029(d));
    assert.doesNotThrow(() => royalPulseFeed2029(d, d, NOW));
    assert.doesNotThrow(() => buildRoyalPulse2029({ data: d, label: "x" }, { data: d }, NOW));
  }
});

test("recency has hour granularity only and never a clock", () => {
  assert.equal(royalPulseRecency2029("2026-12-09T18:00:00Z", NOW), "בשעה האחרונה");
  assert.equal(royalPulseRecency2029("2026-12-09T05:00:00Z", NOW), "היום");
  assert.equal(royalPulseRecency2029("2026-12-05T05:00:00Z", NOW), "בשבוע האחרון");
  assert.equal(royalPulseRecency2029("2026-11-20T05:00:00Z", NOW), "בחודש האחרון");
  assert.equal(royalPulseRecency2029("nope", NOW), null);
  assert.equal(royalPulseRecency2029("2027-01-01T00:00:00Z", NOW), null);
  assert.deepEqual(Object.keys(ROYAL_PULSE_FEED_TITLES_2029).sort(), ["content", "number", "search", "section"]);
});

test("the component reads only the canonical reader, writes no measurement and holds no demo", () => {
  const jsx = code(read("src/components/pulse2029/RoyalPulse2029.jsx"));
  const model = code(read("src/lib/research/royalPulseModel2029.js"));
  assert.match(jsx, /readAdaptivePulse/);
  assert.match(jsx, /readRecentNumbersPulse/);
  for (const [name, text] of [["component", jsx], ["model", model]]) {
    assert.doesNotMatch(text, /\bdemo|Demo|דוגמה|הדמיה|הדגמה/, name + " holds no demo");
    assert.doesNotMatch(text, /localStorage|sessionStorage|document\.cookie/, name);
    assert.doesNotMatch(text, /\bemit\(|siteActivity|useSiteActivityView|sendBeacon|fetch\(|supabase|\.rpc\(/, name + " writes/reads nothing outside the reader");
    assert.doesNotMatch(text, /134,?856|134856/, name + " holds no community base (next stage)");
  }
  assert.doesNotMatch(jsx, /setInterval|requestAnimationFrame/, "rotation is a single timeout that stops when hidden, paused, focused or reduced");
  assert.match(jsx, /prefers-reduced-motion: reduce/);
  assert.match(jsx, /IntersectionObserver/);
  assert.match(jsx, /visibilitychange/);
  assert.match(jsx, /onFocusCapture/);
  // links are routes, never an absolute site URL (the design's getLink() was a lab helper)
  assert.doesNotMatch(jsx + model, /https?:\/\/sod1820/);
});

test("the calculator is the only host: lazy slot, one mount, nothing in the shell", () => {
  const slot = read("src/components/pulse2029/RoyalPulseSlot2029.jsx");
  assert.match(slot, /lazy\(\(\) => import\("\.\/RoyalPulse2029\.jsx"\)\)/);
  assert.match(slot, /ROYAL_PULSE_COMPACT_HEIGHT = 128/);
  const page = read("src/pages/CalculatorPro2029Page.jsx");
  assert.equal((page.match(/<RoyalPulseSlot2029\b/g) || []).length, 1);
  const users = [];
  const walk = dir => { for (const entry of readdirSyncSafe(dir)) { const rel = dir + "/" + entry; if (/\.(jsx?|mjs)$/.test(entry)) { if (/RoyalPulse(Slot)?2029/.test(readFileSync(new URL("../" + rel, import.meta.url), "utf8"))) users.push(rel); } else if (!entry.includes(".")) walk(rel); } };
  walk("src");
  assert.deepEqual(users.sort(), [
    "src/components/pulse2029/RoyalPulse2029.jsx", "src/components/pulse2029/RoyalPulseSlot2029.jsx", "src/lib/research/royalPulseModel2029.js", "src/pages/CalculatorPro2029Page.jsx",
  ]);
  // never statically imported by the shell or the frame
  for (const rel of ["src/components/experience2029/Sod2029Shell.jsx", "src/components/experience2029/SystemFrame2029.jsx"]) assert.doesNotMatch(read(rel), /RoyalPulse/, rel);
});

test("the stylesheet follows the three themes: tokens only, transform/opacity motion, reduced motion, fixed heights", () => {
  const css = code(read("src/components/pulse2029/royalPulse2029.css"));
  assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}\b/, "no hard-coded colour: every colour is a --s29-* role");
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /--s29-brand-gold/);
  assert.match(css, /--s29-brand-sapphire/);
  const frames = [...css.matchAll(/@keyframes\s+([\w-]+)\s*\{([\s\S]*?\})\s*\}/g)];
  assert.ok(frames.length >= 6);
  for (const [, name, body] of frames) assert.doesNotMatch(body, /\b(width|height|top|left|margin|padding|font-size)\s*:/, name + " animates layout");
  assert.match(css, /\.rp-compact\{min-height:128px/);
  assert.match(css, /\.rp-strip\{height:44px/);
});

function readdirSyncSafe(dir) {
  try { return readdirSync(new URL("../" + dir, import.meta.url)); } catch { return []; }
}
import { readdirSync } from "node:fs";
