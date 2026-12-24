// Royal Journeys studio (337, package 14a): the model, the sandbox store and the proposal, without a browser or a server.
import test from "node:test";
import assert from "node:assert/strict";
import {
  makeStation, mintStationKey, isStationKey, publishCheck, publicStations, hasLifeTrace, moveStation, removeStation,
  setHouse, setStationStyle, stationRepresentation, parseJourneysPath, PUBLIC_STATION_TYPES,
} from "../src/lib/journeys2029/journeyModel2029.js";
import { createLocalJourneyStore, slugFromTitle } from "../src/lib/journeys2029/journeyStore2029.js";
import { proposeJourney } from "../src/lib/journeys2029/journeyProposal2029.js";
import { flagship1237Stations, FLAGSHIP_1237 } from "../src/lib/journeys2029/journey1237Draft2029.js";

const memory = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
const two = () => [makeStation({ type: "number", ref: "1237", label: "1237" }), makeStation({ type: "phrase", ref: "התגלות", label: "התגלות", selection: { expression: "התגלות", method: "מסתתר" } })];

test("a station key is minted at creation, matches the server rule and never looks like a number", () => {
  for (let i = 0; i < 200; i += 1) {
    const k = mintStationKey();
    assert.ok(isStationKey(k), k);
    assert.match(k, /^[A-Za-z0-9][A-Za-z0-9._:-]{0,159}$/);
  }
  assert.equal(isStationKey("12345"), false);
  const s = makeStation({ type: "number", ref: 878 });
  assert.ok(isStationKey(s.station_key));
  assert.equal(s.entity_ref, "878");
});

test("the key stays with its station through move, edit, style and house changes", () => {
  const [a, b] = two();
  const moved = moveStation([a, b], 0, 1);
  assert.deepEqual(moved.map((s) => s.station_key), [b.station_key, a.station_key]);
  const styled = setHouse(setStationStyle(moved, 0, { art: "towers", tone: "ember" }), "night");
  assert.equal(styled[0].station_key, b.station_key);
  assert.deepEqual(styled[0].representation, { art: "towers", house: "night", tone: "ember" });
  assert.equal(removeStation(styled, 0)[0].station_key, a.station_key);
});

test("a representation keeps only neutral tokens, at most eight", () => {
  assert.deepEqual(stationRepresentation({ art: "letters", house: "x y", tone: "<b>", mark: "verified", size: "wide", motion: "calm" }),
    { art: "letters", mark: "verified", size: "wide", motion: "calm" });
});

test("publication check mirrors publishable_v1: closed types, keys, life journey refused whole", () => {
  assert.deepEqual(publishCheck([two()[0]]), { ok: false, reason: "too_few_stations" });
  assert.deepEqual(publishCheck(two()), { ok: true });
  const person = [...two(), makeStation({ type: "person", ref: "x" })];
  assert.deepEqual(publishCheck(person), { ok: false, reason: "station_type_gated", index: 2 });
  const life = [...two(), makeStation({ type: "number", ref: "7", href: "/journey" })];
  assert.equal(publishCheck(life).reason, "life_journey_private");
  const dup = two(); dup[1] = { ...dup[1], station_key: dup[0].station_key };
  assert.equal(publishCheck(dup).reason, "station_key_duplicate");
  assert.equal(hasLifeTrace({ href: "/journeys/abc" }), false, "the public library is not a trace");
  assert.equal(hasLifeTrace({ href: "/2029/journey" }), true);
  for (const t of ["image", "video", "event", "world"]) assert.ok(PUBLIC_STATION_TYPES.includes(t));
});

test("a guest sees only the closed field list: no reason, no context, no private query", () => {
  const s = makeStation({ type: "image", ref: "abc", label: "תמונה", href: "/world?view=gallery&image=1#x", reason: "הערה פרטית" });
  const [pub] = publicStations([s]);
  assert.equal(pub.reason, undefined);
  assert.equal(pub.context, undefined);
  assert.equal(pub.href, "/world");
  assert.equal(pub.station_key, s.station_key);
});

test("addresses: library, journey, mine, studio; anything deeper is missing", () => {
  assert.deepEqual(parseJourneysPath("/journeys"), { view: "library" });
  assert.deepEqual(parseJourneysPath("/journeys/%D7%9E%D7%A1%D7%A2-1237"), { view: "journey", slug: "מסע-1237" });
  assert.deepEqual(parseJourneysPath("/journeys/mine"), { view: "mine" });
  assert.deepEqual(parseJourneysPath("/journeys/studio/x1"), { view: "studio", id: "x1" });
  assert.deepEqual(parseJourneysPath("/journeys/a/b"), { view: "missing" });
});

