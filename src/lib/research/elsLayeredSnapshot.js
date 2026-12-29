import { normalizeElsReturnProjection } from "./elsResearchReturnSnapshot.js";
import { elsOccurrenceFromHitId, parseElsOccurrenceId } from "./elsOccurrenceIdentity.js";
import { buildElsMatrixVolumeBasis, mapElsVolumeCell, normalizeElsDirection3d } from "./els2029MatrixVolume.js";
import { projectElsDepthSlice } from "./els2029SpatialDepth.js";
import { savedMatrixOccurrenceId, savedMatrixToItem } from "../elsSavedMatrix.js";

// A versioned `layered` part beside an existing cipher: the return snapshot or the `positions` of a saved record.
// It says how the letters of that one finding are laid out. It is not a finding, a record, a store or an engine of its own:
//   - identity is the engine's occurrence_id, and the marks stay where they are saved today (findings / shown / sourceShown);
//   - no letter is kept, only addresses in the text; the corpus id is the version of the text;
//   - the way back to a page of the site is not kept here, it belongs to the Research Context (returnTo);
//   - geometry, view and camera are apart. A change of view or camera returns the same geometry and asks nobody for a search.
// Layouts: `window` is the matrix of today. `volume` cuts the same rows into layers of `layerHeight` rows, z·(S·H).
// `slice-shift` shows the whole window again moved by z·S, so a letter can stand in several layers. It never reads as a volume.
export const ELS_LAYERED_VERSION = 1;
const MAX_JSON = 8192, MAX_ROWS = 4096, MAX_CELLS = 200000, MAX_SHIFT = 200;
const whole = Number.isSafeInteger;
const isObject = value => !!value && typeof value === "object" && !Array.isArray(value);
const between = (n, min, max) => whole(n) && n >= min && n <= max;
const freeze = value => {
  if (value && typeof value === "object" && !Object.isFrozen(value)) { Object.values(value).forEach(freeze); Object.freeze(value); }
  return value;
};
const fail = reason => Object.freeze({ status: "invalid", reason });

const layerRange = g => g.kind === "volume" ? [0, Math.ceil(g.rows / g.layerHeight) - 1] : g.kind === "slice-shift" ? [g.from, g.to] : [0, 0];

function geometryReason(g) {
  if (!isObject(g) || !["window", "volume", "slice-shift"].includes(g.kind)) return "geometry-kind";
  if (!between(g.start, 0, 1e9) || !between(g.axisWidth, 2, 1e9) || !between(g.windowWidth, 1, g.axisWidth)
    || !between(g.rows, 1, MAX_ROWS) || g.rows * g.windowWidth > MAX_CELLS) return "geometry-bounds";
  // A field of another layout is a contradiction. It is refused, not ignored.
  if ((g.kind === "volume") !== (g.layerHeight !== undefined) || (g.kind === "slice-shift") !== (g.from !== undefined)
    || (g.kind === "slice-shift") !== (g.to !== undefined)) return "geometry-mixed";
  if (g.kind === "volume" && !between(g.layerHeight, 1, g.rows)) return "geometry-layers";
  if (g.kind === "slice-shift" && (!between(g.from, -MAX_SHIFT, MAX_SHIFT) || !between(g.to, g.from, MAX_SHIFT))) return "geometry-layers";
  return null;
}

/** The address in the text of one place. Null outside the layout; `address: null` where the text has no letter (the place stays empty). */
export function elsLayeredCell(geometry, { layer = 0, row, column } = {}, { corpusLength = null } = {}) {
  if (geometryReason(geometry)) return null;
  const { kind, start, axisWidth, windowWidth, rows, layerHeight } = geometry, [first, last] = layerRange(geometry);
  if (!between(layer, first, last) || !between(column, 0, windowWidth - 1) || !between(row, 0, (kind === "volume" ? layerHeight : rows) - 1)) return null;
  if (kind === "volume" && layer * layerHeight + row >= rows) return null;
  const cell = kind === "slice-shift"
    ? projectElsDepthSlice({ axisWidth, depth: layer, baseWindowOrigin: start, localCells: [{ localRow: row, localCol: column }], corpusLength }).cells[0]
    : mapElsVolumeCell(buildElsMatrixVolumeBasis({ origin: start, axisWidth, planeWidth: windowWidth, planeHeight: kind === "volume" ? layerHeight : rows, corpusLength }),
      { x: column, y: row, z: layer });
  return cell ? { layer, row, column, address: cell.corpusIndex } : null;
}

