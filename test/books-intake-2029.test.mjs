// One standard for every book of the library (journal 793b04e1): the record a book is received with, its shelf, its door and a place inside it.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { getAllBookReaderManifests } from "../src/data/bookReader2029.js";
import { bookDoor, bookEntranceMetadata, bookPlace, booksInWords, intakeGaps, isBookEntrance, printedPage } from "../src/data/bookIntake.js";
import { inspectProduct } from "../src/lib/productAcceptance2029.js";
import { BOOK_REGISTRATIONS } from "../src/data/bookRegistrations2029.js";
import { BOOK_ACCEPTANCE, FLAGSHIP_BOOK } from "../src/data/bookAcceptance2029.js";
import { LIBRARY_METADATA, LIBRARY_NEW_SHELF, LIBRARY_SHELVES, shelvesFor } from "../src/data/royalLibrary2029.js";
import { royalBookDocument2029 } from "../src/lib/royalBookDocument2029.js";
import { keepBookPage, keepBookPlace, readBookPage, readBookPlace, readBookSpot, splitPlace } from "../src/lib/bookReadingPlace2029.js";
import { placeAt, stillThere } from "../src/lib/useReadingPlace.js";

const root = new URL("..", import.meta.url), read = file => readFileSync(new URL(file, root), "utf8"), BOOKS = getAllBookReaderManifests(), SHELVES = LIBRARY_SHELVES.map(shelf => shelf.id), of = slug => BOOKS.find(book => book.slug === slug);

test("every book was received by the whole standard, and what is not known about it is said", () => {
  for (const book of BOOKS) assert.deepEqual(intakeGaps(book, SHELVES).missing, [], book.slug);
  assert.equal(new Set(BOOKS.map(book => book.intake.identity)).size, BOOKS.length, "one identity for one source");
  // Reading is not opened over an open question.
  for (const book of BOOKS.filter(item => BOOK_ACCEPTANCE[item.slug]?.open)) assert.deepEqual(intakeGaps(book, SHELVES).open, [], book.slug);
  assert.match(intakeGaps(of("maamar-esther"), SHELVES).open.join(), /56, 57, 60 ו־61 .*לא חובר לשאר המחקר/);
});

test("a book that lacks part of the standard is named, and never passes in silence", () => {
  const book = of("sefer-habahir"), { intake } = book, without = change => intakeGaps({ ...book, ...change }, SHELVES).missing;
  assert.deepEqual(without({ intake: null }), ["זהות מקור", "מקום על המדף", "מהדורה", "מה לא ידוע על המהדורה"]);
  assert.deepEqual(without({ author: "" }), ["מחבר"]);
  assert.deepEqual(without({ chapters: book.chapters.slice(1) }), ["חלקים שמכסים את כל העמודים"]);
  assert.deepEqual(without({ intake: { ...intake, shelf: ["nowhere", 1] } }), ["מקום על המדף"]);
  assert.deepEqual(without({ intake: { ...intake, edition: { ...intake.edition, status: "open", open: "" } } }), ["מה לא ידוע על המהדורה"]);
  assert.deepEqual(without({ intake: { ...intake, printed: [{ from: 5, to: 44, first: 1 }, { from: 40, to: 48, first: 41 }] } }), ["מספור הדפוס"]);
});