test("sandbox store: revisions, conflict, restore as a new revision, fork with provenance", async () => {
  const store = createLocalJourneyStore({ storage: memory() });
  const created = await store.create({ title: "בדיקה", stations: two() });
  assert.equal(created.revision_no, 1);
  const keys = created.steps.map((s) => s.station_key);
  const saved = await store.save(created.path_id, { stations: [...created.steps, makeStation({ type: "number", ref: "776" })], expectedRevisionNo: 1 });
  assert.equal(saved.revision_no, 2);
  assert.deepEqual(saved.steps.slice(0, 2).map((s) => s.station_key), keys, "keys survive a save");
  const stale = await store.save(created.path_id, { stations: created.steps, expectedRevisionNo: 1 });
  assert.equal(stale.error, "revision_conflict");
  const restored = await store.restore(created.path_id, 1, 2);
  assert.equal(restored.revision_no, 3);
  assert.equal(restored.steps.length, 2);
  const reused = await store.save(created.path_id, { stations: [{ ...restored.steps[0], entity_ref: "999" }, restored.steps[1]], expectedRevisionNo: 3 });
  assert.equal(reused.error, "station_key_reused", "a key belongs to the station that carried it first");
  const fork = await store.fork(created.path_id, saved.revision_id, 1);
  assert.equal(fork.parent_path_id, created.path_id);
  assert.equal(fork.branch_point_step_index, 1);
  assert.deepEqual(fork.steps.map((s) => s.station_key), keys);
});

test("sandbox store: publish keeps the old version private (was_public), hidden answers not_found (404)", async () => {
  const store = createLocalJourneyStore({ storage: memory() });
  const j = await store.create({ title: "מסע 1237", stations: flagship1237Stations() });
  const preview = await store.publish(j.path_id, 1, { title: "מסע 1237", preview: true });
  assert.equal(preview.preview, true);
  assert.ok(preview.stations.every((s) => s.reason === undefined));
  const first = await store.publish(j.path_id, 1, { title: "מסע 1237", library: true });
  assert.equal(first.slug, "מסע-1237");
  const edit = await store.save(j.path_id, { stations: j.steps.slice(0, 5), expectedRevisionNo: 1 });
  let pub = await store.publicJourney("מסע-1237");
  assert.equal(pub.stations.length, 8, "an edit after publication stays private until published again");
  await store.publish(j.path_id, edit.revision_no, { title: "מסע 1237 · קצר" });
  pub = await store.publicJourney("מסע-1237");
  assert.equal(pub.stations.length, 5);
  const revs = await store.revisions(j.path_id);
  assert.ok(revs.items.find((r) => r.revision_no === 1).was_public, "the replaced version is kept, privately");
  assert.equal(revs.items.filter((r) => r.public).length, 1);
  await store.hide(j.path_id);
  assert.equal((await store.publicJourney("מסע-1237")).error, "not_found");
  assert.equal((await store.publicJourney("never-was")).error, "not_found");
});

test("a personal journey has no publication; a life-journey trace refuses the whole journey", async () => {
  const store = createLocalJourneyStore({ storage: memory() });
  const p = await store.create({ title: "שלי", kind: "personal", stations: two() });
  assert.equal((await store.publish(p.path_id, 1, { title: "שלי" })).error, "personal_journey");
  const life = await store.create({ title: "x", stations: [...two(), makeStation({ type: "number", ref: "3", href: "/journey" })] });
  const cleaned = await store.save(life.path_id, { stations: life.steps.slice(0, 2), expectedRevisionNo: 1 });
  assert.equal((await store.publish(life.path_id, cleaned.revision_no, { title: "נקי" })).error, "life_journey_private", "a later edit does not open it");
});

test("fork of a published journey copies only what a guest sees, up to a station", async () => {
  const store = createLocalJourneyStore({ storage: memory() });
  const j = await store.create({ title: "מקור", stations: flagship1237Stations() });
  await store.publish(j.path_id, 1, { title: "מקור", library: true });
  const f = await store.forkPublic("מקור", "st-1237-behind");
  assert.equal(f.steps.length, 3);
  assert.ok(f.steps.every((s) => s.reason === undefined && s.context === undefined));
  assert.equal(f.branch_point_step_index, 2);
  const lib = await store.library({ entityType: "phrase", entityRef: "התגלות" });
  assert.equal(lib.items[0].station_key, "st-1237-revealed", "journeys that pass here name the station to open");
});

test("slugs: Hebrew kept, reserved words prefixed, collisions numbered", () => {
  assert.equal(slugFromTitle("מסע 1237", new Set()), "מסע-1237");
  assert.equal(slugFromTitle("Mine", new Set()), "journey-mine");
  assert.equal(slugFromTitle("מסע 1237", new Set(["מסע-1237"])), "מסע-1237-2");
});

test("the proposal takes every value from the engine and marks each station", async () => {
  const sources = {
    profile: async (p) => [{ methodKey: "רגיל", label: "רגיל", value: p === "התגלות" ? 844 : 1237 }],
    lookup: async () => [{ phrase: "נתבג תשפב", method: "רגיל" }, { phrase: "התגלות", method: "מסתתר" }, { phrase: "וראית את אחרי", method: "רגיל" }],
    material: async () => ({ topics: [{ slug: "1237", title: "1237" }], findings: [], media: [{ id: "a", title: "תמונה", date: "2020-05-24", kind: "image" }, { id: "b", date: "2021-01-01", kind: "image" }], posts: [] }),
  };
  const r = await proposeJourney("נגיף קורונה תשובה דוד", sources);
  assert.equal(r.ok, true);
  assert.equal(r.value, 1237);
  assert.ok(r.stations.length >= 5);
  assert.ok(r.stations.every((s) => ["source", "verified", "research", "interpretation"].includes(s.representation.mark)));
  assert.ok(!r.stations.some((s) => s.representation.mark === "interpretation"), "interpretation is the member's, never proposed");
  const down = await proposeJourney("שלום", { ...sources, profile: async () => { throw new Error("down"); } });
  assert.equal(down.ok, false);
  assert.equal(down.error, "engine_unavailable", "no verified value, no station");
});