/** Every place of one address: at most one in a window or a volume, possibly several in a slice shift. */
export function elsLayeredPlaces(geometry, address, { corpusLength = null } = {}) {
  if (geometryReason(geometry) || !whole(address) || address < 0 || (corpusLength != null && address >= corpusLength)) return [];
  const { kind, start, axisWidth, windowWidth, rows, layerHeight } = geometry;
  const line = Math.floor((address - start) / axisWidth), column = address - start - line * axisWidth;
  if (column >= windowWidth) return [];
  if (kind === "slice-shift") {
    const places = [];
    for (let layer = geometry.from; layer <= geometry.to; layer++) if (between(line - layer, 0, rows - 1)) places.push({ layer, row: line - layer, column, address });
    return places;
  }
  if (!between(line, 0, rows - 1)) return [];
  return [kind === "volume" ? { layer: Math.floor(line / layerHeight), row: line % layerHeight, column, address } : { layer: 0, row: line, column, address }];
}

/** The letters of one signed occurrence, in reading order, each with its places. `direction` is [column, row, layer] when one straight step joins them all. */
export function elsLayeredPath(geometry, occurrenceId, options) {
  const o = parseElsOccurrenceId(occurrenceId);
  if (!o || geometryReason(geometry)) return null;
  const letters = Array.from(o.term, (_, index) => {
    const address = o.start + o.dir * o.skip * index;
    return { index, address, places: elsLayeredPlaces(geometry, address, options) };
  });
  const steps = geometry.kind !== "slice-shift" && letters.every(l => l.places.length === 1)
    ? letters.slice(1).map((l, i) => ["column", "row", "layer"].map(key => l.places[0][key] - letters[i].places[0][key])) : [];
  const straight = steps.length > 0 && steps.every(step => step.every((n, i) => n === steps[0][i]));
  return { occurrenceId, signedSkip: o.dir * o.skip, letters, direction: straight ? normalizeElsDirection3d(steps[0]) : null };
}

const wordMarks = (words, corpusId) => (Array.isArray(words) ? words : []).flatMap(word => [word?.sh, word?.shown, word?.sourceShown]
  .flatMap(list => Array.isArray(list) ? list : []).map(hitId => elsOccurrenceFromHitId(hitId, { corpusId, term: word.t })?.occurrenceId)).filter(Boolean);

function reasonOf(value, base) {
  const own = parseElsOccurrenceId(value.occurrenceId);
  if (!own) return "occurrence";
  if (value.occurrenceId !== base?.occurrenceId) return "other-occurrence";
  if (!isObject(value.source) || !["torah", "tanakh"].includes(value.source.scope) || value.source.scope !== base.scope
    || value.source.textVersion !== own.corpusId) return "source";
  const geometry = geometryReason(value.geometry);
  if (geometry) return geometry;
  const { chosen, view, camera } = value, [first, last] = layerRange(value.geometry);
  if (chosen !== undefined) {
    if (!isObject(chosen) || (chosen.occurrenceId === undefined && chosen.address === undefined)) return "chosen";
    const path = chosen.occurrenceId === undefined ? null : elsLayeredPath(value.geometry, chosen.occurrenceId);
    if (chosen.occurrenceId !== undefined && (!path || (chosen.occurrenceId !== own.occurrenceId
      && !wordMarks(base.words, own.corpusId).includes(chosen.occurrenceId)))) return "chosen-not-marked";
    if (chosen.address !== undefined && (path ? !path.letters.some(l => l.address === chosen.address)
      : !elsLayeredPlaces(value.geometry, chosen.address).length)) return "chosen-letter";
  }
  if (!isObject(view) || !["flat", "layers"].includes(view.mode) || (view.mode === "layers" && value.geometry.kind === "window")
    || (view.layer !== undefined && !between(view.layer, first, last)) || (view.split !== undefined && typeof view.split !== "boolean")
    || (view.scroll !== undefined && !(isObject(view.scroll) && between(view.scroll.row, 0, value.geometry.rows - 1)
      && between(view.scroll.column, 0, value.geometry.windowWidth - 1)))) return "view";
  const number = n => Number.isFinite(n) && Math.abs(n) <= 1e6;
  if (camera !== undefined && (!isObject(camera) || ["yaw", "pitch", "roll", "distance", "zoom"].some(key => camera[key] !== undefined && !number(camera[key]))
    || (camera.target !== undefined && !(Array.isArray(camera.target) && camera.target.length === 3 && camera.target.every(number))))) return "camera";
  return null;
}

/** The existing cipher that a layered part stands on. The part is read only against it. */
export const elsSnapshotBase = snapshot => ({ scope: snapshot?.scope, words: snapshot?.findings,
  occurrenceId: elsOccurrenceFromHitId(snapshot?.axis?.hitId, { corpusId: snapshot?.corpusId, term: snapshot?.term })?.occurrenceId ?? null });

/** absent: open as today. newer: kept untouched, not opened as layers. invalid: refused with a reason. ok: a frozen copy with its unknown fields. */
export function readElsLayered(value, base) {
  if (value === undefined || value === null) return Object.freeze({ status: "absent" });
  if (!isObject(value) || !between(value.v, 1, 1e6)) return fail("version");
  let json;
  try { json = JSON.stringify(value); } catch { return fail("format"); }
  if (json.length > MAX_JSON) return fail("size");
  const copy = JSON.parse(json);
  if (copy.v > ELS_LAYERED_VERSION) return freeze({ status: "newer", v: copy.v, raw: copy });
  const reason = reasonOf(copy, base);
  return reason ? fail(reason) : freeze({ status: "ok", layered: copy });
}

