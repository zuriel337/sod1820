// A cipher in layers (ZURIEL 29.12.2026): one more part beside the existing return snapshot and saved record. No engine, store or letter of its own.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { captureElsResearchReturn } from "../src/lib/research/elsResearchReturnSnapshot.js";
import { savedMatrixToItem } from "../src/lib/elsSavedMatrix.js";
import { captureElsLayered, elsLayeredCell, elsLayeredForPublic, elsLayeredPath, elsLayeredPlaces, elsLayeredProjection, elsSnapshotBase, readElsLayered,
  readElsLayeredRecord, relayElsLayered, viewElsLayered, withElsLayered } from "../src/lib/research/elsLayeredSnapshot.js";

const MODULE = new URL("../src/lib/research/elsLayeredSnapshot.js", import.meta.url);
const CORPUS = "fixture-corpus", corpusLength = 6000, id = (term, skip, dir, start) => `els:${CORPUS}:${term}:${skip}:${dir}:${start}`;
const AXIS = id("תורה", 50, 1, 1010), MARK = id("אמת", 249, -1, 1690), engine = { S: 50, r0: 18, r1: 41, c0: 5, cw: 40 };
const state = () => ({ status: "ok", term: "תורה", termRaw: "תורה", scope: "torah", verification: { state: "MATCH", corpus_id: CORPUS },
  axis: { hitId: "50_1_1010", start: 1010, skip: 50, length: 4 }, geometry: engine, ui: { ctxR: 1, windowSize: "small", windowRequested: "small", zoom: 1, showN: 3 },
  findings: [{ t: "אמת", color: "#112233", shown: ["249_-1_1690"], sourceHits: [] }], matrix: { rows: ["אותיות"] }, provenance: { editId: "private-id", desc: "טיוטה" } });
const snapshot = captureElsResearchReturn(state()), base = elsSnapshotBase(snapshot);
const flat = captureElsLayered(snapshot, { geometry: engine, chosen: { occurrenceId: MARK, address: 1441 } });
const volume = relayElsLayered(flat, { kind: "volume", layerHeight: 6 });
const shift = relayElsLayered(flat, { kind: "slice-shift", from: -3, to: 3 });
const record = (layered, more) => ({ id: "r1", title: "שם", search_term: "תורה", skip_distance: 50, start_index: 1010, direction: "fwd", scope: "torah", corpus_id: CORPUS,
  positions: { findings: [{ t: "אמת", color: "#112233", sh: ["249_-1_1690"] }], ...(layered && { layered }) }, ...more });
const without = (value, key) => { const { [key]: _, ...rest } = value; return rest; };

test("the open matrix is taken as addresses and identity only: no letters, no record metadata", () => {
  assert.deepEqual(flat.geometry, { kind: "window", start: 905, axisWidth: 50, windowWidth: 40, rows: 24 });
  assert.equal(flat.occurrenceId, AXIS); assert.deepEqual(flat.source, { scope: "torah", textVersion: CORPUS });
  assert.doesNotMatch(JSON.stringify(flat), /אותיות|private-id|טיוטה/);
  assert.equal(captureElsLayered(null, { geometry: engine }), null); assert.equal(captureElsLayered(snapshot, {}), null);
});

test("2D to layers and back: every letter of the window keeps its address, and the round trip is the same record", () => {
  const { rows, windowWidth } = flat.geometry; let seen = 0;
  for (let row = 0; row < rows; row++) for (let column = 0; column < windowWidth; column++) {
    const { address } = elsLayeredCell(flat.geometry, { row, column }, { corpusLength });
    const [place, ...more] = elsLayeredPlaces(volume.geometry, address, { corpusLength });
    assert.equal(more.length, 0); assert.deepEqual(place, { layer: Math.floor(row / 6), row: row % 6, column, address });
    assert.deepEqual(elsLayeredCell(volume.geometry, place, { corpusLength }), place);
    assert.deepEqual(elsLayeredPlaces(flat.geometry, address), [{ layer: 0, row, column, address }]); seen++;
  }
  assert.equal(seen, 960); assert.equal(volume.view.mode, "layers");
  assert.deepEqual(relayElsLayered(volume, { kind: "window" }), flat); assert.deepEqual(relayElsLayered(shift, { kind: "window" }), flat);
});

test("an uneven height leaves the last layer short instead of adding letters that were not in the window", () => {
  const g = relayElsLayered(flat, { kind: "volume", layerHeight: 7 }).geometry;
  assert.ok(elsLayeredCell(g, { layer: 3, row: 2, column: 0 })); assert.equal(elsLayeredCell(g, { layer: 3, row: 3, column: 0 }), null);
  assert.equal(elsLayeredCell(g, { layer: 4, row: 0, column: 0 }), null); assert.equal(relayElsLayered(flat, { kind: "volume", layerHeight: 25 }), null);
});

