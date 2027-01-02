// Which files of the books may leave with the site. The answer is the approval that is already recorded for each book (bookAcceptance2029.js), and there is
// no second list: a book without an approval has no file at a public address, and only the verified admin is given one (public-reading-deploy/api/book-file.js).
import { BOOK_ACCEPTANCE } from "./bookAcceptance2029.js";
import { getAllBookReaderManifests } from "./bookReader2029.js";

export const BOOK_FILES_PATH = "/book-data/";
// What belongs to the library as a whole and not to one book: the counted preparation, the shared lines and pictures, and the texts of the methods room.
const SHARED = /^(?:books\.preparation\.json|royal-(?:library|lines)\.[\w.-]+|methods\/texts-\d+\.json)$/;
const SLUGS = getAllBookReaderManifests().map(book => book.slug).sort((a, b) => b.length - a.length);

/** `name` = the path under /book-data/. Which book it belongs to, null for a shared file. A file that belongs to nothing known is refused, never let out. */
export function bookOfFile(name) {
  if (SHARED.test(name)) return null;
  const slug = SLUGS.find(item => name.startsWith(item) && /^[./-]/.test(name.slice(item.length)));
  if (!slug) throw new Error(`book_file_without_a_book: ${name}`);
  return slug;
}
export const isPublicBookFile = name => { const slug = bookOfFile(name); return !slug || Boolean(BOOK_ACCEPTANCE[slug]?.approval); };