test("the 1237 flagship is a draft with stable keys and passes the publication rules", () => {
  const s = flagship1237Stations();
  assert.equal(s.length, 8);
  assert.equal(FLAGSHIP_1237.status, "draft", "the topic is accepted; the order and publishing are not");
  assert.deepEqual(publishCheck(s), { ok: true });
  assert.equal(new Set(s.map((x) => x.station_key)).size, 8);
});

test("the studio offers only arts the station can really draw", async () => {
  const { artFits } = await import("../src/lib/journeys2029/journeyModel2029.js");
  const img = makeStation({ type: "image", ref: "x", label: "תמונה" });
  assert.equal(artFits("frame", img), true);
  assert.equal(artFits("letters", img), false, "an image has no expression to open");
  assert.equal(artFits("gate", img), false);
  const phrase = two()[1];
  assert.equal(artFits("letters", phrase), true);
  assert.equal(artFits("frame", phrase), false);
  assert.equal(artFits("page", img), true);
});

test("14a gaps: a public note travels to guests as text, the private reason never does", async () => {
  const { cleanNote, editStation } = await import("../src/lib/journeys2029/journeyModel2029.js");
  const s = makeStation({ type: "number", ref: "1237", publicNote: " קריאה\u200F  לציבור ", reason: "פרטי" });
  assert.equal(s.public_note, "קריאה לציבור");
  const [pub] = publicStations([s]);
  assert.equal(pub.public_note, "קריאה לציבור");
  assert.equal(pub.reason, undefined);
  assert.equal(cleanNote("<b>x</b>"), "<b>x</b>", "kept as text; the page renders it as text, never as markup");
  const long = editStation([s, two()[1]], 0, { publicNote: "א".repeat(700) });
  assert.equal(long[0].public_note.length, 600, "the editor holds the limit");
  const bad = [{ ...s, public_note: "א".repeat(601) }, two()[1]];
  assert.equal(publishCheck(bad).reason, "station_note_invalid");
  assert.equal(editStation([s], 0, { publicNote: "  " })[0].public_note, undefined, "an emptied note is removed");
});

test("14a gaps: an exact gallery address passes whole; other queries are cut", () => {
  const id = "467caeeb-85d9-40f8-acc5-3cb25c6ba873";
  const exact = `/world?view=gallery&gallery=12&image=${id}#gallery-source-${id}`;
  assert.equal(publicStations([makeStation({ type: "image", ref: id, href: exact })])[0].href, exact);
  assert.equal(publicStations([makeStation({ type: "image", ref: id, href: `/world?view=gallery&gallery=12&image=${id}#other` })])[0].href, "/world");
  assert.equal(publicStations([makeStation({ type: "image", ref: id, href: "/world?view=gallery&gallery=12&x=1" })])[0].href, "/world");
});

test("14a gaps: the house comes from the journey; a fork keeps kind and house; a public fork drops public notes", async () => {
  const { journeyHouse } = await import("../src/lib/journeys2029/journeyModel2029.js");
  const store = createLocalJourneyStore({ storage: memory() });
  const stations = two().map((s, i) => (i === 0 ? { ...s, public_note: "הערה לקוראים" } : s));
  const j = await store.create({ title: "בית הספיר", house: "sapphire", stations });
  const pub = await store.publish(j.path_id, 1, { title: "בית הספיר", library: true });
  assert.equal(pub.ok, true);
  const view = await store.publicJourney(pub.slug);
  assert.equal(view.house, "sapphire");
  assert.equal(journeyHouse(view, view.stations), "sapphire");
  assert.equal(view.stations[0].public_note, "הערה לקוראים");
  assert.equal((await store.library()).items[0].house, "sapphire");
  const f = await store.forkPublic(pub.slug);
  assert.ok(f.steps.every((s) => s.public_note === undefined), "the reader's fork starts without the author's notes");
  const personal = await store.create({ title: "שלי", kind: "personal", house: "night", stations: two() });
  const branch = await store.fork(personal.path_id, personal.revision_id, 1, { kind: "personal", house: "night" });
  assert.equal(branch.representation.journey.kind, "personal");
  assert.equal((await store.publish(branch.path_id, 1, { title: "שלי" })).error, "personal_journey");
});

