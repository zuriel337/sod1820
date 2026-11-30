// Shared S5 review projection. All matching and geometry use checked-in canonical engine functions.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fitWindow } from "../src/lib/elsMatrixZoom.js";
import { canonicalElsCorpusIds as corpusId } from "../src/lib/elsSavedMatrix.js";
import { extractElsVectorGeometry } from "../src/lib/research/els2029VectorGeometry.js";

const template = readFileSync(new URL("../tools/els/els-code.template.html", import.meta.url), "utf8");
const letters = readFileSync(new URL("../tools/els/data/tk-letters.txt", import.meta.url), "utf8");
const meta = JSON.parse(readFileSync(new URL("../tools/els/data/tk-meta.json", import.meta.url), "utf8"));
const lengths = readFileSync(new URL("../tools/els/data/tk-vlens.txt", import.meta.url), "utf8").trim().split(",").map(Number);
const chapters = readFileSync(new URL("../tools/els/data/tk-vchap.txt", import.meta.url), "utf8").trim()
  .split("|").map(book => book.split(",").map(Number));
const cumulative = lengths.reduce((starts, length) => (starts.push(starts.at(-1) + length), starts), [0]);
const references = chapters.flatMap((book, b) => book.flatMap((count, c) =>
  Array.from({ length: count }, (_, v) => ({ book: meta.books[b], chapter: c + 1, verse: v + 1 }))));
if (references.length !== lengths.length || cumulative.at(-1) !== letters.length) throw new Error("אינדקס הפסוקים סותר את קורפוס האותיות");
const digest = (type, value) => createHash(type).update(value).digest("hex");
if (letters.length !== meta.totalLetters || digest("sha256", letters) !== corpusId.tanakh)
  throw new Error("קורפוס האותיות סותר את מזהה הקורפוס הקנוני");
const stream = { torah: letters.slice(0, meta.torahLetters), tanakh: letters };

function canonicalFunction(name) {
  const start = template.indexOf(`  function ${name}(`);
  const end = template.indexOf("\n  }", start);
  if (start < 0 || end < 0) throw new Error(`חסרה פונקציית מנוע: ${name}`);
  return template.slice(start, end + 4);
}

const normalization = template.match(/^  const FIN=.*;$/m)?.[0];
const normSource = template.match(/^  const norm=.*;$/m)?.[0];
if (!normalization || !normSource) throw new Error("חסר נרמול המנוע הקנוני");

const engineFor = new Function("T", "lengths", "cumulative", `
  ${normalization}
  ${normSource}
  const scopeN = () => T.length;
  const N = T.length, VLENS = lengths, VCUM = cumulative;
  ${canonicalFunction("verseAt")}
  ${canonicalFunction("findAtSkips")}
  ${canonicalFunction("researchGeometry")}
  ${canonicalFunction("isSourceHit")}
  return { norm, findAtSkips, researchGeometry, isSourceHit, verseAt };
`);
const engine = Object.fromEntries(Object.entries(stream).map(([scope, text]) => [scope, engineFor(text, lengths, cumulative)]));

const int = Number.isSafeInteger;
const array = value => Array.isArray(value) ? value : [];
const knownDirection = direction => direction === "fwd" ? 1 : direction === "back" ? -1 : null;
const runtimeFor = scope => Object.hasOwn(engine, scope) ? engine[scope] : null;
function anchorGeometry(hit, window, scope) {
  const rows = hit.positions.map(p => Math.floor(p / hit.skip));
  return engine[scope].researchGeometry(hit.skip, hit.start % hit.skip,
    Math.round((Math.min(...rows) + Math.max(...rows)) / 2), window);
}

