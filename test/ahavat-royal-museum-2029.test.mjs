// The museum of Ahavat Torah and the Hall of Books: every number the two pages print is recomputed here from the files they load.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { AHAVAT_BUILDS, AHAVAT_TEXT_CLAIMS } from "../src/data/ahavatTorahBuilds2029.js";
import { AUTHOR_SIEVES, LETTER_PAGES, VERIFIED_ROWS_MOSHE } from "../src/data/ahavatTorahMethods2029.js";
import { AHAVAT_FINDINGS_2029, AHAVAT_JOURNEYS_2029, FINDING_STATES } from "../src/data/ahavatTorahMuseum2029.js";
import { AHAVAT_SECOND_LETTER_CELLS } from "../src/data/ahavatTorahSecondReading2029.js";
import { getBookReaderManifest } from "../src/data/bookReader2029.js";
import { LIBRARY_CHARACTER, LIBRARY_REFUSED, LIBRARY_RELATIONS, LIBRARY_SEEN, LIBRARY_SHELVES, pagesOf } from "../src/data/royalLibrary2029.js";
import { LENSES, carriers, occurrences, placeOf, proofSummary, runSieve, stonesOf, verseIndex } from "../src/components/books2029/royal/museumModel2029.js";
import { countWord, nameSilences, openTorah, yissacharRule } from "../src/components/books2029/royal/torahRoom2029.js";
import { calcGem } from "../src/lib/gematriaCore.js";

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
  const lenses = new Set(LENSES.map(l => l.id)), builds = new Set([...AHAVAT_BUILDS, ...AUTHOR_SIEVES].map(b => b.id));
  const stops = [...AHAVAT_FINDINGS_2029.map(f => ({ id: f.id, ...f.go })), ...AHAVAT_JOURNEYS_2029.flatMap(j => j.steps.map((s, i) => ({ id: `${j.id}/${i}`, ...s })))];
  for (const stop of stops) {
    assert.ok(stop.lens === "source" ? stop.page >= 1 && stop.page <= 99 : lenses.has(stop.lens), stop.id);
    assert.ok(verseIndex(room, stop.ref) >= 0 && placeOf(room, stop.subject, stop.ref) >= 0 && occurrences(room, stop.subject).total > 0, stop.id);
    if (stop.detail) assert.ok(builds.has(stop.detail), stop.id);
  }
  for (const finding of AHAVAT_FINDINGS_2029) assert.ok(FINDING_STATES[finding.state] && finding.control.length > 20 && finding.page, finding.id);
});

test("the second reading is additive and a heavy letter still reaches the tower as stones", () => {
  assert.ok(AHAVAT_SECOND_LETTER_CELLS.every(([form, name, , now, numeral]) => room.forms.includes(form) && room.parashot.some(p => p.name === name) && Number.isInteger(now) && numeral));
  const all = occurrences(room, "ו"), stones = stonesOf(all);
  assert.ok(stones.at.length <= 2600 && stones.per > 1 && all.total > 30000);
  assert.ok(carriers(room, 0, "א").length && Object.keys(LETTER_PAGES).length >= 22);
});

test("the hall holds the eight existing books once each, and its index is current", () => {
  const slugs = LIBRARY_SHELVES.flatMap(shelf => shelf.books);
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
  const files = [...walk("src/components/books2029/royal"), "src/pages/AhavatRoyalBook2029Page.jsx", "src/pages/RoyalLibrary2029Page.jsx", "scripts/royal-books/review.jsx", "scripts/royal-books/leaf.jsx", "public/heichal.html", "public/preview.html", "public/favicon-options/compare.html", "public/favicon-options/preview.html", "public/kolombia.html"];
  for (const file of files) assert.doesNotMatch(read(file), /Frank ?Ru|David Libre|Georgia|Courier|Noto Serif|(?<!sans-)\bserif\b/i, file);
  assert.deepEqual(readdirSync(new URL("public/fonts/", root)).filter(name => /frank|serif|david/i.test(name)), []);
});

test("the six gate studies rest on current data, speak at every gate and stay outside the product", async () => {
  const home = new URL("../scripts/royal-books/gates/", import.meta.url), read = name => readFileSync(new URL(name, home), "utf8");
  execFileSync(process.execPath, [fileURLToPath(new URL("build-data.mjs", home)), "--check"]);
  const data = JSON.parse(read("gates.data.json")), sum = list => list.reduce((a, b) => a + b, 0);
  assert.equal(data.gates.length, 231); assert.equal(sum(data.gates) + data.doubles, data.pairs); assert.equal(data.song.length, 30);
  assert.equal(data.shin[17], 287); assert.equal(sum(data.namesByBook), 1820); assert.equal(sum(data.parashot.map(p => p.letters)), 304805);
  const { VERDICTS, WAYS } = await import(new URL("verdict.js", home));
  assert.deepEqual(WAYS.map(w => w.id), ["song", "letter", "stand", "lamp", "paper", "wheel"]); assert.deepEqual(VERDICTS.map(v => v.id).sort(), WAYS.map(w => w.id).sort());
  for (const way of WAYS) for (const gate of ["section", "hall", "book", "research"]) assert.equal(way.say[gate].filter(Boolean).length, 3, `${way.id}/${gate}`);
  assert.match(WAYS[2].say.section[0], new RegExp(sum(data.books.map(b => b.pages)).toLocaleString("en-US")));
  const code = [...readdirSync(home, { recursive: true }).filter(n => /\.(jsx?|mjs|css)$/.test(n)).map(read), ...["../gates.html", "../gates.jsx"].map(read)].join("\n");
  assert.doesNotMatch(code, /supabase|Times|Georgia|Frank Ruhl|David Libre|Cinzel|(?<!sans-)serif/i);
  for (const page of ["App2029.jsx", "pages/RoyalLibrary2029Page.jsx", "pages/AhavatRoyalBook2029Page.jsx"]) assert.doesNotMatch(readFileSync(new URL(`../src/${page}`, import.meta.url), "utf8"), /royal-books/);
});
