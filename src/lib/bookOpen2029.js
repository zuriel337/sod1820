// Whether a book is open for reading has one owner: its recorded approval together with its own flag and the flag of the Books (productLifecycle2029.js), the same state that the
// shelf, the news and the guide show. When the flag does not answer, the registered release state stands; nothing opens by a guess.
// `readFlags()` is the caller's own reader of site_flags (BOOK_FLAGS_QUERY). A page has none of its own: it reads the one live copy of the locks (liveLocks2029.js).
import { getAllBookReaderManifests } from "../data/bookReader2029.js";
import { BOOK_REGISTRATIONS, bookFlag, bookProductId } from "../data/bookRegistrations2029.js";
import { liveLocks } from "./liveLocks2029.js";
import { productState } from "./productLifecycle2029.js";

const query = filter => ({ table: "site_flags", select: "key,enabled,mode,updated_at", order: [["key", true]], offset: 0, ...filter });
/** The flags that decide about the books, in one read: lock_books and every lock_book_<slug>. */
export const BOOK_FLAGS_QUERY = Object.freeze(query({ ilike: { key: "lock_book%" }, limit: 200, pageSize: 200 }));
/** The live copy of the locks in this tab; a tab that has none yet asks the reader that every product shares. */
export const liveBookFlags = async () => Object.entries(liveLocks.flags || await (await import("./supabase.js")).getSiteFlags({ pendingScope: "products" })).map(([key, row]) => ({ ...row, key }));

const answered = async ask => { try { return (await ask()) || []; } catch { return []; } };   // no answer: the registered state stands
const isOpen = (slug, rows) => {
  const product = BOOK_REGISTRATIONS.find(item => item.surfaceId === bookProductId(slug)), keys = [bookFlag(slug), product?.availability.within];
  const flags = Object.fromEntries(rows.filter(row => keys.includes(row?.key)).map(row => [row.key, row]));
  return Boolean(product) && productState(product, { flags }).open;
};
export async function bookIsOpen2029(slug, readFlags = liveBookFlags) { return isOpen(slug, await answered(readFlags)); }
/** The books that are open now, from one read of the flags. */
export async function openBooks2029(readFlags = liveBookFlags) {
  const rows = await answered(readFlags); return getAllBookReaderManifests().filter(book => isOpen(book.slug, rows));
}