export function explicitCoordinates(row) {
  const candidates = [];
  for (const [termIndex, finding] of array(row.positions?.findings).entries()) {
    if (typeof finding?.t !== "string" || [finding.sh, finding.sourceShown].some(keys => keys != null && !Array.isArray(keys))) {
      candidates.push({ termIndex, state: "bad_coordinates" });
      continue;
    }
    const keys = [...array(finding.sh), ...array(finding.sourceShown)];
    if (!keys.length) candidates.push({ termIndex, term: finding.t, state: "no_coordinates" });
    for (const key of new Set(keys)) {
      const match = typeof key === "string" && /^(\d+)_(-?1)_(\d+)$/.exec(key);
      if (!match || !validCoordinates(+match[1], +match[2], +match[3]))
        candidates.push({ termIndex, term: finding.t, state: "bad_coordinates" });
      else candidates.push({ termIndex, term: finding.t, key, skip: +match[1], dir: +match[2], start: +match[3] });
    }
  }
  const add = (value, path) => {
    if (!value || typeof value !== "object") return;
    if (typeof value.term === "string" && validCoordinates(value.skip, value.dir, value.start0)) {
      candidates.push({ path, term: value.term, key: `${value.skip}_${value.dir}_${value.start0}`, skip: value.skip,
        dir: value.dir, start: value.start0, statedPositions: value.positions,
        statedColumn: value.col0 ?? value.main_col });
    } else if (typeof value.source_sequence === "string" && value.skip === 1 && validCoordinates(1, 1, value.start0)) {
      candidates.push({ path, term: value.source_sequence, key: `1_1_${value.start0}`, skip: 1, dir: 1, start: value.start0 });
    }
    for (const [key, child] of Object.entries(value)) add(child, `${path}.${key}`);
  };
  for (const key of ["golden_scan_v1", "golden_parallel_v1"]) add(row.engine_detail?.[key], key);
  return candidates;
}

function validCoordinates(skip, dir, start) {
  return int(skip) && skip >= 1 && skip < meta.totalLetters
    && [1, -1].includes(dir) && int(start) && start >= 0 && start < meta.totalLetters;
}

function geometryWindow(row) {
  const g = row.engine_detail?.geometry;
  if (!g) return null;
  const values = ["S", "mainCol", "c0", "cw", "r0", "r1", "ctxR"];
  return values.every(field => int(g[field])) ? g : false;
}

function consistentGeometry(hit, row) {
  const g = geometryWindow(row);
  if (!g) return g;
  const window = row.positions?.searchWindow;
  if (g.S !== hit.skip || g.ctxR < 1 || g.ctxR > 8) return false;
  if (window && (window.ctxR !== g.ctxR || !int(window.windowColumns) || window.windowColumns < 1 || window.windowColumns > 80)) return false;
  const actual = anchorGeometry(hit, { ctxR: g.ctxR, windowColumns: window?.windowColumns || 80 }, row.scope);
  return ["S", "mainCol", "c0", "cw", "r0", "r1", "ctxR"].every(field => actual[field] === g[field]);
}

export function decideAnchor(row) {
  const runtime = runtimeFor(row.scope), text = stream[row.scope];
  if (!runtime || !int(row.skip_distance) || row.skip_distance < 2 || typeof row.search_term !== "string")
    return { state: "missing_identity" };
  const normalized = runtime.norm(row.search_term);
  if (normalized.length < 2) return { state: "missing_identity" };
  const direction = knownDirection(row.direction);
  // The established historical "down" value is an unlabeled orientation in
  // savedMatrixToItem. Neither sign is inferred from it.
  if (direction === null && row.direction != null && row.direction !== "down")
    return { state: "missing_identity" };
  const window = geometryWindow(row);
  const candidates = runtime.findAtSkips(row.search_term, [row.skip_distance], 0, text.length, Infinity)
    .filter(hit => direction === null || hit.dir === direction);
  const atStart = int(row.start_index) ? candidates.filter(hit => hit.start === row.start_index) : candidates;
  const compatible = window && !int(row.start_index) ? atStart.filter(hit => consistentGeometry(hit, row)) : atStart;
  const counts = { occurrences: candidates.length, selections: compatible.length };
  const explicit = row.engine_detail?.golden_parallel_v1?.axis ?? row.engine_detail?.golden_scan_v1?.axis;
  const identityConflict = explicit && (
    explicit.skip !== row.skip_distance || explicit.start0 !== row.start_index ||
    typeof explicit.term !== "string" || runtime.norm(explicit.term) !== normalized || direction !== null && direction !== explicit.dir
  ) || row.corpus_id != null && row.corpus_id !== corpusId[row.scope] ||
    row.term_norm != null && row.term_norm !== normalized;
  if (identityConflict) return {
    state: "identity_conflict", ...counts,
    replayCandidate: compatible.length === 1 ? compatible[0] : null,
  };
  if (!compatible.length) return { state: int(row.start_index) || candidates.length ? "mismatch" : "no_occurrence", ...counts };
  if (compatible.length > 1) return { state: "ambiguous", ...counts };
  const [hit] = compatible;
  const state = int(row.start_index) && direction !== null ? "recorded" : "recovered";
  const evidence = int(row.start_index) ? "stored_start" : window ? "stored_geometry_and_fixed_skip" : "unique_fixed_skip";
  return { state, hit, evidence, ...counts };
}

