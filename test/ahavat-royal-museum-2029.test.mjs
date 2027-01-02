// The museum of Ahavat Torah and the Hall of Books: every number the two pages print is recomputed here from the files they load.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { AHAVAT_BUILDS, AHAVAT_TEXT_CLAIMS } from "../src/data/ahavatTorahBuilds2029.js";
import { AUTHOR_SIEVES, LETTER_PAGES, VERIFIED_ROWS_MOSHE } from "../src/data/ahavatTorahMethods2029.js";
import { AHAVAT_MEGILLOT, AHAVAT_MEGILLAH_LETTER_ROWS } from "../src/data/ahavatTorahMegillot2029.js";
import { AHAVAT_MOLAD_2029 as MOLAD, AHAVAT_SECOND_MEGILLOT, AHAVAT_SECOND_MEGILLOT_CHANGED, AHAVAT_SECOND_MEGILLOT_TOTALS, MEGILLOT_CODEX_SPELLINGS, MEGILLOT_ORDER, MEGILLOT_PRINT_ERRORS, MEGILLOT_READ_WORDS } from "../src/data/ahavatTorahMegillotSecond2029.js";
import { AHAVAT_FINDINGS_2029, AHAVAT_JOURNEYS_2029, FINDING_STATES } from "../src/data/ahavatTorahMuseum2029.js";
import { AHAVAT_NOVELLAE_2029, AHAVAT_REFERENCE_SLIPS, FIRST_CENSUS } from "../src/data/ahavatTorahNovellae2029.js";
import { AHAVAT_SECOND_LETTER_CELLS } from "../src/data/ahavatTorahSecondReading2029.js";
import { AHAVAT_VOICE_BOOKS, AHAVAT_VOICE_FIXES, AHAVAT_VOICE_PORTIONS, AHAVAT_VOICE_THIRDS, voicePortion } from "../src/data/ahavatTorahVoices2029.js";
import { getBookReaderManifest } from "../src/data/bookReader2029.js";
import { LIBRARY_CHARACTER, LIBRARY_REFUSED, LIBRARY_RELATIONS, LIBRARY_SEEN, LIBRARY_SHELVES, pagesOf } from "../src/data/royalLibrary2029.js";
import { LENSES, carriers, occurrences, placeOf, proofSummary, runSieve, stonesOf, verseIndex } from "../src/components/books2029/royal/museumModel2029.js";
import { DAYS, PARTS, moladOf, momentOf, monthName, monthsTo, splitMoment, tishrei } from "../src/components/books2029/royal/moladModel2029.js";
import { gematria, runCheck, runClaim } from "../src/components/books2029/royal/scribeModel2029.js";
import { countWord, nameSilences, openTorah, yissacharRule } from "../src/components/books2029/royal/torahRoom2029.js";
import { calcGem } from "../src/lib/gematriaCore.js";
import { FACTS } from "../scripts/royal-books/world/facts.js";
import { factsFrom, readFacts } from "../scripts/royal-books/world/live.js";
import { START_STATES, startsFrom } from "../scripts/royal-books/world/starts.js";
import { PLACES, RELATIONS, cipherAt, holds, homeOf, journeyFrom, readTurns, waysOut, writeTurns } from "../scripts/royal-books/world/ways.js";

const root = new URL("../", import.meta.url), read = path => readFileSync(new URL(path, root), "utf8"), json = path => JSON.parse(read(path));
const room = openTorah(read("public/book-data/ahavat-torah.torah-words.txt"), json("public/book-data/ahavat-torah.census.json"));
const words = room.verses.reduce((sum, verse) => sum + verse.length, 0), silent = yissacharRule(room, room.parashot.map(p => p.author.counts));

test("the Torah the museum opens holds 1,820 names, 304,805 letters and all 54 portions", () => {
  assert.deepEqual([room.names.length, room.letters.length, room.parashot.length, words], [1820, 304805, 54, 79978]);
  assert.ok(room.parashot.every((p, i) => p.names === room.names.filter(n => n.parasha === i).length));
});

test("each of the 28 letter forms counted at its place equals the census of every portion, שׁ and שׂ apart", () => {
  for (const [f, form] of room.forms.entries()) assert.deepEqual(occurrences(room, form).perParasha, room.parashot.map(p => p.counts[f]), form);
});

test("the author's sieves run on the text and end at his printed totals", () => {
  const counts = Object.fromEntries(AUTHOR_SIEVES.map(sieve => [sieve.id, runSieve(room, sieve).counts]));
  assert.deepEqual(counts.asah, [268, 254, 248]);
  assert.equal(counts.moshe.at(-1), 647);
  assert.deepEqual(counts.words, [79978, 79976]);
  for (const sieve of AUTHOR_SIEVES) assert.equal(counts[sieve.id].at(-1), sieve.total, sieve.id);
  const at = name => room.parashot.findIndex(p => p.name === name), moses = occurrences(room, "משה");
  for (const [name, count] of VERIFIED_ROWS_MOSHE) assert.equal(moses.perParasha[at(name)], count, name);
  assert.equal(moses.total, 647);
});

test("the proof desk sorts all 1,512 cells and the silent shin rule breaks nothing", () => {
  const { cells, ...sums } = proofSummary(room, silent.perParasha);
  assert.deepEqual(sums, { same: 1436, print: 27, open: 1, yissachar: 20, spelling: 13, count: 15 });
  assert.equal(cells.length + sums.same, 54 * 28);
  assert.deepEqual([silent.total, silent.asRight, silent.asLeft, silent.cells], [18, 74, 95, 108]);
});

