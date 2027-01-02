// The books as registered products (productRegistrations2029.js). A book that gets a reader manifest is registered here by itself, with the
// fallback of "in preparation": it reaches the shelf, the news and the guide, and is never presented as finished before its record says so.
import { getAllBookReaderManifests } from "./bookReader2029.js";
import { BOOK_ACCEPTANCE } from "./bookAcceptance2029.js";
import { LIBRARY_CHARACTER } from "./royalLibrary2029.js";
import { HALL_REGISTRATIONS } from "./hallRegistrations2029.js";
import { DECISION, OWNER, PRODUCT_REGISTRATIONS, surface } from "./productRegistrations2029.js";

export const bookFlag = slug => `lock_book_${slug.replace(/-/g, "_")}`;
export const bookProductId = slug => `product:book:${slug}`;
export const bookProduct = manifest => {
  const { slug } = manifest, record = BOOK_ACCEPTANCE[slug] || {}, open = record.open === true, nature = LIBRARY_CHARACTER[slug];
  return surface({ id: bookProductId(slug), routes: [`/book/${slug}`], subjects: ["book"], owner: OWNER.REALITY_GRAPH, flag: bookFlag(slug), within: "lock_books", state: open ? "OPEN" : "BUILDING", index: open ? "index" : "noindex", fixtures: ["test/books-preparation-2029.test.mjs"],
    product: { title: manifest.title, line: record.line || nature?.line || manifest.introduction, tier: "item", parent: "product:books", href: `/book/${slug}`, visual: nature?.sign || "book", shown: DECISION.livingProduct, progress: { source: "books.preparation", key: slug },
      ...(record.acceptance ? { acceptance: record.acceptance } : {}), ...(record.approval ? { approval: record.approval } : {}), ...(record.opened ? { opened: record.opened } : {}), ...(record.promo && record.approval ? { promo: true } : {}), ...(record.renewed ? { renewed: record.renewed } : {}), ...(manifest.intake?.subjects?.length ? { subjects: manifest.intake.subjects } : {}) } });
};
export const BOOK_REGISTRATIONS = Object.freeze(getAllBookReaderManifests().map(bookProduct));
export const ALL_PRODUCT_REGISTRATIONS = Object.freeze([...PRODUCT_REGISTRATIONS, ...HALL_REGISTRATIONS, ...BOOK_REGISTRATIONS]);