export function inspectRow(row, anchor, claims, checks) {
  const runtime = runtimeFor(row.scope);
  if (anchor.replayCandidate) anchor.replayCandidateMatches = checks.get(`${row.id}/axis`) === true;
  if (anchor.hit && checks.get(`${row.id}/axis`) !== true)
    throw new Error(`אי־התאמה בין חישוב הדילוג לאימות הקנוני: ${row.id}`);
  const verifiedClaims = claims.map((claim, index) => {
    if (claim.state) return claim;
    if (!runtime || typeof claim.term !== "string") return { ...claim, state: "bad_coordinates" };
    const positions = Array.from(runtime.norm(claim.term), (_, i) => claim.start + i * claim.dir * claim.skip);
    const occurrence = { ...claim, positions };
    const match = claim.skip === 1 ? runtime.isSourceHit(occurrence, claim.term)
      : checks.get(`${row.id}/${index}`) === true;
    const payloadConflict = claim.statedPositions && JSON.stringify(claim.statedPositions) !== JSON.stringify(positions)
      || int(claim.statedColumn) && claim.start % row.skip_distance !== claim.statedColumn;
    return { ...occurrence, state: match && !payloadConflict ? claim.skip === 1 ? "source_match" : "match" : "mismatch" };
  });
  const g = geometryWindow(row);
  const geometry = !anchor.hit || g === null ? "unavailable" : consistentGeometry(anchor.hit, row) ? "matches" : "conflict";
  const valid = verifiedClaims.filter(hit => ["match", "source_match"].includes(hit.state));
  const savedWindow = g && geometry === "matches" ? g : null;
  const { ctxR, windowColumns } = row.positions?.searchWindow || {};
  const previewWindow = anchor.hit ? savedWindow || anchorGeometry(anchor.hit, {
    ctxR: int(ctxR) && ctxR >= 1 && ctxR <= 8 ? ctxR : 3,
    windowColumns: int(windowColumns) && windowColumns >= 1 && windowColumns <= 80 ? windowColumns : 80,
  }, row.scope) : null;
  const outOfWindow = geometry === "matches" ? valid.filter(hit => hit.positions.some(index => {
    const r = Math.floor(index / g.S), c = index % g.S;
    return r < g.r0 || r > g.r1 || c < g.c0 || c >= g.c0 + g.cw;
  })).map(hit => hit.key) : null;
  const allLines = [...(anchor.hit ? [{ ...anchor.hit, term: row.search_term, key: "axis" }] : []), ...valid];
  const uniqueLines = [...new Map(allLines.map(line => {
    const term = runtime.norm(line.term);
    return [`${term}:${line.skip}_${line.dir}_${line.start}`, { ...line, term }];
  })).entries()];
  const vector = extractElsVectorGeometry({
    axisWidth: row.skip_distance,
    occurrences: uniqueLines.map(([occurrenceId, line]) => ({ occurrenceId, ...line })),
  });
  const preview = previewWindow ? matrixPreview(previewWindow, row.scope, anchor.hit, valid) : null;
  const sourceReferences = anchor.hit ? anchor.hit.positions.map(index => references[runtime.verseAt(index)]) : null;
  const reportedBook = row.torah_book || row.positions?.book || null;
  const sourceBookSupported = reportedBook && sourceReferences ? sourceReferences.some(ref => ref.book === reportedBook) : null;
  const patch = anchor.hit && geometry !== "conflict" ? {
    ...(row.corpus_id == null ? { corpus_id: corpusId[row.scope] } : {}),
    ...(row.term_norm == null ? { term_norm: runtime.norm(row.search_term) } : {}),
    ...(row.start_index == null ? { start_index: anchor.hit.start } : {}),
    ...(knownDirection(row.direction) == null ? { direction: anchor.hit.dir === 1 ? "fwd" : "back" } : {}),
  } : {};
  return {
    id: row.id, anchor, findings: verifiedClaims, geometry, outOfWindow, intersections: vector.intersections,
    savedCrossings: inspectSavedCrossings(row, allLines),
    preview, sourceReferences, reportedBook, sourceBookSupported,
    matrix: geometry === "matches" ? { window: g, verifiedCells: new Set(allLines.flatMap(line => line.positions)).size } : null,
    patch: Object.keys(patch).length ? { id: row.id, ...(row.evidence_hash ? { evidence_hash: row.evidence_hash } : {}), ...patch } : null,
    missingEngineDetail: row.engine_detail == null,
    quality: row.positions?.quality ?? row.engine_detail?.ranking?.quality ?? null,
  };
}