test("the longest silence is the one between Joseph in prison and Jacob's words", () => {
  const [longest] = nameSilences(room, 1);
  assert.equal(longest.letters, 17120);
  assert.deepEqual([room.names[longest.after], room.names[longest.after + 1]].map(n => room.refs[n.verse]), [[0, 39, 23], [0, 49, 18]]);
});

test("the constructions close on 1,820 and name their printed page", () => {
  for (const build of AHAVAT_BUILDS) { assert.equal(build.parts.reduce((sum, p) => sum + p.value, 0), 1820, build.id); assert.ok(build.page >= 16 && build.page <= 24, build.id); }
  assert.deepEqual(room.refs[room.names[1382].verse], [4, 6, 12]);
  assert.deepEqual([countWord(room, "והיה", "exact").total, room.parashot.find(p => p.name === "ראה").words - room.parashot[0].words], [157, 1]);
  for (const claim of AHAVAT_TEXT_CLAIMS) assert.ok(verseIndex(room, claim.at) >= 0, claim.id);
});

test("findings and journeys point at real lenses, places, pages and a stated control", () => {
  const lenses = new Set(LENSES.map(l => l.id)), builds = new Set([...AHAVAT_BUILDS, ...AUTHOR_SIEVES].map(b => b.id)), claims = new Set(AHAVAT_NOVELLAE_2029.map(c => c.id));
  const stops = [...AHAVAT_FINDINGS_2029.map(f => ({ id: f.id, ...f.go })), ...AHAVAT_JOURNEYS_2029.flatMap(j => j.steps.map((s, i) => ({ id: `${j.id}/${i}`, ...s })))];
  for (const stop of stops) {
    assert.ok(stop.lens === "source" ? stop.page >= 1 && stop.page <= 99 : lenses.has(stop.lens), stop.id);
    assert.ok(verseIndex(room, stop.ref) >= 0 && placeOf(room, stop.subject, stop.ref) >= 0 && occurrences(room, stop.subject).total > 0, stop.id);
    if (stop.detail) assert.ok(stop.lens === "scribe" ? claims.has(stop.detail) : stop.lens === "molad" ? /^\d+$/.test(stop.detail) : builds.has(stop.detail), stop.id);
  }
  for (const finding of AHAVAT_FINDINGS_2029) assert.ok(FINDING_STATES[finding.state] && finding.control.length > 20 && finding.page, finding.id);
});

test("the author's voices add up to the text of every portion, and the short speeches are counted again from the verses", () => {
  const sum = (rows, key) => rows.reduce((all, row) => all + row[key], 0), text = unit => sum(room.parashot.filter((p, i) => voicePortion(i) === unit), "words");
  assert.equal(AHAVAT_VOICE_PORTIONS.length, 42);
  for (const unit of AHAVAT_VOICE_PORTIONS) { assert.equal(sum(unit.rows, "words"), text(unit), unit.name); if (unit.total) assert.equal(unit.total, text(unit), unit.name); }
  assert.deepEqual(AHAVAT_VOICE_PORTIONS.filter(unit => sum(unit.rows, "printed") !== text(unit)).map(unit => unit.name), ["ויצא", "מטות"]);
  for (const unit of AHAVAT_VOICE_BOOKS) assert.equal(sum(unit.rows, "words"), unit.total, unit.name);
  assert.equal(AHAVAT_VOICE_FIXES.length, AHAVAT_VOICE_PORTIONS.concat(AHAVAT_VOICE_BOOKS).flatMap(unit => unit.rows).filter(row => row.fix && row.fix[2] === row.printed).length);
  const { god, torah, people, total } = AHAVAT_VOICE_THIRDS;
  assert.deepEqual([god + torah + people, sum(AHAVAT_VOICE_BOOKS, "total"), sum(AHAVAT_VOICE_BOOKS.map(b => b.rows[0]), "words")], [total, total, god]);
  // [portion, speaker, words, spans]: a span is book, chapter, verse, first word, word after the last.
  const spoken = [
    ["בראשית", "קין", 25, [0, 4, 9, 8, 13], [0, 4, 13, 4, 7], [0, 4, 14, 0, 17]], ["בראשית", "למך", 21, [0, 4, 23, 3, 17], [0, 4, 24, 0, 7]], ["בראשית", "למך אבי נח", 11, [0, 5, 29, 3, 4], [0, 5, 29, 5, 15]],
    ["בראשית", "נחש", 26, [0, 3, 1, 13, 22], [0, 3, 4, 4, 7], [0, 3, 5, 0, 14]], ["נח", "נח", 24, [0, 9, 25, 1, 7], [0, 9, 26, 1, 9], [0, 9, 27, 0, 10]], ["לך לך", "מלכי צדק", 14, [0, 14, 19, 2, 9], [0, 14, 20, 0, 7]],
    ["לך לך", "מלך סדום", 6, [0, 14, 21, 5, 11]], ["חיי שרה", "בני חת", 20, [0, 23, 6]], ["תולדות", "עבדי יצחק", 2, [0, 26, 32, -2]], ["תולדות", "רועי גרר", 2, [0, 26, 20, 7, 9]], ["שמות", "יתרו", 2, [1, 4, 18, -2]], ["ויצא", "שלשה עדרי צאן", 25, [0, 29, 4, -2], [0, 29, 5, -1], [0, 29, 6, -7], [0, 29, 8, 1]],
    ["שמות", "רעואל", 14, [1, 2, 18, 5, 9], [1, 2, 20, 3, 13]], ["בשלח", "מרים", 9, [1, 15, 21, 3, 12]], ["מטות", "אלעזר", 49, [3, 31, 21, 8, 16], [3, 31, 22], [3, 31, 23], [3, 31, 24]],
    ["מסעי", "ראשי האבות", 59, [3, 36, 2, 1], [3, 36, 3], [3, 36, 4]], ["פנחס", "בנות צלפחד", 36, [3, 27, 3], [3, 27, 4]],
  ];
  for (const [portion, speaker, count, ...spans] of spoken) {
    assert.equal(spans.reduce((all, [b, c, v, from, to]) => all + room.verses[verseIndex(room, [b, c, v])].slice(from, to).length, 0), count, speaker);
    assert.equal(AHAVAT_VOICE_PORTIONS.find(unit => unit.name === portion).rows.find(row => row.speaker === speaker).words, count, speaker);
  }
});

