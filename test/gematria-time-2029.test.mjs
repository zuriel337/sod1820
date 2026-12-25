import assert from "node:assert/strict";
import test from "node:test";
import { YEAR_ANCHORS } from "../src/lib/research/timeDiscoveries2029.js";
import { currentYears2029, dateIsNow2029, gematriaTime2029, PHRASE_EVENTS_2029, phraseEvent2029, phraseKey2029, splitByTime2029, touchesYear2029, writtenYears2029, yearAnchors2029, yearLabel2029 } from "../src/lib/research/gematriaTime2029.js";
import { getCurrentTemporalContext } from "../src/lib/timeFlow.js";

const NOW = { hebrew: 5787, gregorian: 2026 };
const kind = (phrase, now = NOW) => gematriaTime2029(phrase, { now }).kind;
const years = (phrase) => writtenYears2029(phrase).map(({ year }) => year);

test("now is the canonical now: the same Hebrew and Gregorian year as getCurrentTemporalContext, around every turn of a year", () => {
  const days = [];
  for (let year = 2024; year <= 2032; year += 1) for (const [from, count] of [[Date.UTC(year, 8, 1), 45], [Date.UTC(year, 11, 29), 6]]) for (let i = 0; i < count; i += 1) for (const hour of [1, 12, 21, 23]) days.push(new Date(from + i * 864e5 + hour * 36e5));
  for (const at of days) {
    const canonical = getCurrentTemporalContext(at);
    assert.deepEqual(currentYears2029(at), { hebrew: canonical.hebrew.year, gregorian: canonical.gregorian.year }, at.toISOString());
  }
  const label = getCurrentTemporalContext(new Date("2026-12-24T12:00:00Z")).hebrew.year_label.replace(/^ה['׳]?/u, "");
  assert.equal(yearLabel2029({ calendar: "hebrew", year: 5787 }), label);
});

test("a year is read from the phrase itself, in letters, digits or words", () => {
  const cases = { "משיח בן דוד יבוא בהתשפז": 5787, "שער נון התשפו": 5786, "מלך המשיח תשפד": 5784, "נגיף חדש בתשפ": 5780, "תגלה התשעז": 5777, "נתב״ג תשפ״ב": 5782, "סמארקנד תשפב": 5782, "גוד פארם התשפא": 5781,
    "יתגלה תשפב": 5782, "סוד הגאולה התשפ״ו": 5786, "ההגירה ההמונית בשנת התשעה": 5775, "שנת תש״ף": 5780, "אדר תשפט": 5789, "ווריאנט הודי אלפים עשרים ואחד": 2021, "אלפיים שש עשרה": 2016, "אלפים וחמש עשרה": 2015,
    "חמשת אלפים שבע מאות שבעים ושש": 5776, "גאולה ב־2027": 2027, "שנת 5787": 5787, "תרע״ד": 5674 };
  for (const [phrase, year] of Object.entries(cases)) assert.deepEqual(years(phrase), [year], phrase);
});

test("ordinary words are never a year", () => {
  for (const phrase of ["תשובה", "התשבי", "תשעה באב", "התשעה", "בתשעה באב", "תשועת עולם", "תשמח ישראל", "אל תשכח", "תשלח ידך", "תשפט צדק", "תשע", "תשרי", "תשנא רע", "תשקט הארץ", "אלפים אמה", "שרי אלפים", "ועשה חסד לאלפים", "התגלות", "קוד 1820", "1237 חיילים בבידוד", "שנת הגאולה", "תשב", "תשו", ""])
    assert.deepEqual(years(phrase), [], phrase);
});

test("the group moves by itself when the year turns, each calendar by its own year, and nothing in the phrase changes", () => {
  assert.equal(kind("התגלות"), "timeless");
  assert.equal(kind("משיח בן דוד יבוא בהתשפז"), "now");
  assert.equal(kind("גאולה 2026"), "now");
  assert.deepEqual([kind("גאולה 2027"), gematriaTime2029("גאולה 2027", { now: NOW }).ahead], ["other", true]);
  const january = { hebrew: 5787, gregorian: 2027 };
  assert.deepEqual([kind("גאולה 2026", january), kind("גאולה 2027", january), kind("יבוא בהתשפז", january)], ["other", "now", "now"]);
  const newYear = { hebrew: 5788, gregorian: 2027 };
  assert.deepEqual([kind("יבוא בהתשפז", newYear), kind("יבוא בהתשפח", newYear), gematriaTime2029("יבוא בהתשפז", { now: newYear }).ahead], ["other", "now", false]);
});

test("three separate facts: only a year written in the phrase makes it year-bound; its event and its record date never do", () => {
  for (const { phrase, event, when } of Object.values(PHRASE_EVENTS_2029)) assert.deepEqual([gematriaTime2029(phrase, { now: NOW }).kind, phraseEvent2029(phrase)], ["timeless", { phrase, event, when }], phrase);
  assert.equal(phraseEvent2029("מבצע ״שאגת הארי״").when, "2026");
  assert.deepEqual([phraseEvent2029("התגלות"), phraseEvent2029("נתב״ג תשפ״ב"), kind("נתב״ג תשפ״ב")], [null, null, "other"]);
  const old = [{ phrase: "התגלות", date: "2020-05-24", occurred_at: "2020-05-24" }];
  assert.equal(splitByTime2029(old, { now: NOW }).timeless.length, 1);
  assert.equal(gematriaTime2029("התגלות", { now: NOW, assigned: { [phraseKey2029("התגלות")]: { calendar: "gregorian", year: 2020 } } }).kind, "timeless");
});

test("split: timeless and this time stay in front, every other year is kept, newest first, and no item is lost", () => {
  const rows = ["התגלות", "מלך המשיח תשפד", "משיח בן דוד יבוא בהתשפז", "נגיף חדש בתשפ", "סוד תשפד", "וריאנט אלפים עשרים ואחד"].map((phrase) => ({ phrase }));
  const out = splitByTime2029(rows, { now: NOW });
  assert.deepEqual(out.main.map(({ item }) => item.phrase), ["התגלות", "משיח בן דוד יבוא בהתשפז"]);
  assert.deepEqual(out.years.map(({ label, items }) => [label, items.length]), [["תשפ״ד", 2], ["2021", 1], ["תש״פ", 1]]);
  assert.equal(out.main.length + out.years.reduce((sum, { items }) => sum + items.length, 0), rows.length);
});

test("dates: a record belongs to this time by either calendar; a Hebrew year touches two Gregorian years", () => {
  assert.deepEqual([dateIsNow2029("2026-01-05", NOW), dateIsNow2029("2025-12-20", NOW), dateIsNow2029("", NOW)], [true, false, false]);
  assert.equal(dateIsNow2029("2026-10-05", { hebrew: 5787, gregorian: 2027 }), true);
  assert.equal(dateIsNow2029("2026-08-05", { hebrew: 5787, gregorian: 2027 }), false);
  assert.deepEqual([2020, 2021, 2022, 2023].filter((year) => touchesYear2029({ calendar: "hebrew", year: 5782 }, year)), [2021, 2022]);
});

test("the year line of the time window is derived from the calendar, with today's exact words", () => {
  assert.deepEqual(yearAnchors2029(NOW), ["תשפ״ז · 787", "5787", "2026 / 2027"]);
  assert.deepEqual(yearAnchors2029({ hebrew: 5788, gregorian: 2027 }), ["תשפ״ח · 788", "5788", "2027 / 2028"]);
  assert.deepEqual([...YEAR_ANCHORS], yearAnchors2029());
});
