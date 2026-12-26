// Royal Journeys · one station model for the whole palace (ZURIEL 25.12.2026, package 14 stage 1).
// A station picked from an automatic journey, from another journey or from any other place joins the reader's own journey:
// it keeps what it is, gets a key of its own and says where it was picked. The private life journey is never a source.
import test from "node:test";
import assert from "node:assert/strict";
import { isStationKey, cleanPickedFrom, PICK_SOURCES, publishCheck, publicStation } from "../src/lib/journeys2029/journeyModel2029.js";
import { pickFromAutoStation, pickFromJourneyStation, pickMaterial } from "../src/lib/journeys2029/journeyWorld2029.js";
import { createLocalJourneyStore } from "../src/lib/journeys2029/journeyStore2029.js";
import { stationGate, createProfileMethodReader } from "../src/lib/journeys2029/journeyGate2029.js";
import { flagship1237Stations } from "../src/lib/journeys2029/journey1237Draft2029.js";
import { createPreviewSources } from "./helpers/journeysSnapshotSources2029.mjs";

// The shape a number page's automatic journey hands over (number page journey projection, read-only).
const IMG = flagship1237Stations().find((s) => s.entity_type === "image");
const AUTO = [
  { station_key: "st-1237-mahut", entity_type: "number", entity_ref: "1237", label_key: "1237", href: "/number/1237",
    selection: { expression: "נגיף קורונה תשובה דוד", method: "רגיל", resultValue: 1237, focusKind: "expression" } },
  { station_key: "st-1237-nahar", entity_type: "media", entity_ref: "1237", label_key: "התיעוד", href: "/number/1237",
    data: { docs: [{ id: IMG.entity_ref, label: IMG.label_key, href: IMG.href, kind: "image" }] } },
];
const memory = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };

test("the model belongs to no single page: every place the owner named is a source", () => {
  assert.deepEqual(Object.keys(PICK_SOURCES).sort(), ["book", "calculator", "cipher", "hall", "journey", "number", "researcher", "stream", "topic", "world"]);
});

test("a station picked from an automatic journey keeps what it is, gets its own key, and points to where it came from", () => {
  const a = pickFromAutoStation(AUTO[0], { source: "number", ref: 1237, href: "/number/1237" });
  const b = pickFromAutoStation(AUTO[0], { source: "number", ref: 1237 });
  assert.ok(a.ok && isStationKey(a.station.station_key));
  assert.notEqual(a.station.station_key, "st-1237-mahut", "a key of its own, never the automatic journey's");
  assert.notEqual(a.station.station_key, b.station.station_key, "picked twice: two stations");
  assert.deepEqual(a.station.picked_from, { source: "number", ref: "1237", station_key: "st-1237-mahut", href: "/number/1237" });
  assert.equal(a.station.entity_type, "number"); assert.equal(a.station.entity_ref, "1237");
  assert.equal(a.station.selection.expression, "נגיף קורונה תשובה דוד");
});

