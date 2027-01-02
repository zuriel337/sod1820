// The library of the royal books and the pages of Ahavat Torah at their public addresses.
import assert from "node:assert/strict";
import test from "node:test";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { AHAVAT_BOOK_METADATA, AHAVAT_BOOK_PATH, AHAVAT_MUSEUM_METADATA, AHAVAT_MUSEUM_PATH, AHAVAT_PARTS, ahavatPart, ahavatPartHref, ahavatPartMetadata } from "../src/data/ahavatParts2029.js";
import { AHAVAT_PART_WORDS } from "../src/data/ahavatPartsWords2029.js";
import { getAllBookReaderManifests } from "../src/data/bookReader2029.js";
import { characterOf, LIBRARY_METADATA, LIBRARY_NEW_SHELF, shelvesFor, LIBRARY_TANAKH } from "../src/data/royalLibrary2029.js";
import { bookIsOpen2029 } from "../src/lib/bookOpen2029.js";
import { bookFlag, BOOK_REGISTRATIONS } from "../src/data/bookRegistrations2029.js";
import { PUBLIC_READING_PROFILE_ID, publicReadingPath } from "../src/lib/publicReadingRelease2029.js";

const root = new URL("../", import.meta.url), read = path => readFileSync(new URL(path, root), "utf8");

test("every public address of the royal books is known to the router and to the release", () => {
  for (const path of ["/books", AHAVAT_BOOK_PATH, AHAVAT_MUSEUM_PATH, ...AHAVAT_PARTS.map(part => ahavatPartHref(part.id))]) assert.equal(publicReadingPath(path), "public", path);
  const app = read("src/App2029.jsx"); // The parts live under the one address of the book: the hosting file already sends all of /book/… to the 2029 document.
  assert.ok(app.includes('<Route path="/book/:slug" element={<BooksEntry2029 />}><Route path="*" /></Route>')); assert.match(app, /lazy\(\(\) => import\("\.\/pages\/RoyalBooks2029Page\.jsx"\)\)/);
  assert.equal(ahavatPart("no-such-part"), null); assert.equal(new Set(AHAVAT_PARTS.map(part => part.id)).size, 60);
});

test("a page, a part and the library have a title, a description and an address of their own", () => {
  const all = [LIBRARY_METADATA, AHAVAT_BOOK_METADATA, AHAVAT_MUSEUM_METADATA, ...AHAVAT_PARTS.map(part => ahavatPartMetadata(part, AHAVAT_PART_WORDS[part.id].map(([, name]) => name)))];
  for (const key of ["title", "description", "path"]) assert.equal(new Set(all.map(item => item[key])).size, all.length, key);
  for (const item of all) { assert.ok(item.title.length <= 75, item.title); assert.ok(item.description.length >= 40 && item.description.length <= 200, `${item.description.length} ${item.description}`); assert.match(item.path, /^\/book/); }
  for (const item of [LIBRARY_METADATA, AHAVAT_BOOK_METADATA]) assert.ok(existsSync(new URL(`public${item.image}`, root)), item.image);
});

test("a new book finds a shelf and a sign by its manifest alone", () => {
  const slugs = getAllBookReaderManifests().map(book => book.slug), today = shelvesFor(slugs), later = shelvesFor([...slugs, "a-new-book"]);
  assert.deepEqual(today.flatMap(shelf => shelf.books).sort(), [...slugs].sort()); assert.ok(!today.some(shelf => shelf.id === LIBRARY_NEW_SHELF.id));
  assert.deepEqual(later.find(shelf => shelf.id === LIBRARY_NEW_SHELF.id).books, ["a-new-book"]); assert.deepEqual(later.filter(shelf => shelf.id !== LIBRARY_NEW_SHELF.id), today);
  const nature = characterOf({ slug: "a-new-book", title: "ספר חדש", introduction: "ספר שנכנס עכשיו לספרייה.", pdfPages: 10 }); assert.ok(nature.sign && nature.line && nature.door);
});