test("the second reading is additive and a heavy letter still reaches the tower as stones", () => {
  assert.ok(AHAVAT_SECOND_LETTER_CELLS.every(([form, name, , now, numeral]) => room.forms.includes(form) && room.parashot.some(p => p.name === name) && Number.isInteger(now) && numeral));
  const all = occurrences(room, "ו"), stones = stonesOf(all);
  assert.ok(stones.at.length <= 2600 && stones.per > 1 && all.total > 30000);
  assert.ok(carriers(room, 0, "א").length && Object.keys(LETTER_PAGES).length >= 22);
});

// The five Megillot in the written form, out of the corpus the site already has: the read-only words beside the written ones and the section marks are left out.
function megillah(id, codex) {
  const books = json("tools/els/data/tk-meta.json").books, chapters = read("tools/els/data/tk-vchap.txt").trim().split("|").map(b => b.split(",").map(Number)), verses = read("tools/els/data/tk-vtext.txt").split("\n");
  const book = books.indexOf(AHAVAT_MEGILLOT.find(m => m.id === id).title), out = [];
  let at = chapters.slice(0, book).flat().reduce((a, b) => a + b, 0);
  chapters[book].forEach((count, c) => { for (let v = 1; v <= count; v++, at++) {
    const here = item => item[0] === c + 1 && item[1] === v, drop = new Set(MEGILLOT_READ_WORDS[id].filter(here).map(d => d[2])), raw = verses[at].split(/\s+/).filter(Boolean);
    for (const [, , index, word] of MEGILLOT_READ_WORDS[id].filter(here)) assert.equal(raw[index], word, `${id} ${c + 1}:${v}`);
    const line = raw.filter((word, i) => !drop.has(i) && word !== "פ" && word !== "ס").join(" ").replace(/ירושל ם/g, "ירושלם").split(" ");
    if (codex) for (const [, , index, leningrad, ours] of MEGILLOT_CODEX_SPELLINGS[id].filter(here).reverse()) { const n = ours.split(" ").length; assert.equal(line.slice(index, index + n).join(" "), ours); line.splice(index, n, ...leningrad.split(" ")); }
    out.push(...line);
  } });
  return out;
}

test("the author's five Megillot are counted again: words, letters, and 114 of 130 letter rows exactly", () => {
  const letterForms = AHAVAT_SECOND_MEGILLOT.map(([form]) => form); let exact = 0, rows = 0, widest = 0;
  assert.equal(letterForms.length, 28);
  MEGILLOT_ORDER.forEach((id, m) => {
    const ours = megillah(id), codex = megillah(id, true), sum = AHAVAT_SECOND_MEGILLOT.reduce((total, row) => total + row[m + 1], 0), printed = AHAVAT_SECOND_MEGILLOT_TOTALS.words[m], errors = new Set(MEGILLOT_PRINT_ERRORS.filter(e => e.megillah === id).map(e => e.form));
    const many = (list, form) => list.join("").split(form).length - 1;
    assert.equal(ours.length, codex.length);
    if (printed) assert.ok(Math.abs(printed - ours.length) <= 1, id);
    for (const row of AHAVAT_SECOND_MEGILLOT) if (!row[0].startsWith("ש")) { const near = Math.min(Math.abs(row[m + 1] - many(ours, row[0])), Math.abs(row[m + 1] - many(codex, row[0]))); rows++; if (!near) exact++; else if (!errors.has(row[0])) widest = Math.max(widest, near); }
    assert.equal(AHAVAT_SECOND_MEGILLOT.filter(row => row[0].startsWith("ש")).reduce((total, row) => total + row[m + 1], 0), many(ours, "ש"), id);
    // What the book corrects by its own totals.
    const fixed = MEGILLOT_PRINT_ERRORS.filter(e => e.megillah === id && e.form.length === 1).reduce((total, e) => { assert.equal(many(ours, e.form), e.text, `${id} ${e.form}`); assert.equal(AHAVAT_SECOND_MEGILLOT.find(row => row[0] === e.form)[m + 1], e.printed); return total + e.text - e.printed; }, sum);
    if (id === "esther" || id === "shir") assert.equal(fixed, AHAVAT_SECOND_MEGILLOT_TOTALS.letters[m], id);
    if (id === "ruth") assert.equal(fixed - AHAVAT_SECOND_MEGILLOT_TOTALS.letters[m], -2);
    if (id === "kohelet") { assert.equal(ours.join("").length, 10968); assert.equal(sum, 10964); }
  });
  assert.deepEqual([exact, rows, widest], [114, 130, 5]);
  for (const [id, form, first, second] of AHAVAT_SECOND_MEGILLOT_CHANGED) {
    assert.equal(AHAVAT_MEGILLAH_LETTER_ROWS.find(row => row.megillahId === id && row.form === form).count, first);
    assert.equal(AHAVAT_SECOND_MEGILLOT.find(row => row[0] === form)[MEGILLOT_ORDER.indexOf(id) + 1], second);
  }
});

