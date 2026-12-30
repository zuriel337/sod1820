// The published ciphers, as facts for a drawing (ZURIEL 337, 25.12.2026). Pure functions over the rows of the public library; nothing is counted that the library does not show.
const letters = text => String(text || "").replace(/[^א-ת]/g, "");
const when = row => Date.parse(row.library_published_at || row.created_at) || 0;
/** The word a cipher is called by. One that was saved without its expression keeps the first words of its title. */
const nameOf = row => String(row.search_term || "").trim() || String(row.title || "").split(" · ")[0].trim();

/** `total`: published ciphers. `words`: how many different expressions they hold (spaces and marks aside). `leaps`: one per expression and skip, from the smallest skip to the largest;
 *  the same finding that was published twice is one leap, and `times` says so. `latest`: the last that joined, without what is hidden from the lists of the latest. */
export function cipherFacts(rows, count = 3) {
  if (!Array.isArray(rows)) return null;
  const good = rows.filter(r => r?.status === "published" && r.visibility === "public" && r.slug && nameOf(r) && Number.isSafeInteger(r.skip_distance) && r.skip_distance !== 0);
  if (!good.length) return null;
  const places = new Map();
  for (const row of [...good].sort((a, b) => when(b) - when(a))) {
    const skip = Math.abs(row.skip_distance), word = letters(row.search_term), key = `${word || row.slug}|${skip}`, has = places.get(key);
    if (has) { has.times += 1; continue; }   // the newest of the two is the one that opens
    places.set(key, { key, name: nameOf(row), slug: row.slug, skip, scope: row.scope === "tanakh" ? "בתנ״ך" : row.scope === "torah" ? "בתורה" : "", at: when(row) ? row.library_published_at || row.created_at : null, listed: row.home_hidden !== true, times: 1 });
  }
  const all = [...places.values()], leaps = [...all].sort((a, b) => a.skip - b.skip || a.name.localeCompare(b.name, "he"));
  return { total: good.length, words: new Set(good.map(r => letters(r.search_term)).filter(Boolean)).size, leaps, latest: all.filter(x => x.listed && x.at).slice(0, count), least: leaps[0].skip, most: leaps.at(-1).skip };
}

/** Where a leap lands: 0 at the first letter, 1 at the end of the scale. Every step of the scale is ten times the one before it. */
export const landing = (skip, end) => Math.log10(Math.max(1, skip)) / Math.log10(end);
export const scaleEnd = most => Math.max(100, most * 1.25);
export const scaleMarks = end => [10, 100, 1000, 10000, 100000].filter(n => n < end);

/** The leap nearest to a finger: `dx` from the first letter along the line, `dy` above it. Every arc is half an ellipse, `k` high for its width. */
export function nearestLeap(leaps, end, width, k, dx, dy) {
  let best = -1, least = Infinity;
  leaps.forEach((leap, i) => {
    const r = landing(leap.skip, end) * width / 2, d = r > 0 ? Math.abs(Math.hypot((dx - r) / r, dy / (r * k)) - 1) * r * Math.min(1, k) : Infinity;
    if (d < least) { least = d; best = i; }
  });
  return best;
}
