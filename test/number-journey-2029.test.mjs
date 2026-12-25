import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { numberJourneyStations, stationFace, crossingOf, wordsOf, cite, kindOf } from "../src/components/number2029/journey/journeyStations2029.js";
import { ALL, scene, shape, value } from "../src/components/number2029/journey/journeyReading2029.js";

const row = (phrase, verified = true) => ({ phrase, value: 358, verified });
const rel = (relationType, from, to) => ({ projection: { relations: [{ relationType, from, to }] } });
const me = { type: "number", label: "358" };
const full = {
  value: 358, regularExpressions: [row("רמז פלא"), row("משיח"), row("השם אחד"), row("יבא שילה")], families: [],
  topics: [{ node_id: "t1", slug: "358-mashiach", title: "358 — משיח", numbers: [358, 424, 385], meter_score: 1 }],
  relations: [
    rel("equals", me, { type: "entity", label: "נחש" }), rel("equals", me, { type: "entity", label: "שלום" }),
    rel("related", { type: "number", label: "776" }, me), rel("in", me, { type: "convergence", id: "t1", label: "358 — משיח" }),
    rel("in", me, { type: "convergence", id: "missing", label: "ממצא בלי כתובת" }), rel("in", me, { type: "post", label: "פוסט", href: "javascript:alert(1)" }),
  ],
  mediaItems: [{ galleryImageId: "b", occurredAt: "2021-02-01", thumbUrl: "b.jpg", label: "ב" }, { galleryImageId: "a", occurredAt: "2020-02-01", thumbUrl: "a.jpg", label: "א" }, { galleryImageId: "c", thumbUrl: "c.jpg", label: "בלי תאריך" }],
  ciphers: [{ slug: "s1", term: "משיח", skip: 80, scope: "torah", href: "/codes/s1" }], book: null,
};
const kinds = (input) => numberJourneyStations(input).map(kindOf);

test("a station exists only when there is material for it", () => {
  assert.deepEqual(kinds(full), ["mahut", "shita", "gilui", "tzofen", "mimtza", "nahar", "kesher"]);
  assert.deepEqual(kinds({ value: 1512, regularExpressions: [{ phrase: "אלף חמש מאות ושש" }] }), ["mahut", "shita"]);
  for (const value of [26, 0, -3, NaN, "x", 1.5]) assert.deepEqual(kinds({ value }), []);
  assert.deepEqual(kinds({}), []);
});

test("an expression that does not reach the number never enters, whatever the source says", () => {
  assert.deepEqual(wordsOf({ value: 358, regularExpressions: [row("שלום"), row("משיח", false), row("נחש")] }).map((x) => x.phrase), ["נחש"]);
});

test("the reader's own expression opens the journey, then the topic's", () => {
  assert.equal(numberJourneyStations(full)[0].selection.expression, "משיח");
  assert.equal(numberJourneyStations({ ...full, expression: "השם אחד", method: "רגיל" })[0].selection.expression, "השם אחד");
});

test("a crossing is computed, skips rearranged letters and always holds the number", () => {
  const x = numberJourneyStations(full).find((s) => kindOf(s) === "gilui").data;
  for (const [n, a, b] of x.at) { assert.equal(value(a, x.a), n); assert.equal(value(b, x.b), n); }
  assert.ok(x.at.some(([n]) => n === 358));
  assert.equal(crossingOf(358, [{ phrase: "משיח", k: "רגיל" }, { phrase: "חמשי", k: "רגיל" }]), null);
});

test("a paragraph mark is not part of a verse", () => {
  const verses = [{ ref: "דברים 27:18", text: "ארור משגה עור בדרך ואמר כלהעם אמן ס" }];
  assert.equal(value("רגיל", verses[0].text), 1820);
  assert.deepEqual(kinds({ value: 1820, verses }), []);
  assert.deepEqual(kinds({ value: 776, verses: [{ ref: "ישעיהו 26:4", text: "בטחו ביהוה עדי עד כי ביה יהוה צור עולמים" }] }), ["makor"]);
});

test("ribua stands as a triangle or against a full square, with the same total", () => {
  const station = numberJourneyStations(full).find((s) => kindOf(s) === "shita");
  const triangle = stationFace(station, "ריבוע"), square = stationFace(station, "ריבוע", "square");
  assert.equal(triangle.art, "steps");
  assert.deepEqual(triangle.read.groups.map((g) => g.text), ["מ", "מש", "משי", "משיח"]);
  assert.deepEqual(triangle.read.groups.map((g) => g.v), [40, 340, 350, 358]);
  assert.equal(triangle.read.total, 1088);
  assert.equal(square.picture.read, triangle.picture.read);
  assert.match(square.text, /1,432/);
  assert.equal(stationFace(station, "מילוי", "square").forms, undefined);
});

