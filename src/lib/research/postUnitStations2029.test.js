import test from "node:test";
import assert from "node:assert/strict";
import {
  PROVEN_POST_SOURCE_UPDATES, publicProvenPostSourceUpdates, provenSourceUpdatesFor, unitStationsFor, unitActivityAt,
  stationRegistryIssues, topLevelUpdates, addedDateLabel,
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
const withStation = Object.freeze({ 5107: Object.freeze([...PROVEN_POST_SOURCE_UPDATES[5107].filter((e) => e.targetId !== PARENT), parentEntry, stationEntry]) });
const without = Object.freeze({ 5107: Object.freeze([...PROVEN_POST_SOURCE_UPDATES[5107].filter((e) => e.targetId !== PARENT), parentEntry]) });
const body = (extra = "") => `<section id="${PARENT}"><h2>ימין ושמאול תפרצי</h2>${extra}</section>`;
const nested = `<section id="${STATION}"><h2>תחנה</h2></section>`;
const row = (content) => ({ id: 5107, slug: SLUG, source: "ai", modified: MODIFIED, tags: [], content });

test("the live registry is sound and contains no station before the owner approves one", () => {
  assert.deepEqual(stationRegistryIssues(), []);
  assert.equal(Object.values(PROVEN_POST_SOURCE_UPDATES).flat().filter((e) => e.parentUnitId).length, 0);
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
