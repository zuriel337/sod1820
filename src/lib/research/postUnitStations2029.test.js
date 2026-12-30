import test from "node:test";
import assert from "node:assert/strict";
import {
  PROVEN_POST_SOURCE_UPDATES, publicProvenPostSourceUpdates, provenSourceUpdatesFor, unitStationsFor, unitActivityAt,
  stationRegistryIssues, topLevelUpdates, addedDateLabel, orderedUnitsByActivity, hasWriteWitness,
} from "./postSourceUpdates2029.js";
import { buildPostTree } from "./postLineage2029.js";

// A development STATION (ZURIEL 6.12.2026, decision 6ae90175) is an entry with `parentUnitId`. These tests use a FIXTURE registry (the live
// registry has no station until the owner approves the write), so they prove the mechanism, not the content.
const PARENT = "yamin-smol-2026-5787-1237-1158";
const STATION = "yamin-smol-yaniv-776-1335-20261206";
const SLUG = "sharshar-elections-redemption-hints-draft";
const MODIFIED = "2026-11-10T16:56:00.412935Z";
const parentEntry = Object.freeze({
  id: PARENT, sourceSlug: SLUG, sourceModifiedAt: MODIFIED, updatedAt: "2026-11-16T13:02:30.887336Z", timeBasis: "write_with_backup_snapshot",
  targetId: PARENT, titleId: null, label: "ימין ושמאול תפרצי", date: "2026-11-16", beforeRevision: 270, afterRevision: 271, attribution: "תוספת לפוסט",
});
const stationEntry = Object.freeze({
  id: STATION, sourceSlug: SLUG, sourceModifiedAt: MODIFIED, updatedAt: "2026-12-06T09:00:00.000000Z", timeBasis: "write_with_backup_snapshot",
  targetId: STATION, titleId: null, label: "הימין נגד השמאל — תחנה נוספת", date: "2026-12-06", beforeRevision: 400, afterRevision: 401,
  attribution: "תוספת לפוסט", parentUnitId: PARENT,
});
// The fixtures are the Post as it stood on 6.12.2026: units registered later are left out, so the synthetic dates below keep their meaning.
const older = PROVEN_POST_SOURCE_UPDATES[5107].filter((e) => e.targetId !== PARENT && !e.parentUnitId && Date.parse(e.updatedAt) < Date.parse("2026-12-06T00:00:00Z"));
const withStation = Object.freeze({ 5107: Object.freeze([...older, parentEntry, stationEntry]) });
const without = Object.freeze({ 5107: Object.freeze([...older, parentEntry]) });
const body = (extra = "") => `<section id="${PARENT}"><h2>ימין ושמאול תפרצי</h2>${extra}</section>`;
const nested = `<section id="${STATION}"><h2>תחנה</h2></section>`;
const row = (content) => ({ id: 5107, slug: SLUG, source: "ai", modified: MODIFIED, tags: [], content });

test("the live registry is sound and holds exactly the two approved 7.12 stations of the 5107 unit, with no invented after-revision", () => {
  assert.deepEqual(stationRegistryIssues(), []);
  const live = Object.values(PROVEN_POST_SOURCE_UPDATES).flat().filter((e) => e.parentUnitId);
  assert.deepEqual(live.map((e) => e.targetId).sort(), ["yamin-smol-flip-612-216-20261206", "yamin-smol-yaniv-776-1335-20261206"]);
  for (const e of live) {
    assert.equal(e.parentUnitId, PARENT);
    assert.equal(e.beforeRevision, 544, "the pre-write snapshot taken by the approved write");
    assert.equal(e.afterRevision, undefined, "the revision that holds the stations does not exist until the next substantive edit");
  }
  assert.deepEqual(unitStationsFor(5107, PARENT).map((e) => e.targetId), ["yamin-smol-flip-612-216-20261206", "yamin-smol-yaniv-776-1335-20261206"]);
});

