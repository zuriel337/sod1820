// Whether a book is open for reading has one owner: its registered product and its own flag (productLifecycle2029.js), the same state that the
// shelf, the news and the guide show. When the flag does not answer, the registered release state stands; nothing opens by a guess.
// `readFlags(key)` is the caller's own reader of site_flags.
import { BOOK_REGISTRATIONS, bookFlag, bookProductId } from "../data/bookRegistrations2029.js";
import { productState } from "./productLifecycle2029.js";

export const bookFlagQuery = key => ({ table: "site_flags", select: "key,enabled,mode,updated_at", eq: { key }, order: [["key", true]], offset: 0, limit: 1, pageSize: 1 });
export async function bookIsOpen2029(slug, readFlags) {
  const product = BOOK_REGISTRATIONS.find(item => item.surfaceId === bookProductId(slug)), key = bookFlag(slug);
  if (!product) return false;
  let rows = []; try { rows = await readFlags(key); } catch { /* the registered state stands */ }
  const flag = rows?.find(row => row.key === key);
  return productState(product, { flags: flag ? { [key]: flag } : null }).open;
}
