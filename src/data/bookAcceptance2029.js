// What was checked on each book, by whom it may be seen, and where the proof is. Read by the product registrations and by the counted
// preparation (scripts/build-book-preparation-2029.mjs): the step "acceptance checks" is the number of records here, never an estimate.
// `open` is today's reading admission (publicLibraryContinuity2029.js) and the fallback until the book has its own row in site_flags.
// The book that the library shows first is the one that was accepted and is promoted here, and not a name in a page.
// `approval` stays empty until ZURIEL accepts the book: the work, the acceptance and the opening are three separate facts.
const RECORD = "docs/reviews/royal-books-lab-20261223/ACCEPTANCE.md";
const passed = (on, ids) => Object.freeze(Object.fromEntries(ids.map(id => [id, Object.freeze({ on, evidence: `${RECORD}#${id}` })])));
export const BOOK_ACCEPTANCE = Object.freeze({
  "ahavat-torah": Object.freeze({ open: true, promo: true, line: "ספר אחד שסופר את התורה: 1,820 פעמים השם, אותיות לפי פרשה וחידושים על כל הסדר.", 
    acceptance: passed("2026-12-24", ["content", "function", "design", "accessibility", "privacy", "security", "performance", "navigation", "sharing", "recovery"]),
    approval: Object.freeze({ on: "2026-12-24", decision: "89dac722-d800-475b-89fe-131adbcd4a79", evidence: `${RECORD}#approval` }),
    opened: Object.freeze({ on: "2026-12-24", decision: "8be9ee44-9847-4006-9710-9e6704ae6e5d", evidence: `${RECORD}#opened` }) }),
});
export const FLAGSHIP_BOOK = Object.keys(BOOK_ACCEPTANCE).find(slug => BOOK_ACCEPTANCE[slug].open && BOOK_ACCEPTANCE[slug].promo) || null;
