// Optional EXP-27 projection over the canonical language scan. No corpus, lookup
// service, query terms, scoring model or persistence. Import on explicit demand.
import { gematriya } from "@hebcal/core";
import { getCurrentTemporalContext } from "../timeFlow.js";
import { foldFinals } from "../../../supabase/functions/_shared/elsMatrixReading.js";
import { elsDiscoveryResponseMatches } from "./elsSavedDiscovery.js";
import { elsOccurrenceId, parseElsOccurrenceId } from "./elsOccurrenceIdentity.js";
import { elsAxisDistance } from "./elsJointDiscovery.js";
import { project } from "./elsDiscoveryFamilies.js";

const MAX_LENGTH = 24,
  MAX_ROWS = 20000,
  MAX_STEPS = 8000000;
const integer = Number.isSafeInteger;
const requireValid = (ok) => {
  if (!ok) throw new Error("invalid-matrix-research");
};
const positions = (p, d, n) => Array.from({ length: n }, (_, i) => p + d * i);
const idAt = (corpusId, term, start, d) =>
  elsOccurrenceId({ corpusId, term, start, dir: Math.sign(d), skip: Math.abs(d) });

// Same civil day and short/full spellings as the frozen time experiment.
// A year stays ambiguous even when a boundary path includes it.
function calendar(now) {
  // An omitted clock uses the default Date. Null would silently select the Unix epoch.
  requireValid(now !== null);
  const ctx = getCurrentTemporalContext(now);
  requireValid(ctx?.time_zone === "Asia/Jerusalem");
  const first = ctx.hebrew.year;
  const letters = (n) => foldFinals(gematriya(n).replace(/[^א-ת]/g, ""));
  const forms = [];
  for (let year = first; year <= first + 2; year++) {
    const short = letters(year % 1000);
    if (short.length >= 2) forms.push({ year, text: short, form: "short" });
    forms.push({ year, text: letters(Math.floor(year / 1000)) + short, form: "full" });
  }
  return { first, day: ctx.day, forms };
}

function validateLine(line, box, size, cells) {
  const { start, step, text, masks } = line;
  requireValid(
    integer(start) &&
      integer(step) &&
      step > 0 &&
      /^[א-ת]{4,256}$/.test(text) &&
      masks?.length === 2 &&
      masks.every((m) => m.length === text.length),
  );
  const { S, r0, r1, c0, c1 } = box;
  let vector;
  for (let i = 0; i < text.length; i++) {
    const p = start + i * step,
      row = Math.floor(p / S),
      col = p % S;
    requireValid(p >= 0 && p < size && row >= r0 && row <= r1 && col >= c0 && col <= c1);
    if (i) {
      const dr = row - Math.floor((p - step) / S),
        dc = col - ((p - step) % S);
      requireValid(dr >= 0 && dr <= 2 && Math.abs(dc) <= 2 && (!vector || (vector[0] === dr && vector[1] === dc)));
      vector = [dr, dc];
    }
    requireValid(!cells.has(p) || cells.get(p) === text[i]);
    cells.set(p, text[i]);
    for (const mask of masks) {
      const bits = mask[i];
      requireValid(integer(bits) && bits >= 0 && !(bits & 3) && bits < 2 ** (Math.min(text.length - i, 10) + 1));
    }
  }
}

// EXP-27 interval DAG. Each bit is a dictionary edge observed in the original
// traversal. Multiple paths to the same endpoint only add readings, never IDs.
function directed(line, reverse, clock) {
  const s = reverse ? [...line.text].reverse().join("") : line.text;
  const p = line.start + (reverse ? (s.length - 1) * line.step : 0);
  const d = reverse ? -line.step : line.step;
  const edges = Array.from({ length: s.length }, () => []),
    years = [];
  for (let i = 0; i < s.length; i++) {
    let bits = line.masks[+reverse][i];
    for (const { text, year, form } of clock.forms)
      if (s.startsWith(text, i)) {
        bits |= 1 << text.length;
        years.push({ year, form, i, j: i + text.length, start: p + i * d, term: text });
      }
    for (; bits; bits &= bits - 1) edges[i].push(i + 31 - Math.clz32(bits & -bits));
  }
  return { s, p, d, edges, years };
}

function* spans(line, axis, corpusId) {
  const { s, p, d, edges, years } = line;
  for (let i = 0; i < s.length; i++) {
    const end = Math.min(i + MAX_LENGTH, s.length);
    // Paths use at least two letters per token. At length 24 the count fits Uint32.
    const ways = new Uint32Array(MAX_LENGTH + 1);
    ways[0] = 1;
    let outside = false;
    for (let j = i; j <= end; j++) {
      yield;
      if (j > i && !axis.has(p + (j - 1) * d)) outside = true;
      if (!ways[j - i]) continue;
      for (const next of edges[j] || []) if (next <= end) ways[next - i] += ways[j - i];
      if (!outside || j - i < 5) continue;
      const term = s.slice(i, j),
        start = p + i * d;
      const id = idAt(corpusId, term, start, d);
      const dates = years.filter((x) => x.i >= i && x.j <= j);
      yield { id, line, i, j, start, d, term, count: ways[j - i], dates };
    }
  }
}