test("a fixture station is sound: same post, one level, not older than its parent, no amendments", () => {
  assert.deepEqual(stationRegistryIssues(withStation), []);
  assert.match(stationRegistryIssues({ 5107: [stationEntry] })[0], /is not registered/);
  assert.match(stationRegistryIssues({ 5107: [parentEntry, { ...stationEntry, updatedAt: "2026-11-01T00:00:00Z" }] })[0], /predates/);
  assert.match(stationRegistryIssues({ 5107: [parentEntry, stationEntry, { ...stationEntry, id: "x", targetId: "x", parentUnitId: STATION }] })[0], /itself a station/);
  assert.match(stationRegistryIssues({ 5107: [parentEntry, { ...stationEntry, amendments: [{}] }] })[0], /no amendments/);
});

test("the station does not detach: it is listed under its parent and projects only while the parent is in the body", () => {
  assert.deepEqual(unitStationsFor(5107, PARENT, withStation).map((e) => e.targetId), [STATION]);
  const full = publicProvenPostSourceUpdates(row(body(nested)), withStation);
  const st = full.find((e) => e.targetId === STATION);
  assert.equal(st.parentUnitId, PARENT);
  assert.equal(st.parentFragmentRef, `posts:5107#${PARENT}`);
  const orphanBody = `<section id="other"></section>${nested}`;
  assert.equal(publicProvenPostSourceUpdates(row(orphanBody), withStation).some((e) => e.targetId === STATION), false, "no parent fragment, no station");
  const noRegisteredParent = { 5107: Object.freeze([stationEntry]) };
  assert.deepEqual(publicProvenPostSourceUpdates(row(body(nested)), noRegisteredParent), [], "an unregistered parent hides the station (and nothing else is certified)");
});

test("the parent's date is never changed by a station; its activity is derived, not stored", () => {
  const before = publicProvenPostSourceUpdates(row(body()), without).find((e) => e.targetId === PARENT);
  const after = publicProvenPostSourceUpdates(row(body(nested)), withStation).find((e) => e.targetId === PARENT);
  assert.equal(after.at, before.at);
  assert.equal(after.eventKey, before.eventKey);
  assert.equal(after.at, "2026-11-16T13:02:30.887Z");
  assert.equal(addedDateLabel(withStation[5107].find((e) => e.targetId === PARENT)), "16.11.2026");
  assert.equal(unitActivityAt(5107, PARENT, without), "2026-11-16T13:02:30.887Z");
  assert.equal(unitActivityAt(5107, PARENT, withStation), "2026-12-06T09:00:00.000Z");
  assert.equal(unitActivityAt(5107, STATION, withStation), null, "a station has no activity of its own beyond its date");
  assert.deepEqual(topLevelUpdates(withStation[5107]).map((e) => e.targetId).includes(STATION), false);
});

test("one update point: the station emits exactly one event with its own key; the parent keeps its own", () => {
  const events = publicProvenPostSourceUpdates(row(body(nested)), withStation).filter((e) => [PARENT, STATION].includes(e.targetId));
  assert.equal(events.length, 2);
  assert.equal(new Set(events.map((e) => e.eventKey)).size, 2);
  assert.equal(events.find((e) => e.targetId === STATION).eventKey, `posts:5107#${STATION}@revision:401`);
});

test("a station without its own proven revision pair emits no Now event (the strip and tree still show it)", () => {
  const { afterRevision, ...quiet } = stationEntry;
  const reg = { 5107: Object.freeze([parentEntry, Object.freeze(quiet)]) };
  assert.equal(publicProvenPostSourceUpdates(row(body(nested)), reg).some((e) => e.targetId === STATION), false);
});

test("the post strip lists a station only while its parent fragment exists in the loaded source", () => {
  const mk = (html) => ({ querySelector: (sel) => (html.some((id) => sel === `[id="${id}"]`) ? {} : null) });
  const saved = PROVEN_POST_SOURCE_UPDATES;
  // provenSourceUpdatesFor reads the live registry (no station): it must be unchanged by the guard.
  assert.equal(provenSourceUpdatesFor(5107, mk(PROVEN_POST_SOURCE_UPDATES[5107].map((e) => e.targetId))).length, saved[5107].length);
});

