// One join point (337, 26.12.2026): a room's research journey is the existing research path, read as package 14 stations.
import test from "node:test";
import assert from "node:assert/strict";
import { createResearchContext } from "../src/lib/research/researchContext.js";
import { continueResearchPathContext } from "../src/lib/research/researchPathRuntime.js";
import { createLocalJourneyStore } from "../src/lib/journeys2029/journeyStore2029.js";
import { publishCheck } from "../src/lib/journeys2029/journeyModel2029.js";
import { GEM } from "../src/lib/gematria.js";
import {
  stationsFromResearchContext, stationFromPathStep, stationTrace, saveJourneyFromContext, myJourneys, reopenAtStation, pickSourceOfSurface, resumeJourney,
} from "../src/lib/journeys2029/journeyPath2029.js";

const memory = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };
const phrase = "מספר שמות יהוה בכל התורה";
const ragil = (t) => [...t].reduce((n, ch) => n + (GEM[ch] || 0), 0);

// The three rooms, each through the same continueResearchPath call the number page already makes.
function walk() {
  let c = createResearchContext({});
  const step = (context, options) => { const r = continueResearchPathContext({ ...c, ...context }, options); assert.equal(r.ok, true); c = r.context; };
  step({ subject: { id: "ahavat-torah:migdal-oz", type: "book_part", label: "מגדל עוז", href: "/book/ahavat-torah/migdal-oz" },
    selection: { locator: "p6", sourceRef: "ahavat-torah" }, lens: "book" }, { href: "/book/ahavat-torah/migdal-oz#p6", surface: "books", reason: "selected_passage" });
  step({ subject: { id: "1820", type: "number", label: "1820", href: "/number/1820" },
    selection: { expression: phrase, method: "ragil", resultValue: ragil(phrase) }, lens: "number" }, { href: "/number/1820", surface: "number", reason: "selected_method" });
  step({ subject: { id: "משיח-טבת-עשירי-1820", type: "cipher", label: "משיח טבת עשירי", href: "/codes/משיח-טבת-עשירי-1820" },
    selection: { term: "משיח טבת עשירי", corpus: "torah" }, lens: "els" }, { href: "/codes/משיח-טבת-עשירי-1820", surface: "els", reason: "selected_finding" });
  return c;
}

test("the engine gives 1820 for the phrase the number station carries", () => assert.equal(ragil(phrase), 1820));

test("book, number page and cipher are one journey of three stations, each saying its room", () => {
  const stations = stationsFromResearchContext(walk());
  assert.deepEqual(stations.map((s) => s.picked_from?.source), ["book", "number", "cipher"]);
  const t = stationTrace(stations[1]);
  assert.deepEqual([t.room, t.method, t.expression, t.result, t.href], ["דף מספר", "ragil", phrase, 1820, "/number/1820"]);
  assert.equal(stationTrace(stations[0]).locator, "p6");
  assert.equal(stations[0].href, "/book/ahavat-torah/migdal-oz#p6");
});

test("saved in the personal area, reopened at every station with its exact address", async () => {
  const store = createLocalJourneyStore({ storage: memory() });
  const saved = await saveJourneyFromContext(store, walk(), { title: "1820 מן הספר אל הצופן" });
  assert.equal(saved.ok, true);
  const mine = await myJourneys(store);
  assert.equal(mine.total, 1);
  assert.equal(mine.items[0].station_count, 3);
  const latest = await store.latest(mine.items[0].path_id);
  const hrefs = latest.steps.map((s, i) => reopenAtStation(s, {}, { position: i }).href);
  assert.deepEqual(hrefs, ["/book/ahavat-torah/migdal-oz#p6", "/number/1820", "/codes/משיח-טבת-עשירי-1820"]);
  assert.equal(reopenAtStation(latest.steps[1], {}).context.selection.resultValue, 1820);
  assert.ok(latest.steps.every((s) => s.station_key), "every station keeps a key of its own");
});

test("continuing elsewhere adds to the same journey; nothing is doubled", async () => {
  const store = createLocalJourneyStore({ storage: memory() });
  const first = await saveJourneyFromContext(store, walk(), { title: "1820" });
  const again = await saveJourneyFromContext(store, walk(), { pathId: first.path_id });
  assert.equal(again.unchanged, true);
  const more = continueResearchPathContext({ ...walk(), subject: { id: "1237", type: "topic", label: "1237", href: "/topic/1237" } }, { href: "/topic/1237", surface: "topic" });
  const next = await saveJourneyFromContext(store, more.context, { pathId: first.path_id });
  assert.equal(next.ok, true);
  assert.equal(next.revision_no, 2);
  assert.equal(next.steps.at(-1).picked_from.source, "topic");
  assert.equal(new Set(next.steps.map((s) => s.station_key)).size, next.steps.length);
});

test("the life journey never becomes a station, and its path is not listed", async () => {
  assert.equal(stationFromPathStep({ entity_type: "person", entity_ref: "p1", href: "/2029/journey", surface: "life_journey_2029" }), null);
  const store = createLocalJourneyStore({ storage: memory() });
  await store.create({ title: "x", stations: [{ entity_type: "person", entity_ref: "p1", label_key: "x", href: "/2029/journey", step_index: 0 }] });
  await saveJourneyFromContext(store, walk(), { title: "1820" });
  const mine = await myJourneys(store);
  assert.equal(mine.total, 1);
  assert.equal(reopenAtStation({ entity_type: "person", entity_ref: "p1", href: "/2029/journey" }, {}), null);
});