test("signed axes: a backward skip keeps its sign, and one that crosses layers has one straight direction", () => {
  const path = elsLayeredPath(volume.geometry, MARK, { corpusLength });
  assert.equal(path.signedSkip, -249); assert.deepEqual(path.letters.map(l => l.address), [1690, 1441, 1192]);
  // −249 is five rows up and one letter forward.
  assert.deepEqual(elsLayeredPath(flat.geometry, MARK).direction.raw, [1, -5, 0]);
  const inLayersOf = layerHeight => elsLayeredPath(relayElsLayered(flat, { kind: "volume", layerHeight }).geometry, MARK).direction;
  assert.deepEqual(inLayersOf(5).raw, [1, 0, -1]); assert.deepEqual(inLayersOf(6).raw, [1, 1, -1]);
  assert.equal(inLayersOf(8), null, "layers of eight rows bend this one, and a bent path is not given a direction");
  assert.deepEqual(elsLayeredPath(volume.geometry, AXIS).letters.map(l => l.places[0].column), [5, 5, 5, 5]);
  assert.equal(elsLayeredPath(volume.geometry, "els:x"), null);
});

test("a slice shift and a volume never read as one another", () => {
  const at = { layer: 1, row: 0, column: 0 };
  assert.equal(elsLayeredCell(shift.geometry, at).address, 905 + 50); assert.equal(elsLayeredCell(volume.geometry, at).address, 905 + 50 * 6);
  const places = elsLayeredPlaces(shift.geometry, 1010); assert.ok(places.length > 1);
  for (const place of places) assert.deepEqual(elsLayeredCell(shift.geometry, place), place);
  for (const mixed of [{ ...volume.geometry, from: 0, to: 1 }, { ...shift.geometry, layerHeight: 6 }, { ...flat.geometry, layerHeight: 6 }, without(volume.geometry, "layerHeight"), { ...flat.geometry, kind: "cube" }])
    assert.equal(readElsLayered({ ...volume, geometry: mixed }, base).status, "invalid", JSON.stringify(mixed));
});

test("a place with no letter stays empty at both ends of the text", () => {
  const near = { ...shift.geometry, start: 60 };
  assert.deepEqual(elsLayeredCell(near, { layer: -3, row: 0, column: 0 }, { corpusLength }), { layer: -3, row: 0, column: 0, address: null });
  assert.equal(elsLayeredCell({ ...volume.geometry, start: 5500 }, { layer: 3, row: 0, column: 0 }, { corpusLength }).address, null);
  assert.deepEqual(elsLayeredPlaces(volume.geometry, corpusLength, { corpusLength }), []); assert.deepEqual(elsLayeredPlaces(volume.geometry, -1), []);
  assert.deepEqual(elsLayeredPlaces(volume.geometry, 905 + 45), [], "a letter between the columns is not in the window");
});

test("bounds and sizes are refused, not trimmed", () => {
  for (const change of [{ start: -1 }, { start: 1.5 }, { axisWidth: 1 }, { windowWidth: 51 }, { windowWidth: 0 }, { rows: 0 }, { rows: 4097 }, { rows: 4096, axisWidth: 90, windowWidth: 80 }, { layerHeight: 0 }, { layerHeight: "6" }])
    assert.equal(readElsLayered({ ...volume, geometry: { ...volume.geometry, ...change } }, base).status, "invalid", JSON.stringify(change));
  for (const change of [{ from: 2, to: 1 }, { from: -201 }]) assert.equal(readElsLayered({ ...shift, geometry: { ...shift.geometry, ...change } }, base).status, "invalid");
  assert.equal(readElsLayered({ ...volume, extra: "א".repeat(9000) }, base).reason, "size");
  for (const value of ["x", [], { v: 0 }, { v: "1" }, {}]) assert.equal(readElsLayered(value, base).status, "invalid");
});

test("another text, another occurrence or an unmarked finding is refused", () => {
  const reason = change => readElsLayered({ ...volume, ...change }, base).reason;
  assert.equal(reason({ source: { scope: "torah", textVersion: "other" } }), "source"); assert.equal(reason({ source: { scope: "tanakh", textVersion: CORPUS } }), "source");
  assert.equal(reason({ occurrenceId: id("תורה", 50, 1, 1011) }), "other-occurrence");
  assert.equal(reason({ chosen: { occurrenceId: id("אמת", 249, 1, 1192) } }), "chosen-not-marked"); assert.equal(reason({ chosen: { occurrenceId: MARK, address: 1442 } }), "chosen-letter");
  assert.equal(reason({ chosen: { address: 905 + 45 } }), "chosen-letter"); assert.equal(reason({ chosen: {} }), "chosen");
  assert.equal(readElsLayered({ ...volume, chosen: { address: 905 } }, base).status, "ok"); assert.equal(readElsLayered({ ...volume, chosen: { occurrenceId: AXIS } }, base).status, "ok");
});