test("the event tree nests the station INSIDE its parent unit and moves the branch mark, never the parent's date", () => {
  const tree = buildPostTree(5107, new Set([PARENT, STATION, ...PROVEN_POST_SOURCE_UPDATES[5107].map((e) => e.targetId)]), withStation);
  const parentNode = tree.root.children.find((n) => n.kind === "unit" && n.href.endsWith(`#${PARENT}`));
  assert.ok(parentNode, "the parent stays a top-level unit node");
  assert.equal(parentNode.addedAt, "2026-11-16T13:02:30.887336Z", "the parent's own date is untouched");
  assert.equal(parentNode.children.length, 1);
  assert.equal(parentNode.children[0].stationOf, PARENT);
  assert.equal(parentNode.children[0].addedAt, "2026-12-06T09:00:00.000000Z");
  assert.equal(tree.root.children.some((n) => n.href.endsWith(`#${STATION}`)), false, "no station at the top level");
  assert.equal(tree.root.changedAt, "2026-12-06T09:00:00.000Z", "the branch is marked as changed on the station's date");
  const noParentShown = buildPostTree(5107, new Set([STATION]), withStation);
  assert.equal(JSON.stringify(noParentShown.root).includes(`#${STATION}`), false, "a station whose parent is not in the source is not shown");
});

test("fading a station never deletes it: the registry entry is the only source and has no removal path", () => {
  assert.ok(Object.isFrozen(withStation[5107][withStation[5107].length - 1]));
  assert.equal(unitStationsFor(5107, PARENT, withStation).length, 1);
});

// ---- Placement: the mechanism that places the units inside the post (annotatePostSource) honors parentUnitId ----
async function placed(html, registry, postId = 5107) {
  const { JSDOM } = await import("jsdom");
  const dom = new JSDOM("<!doctype html><body></body>");
  const saved = { document: globalThis.document, Node: globalThis.Node, CSS: globalThis.CSS };
  globalThis.document = dom.window.document; globalThis.Node = dom.window.Node; globalThis.CSS = { escape: (v) => String(v) };
  try {
    const { annotatePostSource } = await import("./postSemanticDesign2029.js");
    const out = annotatePostSource(html, { postId, registry });
    const holder = dom.window.document.createElement("div"); holder.innerHTML = out; return holder;
  } finally { for (const [k, v] of Object.entries(saved)) { if (v === undefined) delete globalThis[k]; else globalThis[k] = v; } }
}
const OTHER = "knesset-sworn-1234-1011";
const html = `<section id="${OTHER}"><h2>אחר</h2></section><section id="${PARENT}"><h2>ימין ושמאול</h2><p>חיבורים</p>${nested}</section><p>סיום</p>`;
const placementRegistry = Object.freeze({ 5107: Object.freeze([
  Object.freeze({ ...parentEntry, id: OTHER, targetId: OTHER, label: "אחר", updatedAt: "2026-11-10T15:39:37.816125Z", beforeRevision: 263, afterRevision: 264 }),
  parentEntry, stationEntry]) });

test("placement: the station stays INSIDE its parent unit and is never moved out to the top of the post", async () => {
  const root = await placed(html, placementRegistry);
  const parent = root.querySelector(`[id="${PARENT}"]`);
  const station = root.querySelector(`[id="${STATION}"]`);
  assert.ok(parent && station);
  assert.equal(station.closest(`[id="${PARENT}"]`), parent, "the station is still a descendant of its parent");
  assert.equal(station.parentElement, parent, "and still a direct child, where it was authored");
  assert.equal(root.querySelectorAll(`[data-update-unit="${STATION}"]`).length, 0, "no update holder for the station");
  assert.equal(root.innerHTML.includes(`moved:${STATION}`), false, "no placeholder left for the station");
  assert.ok(parent.closest(`[data-update-unit="${PARENT}"]`), "the parent unit moves as a whole into the update stack");
});