test("living World: material is grouped from what the readers return now, and each group says if it is connected", async () => {
  const { buildTopicMaterial, MATERIAL_GROUPS } = await import("../src/lib/journeys2029/journeyWorld2029.js");
  const now = Date.parse("2026-12-24T00:00:00Z");
  const world = {
    findings: [{ id: "f1", sourceRef: "posts:9", title: "ממצא ישן", sourceHref: "/post/a", sourceCreatedAt: "2025-01-01", researcher: "dana" },
      { id: "f2", sourceRef: "posts:10", title: "ממצא חדש", sourceHref: "/post/b", sourceCreatedAt: "2026-12-20" }],
    media: [{ id: "gallery_images:467caeeb-85d9-40f8-acc5-3cb25c6ba873", title: "תמונה", href: "/world?view=gallery&gallery=12", createdAt: "2026-12-01" }],
    people: [{ slug: "dana", name: "דנה" }], topics: [{ title: "התגלות", href: "/topic/%D7%94" }], ordinaryTopics: [], imprecisePosts: [],
  };
  const mat = buildTopicMaterial({ topic: { slug: "x", title: "x", findings: ["f1"] }, root: 1237, world, phrases: [{ phrase: "התגלות", method: "מסתתר", value: 1237 }], now });
  assert.equal(mat.groups.findings[0].ref, "posts:9", "the topic's chosen finding comes first");
  assert.equal(mat.groups.findings[0].credit, "דנה");
  assert.equal(mat.groups.findings[1].isNew, true);
  assert.equal(mat.groups.media[0].ref, "467caeeb-85d9-40f8-acc5-3cb25c6ba873");
  assert.equal(mat.groups.researchers[0].gated, true, "a researcher enters a public journey only through the source gate");
  assert.equal(mat.groups.researchers[0].privateOnly, false);
  assert.equal(mat.coverage.findings, "live");
  assert.equal(mat.coverage.ciphers, "waiting", "no living topic reader yet: say so");
  assert.equal(mat.coverage.journeys, "waiting");
  assert.equal(mat.coverage.books, "waiting");
  assert.equal(Object.keys(mat.groups).length, MATERIAL_GROUPS.length);
  const withLive = buildTopicMaterial({ topic: { slug: "x" }, root: 1237, world, live: { ciphers: [{ slug: "c1", title: "צופן" }], tree: [], posts: [], records: [] }, now });
  assert.equal(withLive.coverage.ciphers, "live");
  assert.equal(withLive.coverage.tree, "empty");
});

test("living World: picked material becomes stations in the World's order; a proposal keeps public material only", async () => {
  const { buildTopicMaterial, composeFromPicks, proposeFromMaterial } = await import("../src/lib/journeys2029/journeyWorld2029.js");
  const mat = buildTopicMaterial({ root: 1237, world: { findings: [{ id: "f", sourceRef: "posts:1", title: "ממצא", sourceHref: "/post/a" }], media: [],
    people: [{ slug: "dana", name: "דנה" }], topics: [], ordinaryTopics: [], imprecisePosts: [{ id: "p", slug: "post-a", title: "פוסט", href: "/post/post-a" }] },
    phrases: [{ phrase: "נגיף קורונה", method: "רגיל", value: 1237 }] });
  const picks = [mat.groups.posts[0], mat.groups.gematria[0], mat.groups.findings[0]];
  const st = composeFromPicks(picks, { numbers: [1237], house: "night" });
  assert.deepEqual(st.map((s) => s.entity_type), ["number", "source", "phrase", "post"]);
  assert.equal(st[2].selection.resultValue, 1237);
  assert.ok(st.every((s) => s.station_key), "every station has its key from the start");
  assert.equal(publishCheck(st).ok, true);
  const auto = proposeFromMaterial([mat], { numbers: [1237] });
  assert.ok(!auto.some((s) => s.entity_type === "person"));
});

test("living World: new material is offered as extensions, never written into the journey", async () => {
  const { buildTopicMaterial, suggestExtensions, composeFromPicks } = await import("../src/lib/journeys2029/journeyWorld2029.js");
  const old = buildTopicMaterial({ root: 1237, world: { findings: [{ id: "a", sourceRef: "posts:1", title: "א", sourceCreatedAt: "2026-11-01" }], media: [], people: [], topics: [], ordinaryTopics: [], imprecisePosts: [] } });
  const journey = composeFromPicks(old.groups.findings, { numbers: [1237] });
  const later = buildTopicMaterial({ root: 1237, world: { findings: [{ id: "a", sourceRef: "posts:1", title: "א", sourceCreatedAt: "2026-11-01" },
    { id: "b", sourceRef: "posts:2", title: "ב", sourceCreatedAt: "2026-12-22" }], media: [], people: [], topics: [], ordinaryTopics: [], imprecisePosts: [] } });
  const before = JSON.stringify(journey);
  const ext = suggestExtensions({ stations: journey, material: later, since: "2026-12-01" });
  assert.deepEqual(ext.map((m) => m.ref), ["posts:2"]);
  assert.equal(ext[0].sinceSaved, true);
  assert.equal(JSON.stringify(journey), before, "the journey itself is untouched");
});

test("royal journeys stay the owner's own work; a reader continues from a station into a journey of their own", async () => {
  const { continueFromRoyal } = await import("../src/lib/journeys2029/journeyWorld2029.js");
  const manifest = { slug: "1237", title: "מסע 1237", house: "sapphire", stations: flagship1237Stations().map((s, i) => (i === 1 ? { ...s, public_note: "הערת המחבר", reason: "פרטי" } : s)) };
  const c = continueFromRoyal(manifest, manifest.stations[2].station_key);
  assert.equal(c.ok, true);
  assert.equal(c.stations.length, 3);
  assert.equal(c.house, "sapphire");
  assert.equal(c.from.royal, "1237");
  assert.ok(c.stations.every((s) => s.public_note === undefined && s.reason === undefined));
  assert.equal(manifest.stations[1].public_note, "הערת המחבר", "the royal journey is not changed");
  assert.equal(continueFromRoyal(manifest, "st-nope-x").ok, false);
});