test("a change of view or camera touches neither geometry nor identity, and the module can reach no search, request or store", () => {
  const seen = viewElsLayered(volume, { view: { layer: 2, split: true, scroll: { row: 3, column: 4 } }, camera: { yaw: 0.4, pitch: -0.2, target: [1, 2, 3] } }, base);
  assert.equal(seen.geometry, volume.geometry); assert.equal(seen.occurrenceId, AXIS); assert.deepEqual(seen.chosen, volume.chosen); assert.equal(volume.camera, undefined);
  assert.deepEqual(viewElsLayered(seen, { view: { mode: "flat" } }, base).camera, seen.camera);
  assert.equal(viewElsLayered(volume, { view: { layer: 4 } }, base), null); assert.equal(viewElsLayered(flat, { view: { mode: "layers" } }, base), null);
  assert.equal(viewElsLayered(volume, { camera: { yaw: NaN } }, base), null);
  const source = readFileSync(MODULE, "utf8").replace(/^\s*\/\/.*$|\/\*\*.*\*\//gm, "");
  assert.doesNotMatch(source, /fetch\(|supabase|Storage|postMessage|import\(|Date\.now|Math\.random/);
});

test("the row fold comes back as the fold that the matrix already knows", () => {
  const folded = state(); folded.axis = { ...folded.axis, skip: 60, hitId: "60_1_1010" }; folded.findings = [];
  const projection = { kind: "row-spacing", width: 20, rowGap: 2, r0: 40, r1: 60, c0: 3, c1: 19 };
  const layered = captureElsLayered(captureElsResearchReturn(folded, projection), {});
  assert.equal(layered.geometry.start, 803); assert.deepEqual(elsLayeredProjection(layered), projection);
  assert.deepEqual(elsLayeredProjection(relayElsLayered(layered, { kind: "volume", layerHeight: 7 })), projection);
  assert.equal(elsLayeredProjection(flat), null, "rows as wide as the skip are not a fold");
});

test("a saved cipher without the new part opens exactly as today; with it, the item that opens is still the same", () => {
  for (const row of [record(), record(null, { corpus_id: null }), record(null, { positions: null }), record(volume), record({ v: 9 }), record("broken")])
    assert.deepEqual(readElsLayeredRecord(row).item, savedMatrixToItem(row));
  assert.equal(readElsLayeredRecord(record()).layered.status, "absent"); assert.equal(readElsLayeredRecord(null).item, null);
  assert.deepEqual(readElsLayeredRecord(record(volume)).layered, { status: "ok", layered: volume });
  assert.equal(readElsLayeredRecord(record(volume, { corpus_id: null })).layered.status, "invalid", "without the exact occurrence there is nothing to stand on");
});

test("a newer version is kept and never overwritten; unknown fields of this version survive every change", () => {
  const newer = { v: 2, shape: { sphere: true } }, read = readElsLayered(newer, base);
  assert.deepEqual(read, { status: "newer", v: 2, raw: newer });
  assert.equal(withElsLayered({ layered: newer }, volume, base), null); assert.equal(withElsLayered({}, { ...volume, occurrenceId: "x" }, base), null);
  const future = { ...volume, light: { sun: 1 }, geometry: { ...volume.geometry, twist: 3 }, view: { ...volume.view, theme: "night" } };
  const kept = viewElsLayered(readElsLayered(future, base).layered, { view: { layer: 1 } }, base);
  assert.deepEqual([kept.light, kept.geometry.twist, kept.view.theme], [{ sun: 1 }, 3, "night"]);
  assert.equal(relayElsLayered(kept, { kind: "window" }).geometry.twist, 3);
  const before = { findings: [1], quality: "x", layered: volume }; assert.deepEqual(withElsLayered(before, kept, base), { ...before, layered: kept });
});

test("a private draft: what this version does not know never reaches a public copy, and the part names no person, record or page", () => {
  const draft = readElsLayered({ ...volume, note: "טיוטה פרטית", view: { ...volume.view, from: "/2029/me/x" }, chosen: { ...volume.chosen, why: "סוד" }, camera: { yaw: 1, who: "אני" }, source: { ...volume.source, owner: "u" } }, base).layered;
  const open = elsLayeredForPublic(draft);
  assert.doesNotMatch(JSON.stringify(open), /טיוטה|2029|סוד|אני|owner/); assert.equal(readElsLayered(open, base).status, "ok");
  assert.deepEqual(open, { ...volume, camera: { yaw: 1 } });
});

test("two independent readers of one record get the same matrix (two processes; this is not a second device)", () => {
  const dir = mkdtempSync(join(tmpdir(), "els-layered-"));
  try {
    const file = join(dir, "row.json"); writeFileSync(file, JSON.stringify(record(volume)));
    const reader = `import{readFileSync}from"node:fs";import{readElsLayeredRecord as r,elsLayeredPath as p}from${JSON.stringify(MODULE.href)};
      const x=r(JSON.parse(readFileSync(${JSON.stringify(file)},"utf8"))),l=x.layered.layered;console.log(JSON.stringify([x,p(l.geometry,l.occurrenceId),p(l.geometry,l.chosen.occurrenceId)]))`;
    const read = () => execFileSync(process.execPath, ["--input-type=module", "-e", reader], { encoding: "utf8", cwd: fileURLToPath(new URL("..", import.meta.url)) });
    const first = read(); assert.equal(first, read());
    const here = readElsLayeredRecord(record(volume)), g = here.layered.layered.geometry;
    assert.deepEqual(JSON.parse(first), JSON.parse(JSON.stringify([here, elsLayeredPath(g, AXIS), elsLayeredPath(g, MARK)])));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
