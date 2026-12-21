import { openElsMatrixResearch } from "./elsMatrixResearch.js";
import { unpackLanguageCandidate } from "./elsSavedDiscovery.js";
import { elsOccurrenceId } from "./elsOccurrenceIdentity.js";
export async function projectDiscoveryWindow(packet, head, signal, progress) {
  const { data, source } = packet;
  const map = new Map(),
    now = new Date();
  function put(x) {
    const key = x.occurrenceId || elsOccurrenceId({ ...x, corpusId: source.origin.corpusId });
    if (!key) throw Error("identity");
    if (!map.has(key)) map.set(key, { ...x, occurrenceId: key });
    return map.get(key);
  }
  for (const x of head) put(x);
  for (const x of data.items) put(x);
  for (const row of data.additionalItems || []) {
    const item = unpackLanguageCandidate(JSON.parse(row.packed));
    if (!item) throw Error("invalid candidate");
    put(item);
  }
  for (const x of data.words || []) put(x);
  const lines = data.research.lines;
  let complete = data.wordsComplete && data.coverage.complete && !data.research.incomplete;
  for (let i = 0; i < lines.length; i += 12) {
    signal.throwIfAborted();
    const slice = lines.slice(i, i + 12);
    const part = {
      ...data,
      research: { ...data.research, lines: slice, incomplete: 0 },
      coverage: { ...data.coverage, complete: true, totalRays: slice.length, completedRays: slice.length },
    };
    const view = await openElsMatrixResearch({ ...packet, data: part }, { now, signal });
    if (!view.coverage.complete) complete = false;
    for (let offset = 0; offset != null; ) {
      const page = view.page({ offset, limit: 96 });
      for (const x of page.items) {
        const { term, start, skip, dir, occurrenceId, familyId, readingCount } = x;
        if (map.size >= 100000 && !map.has(occurrenceId)) return { rows: [...map.values()], complete: false };
        const row = put({ term, start, skip, dir, occurrenceId, hitId: [skip, dir, start].join("_") });
        Object.assign(row, { view, familyId, readingCount });
        if (x.years.length) row.years = x.years;
      }
      offset = page.next;
    }
    if (i % 48 === 0) progress(i + slice.length, lines.length);
  }
  return { rows: [...map.values()], complete };
}