test("station gate: cipher and researcher stations wait for the gate, then need an open public source; nothing else changes", async () => {
  const { stationGate, GATED_STATION_TYPES } = await import("../src/lib/journeys2029/journeyGate2029.js");
  assert.deepEqual([...GATED_STATION_TYPES], ["cipher", "person"]);
  const cipher = makeStation({ type: "cipher", ref: "els-1", label: "צופן" });
  const person = makeStation({ type: "person", ref: "dana", label: "דנה" });
  const plain = makeStation({ type: "number", ref: "1237" });
  // Structural check: closed until the server says its gate is in force.
  assert.equal(publishCheck([plain, cipher]).reason, "station_type_gated");
  assert.equal(publishCheck([plain, cipher], null, { gatedTypesOpen: true }).ok, true);
  assert.equal(publishCheck([plain, makeStation({ type: "name", ref: "x" })], null, { gatedTypesOpen: true }).reason, "station_type_not_public");
  const closed = await stationGate([plain, cipher, person], {});
  assert.deepEqual(closed.stations.map((r) => [r.index, r.state]), [[1, "pending_gate"], [2, "pending_gate"]]);
  const readers = { gateOpen: true, cipher: async (ref) => ({ public: ref === "els-1" }),
    person: async (ref) => ({ dana: { public: true }, avi: { public: true, consent: true }, gil: { public: false, consent: true } })[ref] || null };
  const open = await stationGate([plain, cipher, person, makeStation({ type: "cipher", ref: "hidden" }), makeStation({ type: "person", ref: "avi" }),
    makeStation({ type: "person", ref: "gil" })], readers);
  assert.deepEqual(open.stations.map((r) => r.reason || r.state), ["ok", "person_no_consent", "cipher_not_public", "ok", "person_not_public"],
    "consent is opt-in: a public page alone is not consent");
  assert.equal(open.ok, false);
  const failing = await stationGate([cipher], { gateOpen: true, cipher: async () => { throw new Error("down"); } });
  assert.equal(failing.stations[0].state, "unchecked", "a reader that fails never passes a station");
});

test("method stations: the registry resolves the method, the version matches, and recomputing gives the stored result", async () => {
  const { stationGate, createTraceMethodReader, createProfileMethodReader } = await import("../src/lib/journeys2029/journeyGate2029.js");
  const trace = async (key, expression) => (key === "רגיל" ? { identity: { sourceIdentity: { methodKey: key, expression, value: expression === "משיח" ? 358 : 1, methodVersion: 1 } } } : null);
  const method = createTraceMethodReader(trace);
  const st = (sel, type = "phrase", ref = "משיח") => makeStation({ type, ref, selection: sel });
  const run = async (s) => (await stationGate([s], { method })).stations[0];
  assert.equal((await run(st({ expression: "משיח", method: "רגיל", resultValue: 358, methodVersion: 1 }))).state, "ok");
  assert.equal((await run(st({ expression: "משיח", method: "רגיל", resultValue: 359 }))).reason, "method_mismatch");
  assert.equal((await run(st({ expression: "משיח", method: "רגיל", resultValue: 358, methodVersion: 2 }))).reason, "method_version");
  assert.equal((await run(st({ expression: "משיח", method: "מומצא", resultValue: 358 }))).reason, "method_unknown", "an arbitrary id is never accepted");
  const book = await run(st({ expression: "בראשית", resultValue: 7 }, "method", "ahavat:sieve:prefixed"));
  assert.deepEqual([book.state, book.reason], ["pending_gate", "method_pending_registry"]);
  assert.equal((await run(st({ method: "רגיל", resultValue: 358 }))).reason, "method_input_missing", "a claimed result needs its expression");
  assert.equal((await run(st({ expression: "משיח", method: "רגיל" }))).state, "ok", "a method named as a lens: the key alone is checked");
  assert.equal((await run(st({ expression: "משיח", method: "מומצא" }))).reason, "method_unknown", "even without a result, an arbitrary id is refused");
  const profile = createProfileMethodReader(async () => [{ methodKey: "רגיל", definitionVersion: 1, lifecycleActive: false, computedValue: 358 }]);
  assert.equal((await stationGate([st({ expression: "משיח", method: "רגיל", resultValue: 358 })], { method: profile })).stations[0].reason, "method_inactive");
});

