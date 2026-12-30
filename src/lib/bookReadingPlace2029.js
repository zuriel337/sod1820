// The last part that was open in a book, kept on this device only. A convenience of reading: it is no research state and is sent nowhere.
// A browser that refuses its storage throws on the very name of it, so it is asked for inside the guard only.
const key = slug => `sod2029:book-place:${slug}`;
export const readBookPlace = (slug, store = null) => { try { return (store || globalThis.localStorage).getItem(key(slug)) || null; } catch { return null; } };
export const keepBookPlace = (slug, part, store = null) => { try { (store || globalThis.localStorage).setItem(key(slug), part); } catch { /* storage unavailable: the book simply opens at its entrance */ } };
// The page of the scan that was open last, for the entrance of any book. It stands apart from the part, because a book can be read in both ways.
const pageKey = slug => `sod2029:book-page:${slug}`;
export const readBookPage = (slug, pages, store = null) => { try { const page = Number((store || globalThis.localStorage).getItem(pageKey(slug))); return Number.isInteger(page) && page > 1 && page <= pages ? page : null; } catch { return null; } };
export const keepBookPage = (slug, page, store = null) => { try { (store || globalThis.localStorage).setItem(pageKey(slug), String(page)); } catch { /* as above */ } };