test("every room that already names a surface has a room of its own; an unknown surface gets none", () => {
  for (const [surface, room] of [["books", "book"], ["number", "number"], ["els", "cipher"], ["topic", "topic"], ["world", "world"], ["heichal", "hall"], ["gematria", "calculator"]])
    assert.equal(pickSourceOfSurface(surface), room);
  assert.equal(pickSourceOfSurface("post"), null);
});

test("the stations keep the package 14 publish check", async () => {
  const stations = stationsFromResearchContext(walk());
  const r = publishCheck({ title: "1820", stations: stations.map((s, i) => ({ ...s, step_index: i, station_key: `st-${i}a` })) });
  assert.notEqual(r.reason, "station_from_invalid");
});

test("the same number in another phrase or method is a station of its own when a saved journey continues", async () => {
  const store = createLocalJourneyStore({ storage: memory() });
  const at = (expression, method) => ({ subject: { id: "358", type: "number", label: "358", href: "/number/358" }, selection: { expression, method, resultValue: 358 }, lens: "number" });
  let c = continueResearchPathContext({ ...createResearchContext({}), ...at("משיח", "ragil") }, { href: "/number/358", surface: "number" }).context;
  const first = await saveJourneyFromContext(store, c, { title: "358" });
  for (const [e, m] of [["מערב", "misratar"], ["רמז פלא", "ragil"]]) c = continueResearchPathContext({ ...c, ...at(e, m) }, { href: "/number/358", surface: "number" }).context;
  const next = await saveJourneyFromContext(store, c, { pathId: first.path_id });
  assert.equal(next.unchanged, undefined);
  assert.deepEqual(next.steps.map((s) => s.selection.expression), ["משיח", "מערב", "רמז פלא"]);
});

test("a station says its partner, its method version and whether its result is verified", () => {
  const s = stationFromPathStep({ entity_type: "number", entity_ref: "358", label_key: "358", href: "/number/358", surface: "heichal",
    selection: { expression: "רמז פלא", method: "ragil", methodVersion: "v1", crossingPartner: "השם אחד", resultValue: 358 }, representation: { verification: "experimental" } });
  const t = stationTrace(s);
  assert.deepEqual([t.room, t.partner, t.methodVersion, t.verification], ["ההיכל", "השם אחד", "v1", "experimental"]);
});

test("two journeys at once: each one continues where it stopped, and a new station goes to the active one", async () => {
  const store = createLocalJourneyStore({ storage: memory() });
  const a = await saveJourneyFromContext(store, walk(), { title: "1820" });
  const at358 = { subject: { id: "358", type: "number", label: "358", href: "/number/358" }, selection: { expression: "משיח", method: "ragil", resultValue: 358 }, lens: "number" };
  const b = await saveJourneyFromContext(store, continueResearchPathContext({ ...createResearchContext({}), ...at358 }, { href: "/number/358", surface: "number" }).context, { title: "358" });
  assert.equal((await myJourneys(store)).total, 2);
  const back = await resumeJourney(store, a.path_id, {});
  assert.equal(back.href, "/codes/משיח-טבת-עשירי-1820", "it opens where the research stopped");
  assert.equal(back.context.journey.id, a.path_id);
  assert.equal(back.stations.length, 3);
  const hall = continueResearchPathContext({ ...back.context, subject: { id: "1820", type: "number", label: "1820", href: "/heichal?lab=methods&q=1820" },
    selection: { expression: "אין סוף אין קץ אין תכלית אין מספר", method: "ragil", resultValue: 1820 }, lens: "heichal" }, { href: "/heichal?lab=methods&q=1820", surface: "heichal" });
  const saved = await saveJourneyFromContext(store, hall.context, { pathId: hall.context.journey.id });
  assert.equal(saved.steps.length, 4);
  assert.equal(saved.steps.at(-1).picked_from.source, "hall");
  assert.equal((await store.latest(b.path_id)).steps.length, 1, "the other journey is untouched");
  const early = await resumeJourney(store, a.path_id, {}, { index: 0 });
  assert.equal(early.href, "/book/ahavat-torah/migdal-oz#p6");
});

test("another chosen version or finding is a station of its own; the same place after the method moved is not", async () => {
  const store = createLocalJourneyStore({ storage: memory() });
  const at = (selection) => { const r = continueResearchPathContext(createResearchContext({ subject: { id: "1820", type: "number", label: "1820", href: "/number/1820" },
    selection: { expression: phrase, method: "ragil", resultValue: 1820, focusKind: "expression", ...selection }, lens: "number" }), { href: "/number/1820", surface: "number", reason: "selected_method" }); return r.context; };
  const first = await saveJourneyFromContext(store, at({ methodVersion: "1" }));
  const second = await saveJourneyFromContext(store, at({ methodVersion: "2" }), { pathId: first.path_id });
  assert.deepEqual(second.steps.map((s) => s.selection.methodVersion), ["1", "2"], "a version the reader chose is a choice");
  const third = await saveJourneyFromContext(store, at({ methodVersion: "2", findingId: "gematria:one" }), { pathId: first.path_id });
  assert.equal(third.unchanged, true, "a finding that arrived late for the same choice is not a new station");
  // The version written beside a saved choice is not a choice.
  const plain = await saveJourneyFromContext(store, at({}));
  const moved = { ...plain, steps: plain.steps.map((s) => ({ ...s, representation: { ...s.representation, method_version: "0" } })) };
  const older = { ...store, latest: async () => moved };
  assert.equal((await saveJourneyFromContext(older, at({}), { pathId: plain.path_id })).unchanged, true);
});
