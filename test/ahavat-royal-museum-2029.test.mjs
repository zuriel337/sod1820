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
import { AHAVAT_VOICE_BOOKS, AHAVAT_VOICE_FIXES, AHAVAT_VOICE_PORTIONS, AHAVAT_VOICE_THIRDS, voicePortion } from "../src/data/ahavatTorahVoices2029.js";
import { getBookReaderManifest } from "../src/data/bookReader2029.js";
import { LIBRARY_CHARACTER, LIBRARY_REFUSED, LIBRARY_RELATIONS, LIBRARY_SEEN, LIBRARY_SHELVES, pagesOf } from "../src/data/royalLibrary2029.js";
import { LENSES, carriers, occurrences, placeOf, proofSummary, runSieve, stonesOf, verseIndex } from "../src/components/books2029/royal/museumModel2029.js";
import { countWord, nameSilences, openTorah, yissacharRule } from "../src/components/books2029/royal/torahRoom2029.js";
import { calcGem } from "../src/lib/gematriaCore.js";
import { FACTS } from "../scripts/royal-books/world/facts.js";
import { PLACES, RELATIONS, homeOf, journeyFrom, numbersOf, waysOut } from "../scripts/royal-books/world/ways.js";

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

test("the walk and its models hold the counted numbers and stay outside the product", async () => {
  const home = new URL("../scripts/royal-books/walk/", import.meta.url), read = name => readFileSync(new URL(name, home), "utf8");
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

test("a way out of the book exists only where a relation exists, and says which", () => {
  const plain = text => text.replace(/[^א-ת]/g, ""), fold = text => text.replace(/[ךםןףץ]/g, c => ({ ך: "כ", ם: "מ", ן: "נ", ף: "פ", ץ: "צ" })[c]);
  for (const finding of AHAVAT_FINDINGS_2029) {
    const ways = waysOut(finding), numbers = numbersOf(finding), places = ways.map(w => w.id); assert.ok(places.includes("verse"), finding.id); assert.equal(new Set(places).size, places.length);
    if (!numbers.length) assert.ok(!places.some(id => ["number", "cipher", "tree", "people", "time"].includes(id)), `${finding.id} has no number, so nothing may hang on one`);
    for (const way of ways) for (const item of way.items) {
      assert.ok(RELATIONS[item.relation], `${finding.id} ${way.id}`); assert.ok(item.why?.length > 3 && item.title, `${finding.id} ${way.id} ${item.id}`); if (way.id !== "books") assert.match(item.href, /^\/(topic|number|2029\/number|codes|community\/researcher|post|world|reality|[^/]+)/); assert.doesNotMatch(JSON.stringify(item), /undefined|NaN/);
      if (way.id === "tree" && item.relation === "same") assert.ok(FACTS.topics[item.id].numbers.includes(item.n)); if (way.id === "books") for (const page of item.pages) assert.ok(LIBRARY_SEEN[item.subject][item.slug].includes(page) && !(page in (LIBRARY_REFUSED[item.subject]?.[item.slug] || {})), `${item.slug} ${page}`);
      if (way.id === "time" && item.relation !== "same") assert.ok(FACTS.numbers[item.n][item.relation === "registered" ? "documents" : "mentions"].includes(Number(item.id.slice(1))), `${item.id} is told as ${item.relation}`); if (way.id === "people") assert.ok(FACTS.people[item.id]);
    }
    assert.equal(new URLSearchParams(homeOf(finding)).get("lens"), finding.go.lens);
  }
  // Take the relations away and the way disappears by itself; add one and it is there.
  const sotah = AHAVAT_FINDINGS_2029.find(f => f.id === "sotah"), bare = { ...FACTS, topics: {}, ciphers: {}, numbers: { 1820: { ...FACTS.numbers[1820], related: [], years: {}, documents: [], mentions: [] } } };
  assert.deepEqual(waysOut(sotah, bare).map(w => w.id), ["number", "books", "verse"]); assert.ok(waysOut(sotah, { ...bare, ciphers: FACTS.ciphers }).some(w => w.id === "cipher")); assert.equal(PLACES.length, 7);
  // The arithmetic and the skips are made again here.
  for (const [n, fact] of Object.entries(FACTS.numbers)) { for (const text of fact.equals || []) assert.equal(calcGem(plain(text)), Number(n), text); for (const m of fact.tens || []) assert.ok(m === n * 10 || m * 10 === Number(n), `${n} ${m}`); }
  for (const [slug, c] of Object.entries(FACTS.ciphers)) { const term = plain(c.term); assert.equal(Math.abs(c.skip), 1820); assert.equal(fold([...term].map((_, i) => room.letters[c.start + c.skip * i]).join("")), fold(term), slug); }
});

test("a journey builds itself from the relations, tells why at every step and ends where it began", () => {
  for (const finding of AHAVAT_FINDINGS_2029) {
    const steps = journeyFrom(finding), keys = steps.map(s => s.key), last = steps.at(-1); assert.deepEqual([steps[0].place, last.place, keys[1]], ["home", "home", "verse"], finding.id); assert.equal(new Set(keys).size, keys.length, finding.id); assert.ok(last.title.includes(String(finding.page))); assert.ok(steps.length <= 10);
    for (const [i, s] of steps.entries()) { assert.ok(s.why.length > 8, `${finding.id} ${i}`); if (!i) continue; assert.ok(s.from < i && steps[s.from], `${finding.id} ${i}`); if (s.n == null) continue; const item = waysOut(finding, FACTS, [s.n]).find(w => w.id === s.place)?.items.find(x => x.id === s.item); assert.ok(item, `${finding.id} ${s.key} opens a real item`); }
  }
  const empty = journeyFrom(AHAVAT_FINDINGS_2029.find(f => f.id === "silence")).at(-1).why; assert.match(empty, /עוד אין חומר/);
});

test("the way back is the exact place, and the world of the review stays outside the product", () => {
  const museum = read("src/pages/AhavatRoyalBook2029Page.jsx"), library = read("src/pages/RoyalLibrary2029Page.jsx"); for (const page of [museum, library]) { assert.doesNotMatch(page, /history\.(push|replace)State/); assert.match(page, /navigate\(/); } assert.match(museum, /returnTo: \{ href: address/);
  const home = new URL("scripts/royal-books/world/", root), code = readdirSync(home).filter(n => /\.(jsx?|css)$/.test(n)).map(n => readFileSync(new URL(n, home), "utf8")).join("\n"); assert.doesNotMatch(code, /supabase|https?:|localStorage|sessionStorage|Times|Georgia|Frank Ruhl|serif;/i);
  for (const page of ["App2029.jsx", "main2029.jsx", "pages/RoyalLibrary2029Page.jsx", "pages/AhavatRoyalBook2029Page.jsx"].filter(name => existsSync(new URL(`src/${name}`, root)))) assert.doesNotMatch(read(`src/${page}`), /royal-books/);
});