function matrixPreview(window, scope, axis, findings) {
  const main = new Set(axis.positions);
  const marked = new Set(findings.flatMap(hit => hit.positions));
  const points = [...main].map(i => ({ i, main: true })).concat([...marked].map(i => ({ i })));
  const box = fitWindow(window, points);
  const rows = [];
  for (let r = box.r0; r <= box.r1; r++) {
    const start = r * window.S + box.c0;
    const characters = stream[scope].slice(start, start + box.cw);
    rows.push({ chars: characters, marks: Array.from(characters, (_, col) => (main.has(start + col) ? 1 : 0)
      + (marked.has(start + col) ? 2 : 0)).join("") });
  }
  return { rows, axisWidth: window.S, ...box };
}

function inspectSavedCrossings(row, lines) {
  const runtime = runtimeFor(row.scope);
  if (!runtime) return [];
  const scan = row.engine_detail?.golden_scan_v1;
  const parallel = row.engine_detail?.golden_parallel_v1;
  const scopes = [];
  for (const region of array(scan?.exact_intersections))
    for (const crossing of array(region?.intersections)) if (crossing && int(crossing.pos0)) scopes.push({ ...crossing, region });
  if (parallel?.transversal?.exact_intersection)
    scopes.push({ ...parallel.transversal.exact_intersection, transversal: parallel.transversal });
  return scopes.map(crossing => {
    const normalize = value => typeof value === "string" ? runtime.norm(value) : "";
    const axis = normalize(crossing.axis || crossing.with);
    const p = crossing.pos0;
    const onAxis = lines.some(line => runtime.norm(line.term) === axis && line.positions.includes(p));
    const across = crossing.region ? lines.some(line => line.start === crossing.region.start0 &&
      runtime.norm(line.term) === normalize(crossing.region.source_sequence) && line.positions.includes(p))
      : lines.some(line => line.start === crossing.transversal.start0 &&
        runtime.norm(line.term) === normalize(crossing.transversal.term) && line.positions.includes(p));
    const lattice = p % row.skip_distance === crossing.col0 &&
      (crossing.row0 == null || Math.floor(p / row.skip_distance) === crossing.row0);
    return { position: p, axis, state: onAxis && across && lattice ? "match" : "unconfirmed" };
  });
}

function duplicateGroups(rows, results, key) {
  const groups = new Map();
  for (const row of rows) {
    const identity = key(row, results.get(row.id));
    if (identity) groups.set(identity, [...(groups.get(identity) || []), row.id]);
  }
  return [...groups.values()].filter(group => group.length > 1);
}


export const canonicalCorpusDigest = Object.fromEntries(Object.entries(stream).map(([scope, text]) => [scope, digest("md5", text)]));
export { corpusId };