test("the author's molad rule closes to the part", () => {
  assert.equal(MOLAD.month, (29 * 24 + 12) * 1080 + 793); assert.equal(MOLAD.week, 7 * 24 * 1080);
  assert.equal(MOLAD.month * MOLAD.months % MOLAD.week, MOLAD.leaves);
  assert.equal(MOLAD.month * MOLAD.cycle % MOLAD.week * MOLAD.cycles % MOLAD.week, MOLAD.cyclesLeave); assert.equal(MOLAD.week / MOLAD.cyclesLeave, MOLAD.round);
  // He is right that this is the first such month: no smaller number of months leaves a single part.
  for (let months = 1, left = 0; months < MOLAD.months; months++) { left = (left + MOLAD.month) % MOLAD.week; assert.notEqual(left, 1); }
  const [thousands, , , rest] = MOLAD.sign.split(" "); assert.deepEqual([calcGem(thousands), calcGem(rest)], [74, 377]);
});

test("the hall holds the eight existing books once each, and its index is current", () => {
  const slugs = LIBRARY_SHELVES.flatMap(shelf => shelf.books);
  assert.equal(slugs.length, 8);
  assert.equal(new Set(slugs).size, 8);
  assert.equal(slugs.reduce((sum, slug) => sum + getBookReaderManifest(slug).pdfPages, 0), 1094);
  assert.ok(slugs.every(slug => LIBRARY_CHARACTER[slug]?.line));
  execFileSync(process.execPath, [new URL("scripts/build-royal-library-2029.mjs", root).pathname, "--check"], { stdio: "pipe" });
  const { floor, signs } = json("public/book-data/royal-library.index.json");
  assert.deepEqual(floor.map(([, letters]) => letters), room.parashot.map(p => p.letters));
  assert.deepEqual([signs.lights.length, signs.voices.length], [90, 226]);
});

test("a page is shown as seen only with its printed line, and a refused page is never lit", () => {
  const index = json("public/book-data/royal-library.index.json"), lines = json("public/book-data/royal-library.lines.json");
  for (const [subject, books] of Object.entries(LIBRARY_SEEN)) {
    assert.ok(existsSync(new URL(`public/book-data/royal-lines.${subject}.webp`, root)), subject);
    assert.deepEqual(lines.rows[subject], Object.entries(books).flatMap(([slug, pages]) => pages.map(page => [slug, page])), subject);
    for (const [slug, pages] of Object.entries(books)) assert.ok(pages.every(page => page >= 1 && page <= getBookReaderManifest(slug).pdfPages), slug);
  }
  for (const [subject, books] of Object.entries(LIBRARY_REFUSED)) for (const [slug, pages] of Object.entries(books)) { const { seen, maybe } = pagesOf(index, slug, subject); for (const page of Object.keys(pages)) assert.ok(![...seen, ...maybe].includes(Number(page)), `${slug} ${page}`); }
  for (const item of LIBRARY_RELATIONS) { for (const [slug, page] of item.pages) assert.ok(LIBRARY_SEEN[item.subject][slug].includes(page), item.id); if (item.sum) assert.equal(calcGem(item.sum[0]), item.sum[1], item.id); }
  assert.equal(72 * 3, 216);
});

test("the royal books speak only in the approved faces", () => {
  const walk = dir => readdirSync(new URL(dir, root), { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(`${dir}/${e.name}`) : [`${dir}/${e.name}`]));
  const files = [...walk("src/components/books2029/royal"), "src/pages/AhavatRoyalBook2029Page.jsx", "src/pages/RoyalLibrary2029Page.jsx", "src/pages/AhavatEntrance2029Page.jsx", "src/pages/AhavatPart2029Page.jsx", "src/pages/RoyalBooks2029Page.jsx", "scripts/royal-books/review.jsx", "scripts/royal-books/leaf.jsx", "public/heichal.html", "public/preview.html", "public/favicon-options/compare.html", "public/favicon-options/preview.html", "public/kolombia.html"];
  for (const file of files) assert.doesNotMatch(read(file), /Frank ?Ru|David Libre|Georgia|Courier|Noto Serif|(?<!sans-)\bserif\b/i, file);
  assert.deepEqual(readdirSync(new URL("public/fonts/", root)).filter(name => /frank|serif|david/i.test(name)), []);
});

// No product module, page or data file reads from the laboratory folder; the laboratory reads from the product.
const insideNever = pattern => { for (const name of readdirSync(new URL("src/", root), { recursive: true }).filter(n => /\.(jsx?|mjs|css)$/.test(n))) assert.doesNotMatch(read(`src/${name}`), new RegExp(`(?:from |import\\(|import )["'][^"']*${pattern.source}`), name); };

test("the six gate studies rest on current data, speak at every gate and stay outside the product", async () => {
  const home = new URL("../scripts/royal-books/gates/", import.meta.url), read = name => readFileSync(new URL(name, home), "utf8");
  execFileSync(process.execPath, [fileURLToPath(new URL("build-data.mjs", home)), "--check"]);
  const data = JSON.parse(readFileSync(new URL("src/components/books2029/royal/walk/walk.data.json", root))), sum = list => list.reduce((a, b) => a + b, 0);
  assert.equal(data.gates.length, 231); assert.equal(sum(data.gates) + data.doubles, data.pairs); assert.equal(data.song.length, 30);
  assert.equal(data.shin[17], 287); assert.equal(sum(data.namesByBook), 1820); assert.equal(sum(data.parashot.map(p => p.letters)), 304805);
  const { VERDICTS, WAYS } = await import(new URL("verdict.js", home));
  assert.deepEqual(WAYS.map(w => w.id), ["song", "letter", "stand", "lamp", "paper", "wheel"]); assert.deepEqual(VERDICTS.map(v => v.id).sort(), WAYS.map(w => w.id).sort());
  for (const way of WAYS) for (const gate of ["section", "hall", "book", "research"]) assert.equal(way.say[gate].filter(Boolean).length, 3, `${way.id}/${gate}`);
  assert.match(WAYS[2].say.section[0], new RegExp(sum(data.books.map(b => b.pages)).toLocaleString("en-US")));
  const code = [...readdirSync(home, { recursive: true }).filter(n => /\.(jsx?|mjs|css)$/.test(n)).map(read), ...["../gates.html", "../gates.jsx"].map(read)].join("\n");
  assert.doesNotMatch(code, /supabase|Times|Georgia|Frank Ruhl|David Libre|Cinzel|(?<!sans-)serif/i);
  insideNever(/royal-books/);
});