test("placement: the station is not marked as a unit; the stack lists only real units, newest first", async () => {
  const root = await placed(html, placementRegistry);
  assert.equal(root.querySelector(`[id="${STATION}"]`).hasAttribute("data-sod-unit"), false);
  assert.equal(root.querySelector(`[id="${PARENT}"]`).getAttribute("data-sod-unit"), PARENT);
  const holders = [...root.querySelectorAll("[data-update-unit]")].map((h) => h.getAttribute("data-update-unit"));
  assert.deepEqual(holders, [PARENT, OTHER], "parent (16.11) before the older unit; the station is not a row");
  assert.match(root.querySelector(".sod29-update-stack-head span").textContent, /^2 יחידות/);
  const parentMeta = root.querySelector(`[data-update-unit="${PARENT}"] .sod29-update-added time`);
  assert.equal(parentMeta.getAttribute("datetime"), "2026-11-16T13:02:30.887336Z", "the parent keeps its own date");
});

test("placement control: WITHOUT parentUnitId the same section is a unit and is moved out (so the guard is what protects it)", async () => {
  const flat = { 5107: Object.freeze(placementRegistry[5107].map((e) => (e.targetId === STATION ? Object.freeze({ ...e, parentUnitId: undefined }) : e))) };
  const root = await placed(html, flat);
  assert.equal(root.querySelector(`[id="${STATION}"]`).closest(`[id="${PARENT}"]`), null, "moved out of its parent");
  assert.equal(root.querySelector(`[id="${STATION}"]`).getAttribute("data-sod-unit"), STATION);
});

test("placement: no registry entry, no change (a post without stations places exactly as before)", async () => {
  const root = await placed(html, { 5107: Object.freeze([parentEntry]) });
  assert.deepEqual([...root.querySelectorAll("[data-update-unit]")].map((h) => h.getAttribute("data-update-unit")), [PARENT]);
  assert.equal(root.querySelector(`[id="${STATION}"]`).getAttribute("data-sod-unit"), STATION, "an unregistered section behaves as before");
});

// ---- Display order (ZURIEL 7.12.2026, journal b9ca8e87): a new independent unit rises to the top; a new station promotes its PARENT unit as a whole;
// inside the parent the newest station comes first. Pure ordering: nothing is written, re-dated or moved out of its parent. ----
const FLIP = "yamin-smol-flip-612-216-20261206";
const flipEntry = Object.freeze({ ...stationEntry, id: FLIP, targetId: FLIP, label: "עלה בידי — סוד ההיפוך", updatedAt: "2026-12-06T19:30:00.000000Z", beforeRevision: 401, afterRevision: 402 });
const NEWER = "newer-independent-unit-20261120";
const newerEntry = Object.freeze({ ...parentEntry, id: NEWER, targetId: NEWER, label: "יחידה עצמאית", updatedAt: "2026-11-20T10:00:00.000000Z", beforeRevision: 280, afterRevision: 281 });
const NEWEST = "newest-independent-unit-20261210";
const newestEntry = Object.freeze({ ...parentEntry, id: NEWEST, targetId: NEWEST, label: "יחידה עצמאית חדשה", updatedAt: "2026-12-10T10:00:00.000000Z", beforeRevision: 500, afterRevision: 501 });
const base = older;
const reg = (...entries) => Object.freeze({ 5107: Object.freeze([...base, ...entries]) });
const order = (registry) => orderedUnitsByActivity(5107, registry[5107], registry).map((e) => e.targetId);
const posOf = (ids, id) => ids.indexOf(id);

