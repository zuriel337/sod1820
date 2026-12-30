// Whether a book is open for reading has one owner: its recorded approval together with its own flag (productLifecycle2029.js), the same state that the
// shelf, the news and the guide show. When the flag does not answer, the registered release state stands; nothing opens by a guess.
// `readFlags(key)` is the caller's own reader of site_flags. A page has none of its own: it reads the one live copy of the locks (liveLocks2029.js).
import { getAllBookReaderManifests } from "../data/bookReader2029.js";
import { BOOK_REGISTRATIONS, bookFlag, bookProductId } from "../data/bookRegistrations2029.js";
import { liveLocks } from "./liveLocks2029.js";
import { productState } from "./productLifecycle2029.js";

const query = filter => ({ table: "site_flags", select: "key,enabled,mode,updated_at", order: [["key", true]], offset: 0, ...filter });
export const bookFlagQuery = key => query({ eq: { key }, limit: 1, pageSize: 1 });
/** The flags of all the books in one read, for a place that lists them. */
export const BOOK_FLAGS_QUERY = Object.freeze(query({ ilike: { key: "lock_book_%" }, limit: 200, pageSize: 200 }));
/** The live copy of the locks in this tab; a tab that has none yet asks the reader that every product shares. */
export const liveBookFlags = async () => Object.entries(liveLocks.flags || await (await import("./supabase.js")).getSiteFlags({ pendingScope: "products" })).map(([key, row]) => ({ ...row, key }));

const answered = async ask => { try { return (await ask()) || []; } catch { return []; } };   // no answer: the registered state stands
const isOpen = (slug, rows) => {
  const product = BOOK_REGISTRATIONS.find(item => item.surfaceId === bookProductId(slug)), key = bookFlag(slug), flag = rows.find(row => row?.key === key);
  return Boolean(product) && productState(product, { flags: flag ? { [key]: flag } : null }).open;
};
export async function bookIsOpen2029(slug, readFlags = liveBookFlags) { return isOpen(slug, await answered(() => readFlags(bookFlag(slug)))); }
/** The books that are open now, from one read of the flags. */
export async function openBooks2029(readFlags = liveBookFlags) {
  const rows = await answered(readFlags); return getAllBookReaderManifests().filter(book => isOpen(book.slug, rows));
}