test("living World: public ciphers by number, shared time marks, events from the tree, and the gate in proposals", async () => {
  const { buildTopicMaterial, proposeFromMaterial, suggestExtensions } = await import("../src/lib/journeys2029/journeyWorld2029.js");
  const timeOf = (p) => (p.includes("תשפ״ו") ? { kind: "other", label: "תשפ״ו" } : { kind: "timeless" });
  const mat = buildTopicMaterial({ root: 776, timeOf,
    world: { findings: [], media: [], people: [], topics: [], ordinaryTopics: [], imprecisePosts: [] },
    phrases: [{ phrase: "שנת תשפ״ו גאולה", value: 776 }, { phrase: "הישועה השלמה", value: 776 }],
    ciphers: { items: [{ slug: "mashiach-1820", title: "משיח", author: "סוד 1820", publishedAt: "2026-07-21" }] },
    live: { tree: [{ id: "e1", label: "י׳ בטבת", type: "event" }, { id: "n1", label: "1237", type: "number" }], posts: [], records: [], ciphers: [] } });
  assert.equal(mat.groups.ciphers[0].href, "/codes/mashiach-1820", "the guest address of a cipher");
  assert.equal(mat.groups.ciphers[0].credit, "סוד 1820");
  assert.equal(mat.coverage.ciphers, "live");
  assert.equal(mat.groups.gematria.find((g) => g.ref.includes("תשפ״ו")).extra.time.kind, "other", "a mark, not a filter");
  assert.equal(mat.groups.gematria.length, 2);
  assert.equal(mat.groups.events[0].title, "י׳ בטבת");
  assert.equal(mat.groups.tree.length, 1);
  assert.equal(mat.coverage.videos, "waiting");
  const shut = proposeFromMaterial([mat], { numbers: [776] });
  assert.ok(!shut.some((s) => s.entity_type === "cipher"), "gate closed: no cipher in a public proposal");
  assert.equal(shut.find((s) => s.entity_type === "phrase").entity_ref, "הישועה השלמה", "timeless first");
  const open = proposeFromMaterial([mat], { numbers: [776], gatedOpen: true });
  assert.ok(open.some((s) => s.entity_type === "cipher" && s.href === "/codes/mashiach-1820"));
  assert.ok(suggestExtensions({ stations: shut, material: mat }).some((m) => m.gated), "suggested, marked as gated");
});

// ---- official journeys apart from members' journeys; the Grove from the living World (24.12, evening)
test("a royal journey is continued, never edited: its own id, its own shelf, nothing of it in the members' studio", async () => {
  const { royalContinueId, parseRoyalContinueId } = await import("../src/lib/journeys2029/journeyModel2029.js");
  const id = royalContinueId("מסע-1237", "st-1237-turn");
  assert.deepEqual(parseRoyalContinueId(id), { slug: "מסע-1237", stationKey: "st-1237-turn" });
  assert.equal(parseRoyalContinueId("new"), null);
  assert.equal(parseRoyalContinueId("6f1c0c5e-0000-4000-8000-000000000000"), null);

  const { createSiteJourneySources } = await import("../src/lib/journeys2029/journeySources2029.js");
  assert.deepEqual(await createSiteJourneySources({}).royalJourneys(), { items: [] }, "without the owner's reader the shelf is not shown");
  const shelf = await createSiteJourneySources({ royal: async () => ({ items: [
    { slug: "1237", title: "מסע 1237", status: "published", href: "/journeys/royal/1237" },
    { slug: "draft", title: "טיוטה", status: "draft" },            // not approved: never on the site
    { slug: "out", title: "החוצה", status: "published", href: "https://example.com/x" },
    { title: "no slug", status: "published" }, null] }) }).royalJourneys();
  assert.deepEqual(shelf.items.map((r) => r.slug), ["1237", "out"], "only works approved for publication");
  assert.equal(shelf.items[0].href, "/journeys/royal/1237");
  assert.equal(shelf.items[1].href, null, "a royal work opens on this site only");

  const { readFileSync } = await import("node:fs");
  const app = readFileSync(new URL("../src/components/journeys2029/JourneysApp2029.jsx", import.meta.url), "utf8");
  assert.doesNotMatch(app, /FLAGSHIP_1237|flagship1237Stations|flagship-1237/, "the owner's 1237 draft is not offered to members to edit or publish");
  assert.match(app, /מסעות המלכות/);
  assert.match(app, /מסעות החוקרים/);
  // Speed Law: the Grove is loaded on open only.
  assert.match(app, /lazy\(\(\) => import\("\.\/JourneyGrove2029\.jsx"\)\)/);
  assert.doesNotMatch(app, /^import [^\n]*JourneyGrove2029/m);
});

test("the Grove in the preview reads the same grouping as the product, and proposes only public material", async () => {
  const { createPreviewSources } = await import("../src/components/journeys2029/preview/previewSources2029.js");
  const { proposeFromMaterial, suggestExtensions } = await import("../src/lib/journeys2029/journeyWorld2029.js");
  const src = createPreviewSources();
  const topics = await src.topics({ query: "1237" });
  assert.ok(topics.items.some((t) => t.highlight[0] === 1237));
  const mat = await src.topicMaterial({ topic: topics.items[0] });
  assert.equal(mat.root, 1237);
  assert.equal(mat.coverage.gematria, "live");
  assert.equal(mat.coverage.videos, "waiting", "no reader yet: said plainly, not hidden");
  assert.ok(mat.groups.gematria.length > 0 && mat.groups.media.length > 0);
  const proposed = proposeFromMaterial([mat], { numbers: [1237], house: "royal" });
  assert.equal(proposed[0].entity_type, "number");
  assert.ok(proposed.every((s) => s.entity_type !== "person" && s.entity_type !== "cipher"));
  const buds = suggestExtensions({ stations: proposed, material: mat });
  assert.ok(buds.every((m) => !proposed.some((s) => `${s.entity_type}:${s.entity_ref}` === `${m.type === "journey" ? "source" : m.type}:${m.ref}`)), "a bud is never what the journey already holds");
  const royal = await src.royalJourneys();
  assert.equal(royal.items[0].status, "draft");
});