function findExact(scope, term, hit) {
  const runtime = runtimeFor(scope);
  if (!runtime || typeof term !== "string" || ![1,-1].includes(hit.dir) || !int(hit.skip) || hit.skip < 2 || !int(hit.start)) return false;
  const length = runtime.norm(term).length;
  if (length < 2) return false;
  const end = hit.start + hit.dir * hit.skip * (length - 1);
  return runtime.findAtSkips(term, [hit.skip], Math.min(hit.start, end), Math.max(hit.start, end) + 1, Infinity)
    .some(candidate => candidate.start === hit.start && candidate.dir === hit.dir);
}

export function buildCipherReport(rows, externalChecks) {
  const anchors = new Map(rows.map(row => [row.id, decideAnchor(row)]));
  const secondary = new Map(rows.map(row => [row.id, explicitCoordinates(row)]));
  const checks = externalChecks ? externalChecks(rows, anchors, secondary) : new Map();
  if (!externalChecks) for (const row of rows) {
    const anchor = anchors.get(row.id);
    if (anchor.hit || anchor.replayCandidate) checks.set(`${row.id}/axis`, findExact(row.scope, row.search_term, anchor.hit || anchor.replayCandidate));
    secondary.get(row.id).forEach((hit, index) => {
      if (!hit.state && hit.skip !== 1) checks.set(`${row.id}/${index}`, findExact(row.scope, hit.term, hit));
    });
  }
  const results = new Map(rows.map(row => [row.id, inspectRow(row, anchors.get(row.id), secondary.get(row.id), checks)]));
  const exactDuplicates = duplicateGroups(rows, results, (row, result) => {
    const hit = result.anchor.hit;
    return hit ? [row.scope, engine[row.scope].norm(row.search_term), hit.skip, hit.dir, hit.start].join(":") : null;
  });
  const possibleDuplicates = duplicateGroups(rows, results, row => {
    const runtime = runtimeFor(row.scope);
    const term = runtime && typeof row.search_term === "string" ? runtime.norm(row.search_term) : "";
    return term.length >= 2 && int(row.skip_distance) ? [row.scope, term, row.skip_distance].join(":") : null;
  });
  return { results: [...results.values()], exactDuplicates, possibleDuplicates };
}

export function diagnoseSecondary(row, hit) {
  const runtime = runtimeFor(row.scope), text = stream[row.scope];
  if (!runtime || !hit.positions?.length) return { reason: "identity_missing", alternatives: [] };
  const expected = runtime.norm(hit.term);
  const observed = hit.positions.map(position => text[position] || "·").join("");
  const replay = (start, dir) => hit.skip === 1
    ? runtime.isSourceHit({ skip: 1, start, dir, positions: Array.from(expected, (_, i) => start + dir * i) }, hit.term)
    : findExact(row.scope, hit.term, { ...hit, start, dir });
  const attempts = [
    { reason: "offset_minus_one", start: hit.start - 1, dir: hit.dir },
    { reason: "offset_plus_one", start: hit.start + 1, dir: hit.dir },
    { reason: "opposite_direction_same_start", start: hit.start, dir: -hit.dir },
    { reason: "opposite_direction_from_last", start: hit.positions.at(-1), dir: -hit.dir },
  ];
  const startsOutsideScope = observed.includes("·");
  const alternatives = attempts.filter(candidate => replay(candidate.start, candidate.dir));
  if (startsOutsideScope && row.scope === "torah" && hit.positions.every(position => position >= 0 && position < stream.tanakh.length)) {
    const matchesTanakh = hit.skip === 1 ? engine.tanakh.isSourceHit(hit, hit.term) : findExact("tanakh", hit.term, hit);
    if (matchesTanakh) alternatives.push({ reason: "same_coordinates_in_tanakh", scope: "tanakh", start: hit.start, dir: hit.dir });
  }
  return { reason: startsOutsideScope ? "outside_corpus" : observed === expected ? "saved_geometry_conflict" : "letter_mismatch",
    expected, observed, alternatives };

}