test("documentation: one record is picked, and it keeps the gallery's own id and exact address", () => {
  assert.equal(pickFromAutoStation(AUTO[1], { source: "number", ref: 1237 }).error, "pick_one_document");
  const doc = AUTO[1].data.docs[0];
  const m = pickFromAutoStation(AUTO[1], { source: "number", ref: 1237, doc });
  assert.equal(m.station.entity_type, "image");
  assert.equal(m.station.entity_ref, IMG.entity_ref);
  assert.equal(m.station.href, IMG.href);
  assert.match(m.station.href, /^\/world\?view=gallery&gallery=\d+&image=[0-9a-f-]{36}#gallery-source-[0-9a-f-]{36}$/);
});

test("a station of another journey: a new key, and that journey's station key as the reference", () => {
  const src = flagship1237Stations()[0];
  const r = pickFromJourneyStation(src, { slug: "1237" });
  assert.ok(r.ok);
  assert.notEqual(r.station.station_key, src.station_key);
  assert.equal(r.station.picked_from.source, "journey");
  assert.equal(r.station.picked_from.station_key, src.station_key);
  assert.equal(r.station.picked_from.href, `/journeys/1237#station-${encodeURIComponent(src.station_key)}`);
});

test("material from other places; a cipher is marked for the source gate", () => {
  const t = pickMaterial({ type: "topic", ref: "tevet-asiri-hitgalut", title: "עשרה בטבת", href: "/topic/tevet-asiri-hitgalut" }, { source: "topic" });
  const c = pickMaterial({ type: "cipher", ref: "משיח-טבת-עשירי-1820", title: "משיח טבת עשירי", href: "/codes/x" }, { source: "cipher" });
  assert.equal(t.station.entity_type, "topic"); assert.equal(t.gated, false);
  assert.equal(c.station.entity_type, "cipher"); assert.equal(c.gated, true);
  assert.equal(c.station.picked_from.source, "cipher");
});

test("the private life journey is never a place to pick from; unknown places are refused", () => {
  for (const href of ["/journey/me", "/מסע", "/2029/מסע?x=1", "/life-journey/a"]) {
    assert.equal(cleanPickedFrom({ source: "number", ref: "1237", href }), null, href);
  }
  assert.equal(cleanPickedFrom({ source: "number", ref: "life_journey" }), null);
  assert.equal(cleanPickedFrom({ source: "life", ref: "x" }), null);
  assert.equal(cleanPickedFrom({ source: "number", ref: "" }), null);
  assert.equal(cleanPickedFrom({ source: "number", ref: "1237", href: "//evil.test/x" }).href, undefined, "only a site path");
  assert.equal(pickFromAutoStation(AUTO[0], { source: "number", ref: 1237, href: "/journey/me" }).error, "source_not_allowed");
  assert.equal(cleanPickedFrom({ source: "journey", ref: "1237", href: "/journeys/1237" }).href, "/journeys/1237", "the public library is not the life journey");
});

test("one research journey that keeps growing: the draft store keeps every key and every picked_from", async () => {
  const store = createLocalJourneyStore({ storage: memory() });
  const picks = [
    pickFromAutoStation(AUTO[0], { source: "number", ref: 1237, href: "/number/1237" }),
    pickFromAutoStation(AUTO[1], { source: "number", ref: 1237, doc: AUTO[1].data.docs[0] }),
    pickFromJourneyStation(flagship1237Stations()[0], { slug: "1237" }),
    pickMaterial({ type: "topic", ref: "tevet-asiri-hitgalut", title: "עשרה בטבת", href: "/topic/tevet-asiri-hitgalut" }, { source: "topic" }),
    pickMaterial({ type: "cipher", ref: "משיח-טבת-עשירי-1820", title: "משיח טבת עשירי", href: "/codes/x" }, { source: "cipher" }),
  ];
  let r = null, stations = [];
  for (const p of picks) {
    stations = [...stations, p.station];
    r = r ? await store.save(r.path_id, { stations, expectedRevisionNo: r.revision_no }) : await store.create({ title: "המסע שלי", kind: "research", stations });
    assert.ok(r.ok, JSON.stringify(r));
  }
  assert.equal(r.revision_no, 5);
  assert.equal(new Set(r.steps.map((s) => s.station_key)).size, 5);
  assert.ok(r.steps.every((s, i) => JSON.stringify(s.picked_from) === JSON.stringify(picks[i].station.picked_from)));

  // The source gate, as a public journey would meet it: the cipher waits (gate closed), the expression is recomputed.
  const src = createPreviewSources();
  const g = await stationGate(r.steps, { gateOpen: false, method: createProfileMethodReader((e) => src.profile(e)) });
  assert.equal(g.stations.find((x) => x.index === 4).state, "pending_gate");
  assert.equal(g.stations.find((x) => x.index === 0).state, "ok");
});

test("publication: a well-formed picked_from passes, a tampered one is refused, and it does not enter the public step list yet", () => {
  const a = pickFromAutoStation(AUTO[0], { source: "number", ref: 1237, href: "/number/1237" }).station;
  const b = pickMaterial({ type: "topic", ref: "tevet-asiri-hitgalut", title: "עשרה בטבת", href: "/topic/tevet-asiri-hitgalut" }, { source: "topic" }).station;
  assert.deepEqual(publishCheck([a, b]), { ok: true });
  assert.equal(publishCheck([a, { ...b, picked_from: { source: "number", ref: "1237", note: "x" } }]).reason, "station_from_invalid");
  assert.equal(publishCheck([a, { ...b, picked_from: { source: "number", ref: "1237", href: "/מסע/" } }]).reason, "life_journey_private");
  assert.equal(publicStation(a, 0).picked_from, undefined, "decided with the 14a activation (stage 2)");
});

test("adding a picked station: a new journey the first time, then the end of the same one; a life-journey path is never extended", async () => {
  const { addStationToJourney } = await import("../src/lib/journeys2029/journeyStore2029.js");
  const store = createLocalJourneyStore({ storage: memory() });
  const one = pickFromAutoStation(AUTO[0], { source: "number", ref: 1237, href: "/number/1237" }).station;
  const two = pickMaterial({ type: "topic", ref: "india-axis", title: "הציר ההודי", href: "/topic/india-axis" }, { source: "topic" }).station;
  const a = await addStationToJourney(store, { station: one });
  assert.ok(a.ok); assert.equal(a.steps.length, 1);
  const b = await addStationToJourney(store, { pathId: a.path_id, station: two });
  assert.equal(b.revision_no, 2); assert.deepEqual(b.steps.map((s) => s.station_key), [one.station_key, two.station_key]);
  const again = await addStationToJourney(store, { pathId: a.path_id, station: two });
  assert.equal(again.already, true); assert.equal(again.revision_no, 2, "the same station twice is not a new revision");
  const life = await store.create({ title: "x", kind: "personal", stations: [{ ...one, station_key: "st-life-1", href: "/journey/me" }] });
  assert.ok(life.ok);
  assert.equal((await addStationToJourney(store, { pathId: life.path_id, station: two })).error, "life_journey_private");
  assert.equal((await addStationToJourney(store, { station: { ...two, label_key: "life_journey" } })).error, "life_journey_private");
});

test("a public journey's byline goes through the site's public identity: the owner is never named, other researchers are", async () => {
  const { createRemoteJourneyStore } = await import("../src/lib/journeys2029/journeyStore2029.js");
  const answers = {
    fn_research_path_public_v1: { ok: true, slug: "a", title: "מסע", author_name: "zuriel337", stations: [] },
    fn_research_path_library_v1: { ok: true, total: 2, items: [{ slug: "a", author_name: "צוריאל" }, { slug: "b", author_name: "יצחק שחר קנדרו" }] },
  };
  const store = createRemoteJourneyStore({ client: { rpc: async (name) => ({ data: answers[name], error: null }) } });
  assert.equal((await store.publicJourney("a")).author_name, null);
  assert.deepEqual((await store.library()).items.map((i) => i.author_name), [null, "יצחק שחר קנדרו"]);
  const missing = createRemoteJourneyStore({ client: { rpc: async () => ({ data: { ok: false, error: "not_found" }, error: null }) } });
  assert.deepEqual(await missing.publicJourney("x"), { ok: false, error: "not_found" });
});
