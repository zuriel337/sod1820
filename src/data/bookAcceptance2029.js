// What was checked on each book, by whom it may be seen, and where the proof is. Read by the product registrations and by the counted
// preparation (scripts/build-book-preparation-2029.mjs): the step "acceptance checks" is the number of records here, never an estimate.
// `open` is today's reading admission (publicLibraryContinuity2029.js) and the fallback until the book has its own row in site_flags.
// The book that the library shows first is the one that was accepted and is promoted here, and not a name in a page.
// `approval` stays empty until ZURIEL accepts the book: the work, the acceptance and the opening are three separate facts.
const RECORD = "docs/reviews/royal-books-lab-20261223/ACCEPTANCE.md";
const passed = (on, ids, record = RECORD) => Object.freeze(Object.fromEntries(ids.map(id => [id, Object.freeze({ on, evidence: `${record}#${id}` })])));
// The books that were checked by the one runner (scripts/royal-books/accept.mjs). What did not pass is not listed here, and its reason is in the file of the book.
const NINE = "docs/reviews/books-acceptance-337-20261229", ALL = ["content", "function", "design", "accessibility", "privacy", "security", "performance", "navigation", "sharing", "recovery"];
// `approved` is the day of ZURIEL's acceptance and the row of the journal that holds its words. It lets the files of the book out with the site; the row in site_flags opens it.
const checked = (slug, { but = [], approved = null } = {}) => Object.freeze({ acceptance: passed("2026-12-29", ALL.filter(id => !but.includes(id)), `${NINE}/${slug}.md`),
  ...(approved && { approval: Object.freeze({ ...approved, evidence: `${NINE}/${slug}.md#approval` }) }) });
export const BOOK_ACCEPTANCE = Object.freeze({
  "ahavat-torah": Object.freeze({ open: true, promo: true, line: "ספר אחד שסופר את התורה: 1,820 פעמים השם, אותיות לפי פרשה וחידושים על כל הסדר.", 
    acceptance: passed("2026-12-24", ALL),
    approval: Object.freeze({ on: "2026-12-24", decision: "89dac722-d800-475b-89fe-131adbcd4a79", evidence: `${RECORD}#approval` }),
    opened: Object.freeze({ on: "2026-12-24", decision: "8be9ee44-9847-4006-9710-9e6704ae6e5d", evidence: `${RECORD}#opened` }) }),
  "daat-tevunot": checked("daat-tevunot", { approved: { on: "2026-12-30", decision: "96670eb1-e2f5-406f-9b1e-f4d1f094b226" } }),
  "sefer-yetzirah": checked("sefer-yetzirah", { approved: { on: "2026-12-30", decision: "175eedf5-dbdf-439e-bfcf-66d657e9ca42" } }),
});
export const FLAGSHIP_BOOK = Object.keys(BOOK_ACCEPTANCE).find(slug => BOOK_ACCEPTANCE[slug].open && BOOK_ACCEPTANCE[slug].promo) || null;
