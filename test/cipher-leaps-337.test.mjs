// The board of the published ciphers under /code (ZURIEL 337, 25.12.2026): only what the public library shows, one read, one leap for one finding, and nothing of it before a reader comes near.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cipherFacts, landing, nearestLeap, scaleEnd, scaleMarks } from "../src/components/gauges2029/cipherFacts2029.js";
import { GAUGE_SCREENS, activityFacts, formsFor, gaugeFacts } from "../src/components/gauges2029/gaugeModels2029.js";
import { publishedCiphers } from "../src/components/gauges2029/gaugeReaders2029.js";
const src = f => readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8");
const row = (slug, search_term, skip_distance, more) => ({ slug, search_term, skip_distance, title: search_term, scope: "torah", status: "published", visibility: "public", created_at: "2026-07-20T10:00:00Z", library_published_at: null, home_hidden: false, ...more });
const ROWS = [row("a", "ד. טראמפ", 14504), row("b", "דטראמפ", 7509, { scope: "tanakh" }), row("c", "שלום", -50, { library_published_at: "2026-12-15T10:00:00Z" }), row("c2", "שלום", 50), row("d", null, 3466, { title: "צופן דילוג 3466 · ויקרא", created_at: "2026-12-20T10:00:00Z", home_hidden: true })];

test("every published cipher is counted; the same finding is one leap; marks and spaces make no new expression", () => {
  const f = cipherFacts(ROWS);
  assert.equal(f.total, 5); assert.equal(f.words, 2);
  assert.deepEqual(f.leaps.map(l => [l.name, l.skip, l.slug, l.times]), [["שלום", 50, "c", 2], ["צופן דילוג 3466", 3466, "d", 1], ["דטראמפ", 7509, "b", 1], ["ד. טראמפ", 14504, "a", 1]]);
  assert.deepEqual([f.least, f.most], [50, 14504]);
});
test("what is private, unapproved or without a page is not drawn, and what is hidden from the latest is not named among them", () => {
  assert.equal(cipherFacts([row("x", "אור", 7, { status: "draft" }), row("y", "אור", 7, { visibility: "private" }), row("", "אור", 7), row("z", "אור", null)]), null);
  assert.equal(cipherFacts(null), null); assert.equal(cipherFacts([]), null);
  const f = cipherFacts(ROWS);
  assert.equal(f.latest[0].slug, "c"); assert.ok(!f.latest.some(l => l.slug === "d"));
  assert.doesNotMatch(JSON.stringify(f), /owner|author|visitor|user/i);
});
test("a leap lands by its size, and a finger on its landing or on its crown finds it", () => {
  const { leaps, most } = cipherFacts(ROWS), end = scaleEnd(most), W = 360, k = 1;
  assert.deepEqual(scaleMarks(end), [10, 100, 1000, 10000]);
  assert.equal(landing(1, end), 0); assert.ok(landing(most, end) < 1);
  leaps.forEach((leap, i) => { const w = landing(leap.skip, end) * W; assert.equal(nearestLeap(leaps, end, W, k, w, 0), i); assert.equal(nearestLeap(leaps, end, W, k, w / 2, w / 2 * k), i); });
});
test("one answer of the public library, with its own rules and without who saved a cipher; a failure is not kept", async () => {
  await assert.rejects(publishedCiphers(async () => { throw new Error("down"); }, 1));
  let spec = null, reads = 0; const read = async s => { spec = s; reads += 1; return ROWS; };
  assert.equal((await publishedCiphers(read, 2)).total, 5); await publishedCiphers(read, 3); assert.equal(reads, 1);
  assert.equal(spec.table, "els_records"); assert.deepEqual(spec.eq, { status: "published", visibility: "public" });
  assert.doesNotMatch(spec.select, /owner|author|visitor|positions|image/);
});
test("a library larger than one answer of the server is counted whole", async () => {
  const many = Array.from({ length: 1003 }, (_, i) => row(`s${i}`, "אור", i + 1)), offsets = [];
  const f = await publishedCiphers(async s => { offsets.push(s.offset); return many.slice(s.offset, s.offset + s.limit); }, 9e9);
  assert.equal(f.total, 1003); assert.equal(f.leaps.length, 1003); assert.deepEqual(offsets, [0, 1000]);
});
test("the head of the cipher is about the cipher: its own searches of the week, and the site's trends behind it", () => {
  assert.equal(GAUGE_SCREENS.els.top, "figure"); assert.deepEqual(GAUGE_SCREENS.els.deep, ["trends", "searches"]);
  assert.match(src("components/gauges2029/RoyalGaugeTop2029.jsx"), /els_searches" \? "חיפושים בצופן השבוע"/);
  assert.equal(activityFacts(null, "els_searches"), null);
  assert.deepEqual(formsFor(gaugeFacts({ screen: "ciphers", ciphers: cipherFacts(ROWS) }), ["leaps"]).map(f => f.id), ["leaps"]);
});
test("the board stands after the work, is not in the first load, and speaks to keys, to a finger and to reduced motion", () => {
  const page = src("pages/Els2029Page.jsx"), board = src("components/gauges2029/CipherLeaps2029.jsx"), css = src("components/gauges2029/cipherLeaps2029.css");
  assert.match(src("components/gauges2029/RoyalGaugeSlot2029.jsx"), /Leaps = gaugeDrawing\(\(\) => import\("\.\/CipherLeaps2029\.jsx"\)\)/);
  assert.match(page, /<RoyalGaugeSlot2029 screen="ciphers" \/>\n  <\/Sod2029Shell>/);
  assert.match(src("components/gauges2029/RoyalGaugeDepth2029.jsx"), /screen === "els" \?[^\n]*data-gauge-slot=ciphers[^\n]*לספריית הצפנים/);
  assert.match(board, /role="slider"/); assert.match(board, /aria-valuetext/); assert.match(board, /ArrowLeft/); assert.match(board, /CanonicalProgress/);
  assert.match(css, /prefers-reduced-motion:no-preference/); assert.match(css, /data-frame-reduced-motion="true"/); assert.match(css, /touch-action:pan-y/);
});