test("seven methods have a shape of their own, and their alphabet agrees with the engine", () => {
  const station = numberJourneyStations(full).find((s) => kindOf(s) === "shita");
  for (const k of ["רגיל", "מסתתר", "אתבש", "אלבם", "מילוי", "קדמי"]) { const f = stationFace(station, k); assert.equal(f.art, "figures"); assert.equal(f.read.total, value(k, "משיח")); assert.equal(f.forms, undefined); }
  assert.equal(stationFace(station, "מילוי דמילוי").art, "prism");
  const last = stationFace(numberJourneyStations({ value: 1512, regularExpressions: [{ phrase: "אלף חמש מאות ושש" }] }).find((s) => kindOf(s) === "shita"), "גדול");
  assert.equal(last.art, "figures"); assert.match(last.text, /ף היא כאן 800 במקום 80/); assert.equal(last.read.total, value("גדול", "אלף חמש מאות ושש"));
  const long = numberJourneyStations({ value: 1820, expression: "כי ביה יהוה צור עולמים לעולם ועד נצח נצחים", method: "מילוי" }).find((s) => kindOf(s) === "shita");
  if (long) assert.equal(stationFace(long, "אתבש").art, "prism");
  // The fold and the wheel are drawn from these two rules: opposite ends, and eleven places on.
  const source = readFileSync(new URL("../src/components/number2029/journey/art/figures.js", import.meta.url), "utf8");
  assert.match(source, /k === "אתבש" \? 21 - place\(c\) : \(place\(c\) \+ 11\) % 22/);
  const abc = [..."אבגדהוזחטיכלמנסעפצקרשת"], fin = { ך: "כ", ם: "מ", ן: "נ", ף: "פ", ץ: "צ" };
  for (const c of [...abc, ...Object.keys(fin)]) { const i = abc.indexOf(fin[c] || c); assert.equal(shape("אתבש", c).groups[0].c, abc[21 - i], c); assert.equal(shape("אלבם", c).groups[0].c, abc[(i + 11) % 22], c); }
});

test("links keep only what is stored, computed and safe to open", () => {
  const { links } = numberJourneyStations(full).find((s) => kindOf(s) === "kesher").data;
  assert.deepEqual(links.map((l) => l.label).sort(), ["358 — משיח", "776", "נחש"].sort());
});

test("documents run by their recorded date, and undated ones stay out", () => {
  assert.deepEqual(numberJourneyStations(full).find((s) => kindOf(s) === "nahar").data.docs.map((d) => d.id), ["a", "b"]);
});

test("the parts of every method add up to the engine's own result", () => {
  for (const phrase of ["משיח", "ביאת המשיח", "אלף חמש מאות ושש", "שלום רב"]) for (const { k } of ALL) {
    const s = shape(k, phrase);
    if (k !== "סידורי" || s.ok) assert.ok(s.ok, `${k} ${phrase}`);
    assert.equal(s.total, value(k, phrase));
  }
});

test("every station has a face, and its picture can be composed", () => {
  for (const s of numberJourneyStations({ ...full, verses: [], book: { form: "מ", title: "שמות", place: "פרשת שמות", printed: "שנ״ח", page: 38, hit: "שמות", href: "/x", rows: [["שמות", 358, "שנ״ח"]] } })) {
    const face = stationFace(s);
    assert.ok(face?.title && face.text && face.art, s.station_key);
    assert.doesNotMatch(`${face.title} ${face.text}`, /undefined|null|NaN/);
    if (["weave", "prism", "codex"].includes(face.art)) assert.ok(scene({ ...face.picture, label: "" }).B);
  }
  assert.equal(cite("ישעיהו 26:4"), "ישעיהו כ״ו, ד׳");
  assert.equal(cite("תהלים 115:16"), "תהלים קט״ו, ט״ז");
});

test("the journey stays outside the page's first load and keeps no engine or store of its own", () => {
  const dir = new URL("../src/components/number2029/journey/", import.meta.url);
  const all = ["NumberJourney2029.jsx", "journeyStations2029.js", "journeyReading2029.js", "journeyExtras2029.js"].map((f) => readFileSync(new URL(f, dir), "utf8")).join("\n");
  assert.doesNotMatch(all, /localStorage|sessionStorage|\.rpc\(|supabase|\.insert\(|\.upsert\(/);
  assert.doesNotMatch(all, /^import .*art\//m);
});

test("the ground of the journey comes from the site's palette, and no drawing keeps a brown of its own", async () => {
  const { readdirSync, readFileSync } = await import("node:fs"), dir = new URL("../src/components/number2029/journey/", import.meta.url);
  const { NIGHT, nightVars } = await import(new URL("journeyNight2029.js", dir));
  const { resolve2029Palette } = await import("../src/lib/paletteTokens2029.js"), night = resolve2029Palette("dark");
  assert.equal(NIGHT.ground, night.royalGround); assert.equal(nightVars["--royal-ground"], night.royalGround); assert.equal(NIGHT.deep, night.pageBg);
  const files = ["numberJourney2029.css", ...readdirSync(new URL("art/", dir)).map((f) => `art/${f}`)];
  for (const f of files) assert.doesNotMatch(readFileSync(new URL(f, dir), "utf8"), /#(070504|0b0705|1d1209|1a0d04|0c0703|120a04|080503|1d1108|241407|1a0e05|2a1705|2a1404)\b|rgba\((5,3,2|7,4,2|9,5,3|10,6,3)/i, f);
});
