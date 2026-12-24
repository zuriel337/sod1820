// What the number page does not hold: published ciphers and the counts printed in "אהבת תורה". Both come from the site's own owners
// (elsMatrices, src/data) and are read once, when the journey opens.
const memory = new Map();

async function bookRows(v) {
  const [letters, scrolls, name] = await Promise.all([
    import("../../../data/ahavatTorahLetters2029.js"), import("../../../data/ahavatTorahMegillot2029.js"),
    import("../../../data/ahavatTorahDs01Source2029.js"),
  ]);
  // The index of the book's units is large, so it is read only for a number that is printed in the book.
  const href = async (find) => {
    const units = await import("../../../data/ahavatTorahReaderUnits2029.js"), id = find(units);
    return (id && units.ahavatReaderUnitHref(id, "https://books.invalid/book/ahavat-torah")) || "/book/ahavat-torah";
  };
  if (v === name.AHAVAT_DS01_TOTAL) return {
    form: null, title: "שם ה׳ בתורה", page: name.AHAVAT_DS01_SOURCE_PAGE, sum: v, place: null, printed: "", href: await href(() => "ahavat-migdal-p006-01"),
    rows: name.AHAVAT_DS01_BOOKS.map((b) => [b.title, b.count, b.printed]),
  };
  for (const [form, books] of Object.entries(letters.AHAVAT_LETTER_READINGS)) for (const book of books) {
    const row = book.rows.find((r) => r.count === v);
    if (row) return {
      form, title: book.title, page: row.page || book.page, sum: null, place: `פרשת ${row.parasha}`, printed: row.printed || "",
      href: await href((u) => u.ahavatLetterUnitId(form, book.id, row.parasha)),
      hit: row.parasha, rows: book.rows.map((r) => [r.parasha, r.count, r.printed || ""]),
    };
  }
  const row = scrolls.AHAVAT_MEGILLAH_LETTER_ROWS.find((r) => r.count === v);
  if (!row) return null;
  return {
    form: row.form, title: "חמש המגילות", page: row.page, sum: null, place: `מגילת ${row.megillah}`, printed: row.printed || "", hit: row.megillah, href: "/book/ahavat-torah",
    rows: scrolls.AHAVAT_MEGILLAH_LETTER_ROWS.filter((r) => r.form === row.form).map((r) => [r.megillah, r.count, r.printed || ""]),
  };
}

async function ciphersOf(v) {
  const { getCiphersForNumber } = await import("../../../lib/elsMatrices.js");
  const rows = await getCiphersForNumber(v, 6);
  return rows.map((r) => ({ id: r.id, slug: r.slug, term: r.search_term, skip: Math.abs(Number(r.skip_distance) || 0), scope: r.scope || "torah", href: r.slug ? `/codes/${encodeURIComponent(r.slug)}` : "" }))
    .filter((r) => r.term && r.skip > 1 && r.href);
}

// The key carries the reader, so a sign-in or a change of account never sees another reader's answer.
export function readJourneyExtras(v, reader = "guest") {
  const key = `${reader}:${v}`;
  if (memory.has(key)) return memory.get(key);
  // A source that fails leaves its station out and is asked again the next time the journey opens.
  let failed = false;
  const safe = (p, empty) => p.catch(() => { failed = true; return empty; });
  const read = Promise.all([safe(ciphersOf(v), []), safe(bookRows(v), null)]).then(([ciphers, book]) => {
    if (failed) memory.delete(key);
    return { ciphers, book };
  });
  memory.set(key, read);
  while (memory.size > 12) memory.delete(memory.keys().next().value);
  return read;
}
