// The lock of all the books (lock_books) closes every book, whatever its own flag says, in every place that speaks of a book; and the light list of the
// Home knows a book as a book (ZURIEL 2.1.2027, integration of #1953 with the packages of the books; work_log 07192b54, 215e824a).
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import { recordApprovals } from "./helpers/bookApprovals337.mjs";

registerHooks({ load: (url, context, next) => next(url, url.endsWith(".json") ? { ...context, importAttributes: { type: "json" } } : context) });
recordApprovals({ "daat-tevunot": true });
const { BOOK_NEWS_FACTS } = await import("../src/data/bookNewsFacts2029.js");
const { ALL_PRODUCT_REGISTRATIONS, BOOK_REGISTRATIONS, bookFlag, bookProductId } = await import("../src/data/bookRegistrations2029.js");
const { bookNews } = await import("../src/lib/bookNews2029.js");
const { bookIsOpen2029, openBooks2029 } = await import("../src/lib/bookOpen2029.js");
const { projectProducts } = await import("../src/lib/productLifecycle2029.js");
const { opening } = await import("../src/lib/productNews2029.js");
const { roomOpen } = await import("../src/components/heichal/royal20/destinations.js");
const { buildKingdom } = await import("../src/lib/palaceNav2029/palaceMap.js");
const { fetchPublicLibraryItem2029 } = await import("../src/lib/research/publicLibraryContinuity2029.js");
const { siteSearchBooks } = await import("../src/lib/research/siteSearch2029.js");
const { bookStates } = await import("./helpers/bookStates337.mjs");

const AHAVAT = "ahavat-torah", DAAT = "daat-tevunot", BOTH = [AHAVAT, DAAT];
const { row, flags, documentOf, sitemapOf } = bookStates(BOTH);
const locks = (house, open) => [...flags(open), { key: "lock_books", enabled: house, mode: "all" }].map(one => ({ ...one, updated_at: "2026-12-27T10:00:00Z" })), live = rows => Object.fromEntries(rows.map(({ key, ...state }) => [key, state]));

/** Every place, for one state of the two locks: which of the two books it offers. */
async function offered(house, open) {
  const rows = locks(house, open), now = live(rows), site = projectProducts(ALL_PRODUCT_REGISTRATIONS, { flags: now }), id = slug => bookProductId(slug), only = test => BOTH.filter(test);
  const kingdom = buildKingdom({ flags: now }), rooms = [...kingdom.all.values()].filter(place => place.kind === "room" && place.state === "open").map(place => place.href);
  const items = Object.fromEntries(await Promise.all(BOTH.map(async slug => [slug, await fetchPublicLibraryItem2029("books", slug, { readRows: async spec => (spec.table === "site_flags" ? rows : [row(slug)]), checkBookSource: async () => true })])));
  const found = await siteSearchBooks("", () => openBooks2029(async () => rows)), map = await sitemapOf(open, { house });
  const pages = Object.fromEntries(await Promise.all(BOTH.map(async slug => [slug, await documentOf(`/book/${slug}`, open, { house })])));
  const asked = await Promise.all(BOTH.map(slug => bookIsOpen2029(slug, async () => rows)));
  return {
    answer: BOTH.filter((slug, at) => asked[at]), reader: only(slug => items[slug].readerState === "ready"), shelf: only(slug => site.shelves["product:books"].find(item => item.id === id(slug)).reachable),
    guide: only(slug => site.guide.find(item => item.id === `product:${id(slug)}`).href), palaceNews: only(slug => site.news.some(item => item.id === id(slug))),
    map: only(slug => rooms.includes(`/book/${slug}`)), search: only(slug => found.some(hit => hit.href === `/book/${slug}`)), sitemap: only(slug => map.locs.includes(`/book/${slug}`)),
    document: only(slug => /^index/.test(pages[slug].robots) && pages[slug].words),
  };
}

for (const house of [false, true]) for (const open of [BOTH, [AHAVAT], [DAAT], []]) test(`${house ? "the Books are closed" : "the Books are open"}; own flags open: ${open.join(", ") || "none"}`, async () => {
  for (const [place, books] of Object.entries(await offered(house, open))) assert.deepEqual(books, house ? [] : open, place);
});

test("the door of Ahavat Torah in the Hall and the news of the Home follow the same two locks", () => {
  for (const house of [false, true]) for (const own of [false, true]) {
    const now = live(locks(house, own ? [] : [AHAVAT])), open = !house && !own;
    assert.equal(roomOpen("ahavat", now), open); assert.equal(bookNews(now).some(one => one.href === "/book/ahavat-torah"), open);
  }
});

test("books for members only: a book is not more open than the Books, and a closed book stays closed", () => {
  const book = BOOK_REGISTRATIONS.find(item => item.surfaceId === bookProductId(AHAVAT)), says = (house, own) => opening(book, { lock_books: house, [bookFlag(AHAVAT)]: own }).state;
  const shut = { enabled: true, mode: "all" }, members = { enabled: true, mode: "anon" }, free = { enabled: false };
  assert.deepEqual([says(free, free), says(free, members), says(members, free), says(members, members), says(members, shut), says(shut, free), says(shut, members)], ["open", "members", "members", "members", "closed", "closed", "closed"]);
  assert.equal(opening(book, { [bookFlag(AHAVAT)]: free }).state, "open", "without a row of its own the area does not close a book by a guess");
});

test("the light list says that a book is a book: without an approval the rule itself closes it, before any filter", () => {
  for (const item of BOOK_NEWS_FACTS.registrations) {
    const light = { ...item, availability: { ...item.availability, state: "OPEN" } }, flag = { [item.availability.flag]: { enabled: false, updated_at: "2026-12-27T10:00:00Z" } };
    assert.equal(opening(light, flag).state, "closed", item.surfaceId); assert.equal(opening({ ...light, product: { ...light.product, approval: { decision: "x" } } }, flag).state, "open", item.surfaceId);
    assert.equal(opening({ ...light, product: { ...light.product, approval: { decision: "x" } } }, { ...flag, lock_books: { enabled: true, mode: "all" } }).state, "closed", item.surfaceId);
    const full = BOOK_REGISTRATIONS.find(one => one.surfaceId === item.surfaceId); assert.deepEqual([item.product.parent, item.availability], [full.product.parent, { flag: full.availability.flag, within: full.availability.within }]);
  }
});

test("an approval that is taken back closes the book in the news at once, with both locks open", () => {
  const now = live(locks(false, BOTH)), [told] = BOOK_NEWS_FACTS.registrations, light = more => [{ ...told, availability: { ...told.availability, state: "OPEN" }, product: { ...told.product, opened: { on: "2026-12-24", decision: "x" }, ...more } }];
  assert.equal(bookNews(now, { registrations: light({ approval: { decision: "x" } }) }).length, 1); assert.deepEqual(bookNews(now, { registrations: light() }), []);
});