// Walk alternatives only for a requested occurrence. Avoid materializing the
// Cartesian product. The caller can stop or resume the generator at any cut.
function* paths({ line, i, j }) {
  const { edges, s } = line;
  const reachable = new Set([j]);
  for (let k = j - 1; k >= i; k--) if (edges[k].some((n) => reachable.has(n))) reachable.add(k);
  function* visit(k, parts) {
    if (k === j) {
      yield parts;
      return;
    }
    for (const n of edges[k]) if (n <= j && reachable.has(n)) yield* visit(n, [...parts, s.slice(k, n)]);
  }
  yield* visit(i, []);
}

function encloses(x, core) {
  if (x.d !== core.dir * core.skip || x.term.length <= core.term.length) return false;
  const offset = (core.start - x.start) / x.d;
  return integer(offset) && offset >= 0 && x.term.startsWith(core.term, offset);
}

function view(rows, groups, origin, anchors, width, clock, datesById, coverage) {
  const family = new Map(),
    maximal = new Set(groups?.views);
  for (const ids of groups?.families || []) for (const id of ids) family.set(id, ids[0]);
  function detail(x) {
    const { id, term, start, d, dates, count } = x;
    const pos = positions(start, d, term.length);
    const years = dates.map(({ year, form, start, term }) => ({
      year,
      form,
      term,
      occurrenceId: idAt(origin.corpusId, term, start, d),
      interpretation: "possible-year",
    }));
    return {
      occurrenceId: id,
      term,
      start,
      skip: Math.abs(d),
      dir: Math.sign(d),
      positions: pos,
      kind: Math.abs(d) === 1 ? "source" : "els",
      distance: elsAxisDistance(pos, anchors, width),
      crossing: pos.some((p) => anchors.includes(p)),
      readingCount: count,
      years,
      familyId: family.get(id) ?? null,
      maximal: groups ? maximal.has(id) : null,
      status: "CANDIDATE",
      verified: false,
      segmentationVerified: false,
    };
  }
  return Object.freeze({
    contract: "els-matrix-research-v1",
    origin: Object.freeze({ ...origin }),
    coverage: Object.freeze(coverage),
    day: clock.day,
    firstYear: clock.first,
    lastYear: clock.first + 2,
    // Standalone year cores remain accessible even below the five-letter
    // display threshold. They have no finding or evidentiary status.
    yearCores() {
      return Array.from(datesById.values(), (x) => ({ ...x }));
    },
    get(id) {
      const x = rows.get(id);
      return x ? detail(x) : null;
    },
    readings(id) {
      const x = rows.get(id);
      return x ? paths(x) : [][Symbol.iterator]();
    },
    page({
      offset = 0,
      limit = 24,
      minLength = 5,
      kind = "all",
      crossing = false,
      year = null,
      coreId = null,
      familyId = null,
      maximalOnly = false,
      alternatives = false,
    } = {}) {
      requireValid(
        integer(offset) &&
          offset >= 0 &&
          integer(limit) &&
          limit > 0 &&
          limit <= 96 &&
          integer(minLength) &&
          minLength >= 5 &&
          minLength <= MAX_LENGTH &&
          ["all", "els", "source"].includes(kind) &&
          (!maximalOnly || groups) &&
          (!familyId || groups),
      );
      const core = coreId == null ? null : parseElsOccurrenceId(coreId);
      requireValid(coreId == null || (core && core.corpusId === origin.corpusId));
      const items = [];
      let total = 0;
      for (const x of rows.values()) {
        if (
          x.term.length < minLength ||
          (core && !encloses(x, core)) ||
          (kind !== "all" && (Math.abs(x.d) === 1) !== (kind === "source")) ||
          (crossing &&
            !anchors.some(
              (p) => integer((p - x.start) / x.d) && (p - x.start) / x.d >= 0 && (p - x.start) / x.d < x.term.length,
            )) ||
          (year !== null && !x.dates.some((y) => y.year === year)) ||
          (alternatives && x.count < 2) ||
          (familyId && family.get(x.id) !== familyId) ||
          (maximalOnly && !maximal.has(x.id))
        )
          continue;
        if (total++ >= offset && items.length < limit) items.push(detail(x));
      }
      return { items, total, next: offset + items.length < total ? offset + items.length : null };
    },
  });
}