/** The part of the matrix that is open now: from the engine's own geometry, or from the row fold that the return snapshot keeps. */
export function captureElsLayered(snapshot, { geometry, chosen, view = { mode: "flat" }, camera } = {}) {
  const base = elsSnapshotBase(snapshot), corpusId = parseElsOccurrenceId(base.occurrenceId)?.corpusId, fold = snapshot?.matrixProjection;
  if (!corpusId || (!fold && !geometry)) return null;
  const { S, r0, r1, c0, cw } = fold ? { S: fold.width, r0: fold.r0, r1: fold.r1, c0: fold.c0, cw: fold.c1 - fold.c0 + 1 } : geometry;
  const read = readElsLayered({ v: ELS_LAYERED_VERSION, occurrenceId: base.occurrenceId, source: { scope: base.scope, textVersion: corpusId },
    geometry: { kind: "window", start: r0 * S + c0, axisWidth: S, windowWidth: cw, rows: r1 - r0 + 1 }, view, ...(chosen && { chosen }), ...(camera && { camera }) }, base);
  return read.status === "ok" ? read.layered : null;
}

/** The row fold of an open matrix (normalizeElsReturnProjection), or null when the rows are as wide as the skip itself. */
export function elsLayeredProjection(layered) {
  const o = parseElsOccurrenceId(layered?.occurrenceId), g = layered?.geometry;
  if (!o || geometryReason(g)) return null;
  const r0 = Math.floor(g.start / g.axisWidth), c0 = g.start % g.axisWidth;
  return normalizeElsReturnProjection({ kind: "row-spacing", width: g.axisWidth, rowGap: o.skip / g.axisWidth - 1,
    r0, r1: r0 + g.rows - 1, c0, c1: c0 + g.windowWidth - 1 }, { skip: o.skip });
}

/** Another layout of the same window: the same start, width and rows, so every letter keeps its address. Null when it is not possible. */
export function relayElsLayered(layered, layout) {
  if (!layered || geometryReason(layered.geometry)) return null;
  const { kind, layerHeight, from, to, ...window } = layered.geometry, { scroll, split, layer, ...view } = layered.view;
  const geometry = { ...window, ...layout };
  if (geometryReason(geometry)) return null;
  return freeze({ ...layered, geometry, view: { ...view, mode: geometry.kind === "window" ? "flat" : "layers", ...(split !== undefined && { split }), ...(scroll && { scroll }) } });
}

/** A change of what is seen. Geometry, identity and unknown fields stay the same objects; there is no search, request or store here. */
export function viewElsLayered(layered, { view, camera, chosen } = {}, base) {
  const next = { ...layered, ...(view && { view: { ...layered.view, ...view } }), ...(camera && { camera: { ...layered.camera, ...camera } }), ...(chosen && { chosen }) };
  const read = readElsLayered(next, base);
  return read.status === "ok" ? freeze({ ...read.layered, geometry: layered.geometry }) : null;
}

/** The `positions` of a record with the layered part. A part of a newer version is never overwritten, and an invalid one is never written. */
export function withElsLayered(positions, layered, base) {
  if (readElsLayered(positions?.layered, base).status === "newer" || readElsLayered(layered, base).status !== "ok") return null;
  return { ...positions, layered };
}

const pick = (value, keys) => Object.fromEntries(keys.filter(key => value?.[key] !== undefined).map(key => [key, value[key]]));
/** What a public copy may carry: the known fields only. Whatever this version does not know stays in the private record. */
export const elsLayeredForPublic = layered => freeze({
  ...pick(layered, ["v", "occurrenceId"]), source: pick(layered.source, ["scope", "textVersion"]),
  geometry: pick(layered.geometry, ["kind", "start", "axisWidth", "windowWidth", "rows", "layerHeight", "from", "to"]),
  ...(layered.chosen && { chosen: pick(layered.chosen, ["occurrenceId", "address"]) }),
  view: { ...pick(layered.view, ["mode", "layer", "split"]), ...(layered.view.scroll && { scroll: pick(layered.view.scroll, ["row", "column"]) }) },
  ...(layered.camera && { camera: pick(layered.camera, ["yaw", "pitch", "roll", "distance", "zoom", "target"]) }),
});

/** A saved cipher: `item` is exactly what opens today, and the layered part stands beside it. */
export function readElsLayeredRecord(row) {
  const item = savedMatrixToItem(row);
  return { item, layered: readElsLayered(row?.positions?.layered, { occurrenceId: savedMatrixOccurrenceId(row), scope: item?.scope, words: item?.words }) };
}