test("the walk and its models hold the counted numbers, and the product never reads from the laboratory", async () => {
  const home = new URL("../src/components/books2029/royal/walk/", import.meta.url), read = name => readFileSync(new URL(name, home), "utf8");
  const { STOPS, PLACES } = await import(new URL("words.js", home)), { AHAVAT_VOICE_BOOKS, AHAVAT_VOICE_PORTIONS, AHAVAT_VOICE_THIRDS } = await import(new URL("../src/data/ahavatTorahVoices2029.js", import.meta.url));
  assert.equal(STOPS.length, 13); assert.ok(PLACES.every(([, stop]) => STOPS[stop])); assert.deepEqual([...new Set(STOPS.map(s => s.gate).filter(Boolean))], ["hall", "section", "book", "research"]);
  // The book comes apart into divisions that cover its 99 pages once.
  const parts = [...read("models.js").matchAll(/from: (\d+), to: (\d+), leaf: (\d+)/g)].map(m => m.slice(1).map(Number)); assert.equal(parts.length, 7); assert.equal(parts[0][0], 1); assert.equal(parts.at(-1)[1], 99);
  parts.forEach(([from, to, leaf], i) => { assert.ok(leaf >= from && leaf <= to); if (i) assert.equal(from, parts[i - 1][1] + 1); assert.ok(readdirSync(new URL("art/", home)).includes(`leaf-${leaf}.webp`)); });
  // Three voices by book: the whole Torah, and the three words that move between his own sums.
  const of = name => AHAVAT_VOICE_BOOKS.reduce((n, u) => n + u.rows.filter(r => r.speaker === name).reduce((m, r) => m + r.words, 0), 0), all = AHAVAT_VOICE_BOOKS.reduce((n, u) => n + u.rows.reduce((m, r) => m + r.words, 0), 0);
  assert.deepEqual([all, of("השם"), of("תורה")], [79976, 26155, 27264]); assert.equal(of("תורה") - AHAVAT_VOICE_THIRDS.torah, 3); assert.equal(AHAVAT_VOICE_THIRDS.people - (all - of("השם") - of("תורה")), 3); assert.equal(AHAVAT_VOICE_PORTIONS.length, 42);
  const code = readdirSync(home).filter(n => /\.(jsx?|css)$/.test(n)).map(read).join("\n"); assert.doesNotMatch(code, /supabase|https?:|Times|Georgia|Frank Ruhl|David Libre|(?<!sans-)serif(?!\w)/i);
});

const starts = startsFrom(room), start = id => starts.find(s => s.id === id);

test("a way out of the book exists only where a relation exists, and says which", () => {
  const plain = text => text.replace(/[^א-ת]/g, ""), fold = text => text.replace(/[ךםןףץ]/g, c => ({ ך: "כ", ם: "מ", ן: "נ", ף: "פ", ץ: "צ" })[c]);
  for (const finding of starts) {
    const ways = waysOut(finding, FACTS, undefined, starts), numbers = finding.numbers, places = ways.map(w => w.id); assert.equal(places.includes("verse"), Boolean(finding.go.ref), finding.id); assert.equal(new Set(places).size, places.length);
    if (!numbers.length) assert.ok(!places.some(id => ["number", "cipher", "tree", "people", "time"].includes(id)), `${finding.id} has no number, so nothing may hang on one`);
    for (const way of ways) for (const item of way.items) {
      assert.ok(RELATIONS[item.relation], `${finding.id} ${way.id}`); if (item.finding) { const other = starts.find(s => s.id === item.finding); assert.ok(other.id !== finding.id && other.go.ref[0] === finding.go.ref[0] && other.go.ref[1] === finding.go.ref[1], item.finding); continue; } assert.ok(item.why?.length > 3 && item.title, `${finding.id} ${way.id} ${item.id}`); if (way.id !== "books") assert.match(item.href, /^\/(topic|number|2029\/number|codes|community\/researcher|post|world|reality|[^/]+)/); assert.doesNotMatch(JSON.stringify(item), /undefined|NaN/);
      if (way.id === "tree" && item.relation === "same") assert.ok(FACTS.topics[item.id].numbers.includes(item.n)); if (way.id === "books") for (const page of item.pages) assert.ok(LIBRARY_SEEN[item.subject][item.slug].includes(page) && !(page in (LIBRARY_REFUSED[item.subject]?.[item.slug] || {})), `${item.slug} ${page}`);
      if (way.id === "time" && item.relation !== "same") assert.ok(FACTS.numbers[item.n][item.relation === "registered" ? "documents" : "mentions"].includes(Number(item.id.slice(1))), `${item.id} is told as ${item.relation}`); if (way.id === "people") assert.ok(FACTS.people[item.id]);
    }
    assert.equal(new URLSearchParams(homeOf(finding)).get("lens"), finding.go.lens);
  }
  // Take the relations away and the way disappears by itself; add one and it is there.
  const sotah = start("sotah"), bare = { ...FACTS, topics: {}, ciphers: {}, numbers: { 1820: { ...FACTS.numbers[1820], related: [], years: {}, documents: [], mentions: [] } } };
  assert.deepEqual(waysOut(sotah, bare).map(w => w.id), ["number", "books", "verse"]); assert.ok(waysOut(sotah, { ...bare, ciphers: FACTS.ciphers }).some(w => w.id === "cipher")); assert.equal(PLACES.length, 7);
  // The arithmetic and the skips are made again here.
  for (const [n, fact] of Object.entries(FACTS.numbers)) { for (const text of fact.equals || []) assert.equal(calcGem(plain(text)), Number(n), text); for (const m of fact.tens || []) assert.ok(m === n * 10 || m * 10 === Number(n), `${n} ${m}`); }
  const sought = []; for (const [slug, c] of Object.entries(FACTS.ciphers)) { const term = plain(c.term); assert.ok(FACTS.numbers[Math.abs(c.skip)], slug); const at = cipherAt(room, c); assert.equal(fold([...term].map((_, i) => room.letters[at.start + c.skip * i]).join("")), fold(term), slug); if (at.sought) sought.push(slug); else assert.equal(at.start, c.start); }
  // Four records hold no place of their own. A term that is not in the text is not given one.
  assert.deepEqual(sought.sort(), ["אחרית-15", "אנייהוה-72", "בסכתשבו-74", "מגלתאסתר-424"].sort()); assert.equal(cipherAt(room, { term: "צצצצצצ", skip: 72, start: 0 }), null); assert.equal(cipherAt(room, { term: "אב", skip: 7, start: 0 }), null, "a term that stands in many places is not given one of them");
});