export async function openElsMatrixResearch(
  { source, data, scanId },
  { now = new Date(), signal, maxRows = MAX_ROWS } = {},
) {
  const research = data?.research,
    { origin, box, coverage } = data || {};
  requireValid(
    data?.ok &&
      !data.pending &&
      data.plan?.mode === "language" &&
      scanId &&
      scanId === data.target?.scanId &&
      research?.contract === "els-matrix-research-v1" &&
      data.target.research === research.contract &&
      elsDiscoveryResponseMatches(source, data) &&
      data.target.scope === origin.corpus &&
      data.target.hitId === [origin.skip, origin.dir, origin.start].join("_") &&
      integer(maxRows) &&
      maxRows > 0 &&
      maxRows <= MAX_ROWS,
  );
  const size = research.corpusLetters;
  requireValid(
    integer(size) &&
      size > 0 &&
      integer(box.S) &&
      box.S >= 2 &&
      Array.isArray(research.lines) &&
      research.lines.length <= 18432 &&
      research.lines.length + research.incomplete === coverage.completedRays,
  );
  requireValid(
    ["torah", "tanakh"].includes(origin.corpus) &&
      /^[א-ת]{2,100}$/.test(origin.term) &&
      integer(origin.start) &&
      integer(origin.skip) &&
      origin.skip >= 2 &&
      [1, -1].includes(origin.dir) &&
      integer(research.incomplete) &&
      research.incomplete >= 0 &&
      integer(coverage.totalRays) &&
      coverage.totalRays >= coverage.completedRays &&
      (!coverage.complete || coverage.totalRays === coverage.completedRays) &&
      [box.r0, box.c0, box.r1, box.c1].every(integer) &&
      box.r0 >= 0 &&
      box.c0 >= 0 &&
      box.r1 >= box.r0 &&
      box.r1 - box.r0 < 256 &&
      box.c1 - box.c0 < 129 &&
      box.c1 >= box.c0 &&
      box.c1 < box.S &&
      (box.r1 - box.r0 + 1) * (box.c1 - box.c0 + 1) <= 8192,
  );
  const clock = calendar(now),
    rows = new Map(),
    datesById = new Map();
  const anchors = positions(origin.start, origin.skip * origin.dir, origin.term.length);
  requireValid(anchors.every((p) => integer(p) && p >= 0 && p < size));
  const rays = new Set(),
    axis = new Set(anchors),
    cells = new Map(anchors.map((p, i) => [p, origin.term[i]]));
  let processed = 0,
    steps = 0,
    stop = null,
    last = performance.now();
  const check = () => signal?.throwIfAborted();
  async function pause() {
    check();
    if (performance.now() - last >= 6) {
      await new Promise((resolve) => setTimeout(resolve, 0));
      last = performance.now();
      check();
    }
  }
  check();
  lines: for (const line of research.lines) {
    validateLine(line, box, size, cells);
    const rayKey = line.start + ":" + line.step;
    requireValid(!rays.has(rayKey));
    rays.add(rayKey);
    for (const reverse of [false, true]) {
      const graph = directed(line, reverse, clock);
      for (const { year, form, start, term } of graph.years) {
        const occurrenceId = idAt(origin.corpusId, term, start, graph.d);
        datesById.set(occurrenceId, { occurrenceId, year, term, start, form, interpretation: "possible-year" });
      }
      for (const x of spans(graph, axis, origin.corpusId)) {
        if (steps === MAX_STEPS) {
          stop = "WORK_LIMIT";
          break lines;
        }
        if (++steps % 384 === 0) await pause();
        if (!x || rows.has(x.id)) continue;
        if (rows.size === maxRows) {
          stop = "ROW_LIMIT";
          break lines;
        }
        rows.set(x.id, x);
      }
    }
    processed++;
  }
  const grouping = project(rows.keys(), { stepped: true, maximalParentsOnly: true, operations: MAX_STEPS - steps });
  let result;
  do {
    await pause();
    result = grouping.advance(384);
  } while (result.stop === "PAUSED");
  if (!result.complete) stop ||= result.stop;
  if (research.incomplete) stop ||= "INCOMPLETE_LINES";
  if (!coverage.complete) stop ||= coverage.stop || "PARTIAL";
  return view(rows, result.value, origin, anchors, box.S, clock, datesById, {
    clean: !!data.plan.clean,
    requestedDistance: data.plan.maxDistance,
    lineRadius: data.plan.clean ? Math.min(8, data.plan.maxDistance) : data.plan.maxDistance,
    complete: !stop,
    stop: stop || "COMPLETE",
    processedLines: processed,
    totalLines: coverage.totalRays,
    identities: rows.size,
    maxLength: MAX_LENGTH,
    grouped: result.complete,
    operations: steps + result.total,
  });
}
