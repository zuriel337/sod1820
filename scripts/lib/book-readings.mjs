// Where the words of a book and the pages of its edition do not say the same: compared word by word, by letters only, for every book that has both.
// Nothing here says which one is right. A book whose words are read in its scan has one witness, and nothing to compare.
const LETTER = /[א-ת]/, only = word => word.replace(/[^א-ת]/g, ""), LONG = 8;
const tokens = text => [...text.matchAll(/[א-ת"'״׳]+/g)].filter(hit => LETTER.test(hit[0])).map(hit => ({ at: hit.index, key: only(hit[0]) }));

/** The runs in which two lists of words differ: the longest common order of words, without its equal head and tail. */
export function wordRuns(a, b) {
  let head = 0, tail = 0; while (head < a.length && head < b.length && a[head] === b[head]) head++; while (tail < a.length - head && tail < b.length - head && a.at(-1 - tail) === b.at(-1 - tail)) tail++;
  const n = a.length - head - tail, m = b.length - head - tail, row = m + 1, best = new Uint16Array((n + 1) * row), runs = [];
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) best[i * row + j] = a[head + i] === b[head + j] ? best[(i + 1) * row + j + 1] + 1 : Math.max(best[(i + 1) * row + j], best[i * row + j + 1]);
  for (let i = 0, j = 0; i < n || j < m;) {
    if (i < n && j < m && a[head + i] === b[head + j]) { i++; j++; continue; }
    const run = [head + i, 0, head + j, 0];
    while ((i < n || j < m) && !(i < n && j < m && a[head + i] === b[head + j])) if (j >= m || (i < n && best[(i + 1) * row + j] >= best[i * row + j + 1])) i++; else j++;
    run[1] = head + i; run[3] = head + j; runs.push(run);
  }
  return runs.filter(([i1, i2, j1, j2]) => a.slice(i1, i2).join("") !== b.slice(j1, j2).join(""));
}

/** For every passage of the map, by its id: the runs that differ, the words of each witness, the page of the edition and the place in the passage. */
export function bookReadings(map, pageText) {
  const found = new Map(), units = (map?.units || []).filter(unit => unit.quote_status === "licensed_source_section" && unit.section_marker && unit.speaker); if (!units.length || !pageText) return found;
  let whole = ""; const starts = [];
  for (const page of pageText.pages) { starts.push([whole.length, Number(page.pdf_page)]); whole += `\n${page.text.trimEnd().replace(/\n\s*\d+\s*$/, "").replace(/\s+/g, " ")}`; }
  const pageAt = at => starts.findLast(([start]) => start <= at)[1]; let from = 0;
  const heads = units.map(unit => { const head = new RegExp(`\\(${unit.section_marker}\\)\\s*אמרה?\\s+${unit.speaker}`, "g"); head.lastIndex = from; const hit = head.exec(whole); if (!hit) throw new Error(`the edition has no heading for ${unit.section_marker}`); from = head.lastIndex; return { start: hit.index, body: from }; });
  units.forEach((unit, k) => {
    const words = unit.source_quote.trim(), spaces = [...words.matchAll(/\S+/g)].map(hit => hit.index), wordAt = at => spaces.findLastIndex(start => start <= at), begin = heads[k].body, page = whole.slice(begin, heads[k + 1]?.start ?? whole.length), a = tokens(words), b = tokens(page), ends = (list, i, text) => (i < list.length ? list[i].at : text.length);
    const cut = (list, text, i, j) => (i === j ? "" : text.slice(list[i].at, ends(list, j, text)).replace(/^[\s,.:;?!()–-]+|[\s,.:;?!()–-]+$/g, "").replace(/\s+/g, " "));
    const changes = wordRuns(a.map(word => word.key), b.map(word => word.key)).map(([i1, i2, j1, j2]) => ({ page: pageAt(begin + ends(b, Math.min(j1, b.length - 1), page)), words: cut(a, words, i1, i2), other: cut(b, page, j1, j2), before: cut(a, words, Math.max(0, i1 - 4), i1), after: cut(a, words, i2, Math.min(a.length, i2 + 4)),
      from: i1 < a.length ? wordAt(a[i1].at) : spaces.length, to: i2 > i1 ? wordAt(a[i2 - 1].at) + 1 : i1 < a.length ? wordAt(a[i1].at) : spaces.length,
      // After the last passage an edition may print a word of its own: it is kept, and is not a reading of the book.
      ...(k === units.length - 1 && i1 === a.length ? { closing: true } : Math.max(i2 - i1, j2 - j1) >= LONG ? { long: true } : {}) }));
    if (changes.length) found.set(unit.id, changes);
  });
  return found;
}