test("every place of the book that was checked is a place to set out from, with numbers that came out", () => {
  assert.equal(new Set(starts.map(s => s.id)).size, starts.length); assert.equal(starts.length, 74);
  assert.equal(starts.filter(s => s.kind === "finding").length, AHAVAT_FINDINGS_2029.length);
  for (const id of [...AHAVAT_NOVELLAE_2029, ...AHAVAT_BUILDS].map(x => x.id)) assert.equal(starts.filter(s => s.id === id || s.go.detail === id).length, 1, `${id} is there once`);
  const ran = new Map(AHAVAT_NOVELLAE_2029.map(claim => [claim.id, runClaim(room, claim)]));
  for (const s of starts) {
    assert.ok(START_STATES[s.state] && s.title && s.text && s.value && s.page >= 1 && s.page <= 99, s.id); assert.ok(s.numbers.every(n => Number.isInteger(n) && s.kinds[n]), s.id);
    // A number that the text does not give opens nothing: it would lead from a mistake.
    if (s.go.lens === "scribe") for (const n of s.numbers) assert.ok(n >= 10 && ran.get(s.go.detail).steps.some(step => step.agrees && step.found.value === n), `${s.id} ${n}`);
  }
  assert.ok(!start("jubilee").numbers.includes(420)); assert.deepEqual(start("lives").parts.slice(0, 3), [175, 127, 180]);
});

test("a journey builds itself from the relations, tells why at every step and ends where it began", () => {
  for (const finding of starts) {
    const steps = journeyFrom(finding), keys = steps.map(s => s.key), last = steps.at(-1); assert.deepEqual([steps[0].place, last.place, keys.includes("verse")], ["home", "home", Boolean(finding.go.ref)], finding.id); if (finding.go.ref) assert.equal(keys[1], "verse"); assert.equal(new Set(keys).size, keys.length, finding.id); assert.ok(last.title.includes(String(finding.page))); assert.ok(steps.length <= 10);
    for (const [i, s] of steps.entries()) { assert.ok(s.why.length > 8, `${finding.id} ${i}`); if (!i) continue; assert.ok(s.from < i && steps[s.from], `${finding.id} ${i}`); if (s.n == null) continue; assert.ok(RELATIONS[s.relation], s.key); const item = waysOut(finding, FACTS, [s.n]).find(w => w.id === s.place)?.items.find(x => x.id === s.item); assert.ok(item, `${finding.id} ${s.key} opens a real item`); }
    // It says so when nothing is known, and it never stops early in silence.
    assert.equal(last.left > 0, /עוד מחכ/.test(last.why), finding.id); if (steps.length < 10) assert.equal(last.left, 0, finding.id);
  }
  assert.match(journeyFrom(start("silence")).at(-1).why, /עוד אין חומר/); assert.match(journeyFrom(start("place")).at(-1).why, /אין מספר/);
});

test("the reader may turn at every step, and may go on until the relations are over", () => {
  for (const id of ["sotah", "lives", "doubles", "akedah", "who-knows"]) {
    const base = journeyFrom(start(id));
    for (const [i, step] of base.entries()) for (const other of step.others || []) {
      const turned = journeyFrom(start(id), FACTS, { turns: { [i]: other.key } }); assert.deepEqual(turned.slice(0, i).map(s => s.key), base.slice(0, i).map(s => s.key), `${id}: what was walked stays`); assert.equal(turned[i].key, other.key); assert.ok(turned[i].turned && turned.at(-1).place === "home");
    }
  }
  const turns = { 3: "רמזי-הגאולה", 5: "n45" }; assert.deepEqual(readTurns(writeTurns(turns)), turns); assert.deepEqual(readTurns("x:1|99999:a|"), {});
  // A turn that no longer exists on the site is passed over.
  assert.deepEqual(journeyFrom(start("sotah"), FACTS, { turns: { 3: "nowhere" } }).map(s => s.key), journeyFrom(start("sotah")).map(s => s.key));
  let most = 9, steps = journeyFrom(start("lives")); while (steps.at(-1).left) { const before = steps.slice(0, -1).map(s => s.key); most += 40; steps = journeyFrom(start("lives"), FACTS, { most }); assert.deepEqual(steps.slice(0, before.length).map(s => s.key), before); assert.ok(most < 900); }
  assert.match(steps.at(-1).why, /נגמרים הקשרים/); assert.equal(new Set(steps.map(s => s.key)).size, steps.length);
});