test("the gate opens with a still in each light and size, and three.js is read only when the walk is asked for", () => {
  const stills = readdirSync(new URL("src/components/books2029/royal/walk/stills/", root)).sort();
  assert.deepEqual(stills, ["shelf", "book"].flatMap(name => ["dark", "light", "parchment"].flatMap(light => ["t", "w"].map(size => `${name}-${light}-${size}.webp`))).sort());
  const gate = read("src/components/books2029/royal/walk/RoyalGate2029.jsx"); assert.match(gate, /import\("\.\/walkScene\.js"\)/); assert.doesNotMatch(gate, /from "\.\/walkScene\.js"|from "three"/);
  for (const page of ["RoyalLibrary2029Page", "AhavatEntrance2029Page", "AhavatPart2029Page", "RoyalBooks2029Page"]) assert.doesNotMatch(read(`src/pages/${page}.jsx`), /from "three"|walkScene/, page);
});

test("the books come first, each at one place, and what stands between them has a tab of its own", () => {
  const page = read("src/pages/RoyalLibrary2029Page.jsx"), ties = read("src/components/books2029/royal/library/LibraryRelations.jsx"), shelf = read("src/components/books2029/royal/library/BookOnShelf.jsx");
  // A link to a subject that was shared before the tab existed still leads to that subject.
  assert.match(page, /asked\.get\("view"\) === "relations" \|\| \(!asked\.has\("view"\) && asked\.has\("subject"\)\)/); assert.match(page, /onSubject=\{subject => pick\(\{ subject, view: "relations" \}\)\}/);
  assert.match(page, /LibraryRelations = lazy\(\(\) => import/); assert.doesNotMatch(page, /RoyalLeaves2029|LIBRARY_RELATIONS|hall\.floor/);
  for (const part of ["arh29-topics", "RoyalLeaves2029 manifest", "arh29-printed", "arh29-waiting", "LIBRARY_SOURCE_NOTES", "LIBRARY_RELATIONS.map", "arh29-rooms", "arh29-floor"]) assert.ok(ties.includes(part), part);
  // The book on the lectern is not repeated on its shelf, and no book is named by the page.
  assert.match(page, /shelf\.books\.filter\(name => name !== lead\)/); for (const slug of getAllBookReaderManifests().map(book => book.slug)) assert.ok(!page.includes(slug) && !shelf.includes(slug), slug);
  // One book on a shelf is one component, in the library and in the Hall.
  for (const file of ["src/pages/RoyalLibrary2029Page.jsx", "src/components/heichal/royal20/Sources.jsx"]) { assert.match(read(file), /<BookOnShelf /, file); assert.doesNotMatch(read(file), /<BookCover /, file); }
});

test("each of the twenty-four books has one place, and none of them is a door", () => {
  const books = LIBRARY_TANAKH.flatMap(([, list]) => list), page = read("src/pages/RoyalLibrary2029Page.jsx");
  assert.deepEqual(LIBRARY_TANAKH.map(([part, list]) => [part, list.length]), [["תורה", 5], ["נביאים", 8], ["כתובים", 11]]); assert.equal(new Set(books.map(([id]) => id)).size, 24); assert.equal(new Set(books.map(([, name]) => name)).size, 24);
  assert.match(page, /<li key=\{id\}><span>\{name\}<\/span><\/li>/); assert.match(page, /state\["product:books:tanakh"\]/);
});

test("a book that is not open shows its preparation, and its scan is not offered", () => {
  const page = read("src/pages/RoyalLibrary2029Page.jsx"), ties = read("src/components/books2029/royal/library/LibraryRelations.jsx");
  assert.match(ties, /data-action-id="books.map" onClick=\{\(\) => onBook\(name\)\}/, "a book in the map of the pages leads to its place on the shelf");
  // An admin meets what a reader meets. The scan of a closed book, what is still missing and the desk are asked for by name (`manage`), and only an admin has it.
  assert.match(page, /opened = name => Boolean\(of\(name\)\?\.open\), readable = name => manage \|\| opened\(name\)/); assert.match(page, /manage = isAdmin && asked\.has\("manage"\)/);
  assert.match(page, /if \(readable\(name\)\) setLeaf/); assert.match(page, /\{leaf && readable\(leaf\[0\]\)/); assert.match(page, /waits = manage \? intakeGaps\(book\)\.open : \[\]/);
  assert.match(ties, /onPage=\{readable\(name\) \? page => onPage\(name, page\) : null\}/); assert.match(ties, /&& readable\(r\.name\)\)/); assert.match(ties, /slugs\.filter\(name => readable\(name\) && here/); assert.doesNotMatch(ties, /isAdmin/);
  assert.match(page, /הספר בהכנה\. הקריאה בו תיפתח כשההכנה תושלם\./);
  // The head of the library and the walk obey the same switch: a closed book has no door there either.
  assert.match(ties, /inside = readable\("ahavat-torah"\), Stone = inside \? Link : "a"/); assert.match(page, /lead = FLAGSHIP_BOOK && opened\(FLAGSHIP_BOOK\) \? FLAGSHIP_BOOK : null/); assert.match(page, /\{lead \? <>[\s\S]{0,260}className="r29-btn is-primary arg29-main" to=\{bookDoor\(lead, true\)\}>/); assert.match(page, /bookOpen=\{Boolean\(lead\)\}/);
  assert.match(read("src/components/books2029/royal/walk/RoyalGate2029.jsx"), /const atBook = bookOpen && stop === 4/);
});

// Before this, a book named by its address (/book/<a book in preparation>) moved the whole shelf under the reader when its count arrived: 0.12 to 0.20 on a phone.
test("the place of the count and of the pages is kept before they are read, and a count still being read is not said to be missing", () => {
  const page = read("src/pages/RoyalLibrary2029Page.jsx"), line = read("src/components/products2029/ProductProgress2029.jsx");
  assert.match(page, /size="stage" waiting=\{reading\}/); assert.match(read("src/components/books2029/royal/library/BookOnShelf.jsx"), /\{progressWords\(product, waiting, manage\)\}/); assert.match(read("src/components/books2029/royal/library/LibraryRelations.jsx"), /`לא נמצא, מתוך \$\{pages\(book\.pdfPages\)\}`/);
  assert.match(line, /waiting && state\?\.label === UNMEASURED \? "בהכנה"/); assert.match(line, /work\.percent === null && waiting\) return <div className="pp29"[^>]*aria-busy="true"/);
  assert.match(read("src/components/books2029/royal/royalReading2029.css"), /\.arr29-side\{position:static;max-height:none;min-height:45px;/);
});

test("each part is read from its own file, every passage has an address, and the one share component carries it", () => {
  const page = read("src/pages/AhavatPart2029Page.jsx"); assert.match(page, /import ShareActions from "\.\.\/components\/ShareActions\.jsx"/); assert.doesNotMatch(page, /commentary\.json|navigator\.share/);
  for (const part of AHAVAT_PARTS) { const data = JSON.parse(read(`public/book-data/ahavat-torah/${part.id}.json`)); assert.equal(data.part, part.id); const ids = (data.items || data.pages).map(item => item.id || `p${item.page}`); assert.equal(new Set(ids).size, ids.length, part.id); assert.ok(ids.length, part.id); }
});

// One server document for each address, read through the real metadata owner with a stand-in for the database.
const BOOK_ROW = { id: "x", type: "book", label: "אהבת תורה", description: "ספר", identity_key: "k", is_active: true, book_slug: "ahavat-torah", source_ref_prefixes: [], identity_tiers: {} };
async function documentOf(path, { search = "", rows = [BOOK_ROW], flags = [], broken = false } = {}) {
  const { default: handler } = await import("../api/og.js"), { firstWordsHtml2029 } = await import("../public-reading-deploy/first-words.js"), real = globalThis.fetch; let status = 200, html = "", words = null;
  globalThis.fetch = async url => { if (broken) throw new Error("source down"); return { ok: true, status: 200, headers: new Headers(), json: async () => (String(url).includes("/site_flags") ? flags : String(url).includes("/nodes") ? rows : []) }; };
  try {
    await handler({ url: `/api/og?path=${path}`, headers: { host: "sod1820.co.il" }, query: { path, crawler: "search" }, publicFoundationPreview: true, publicReadingRelease: PUBLIC_READING_PROFILE_ID, publicReadingProductionArtifact: true, publicReadingSearch: search, publicRequestedPath: path, publicReadingFirstWords: facts => { words = facts; } },
      { setHeader() {}, status(code) { status = code; return this; }, send(value) { html = String(value); } });
  } finally { globalThis.fetch = real; }
  const get = pattern => html.match(pattern)?.[1]?.replace(/&quot;/g, '"').replace(/&amp;/g, "&"); return { status, words: words ? firstWordsHtml2029(words) : "", title: get(/<title>([^<]*)/), description: get(/name="description" content="([^"]*)/), robots: get(/name="robots" content="([^"]*)/), canonical: get(/canonical" href="([^"]*)/), image: get(/og:image" content="([^"]*)/), ld: JSON.parse(get(/ld\+json">(.*?)<\/script>/) || "null") };
}

test("the server document of every royal address says what the page says, and is open to search", async () => {
  for (const [path, meta] of [["/books", LIBRARY_METADATA], [AHAVAT_BOOK_PATH, AHAVAT_BOOK_METADATA], [AHAVAT_MUSEUM_PATH, AHAVAT_MUSEUM_METADATA], ...AHAVAT_PARTS.map(part => [ahavatPartHref(part.id), { ...ahavatPartMetadata(part, AHAVAT_PART_WORDS[part.id].map(([, name]) => name)), image: AHAVAT_BOOK_METADATA.image }])]) {
    const page = await documentOf(path); assert.equal(page.status, 200, path); assert.match(page.robots, /^index, follow/, path);
    assert.deepEqual([page.title, page.description, page.canonical, page.image], [`${meta.title} · סוד 1820`, meta.description, `https://sod1820.co.il${meta.path}`, `https://sod1820.co.il${meta.image}`], path);
    assert.match(page.words, /<h1>/, path); assert.ok(Buffer.byteLength(page.words) <= 24000, path); assert.match(page.words, /href="\/book/, path);
  }
  const chapter = await documentOf(ahavatPartHref("bereshit")); assert.equal(chapter.ld["@graph"][0]["@type"], "Chapter"); assert.equal(chapter.ld["@graph"][0].isPartOf["@type"], "Book"); assert.match(chapter.words, /<h2 id="p46-R2">/);
});

test("a link that was shared before leads where it led, an unknown part is not found, and a source that is down hides nothing", async () => {
  assert.match((await documentOf("/books", { search: "q=זוהר" })).title, /^ספרים ומקורות/); assert.match((await documentOf(AHAVAT_BOOK_PATH, { search: "page=5" })).title, /^אהבת תורה · סוד 1820/);
  const shared = await documentOf(AHAVAT_BOOK_PATH, { search: "utm_source=whatsapp" }); assert.equal(shared.canonical, `https://sod1820.co.il${AHAVAT_BOOK_PATH}`); assert.match(shared.robots, /^index/);
  const unknown = await documentOf(`${AHAVAT_BOOK_PATH}/nope`); assert.deepEqual([unknown.status, /^noindex/.test(unknown.robots), unknown.words], [404, true, ""]);
  assert.equal((await documentOf(AHAVAT_BOOK_PATH, { rows: [] })).status, 404); const down = await documentOf(AHAVAT_BOOK_PATH, { broken: true }); assert.deepEqual([down.status, /^index/.test(down.robots)], [200, true]);
});

test("one flag opens and closes the reading of a book, for the page and the server alike", async () => {
  const flag = (key, enabled) => [{ key, enabled, mode: "all" }], open = (slug, rows) => bookIsOpen2029(slug, async () => rows);
  assert.deepEqual(await Promise.all(BOOK_REGISTRATIONS.map(async item => ((await open(item.surfaceId.slice("product:book:".length), [])) ? item.surfaceId : null))).then(list => list.filter(Boolean)), ["product:book:ahavat-torah"], "without an answer only the released book is open");
  assert.equal(await bookIsOpen2029("ahavat-torah", async () => { throw new Error("down"); }), true); assert.equal(await open("no-such-book", []), false);
  assert.equal(await open("sefer-habahir", flag("lock_book_sefer_habahir", false)), Boolean(BOOK_REGISTRATIONS.find(item => item.surfaceId === "product:book:sefer-habahir").product.approval), "an open flag opens only an approved book"); assert.equal(await open("sefer-habahir", flag("lock_book_ahavat_torah", false)), false);
  const shut = flag("lock_book_ahavat_torah", true); assert.equal(await open("ahavat-torah", shut), false);
  const page = await documentOf(AHAVAT_BOOK_PATH, { flags: shut }); assert.match(page.robots, /^noindex/); assert.equal(page.words, "");
  // Every page inside the book stands behind the same gate, and the router names no page of the book beside it.
  const gate = read("src/components/books2029/royal/BookGate2029.jsx"); assert.match(gate, /if \(isAdmin \|\| !book \|\| book\.open\) return children;/); assert.match(gate, /loading \|\| asking \?[\s\S]{0,260}: <Navigate replace to=\{`\/books\?shelf=\$\{slug\}`\} \/>/);
  for (const name of ["AhavatEntrance2029Page", "AhavatPart2029Page", "AhavatRoyalBook2029Page"]) assert.match(read(`src/pages/${name}.jsx`), new RegExp(`export default function ${name}\\([^)]*\\) \\{ return <BookGate2029 slug="ahavat-torah">`), name);
  // The reader stands behind the state of the book that the address names, so a book in preparation leads to its shelf and never to a closed page.
  const reader = read("src/pages/BookReader2029Page.jsx"); assert.match(reader, /const \{ slug, "\*": rest = "" \} = useParams\(\), place = rest\.replace\([^)]*\), book = getBookReaderManifest\(slug\);/);
  assert.match(reader, /return <BookGate2029 slug=\{slug\}>\{book\?\.intake\?\.parts \? <Part [^>]*\/> : place \? <PartAddress [^>]*\/> : <Printed kind="books" \/>\}<\/BookGate2029>;/, "the words by parts and the reader of the print both stand behind the gate");
  assert.match(reader, /Part = lazy\(\(\) => import\("\.\/BookPartPage\.jsx"\)\), Printed = lazy\(\(\) => import\("\.\/PublicLibraryContinuity2029Page\.jsx"\)\);/);
  assert.match(read("src/App2029.jsx"), /if \(!isAdmin \|\| loading \|\| !slug\) return <Locked flag="lock_books" homeHref="\/2029"><RoyalBooks2029Page \/><\/Locked>;/);
  assert.match(read("src/pages/RoyalBooks2029Page.jsx"), /search === "\?view=desk" && isAdmin && !loading \? <Desk \/>/, "the desk opens for an admin only");
});

test("the words of the server are the words of the parts, and no page carries them", () => {
  for (const part of AHAVAT_PARTS) { const data = JSON.parse(read(`public/book-data/ahavat-torah/${part.id}.json`)); assert.deepEqual(AHAVAT_PART_WORDS[part.id].map(([id]) => id), (data.items || data.pages).map(item => item.id || `p${item.page}`)); }
  const users = readdirSync(new URL("src/", root), { recursive: true }).filter(name => /\.jsx?$/.test(name) && /ahavatPartsWords2029/.test(read(`src/${name}`))); assert.deepEqual(users, ["lib/royalBookDocument2029.js"]);
});

test("the books read the shared colours from their one owner and keep no copy of them", () => {
  for (const file of ["src/components/books2029/royal/royalMuseum2029.css", "src/components/books2029/royal/royalReading2029.css", "src/components/books2029/royal/library/royalLibrary2029.css", "scripts/royal-books/gates/gates.css", "scripts/royal-books/walk/back.css"])
    assert.ok(!/#(0d1546|f2c868)\b/i.test(read(file)), `${file} keeps its own copy of a shared colour`);
});

test("a reader is told whether a book can be read, and the percentages belong to the managing view (ZURIEL 29.12.2026)", () => {
  const page = read("src/pages/RoyalLibrary2029Page.jsx"), line = read("src/components/products2029/ProductProgress2029.jsx"), shelf = read("src/components/books2029/royal/library/BookOnShelf.jsx");
  assert.match(page, /\{manage && product && <ProductProgress2029/); assert.match(page, /waiting=\{reading\} manage=\{manage\}/); assert.match(page, /progressWords\(tanakh, true, manage\)/);
  assert.match(line, /state\.parent === "product:books" && !isAdmin\) return <p className="pp29-none">\{progressWords\(state, waiting, false\)\}/, "the entrance of a book and the news of the palace as well");
  assert.match(shelf, /manage = false/); assert.match(shelf, /done = manage \? \(product\?\.work\.percent \?\? 0\) \/ 100 : product\?\.open \? 1 : 0/);
  assert.doesNotMatch(LIBRARY_METADATA.description, /%|כמה מההכנה/); assert.doesNotMatch(read("src/components/heichal/royal20/Sources.jsx"), /manage/);
});