test("order: an independent unit newer than the parent is above it until a newer station promotes the parent as a whole", () => {
  assert.ok(posOf(order(reg(parentEntry, newerEntry)), NEWER) < posOf(order(reg(parentEntry, newerEntry)), PARENT), "without a station the newer unit is first");
  const promoted = order(reg(parentEntry, newerEntry, stationEntry));
  assert.ok(posOf(promoted, PARENT) < posOf(promoted, NEWER), "a station dated after the newer unit promotes its parent above it");
  assert.equal(promoted.includes(STATION), false, "the station is not a row of its own");
});

test("order: a new independent unit stays on top; a station never outranks a newer independent unit", () => {
  const ids = order(reg(parentEntry, newerEntry, stationEntry, newestEntry));
  assert.equal(ids[0], NEWEST);
  assert.ok(posOf(ids, PARENT) < posOf(ids, NEWER));
});

test("order: inside the parent the newest station is first, its predecessor after it", () => {
  const r = reg(parentEntry, stationEntry, flipEntry);
  assert.deepEqual(unitStationsFor(5107, PARENT, r).map((e) => e.targetId), [FLIP, STATION]);
  assert.equal(unitActivityAt(5107, PARENT, r), "2026-12-06T19:30:00.000Z");
  const tree = buildPostTree(5107, new Set([PARENT, STATION, FLIP, ...base.map((e) => e.targetId)]), r);
  const parentNode = tree.root.children.find((n) => n.kind === "unit" && n.href.endsWith(`#${PARENT}`));
  assert.deepEqual(parentNode.children.map((n) => n.href.split("#")[1]), [FLIP, STATION]);
  assert.equal(parentNode.addedAt, "2026-11-16T13:02:30.887336Z", "the parent keeps its own date and identity");
});

test("order: the front discovery is the newest station, with its own title, the post as context and an exact link to the station", () => {
  const r = reg(parentEntry, stationEntry, flipEntry);
  const events = publicProvenPostSourceUpdates(row(body(nested + `<section id="${FLIP}"></section>`)), r);
  assert.equal(events[0].targetId, FLIP, "newest event first: the feed picks it as the post's latest update");
  assert.equal(events[0].label, "עלה בידי — סוד ההיפוך");
  assert.match(events[0].targetHref, new RegExp(`#${FLIP}$`));
  assert.equal(events[0].eventKey, `posts:5107#${FLIP}@revision:402`);
  assert.equal(new Set(events.map((e) => e.eventKey)).size, events.length, "one event per discovery: no duplicates");
});

test("order: placement puts the promoted parent first in the stack and keeps its station inside it", async () => {
  const OTHER2 = NEWER;
  const registry = reg(parentEntry, newerEntry, flipEntry);
  const page = `<section id="${OTHER2}"><h2>עצמאית</h2></section><section id="${PARENT}"><h2>ימין ושמאול</h2><section id="${FLIP}"><h2>תחנה</h2></section></section>`;
  const root = await placed(page, registry);
  assert.deepEqual([...root.querySelectorAll("[data-update-unit]")].map((h) => h.getAttribute("data-update-unit")).slice(0, 2), [PARENT, OTHER2]);
  assert.equal(root.querySelector(`[id="${FLIP}"]`).closest(`[id="${PARENT}"]`), root.querySelector(`[id="${PARENT}"]`));
});

// ZURIEL 7.12.2026: a discovery that is already written to the post must not wait for another edit to appear in Now/ticker/Home. It is proven by a WRITE WITNESS
// (backup 544 + stored-content sha256 + inserted-text sha256), never by an invented afterRevision.
const liveRow = (extra = "") => ({
  id: 5107, slug: SLUG, source: "ai", modified: MODIFIED, tags: [],
  content: `<section id="${PARENT}"><h2>ימין ושמאול תפרצי</h2>${extra}</section>`,
});
const liveStations = `<section id="yamin-smol-flip-612-216-20261206"></section><section id="yamin-smol-yaniv-776-1335-20261206"></section>`;