test("the shelf is read from the records, each book once, and a book without a shelf still stands", () => {
  assert.deepEqual(LIBRARY_SHELVES.map(shelf => [shelf.id, ...shelf.books]), [["flagship", "ahavat-torah"], ["foundation", "sefer-yetzirah", "sefer-habahir", "sefer-raziel-hamalach", "sefer-hapliah"], ["wisdom", "daat-tevunot", "maamar-esther"], ["mind", "bentov-brief-tour-higher-consciousness"]]);
  assert.deepEqual(LIBRARY_SHELVES.flatMap(shelf => shelf.books).sort(), BOOKS.map(book => book.slug).sort());
  assert.deepEqual(shelvesFor([...BOOKS.map(book => book.slug), "a-new-book"]).at(-1), { ...LIBRARY_NEW_SHELF, books: ["a-new-book"] });
  const page = read("src/data/royalLibrary2029.js"); assert.doesNotMatch(page.slice(page.indexOf("LIBRARY_SHELVES"), page.indexOf("LIBRARY_CHARACTER")), /books: \["/, "the order is written in one place");
});

test("one rule for the door of a book, in the library, in the Hall and in the server's document", async () => {
  assert.equal(bookDoor("x", true), "/book/x"); assert.equal(bookDoor("x", false), "/books?shelf=x");
  assert.ok(isBookEntrance("?walk=4&utm_source=a") && !isBookEntrance("?page=6") && isBookEntrance("", "#contents") && !isBookEntrance("", "#ds01") && !isBookEntrance("?view=desk"));
  const hrefs = (await royalBookDocument2029("/books")).words.sections[0].items.map(item => item.href);
  assert.deepEqual(hrefs, BOOKS.map(book => bookDoor(book.slug, Boolean(BOOK_ACCEPTANCE[book.slug]?.open))));
  const library = read("src/pages/RoyalLibrary2029Page.jsx"), hall = read("src/components/heichal/royal20/Sources.jsx"), router = read("src/pages/RoyalBooks2029Page.jsx");
  // An admin meets the same door as everyone; the desk is a second, named way.
  assert.ok(library.includes("{isOpen && <Link className=\"r29-btn is-primary arh29-door\" to={bookDoor(name, isOpen)}>")); assert.doesNotMatch(library, /=== "ahavat-torah"/);
  assert.ok(hall.includes("to={bookDoor(book.slug,isOpen(book.slug))}")); assert.doesNotMatch(hall, /export const bookDoor/);
  assert.doesNotMatch(router, /[!=]== "ahavat-torah"/, "a book with pages of its own is a record, not a condition");
  const desk = read("src/components/books2029/royal/BookDesk.jsx"); assert.match(desk, /if \(view === "reader" \|\| \(open && view !== "desk"\)\) return children;/); assert.ok(isBookEntrance("?view=reader")); assert.match(desk, /registered === false \? <Navigate replace to=\{bookDoor\(slug, false\)\} \/> : desk/);
});

test("a book without rooms of its own has one entrance, behind the gate of the books", () => {
  const page = read("src/pages/BookEntrancePage.jsx"); assert.match(page, /<BookGate2029 slug=\{slug\}><BookEntrance key=\{slug\} slug=\{slug\} \/><\/BookGate2029>/);
  for (const book of BOOKS) { assert.doesNotMatch(page, new RegExp(book.slug)); const meta = bookEntranceMetadata(book); assert.ok(meta.title.startsWith(book.title) && meta.path === `/book/${book.slug}`); }
  const shelf = new Map(); const store = { getItem: key => shelf.get(key) ?? null, setItem: (key, value) => shelf.set(key, value) };
  assert.equal(readBookPage("sefer-habahir", 48, store), null); keepBookPage("sefer-habahir", 30, store); assert.equal(readBookPage("sefer-habahir", 48, store), 30); assert.equal(readBookPage("sefer-habahir", 20, store), null);
});

test("a place inside a book says the scan and the print apart, as they were read on the page", () => {
  const print = (slug, page) => printedPage(of(slug), page)?.label ?? null;
  assert.deepEqual([6, 40, 43, 44, 46, 99].map(page => print("ahavat-torah", page)), ["עמוד 1 בחלק א׳", "עמוד 35 בחלק א׳", "עמוד 38 בחלק א׳", null, "עמוד 1 בחלק ב׳", "עמוד 54 בחלק ב׳"]);
  assert.deepEqual([4, 5, 44, 45].map(page => print("sefer-habahir", page)), [null, "עמוד 1", "עמוד 40", null]);
  assert.deepEqual([10, 60, 178, 180, 240, 327].map(page => print("sefer-hapliah", page)), ["דף א׳ ע״א במניין ראשון", "דף כ״ו ע״א במניין ראשון", "דף פ״ה ע״א במניין ראשון", "דף א׳ ע״א במניין שני", "דף ל״א ע״א במניין שני", "דף ע״ד ע״ב במניין שני"]);
  assert.deepEqual([5, 21, 41, 47, 61, 81, 89].map(page => print("sefer-raziel-hamalach", page)), ["ג", "יא", "כא", "כד", "לא", "מא", "מה"].map(x => `דף ${x.length > 1 ? `${x.slice(0, -1)}״${x.slice(-1)}` : `${x}׳`} ע״א`));
  // Four printed pages are not in this scan, so the numbering jumps twice.
  assert.deepEqual([9, 63, 64, 65, 66, 84].map(page => print("maamar-esther", page)), ["עמוד 1", "עמוד 55", "עמוד 58", "עמוד 59", "עמוד 62", "עמוד 80"]);
  // The numbering starts again at the title page of the commentary of the Gra.
  assert.deepEqual([4, 5, 31, 152, 153, 203, 216, 217].map(page => print("sefer-yetzirah", page)), [null, "עמוד 1 במניין ראשון", "עמוד 27 במניין ראשון", "עמוד 148 במניין ראשון", "עמוד 1 במניין שני", "עמוד 51 במניין שני", "עמוד 64 במניין שני", null]);
  assert.equal(printedPage({ intake: { printed: [] } }, 203), null, "a numbering that was not looked at is not guessed");
  assert.deepEqual(bookPlace("ahavat-torah", 40, 42), { slug: "ahavat-torah", source: "book:hebrewbooks:5635", title: "אהבת תורה", edition: of("ahavat-torah").intake.edition.line, page: 40, to: 42, locator: "p40-42", chapter: "letters", printed: "עמוד 35 בחלק א׳", label: "אהבת תורה, עמודים 40–42 בסריקה (עמוד 35 בחלק א׳ בדפוס)", href: "/book/ahavat-torah?page=40" });
  assert.equal(bookPlace("no-such-book", 1), null); assert.equal(bookPlace("sefer-habahir", 999).page, 48);
});

test("nothing counts the books by hand, and the library leads with the book that was accepted", () => {
  assert.equal(booksInWords(BOOKS.length), "שמונה ספרים"); assert.deepEqual([1, 2, 11].map(booksInWords), ["ספר אחד", "שני ספרים", "11 ספרים"]);
  assert.ok(LIBRARY_METADATA.description.startsWith("שמונה ספרים על מדף אחד")); assert.equal(FLAGSHIP_BOOK, "ahavat-torah");
  for (const file of ["src/pages/RoyalLibrary2029Page.jsx", "src/components/heichal/royal20/Sources.jsx", "src/components/heichal/royal20/map.js", "src/data/productRegistrations2029.js", "src/components/books2029/royal/walk/words.js"]) assert.doesNotMatch(read(file), /שמונה ספר/, file);
});

test("the edition of a scan is the one the page texts were read from", () => {
  for (const book of BOOKS) { const file = `public${book.pageTextUrl}`; assert.ok(existsSync(new URL(file, root)), file); const text = JSON.parse(read(file)); assert.equal(text.pages.length, book.pdfPages, book.slug); assert.equal(text.source_identity, book.intake.identity, book.slug); }
});

test("the library that made a scan is named with a door to its record, by one component, and a scan without a record says so", () => {
  for (const { slug, intake: { edition } } of BOOKS) {
    if (edition.record) { assert.match(edition.record.url, /^https:\/\//, slug); assert.ok(edition.record.url.endsWith(edition.record.id), slug); }
    else assert.ok(edition.typed || edition.open, `${slug}: a scan without a record is an open question`);
  }
  for (const file of ["src/pages/BookEntrancePage.jsx", "src/pages/BookPartPage.jsx", "src/pages/RoyalLibrary2029Page.jsx", "src/components/books2029/royal/RoyalSource2029.jsx"]) { assert.match(read(file), /<EditionLine edition=/, file); assert.doesNotMatch(read(file), /edition\.scan/, file); }
});

test("a year that the library only estimates is never said as the year of the print", () => {
  const book = of("sefer-yetzirah"), { edition } = book.intake;
  assert.match(edition.open, /הספרייה משערת: סביב 1884/);
  assert.doesNotMatch(JSON.stringify([bookEntranceMetadata(book), bookPlace(book, 31), { ...book, intake: { ...book.intake, edition: { ...edition, open: "" } } }]), /1884/);
});

test("an address of a book that has no record is asked from the public sources, and never opens an empty entrance", () => {
  const page = read("src/pages/BookEntrancePage.jsx");
  assert.match(page, /return getBookReaderManifest\(slug\) \? <BookGate2029 slug=\{slug\}><BookEntrance [^>]*\/><\/BookGate2029> : <PublicSources \/>;/);
});

test("what a book is tied to in the tree is written in its own record and reaches its registration, and a book without a tie says nothing", () => {
  const product = slug => BOOK_REGISTRATIONS.find(item => item.surfaceId === `product:book:${slug}`).product;
  assert.deepEqual(product("ahavat-torah").subjects, ["number:1820"]);
  for (const book of BOOKS.filter(book => !book.intake.subjects.length)) assert.equal("subjects" in product(book.slug), false, book.slug);
});

test("a tie that is not one of the tree's own forms is refused by the product record", () => {
  const { product } = BOOK_REGISTRATIONS.find(item => item.surfaceId === "product:book:ahavat-torah");
  assert.deepEqual(inspectProduct(product), []);
  for (const subjects of [[], ["book:ahavat-torah"], ["number:0"], "number:1820"]) assert.equal(inspectProduct({ ...product, subjects }).length, 1);
});

test("a long name of a book breaks into lines, whatever order the style files arrive in", () => {
  const entrance = read("src/components/books2029/royal/bookEntrance.css");
  assert.match(entrance, /\.arb29 \.bke \.arb29-title\{white-space:normal/, "stronger than the one-line title of the rooms (.arb29 .arb29-title)");
  assert.equal(entrance.match(/\.arb29 \.bke \.arb29-title\{/g).length, 2);
});

test("the address of a part opens the part, not the entrance of the book, and carries no desk", () => {
  const router = read("src/pages/RoyalBooks2029Page.jsx");
  assert.match(router, /!part && isBookEntrance\(search, hash\) \? <Door \/> : <Reader \/>;\n  if \(part\) return page;/);
});

test("the link to the contents opens the entrance of the book at its contents, in both entrances", () => {
  for (const file of ["src/pages/AhavatEntrance2029Page.jsx", "src/pages/BookEntrancePage.jsx"]) { assert.match(read(file), /^ {2}useContentsPlace\(\);$/m, file); assert.match(read(file), /id="contents"/, file); }
  assert.match(read("src/pages/AhavatPart2029Page.jsx"), /AHAVAT_BOOK_PATH\}#contents/);
  assert.match(read("src/components/books2029/royal/royalReading2029.css"), /^\.arr29-contents\[id\]\{scroll-margin-top:90px\}$/m);
});

test("a browser that refuses its storage still reads the book", () => {
  const own = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", { configurable: true, get() { throw new DOMException("off", "SecurityError"); } });
  try {
    assert.equal(readBookPlace("ahavat-torah"), null); assert.equal(readBookPage("sefer-yetzirah", 220), null);
    assert.doesNotThrow(() => { keepBookPlace("ahavat-torah", "noach"); keepBookPage("sefer-yetzirah", 31); });
  } finally { if (own) Object.defineProperty(globalThis, "localStorage", own); else delete globalThis.localStorage; }
});

test("the place of a reader is the passage they stood at, and a place that was kept before still opens", () => {
  const bag = new Map(), store = { getItem: k => bag.get(k) ?? null, setItem: (k, v) => bag.set(k, v) };
  keepBookPage("a-book", 85, store, "judgment", "s167"); assert.equal(readBookPage("a-book", 99, store), 85); assert.deepEqual(readBookSpot("a-book", store), { part: "judgment", at: "s167" });
  keepBookPage("a-book", 61, store, "judgment"); assert.deepEqual(readBookSpot("a-book", store), { part: "judgment", at: "" });
  // The reader of the pages keeps a page alone, and so did every visit before: no passage is made up for it.
  keepBookPage("a-book", 30, store); assert.equal(readBookPage("a-book", 99, store), 30); assert.deepEqual(readBookSpot("a-book", store), { part: "", at: "" });
  keepBookPlace("a-book", "bereshit", store); assert.deepEqual(splitPlace(readBookPlace("a-book", store)), { part: "bereshit", at: "" });
  keepBookPlace("a-book", "bereshit", store, "p40-R2"); assert.deepEqual(splitPlace(readBookPlace("a-book", store)), { part: "bereshit", at: "p40-R2" });
  for (const bad of [null, "", "two words", "a#b#c", "<b>"]) assert.deepEqual(splitPlace(bad), { part: "", at: "" });
  assert.equal(placeAt([-900, -40, 120, 700]), 2); assert.equal(placeAt([260, 900]), -1); assert.equal(placeAt([]), -1);
  assert.ok(stillThere(90)); assert.ok(!stillThere(700)); assert.ok(!stillThere(-300)); assert.ok(stillThere(600, { atEnd: true, screen: 780 })); assert.ok(!stillThere(900, { atEnd: true, screen: 780 }));
});
