// The last part that was open in a book, kept on this device only. A convenience of reading: it is no research state and is sent nowhere.
const key = slug => `sod2029:book-place:${slug}`;
export const readBookPlace = (slug, store = globalThis.localStorage) => { try { return store?.getItem(key(slug)) || null; } catch { return null; } };
export const keepBookPlace = (slug, part, store = globalThis.localStorage) => { try { store?.setItem(key(slug), part); } catch { /* storage unavailable: the book simply opens at its entrance */ } };