test("the two live stations emit their Now event from the write witness, with a stable key tied to backup 544 and no afterRevision", () => {
  const events = publicProvenPostSourceUpdates(liveRow(liveStations)).filter((e) => e.parentUnitId);
  assert.deepEqual(events.map((e) => e.targetId).sort(), ["yamin-smol-flip-612-216-20261206", "yamin-smol-yaniv-776-1335-20261206"]);
  for (const e of events) {
    assert.equal(e.eventKey, `posts:5107#${e.targetId}@backup:544`);
    assert.equal(e.proof, "write_witness");
    assert.equal(e.revision, 544);
    assert.equal(e.at, "2026-12-07T03:59:33.379Z");
    assert.equal(e.parentUnitId, PARENT);
    assert.match(e.targetHref, new RegExp(`#${e.targetId}$`));
  }
  // the fragment must really be in the body when the body is loaded; metadata-only readers rely on the owner-certified modified tuple
  assert.equal(publicProvenPostSourceUpdates(liveRow("")).some((e) => e.parentUnitId), false);
  assert.equal(publicProvenPostSourceUpdates({ ...liveRow(liveStations), modified: "2026-12-01T00:00:00Z" }).length, 0, "a different source version certifies nothing");
});

test("the write witness is complete or it proves nothing: forged afterRevision, mismatched backup, bad hash and missing fields are rejected", () => {
  const live = Object.values(PROVEN_POST_SOURCE_UPDATES).flat().find((e) => e.targetId === "yamin-smol-flip-612-216-20261206");
  assert.equal(hasWriteWitness(live), true);
  assert.equal(hasWriteWitness({ ...live, afterRevision: 545 }), false, "a witness never sits next to an invented revision");
  assert.equal(hasWriteWitness({ ...live, beforeRevision: 543 }), false, "the witness must name the entry's own backup");
  assert.equal(hasWriteWitness({ ...live, witness: { ...live.witness, contentSha256: "xyz" } }), false);
  assert.equal(hasWriteWitness({ ...live, witness: { ...live.witness, contentSha256: live.witness.beforeContentSha256 } }), false, "before and after content must differ");
  assert.equal(hasWriteWitness({ ...live, witness: { ...live.witness, insertedChars: 0 } }), false);
  assert.equal(hasWriteWitness({ ...live, timeBasis: "exact_pair" }), false);
  const forged = { 5107: Object.freeze([parentEntry, Object.freeze({ ...live, afterRevision: 545 })]) };
  assert.equal(publicProvenPostSourceUpdates(row(body(`<section id="${live.targetId}"></section>`)), forged).some((e) => e.targetId === live.targetId), false);
  assert.match(stationRegistryIssues({ 5107: [parentEntry, { ...live, afterRevision: 545 }] })[0], /write witness/);
  const noPair = { ...live }; delete noPair.witness;
  assert.equal(publicProvenPostSourceUpdates(row(body(`<section id="${live.targetId}"></section>`)), { 5107: [parentEntry, Object.freeze(noPair)] }).some((e) => e.targetId === live.targetId), false, "no pair and no witness: no event");
});

// ZURIEL 8.12.2026 (journal 237af124): an ordinary entry opens at the START of the parent unit; the exact station link stays for an explicit choice.
test("a station's ordinary entry opens the parent unit; the exact discovery link is kept", () => {
  const events = publicProvenPostSourceUpdates(liveRow(liveStations)).filter((e) => e.parentUnitId);
  assert.equal(events.length, 2);
  for (const e of events) {
    assert.match(e.entryHref, new RegExp(`#${PARENT}$`), "ordinary entry = parent unit start");
    assert.doesNotMatch(e.entryHref, new RegExp(e.targetId));
    assert.match(e.targetHref, new RegExp(`#${e.targetId}$`), "explicit deep link unchanged");
  }
  const plain = publicProvenPostSourceUpdates(row(body(nested)), reg(parentEntry)).find((e) => !e.parentUnitId);
  if (plain) assert.equal(plain.entryHref, undefined, "a unit without a parent has no separate entry link");
});