test("a finding that enters the site opens a way by itself", () => {
  const shut = start("akedah"); assert.ok(!holds(307)); assert.equal(journeyFrom(shut).length, 4);
  const topics = { ...FACTS.topics, "new-topic": { title: "נושא חדש", sub: "", numbers: [307, 1820], rank: 1 } }, numbers = { ...FACTS.numbers, 307: { ...(FACTS.numbers[307] || { equals: [], tens: [], related: [], years: {}, documents: [], mentions: [] }) } }, open = journeyFrom(shut, { ...FACTS, topics, numbers });
  assert.deepEqual(open.slice(2, 5).map(s => s.key), ["n307", "new-topic", "n1820"]); assert.equal(open.length, 10);
});

test("the live reading keeps only what the site stands behind, and reads to the end", async () => {
  const none = { nodes: [], edges: [], topics: [], ciphers: [], papers: [], posts: [], people: [] }, number = n => ({ id: `id-${n}`, type: "number", label: String(n) }), person = (name, more) => ({ slug: `s-${name}`, display_name: name, active: true, locked: false, building: false, visibility: "public", ...more });
  const cipher = (slug, author, more) => ({ slug, search_term: "אחד", scope: "torah", direction: "forward", skip_distance: 13, start_index: 5, author_name: author, ...more });
  const facts = factsFrom({ ...none, nodes: [number(13), number(26)], people: [person("גלוי"), person("נעול", { locked: true }), person("פרטי", { visibility: "private" }), person("כפול"), { ...person("כפול"), slug: "s-2" }],
    edges: [{ relation: "equals", n: 13, node: { type: "entity", label: "אהבה", weight: 1 } }, { relation: "equals", n: 13, node: { type: "entity", label: "שלום", weight: 9 } }, { relation: "related", n: 13, node: number(26) }, { relation: "documents", n: 26, node: { type: "book", identity_key: "book:ahavat-torah" } }, { relation: "mentions", n: 13, node: { type: "post", identity_key: "wp:7", post_id: null } }, { relation: "mentions", n: 13, node: { type: "post", identity_key: "wp:8", post_id: null } }],
    posts: [{ id: 70, wp_id: 7, title: "כותרת ראשונה | כותרת שנייה", slug: "a", date: "2020-01-02", source: "wp" }], papers: [{ primary_value: 13, occurred_at: "2024-03-01" }, { primary_value: 99, occurred_at: "2024-03-01" }],
    ciphers: ["גלוי", "נעול", "פרטי", "כפול", "sod1820"].map((name, i) => cipher(`c${i}`, name)).concat(cipher("other", "גלוי", { scope: "tanakh" })) }, "2026-12-23");
  assert.deepEqual(facts.numbers[13], { node: "id-13", equals: ["אהבה"], tens: [], related: [26], years: { 2024: 1 }, documents: [], mentions: [70] }, "a wrong sum and a post that is not public are left out");
  assert.deepEqual([facts.book.records, Object.keys(facts.people), facts.posts[70].title], [[26], ["s-גלוי"], "כותרת ראשונה"]); assert.deepEqual(Object.entries(facts.ciphers).map(([slug, c]) => [slug, c.by]), [["c0", "s-גלוי"], ["c1", undefined], ["c2", undefined], ["c3", undefined], ["c4", undefined]]);
  // A small stand-in for the public tables that hands out a thousand rows at a time, as the server does.
  const papers = Array.from({ length: 2300 }, (_, i) => ({ primary_value: 13, occurred_at: `${2000 + i % 3}-01-01` })), tables = { nodes: [number(13)], gallery_images: papers }, wrote = [];
  const client = { from: name => { let from = 0, to = 999; const query = new Proxy({}, { get: (_, key) => (key === "then" ? (ok, no) => Promise.resolve({ data: (tables[name] || []).slice(from, to + 1), error: null }).then(ok, no) : (...args) => { if (/insert|update|upsert|delete|rpc/.test(key)) wrote.push(key); if (key === "range") { [from, to] = args; to = Math.min(to, from + 999); } return query; }) }); return query; } };
  assert.deepEqual((await readFacts([13], client)).numbers[13].years, { 2000: 767, 2001: 767, 2002: 766 }); assert.deepEqual(wrote, []);
});

test("the molad of the author's tables agrees with the calendar, and every moment of the week has its month", () => {
  // The day on which the new year really began: a molad on Friday moves to the Sabbath, a late one on Monday moves to Tuesday.
  for (const [year, molad, opened] of [[5784, "שישי", 6], [5785, "חמישי", 4], [5786, "שני", 2], [5787, "שבת", 6]]) {
    const at = splitMoment(moladOf(tishrei(year))); assert.equal(DAYS[at.day], molad, year); const late = at.hour >= 18 ? 1 : 0; let day = (at.day + late) % 7; if ([0, 3, 5].includes(day)) day = (day + 1) % 7; assert.equal(day, opened, year);
  }
  for (let i = 0; i < MOLAD.week; i += 997) assert.equal(monthsTo(moladOf(i)), i); assert.equal(moladOf(74377), (moladOf(0) + 1) % MOLAD.week); assert.equal(PARTS, 1080); assert.deepEqual(splitMoment(momentOf({ day: 1, hour: 5, part: 204 })), { day: 1, hour: 5, part: 204 }); assert.deepEqual(monthName(74377), { year: 6014, name: "ניסן" });
});