test("one address for a station of a public journey, and an exact return that never enters the address", async () => {
  const { journeyStationHref, stationFromHash, journeyStationLink, journeyReturnFromState, journeyReturnOrigin } = await import("../src/lib/journeys2029/journeyLinks2029.js");
  const key = "st-1237:turn.2";
  const href = journeyStationHref("מסע-1237", key);
  assert.equal(href, `/journeys/${encodeURIComponent("מסע-1237")}#station-${encodeURIComponent(key)}`);
  assert.equal(stationFromHash(new URL(href, "https://x.test").hash), key);
  assert.equal(journeyStationHref("מסע-1237", "123"), `/journeys/${encodeURIComponent("מסע-1237")}`, "a number is never a station key");
  assert.equal(stationFromHash("#station-%E0%A4"), null);
  assert.equal(journeyStationHref("", key), null);

  // every public surface may send a reader, and be returned to exactly
  for (const from of ["/number/1237#number-deep-view", "/2029/number/776", "/heichal", "/book/ahavat-torah/museum?unit=p12#p12", "/books",
    "/world?finding=6f1c0c5e-0000-4000-8000-000000000000", "/community/chat?member=user%3Ax", "/topic/%D7%AA", "/post/x", "/codes/abc"]) {
    assert.ok(journeyReturnOrigin(from), from);
  }
  // never: private areas, the studio, admin, outside or odd addresses
  for (const from of ["/2029/me/journey", "/journeys/studio/6f1c", "/2029/control", "/community/researcher/me", "//evil.test/x", "https://evil.test",
    "/number/1/../../2029/me", "/world\\x", "/number/1237 x", null]) {
    assert.equal(journeyReturnOrigin(from), null, String(from));
  }

  const link = journeyStationLink("מסע-1237", key, { from: "/number/1237#number-deep-view", label: "1237\u200F" });
  assert.equal(link.to, href);
  assert.doesNotMatch(link.to, /number|return/, "where the reader came from is not in the address");
  assert.equal(link.state.returnTo, "/number/1237#number-deep-view");
  assert.equal(link.state.journeyReturnLabel, "1237");
  assert.deepEqual(journeyStationLink("מסע-1237", key, { from: "/2029/me/x" }), { to: href, state: null });

  const back = journeyReturnFromState({ ...link.state, worldReturnIndex: 4 }, 5);
  assert.deepEqual(back, { href: "/number/1237#number-deep-view", kind: "number", text: "חזרה לדף המספר · 1237", canPop: true });
  assert.equal(journeyReturnFromState({ ...link.state, worldReturnIndex: 4 }, 9).canPop, false, "not directly behind: a plain link");
  assert.equal(journeyReturnFromState({ returnTo: "/2029/me" }), null);
  assert.equal(journeyReturnFromState(null), null);

  const { readFileSync } = await import("node:fs");
  const app = readFileSync(new URL("../src/components/journeys2029/JourneysApp2029.jsx", import.meta.url), "utf8");
  assert.match(app, /useReturnPlace\(/, "the journey page keeps the reader's place through the existing continuity");
  assert.match(app, /state\.stations\.some\(\(s\) => s\.station_key === wanted\)/, "only a station the public reading holds is opened");
});

test("a journey comment is the community's own message; a removed station keeps its discussion without a link, a hidden journey hides it", async () => {
  const { journeyCommentTarget, parseJourneyCommentTarget, placeJourneyComments, journeyDiscussionVisible, journeyCommentHref } = await import("../src/lib/journeys2029/journeyComments2029.js");
  const slug = "מסע-1237";
  assert.deepEqual(journeyCommentTarget(slug), { targetType: "journey", targetId: slug });
  assert.deepEqual(journeyCommentTarget(slug, "st-a"), { targetType: "journey", targetId: `${slug}#st-a` });
  assert.equal(journeyCommentTarget(slug, "12"), null);
  assert.equal(journeyCommentTarget("a#b"), null);
  assert.deepEqual(parseJourneyCommentTarget(`${slug}#st-a`), { slug, stationKey: "st-a" });

  const journey = { ok: true, slug, stations: [{ station_key: "st-a", label_key: "התגלות" }] };
  const placed = placeJourneyComments([
    { id: "c:1", targetId: slug, text: "על המסע" },
    { id: "c:2", targetId: `${slug}#st-a`, text: "על תחנה" },
    { id: "c:3", targetId: `${slug}#st-private-now`, text: "על תחנה שהוסרה" },
    { id: "c:4", targetId: "אחר#st-a", text: "מסע אחר" },
  ], journey);
  assert.deepEqual(placed.map((c) => c.about), ["journey", "station", "gone"]);
  assert.equal(placed[1].stationHref, `/journeys/${encodeURIComponent(slug)}#station-st-a`);
  assert.equal(placed[2].text, "על תחנה שהוסרה", "the discussion is kept");
  assert.ok(!("stationHref" in placed[2]) && !("stationLabel" in placed[2]), "no link and nothing of a station that may now be private");

  assert.equal(journeyDiscussionVisible({ ok: false }), false, "a hidden journey (404) takes its discussion out of the public view");
  assert.equal(journeyCommentHref(`${slug}#st-a`, { ok: false, slug }), null);
  assert.equal(journeyCommentHref(`${slug}#st-gone`, journey), `/journeys/${encodeURIComponent(slug)}`, "a removed station points to the journey, not a broken anchor");
});

test("a station in Ahavat Torah keeps the exact page and passage (books session's address), and nothing looser", async () => {
  const { publicStation } = await import("../src/lib/journeys2029/journeyModel2029.js");
  const href = (h) => publicStation({ station_key: "st-b", entity_type: "source", entity_ref: "x", label_key: "x", href: h }, 0).href;
  assert.equal(href("/book/ahavat-torah/noach#p47-L2"), "/book/ahavat-torah/noach#p47-L2");
  assert.equal(href("/book/ahavat-torah/migdal-oz#p17"), "/book/ahavat-torah/migdal-oz#p17");
  assert.equal(href("/book/ahavat-torah/noach#p4777"), "/book/ahavat-torah/noach", "not a passage id: back to the part, as before");
  assert.equal(href("/book/ahavat-torah/noach#x47"), "/book/ahavat-torah/noach");
  assert.equal(href("/book/ahavat-torah#p47"), "/book/ahavat-torah", "a passage needs its part");
  assert.equal(href("/book/other/noach#p47"), "/book/other/noach");
  assert.equal(href("/book/ahavat-torah/museum?lens=scribe&d=1"), "/book/ahavat-torah/museum", "a lens travels in the locator, not the address");
});

test("a public journey names itself for search and sharing (Open Index Law); a missing one is never indexed", async () => {
  const { readFileSync } = await import("node:fs");
  const app = readFileSync(new URL("../src/components/journeys2029/JourneysApp2029.jsx", import.meta.url), "utf8");
  const page = readFileSync(new URL("../src/pages/Journeys2029Page.jsx", import.meta.url), "utf8");
  assert.match(page, /onPublicRead=\{onPublicRead\}/);
  assert.match(page, /noindex: true/);
  assert.match(app, /export function journeySeo/);
  // journeySeo is plain: evaluate it on its own (the component module needs a DOM)
  const body = app.slice(app.indexOf("export function journeySeo"), app.indexOf("// The seed a journey grows from"));
  const journeySeo = new Function(`${body.replace("export ", "")}; return journeySeo;`)();
  assert.deepEqual(journeySeo({ title: "מסע 1237", summary: "קורונה, תשובה ודוד", stations: [] }), { title: "מסע 1237", description: "קורונה, תשובה ודוד" });
  assert.equal(journeySeo({ title: "מסע", stations: ["א", "ב", "ג", "ד", "ה"].map((l) => ({ label_key: l })) }).description, "מסע של 5 תחנות: א · ב · ג · ד ועוד");
  assert.equal(journeySeo({ title: " ", stations: [] }).title, "מסע");
});

test("the 1237 draft follows the accepted topic (a0653c554f): eight stations, public images at their place, calculations named not written", async () => {
  const { publicStations, publishCheck } = await import("../src/lib/journeys2029/journeyModel2029.js");
  const st = flagship1237Stations();
  assert.equal(FLAGSHIP_1237.status, "draft"); assert.equal(FLAGSHIP_1237.orderApproved, false, "the order is a proposal");
  assert.equal(FLAGSHIP_1237.title, "1237 — התגלות");
  assert.equal(st.length, 8);
  assert.equal(new Set(st.map((s) => s.station_key)).size, 8);
  assert.deepEqual(st.map((s) => s.entity_type), ["phrase", ...Array(7).fill("image")]);
  const images = st.slice(1).map((s) => s.entity_ref);
  assert.equal(new Set(images).size, 7, "each file is shown once");
  for (const s of st.slice(1)) assert.match(s.href, /^\/world\?view=gallery&gallery=\d+&image=[0-9a-f-]{36}#gallery-source-[0-9a-f-]{36}$/);
  assert.ok(st.every((s) => s.selection?.resultValue == null), "no value stored as a result");
  assert.equal(st.find((s) => s.station_key === "st-1237-depth").selection.method, "קדמי", "משולש is read in the engine as קדמי");
  assert.equal(st.find((s) => s.station_key === "st-1237-corona").selection, null, "corona rests on the document only: not a registered phrase");
  const text = JSON.stringify(st);
  for (const banned of ["הנה מקום יהוה", "אלקטור", "לראשונה", "חיילים בבידוד"]) assert.ok(!text.includes(banned), `not in the journey: ${banned}`);
  assert.ok(!st.some((s) => /1789/.test(s.entity_ref || "")), "1789 is a continuation gate, not a station");
  const pub = publicStations(st);
  assert.equal(pub.length, 8); assert.equal(pub[1].href, st[1].href, "a gallery image keeps its exact place in public");
  assert.deepEqual(publishCheck(st), { ok: true });
});