test("the way back is the exact place, and the world of the review stays outside the product", () => {
  const museum = read("src/pages/AhavatRoyalBook2029Page.jsx"), library = read("src/pages/RoyalLibrary2029Page.jsx"); for (const page of [museum, library]) { assert.doesNotMatch(page, /history\.(push|replace)State/); assert.match(page, /navigate\(/); } assert.match(museum, /returnTo: \{ href: address/);
  const home = new URL("scripts/royal-books/world/", root), code = readdirSync(home).filter(n => /\.(jsx?|css)$/.test(n)).map(n => readFileSync(new URL(n, home), "utf8")).join("\n"); assert.doesNotMatch(code, /supabase|https?:|localStorage|sessionStorage|Times|Georgia|Frank Ruhl|serif;/i);
  insideNever(/royal-books/);
});

test("every claim of the novellae is counted again, and a count that does not come out is told as it is", () => {
  const ran = AHAVAT_NOVELLAE_2029.map(claim => runClaim(room, claim)), of = verdict => ran.filter(c => c.verdict === verdict).map(c => c.id), found = id => ran.find(c => c.id === id).steps.map(s => s.found.value);
  assert.equal(new Set(ran.map(c => c.id)).size, ran.length); assert.equal(ran.length, 49);
  // The claims that do not come out are named here one by one. Moving a boundary until a number agrees would change this list.
  assert.deepEqual(of("near"), ["balaam-abraham", "delicacies", "distinct", "et", "first-word"]); assert.deepEqual(of("differs"), ["sun", "jubilee"]);
  assert.deepEqual(found("balaam-abraham"), [523, 524, 523]); assert.deepEqual(found("et"), [668, 651, 429, 439, 435]); assert.deepEqual(found("jubilee"), [420, 360]); assert.deepEqual(found("distinct"), [731, 732]);
  for (const claim of ran) {
    assert.match(claim.src, /^p\d+-[LR]\d+$/); if (claim.id !== "et") assert.ok(claim.src.startsWith(`p${claim.page}-`), claim.id); assert.ok(verseIndex(room, claim.at) >= 0, claim.id);
    if (claim.strong) assert.equal(claim.verdict, "exact", `${claim.id} is shown first, so it has to come out`); if (claim.verdict !== "exact") assert.ok(claim.note, `${claim.id} says why`);
    for (const step of claim.steps) if (step.check.gem && !step.check.big) assert.equal(step.found.value, step.check.gem.reduce((n, w) => n + calcGem(w), 0), step.label);
  }
  // Base rates and side remarks printed in the notes.
  const at = (name, check) => runCheck(room, { portion: name, ...check }).value; assert.equal(at("בא") - 828 - 156, 671); assert.equal(room.parashot.filter(p => at(p.name) % 2).length, 26);
  assert.equal(runCheck(room, { list: "doubles" }).value, 91); assert.equal(runCheck(room, { from: [3, 33, 1], to: [3, 33, 49] }).value, 355); assert.equal(runCheck(room, { match: "^אשר$" }).value, 1664); assert.equal(room.verses.length, 5846);
  assert.deepEqual(room.parashot.filter(p => !at(p.name, { match: "^[ובלכהמש]*משה$" }) && p.from >= room.parashot[19].from).map(p => p.name), ["תצוה", "עקב", "שופטים", "כי תצא", "ניצבים"]);
  const FOUR = ["ראובן", "גד", "מנשה", "יששכר"], heads = Object.entries(FIRST_CENSUS); let hits = 0; for (let mask = 0; mask < 4096; mask++) if (heads.reduce((n, [, c], i) => n + (mask >> i & 1 ? c : 0), 0) === 424800) { hits++; assert.deepEqual(heads.filter((_, i) => !(mask >> i & 1)).map(([n]) => n).sort(), [...FOUR].sort()); } assert.equal(hits, 1);
  assert.equal(AHAVAT_REFERENCE_SLIPS.length, 5); assert.equal(gematria("מטעמים", true), 769);
});

test("the base rates told beside the claims come from the open and closed sections of the text", () => {
  const lines = read("tools/els/data/tk-vtext.txt").split("\n"), first = [0]; for (const verse of room.verses) first.push(first.at(-1) + verse.length);
  const starts = new Set([0, ...room.parashot.map(p => first[p.from])]); room.verses.forEach((_, v) => { if (/\s[פס]$/.test(lines[v])) starts.add(first[v + 1]); });
  const cuts = [...starts].filter(n => n < words).sort((a, b) => a - b), sections = cuts.map((from, i) => [from, cuts[i + 1] ?? words]); assert.equal(sections.length, 662);
  const round = sections.filter(([a, b]) => (b - a) % 100 === 0).map(([a, b]) => b - a); assert.equal(round.length, 10); assert.equal(round.filter(n => n === 1000).length, 1);
  const centred = room.parashot.flatMap((p, i) => { const a = first[p.from], b = first[room.parashot[i + 1]?.from ?? room.verses.length]; return sections.filter(([x, y]) => x > a && y < b && x - a === b - y).map(([x, y]) => [p.name, y - x]); }); assert.deepEqual(centred, [["בא", 313]]);
  // The longest stretch of the Torah without a ז holds the whole chapter of the journeys.
  const flat = room.verses.flat(), runs = []; let from = 0; flat.concat("ז").forEach((w, i) => { if (w.includes("ז")) { runs.push([from, i - from]); from = i + 1; } }); const [at, long] = runs.sort((a, b) => b[1] - a[1])[0], open = first[verseIndex(room, [3, 33, 1])]; assert.equal(long, 560); assert.ok(at < open && at + long > open + 355);
});
