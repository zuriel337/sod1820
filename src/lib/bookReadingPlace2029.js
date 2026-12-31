import { useEffect } from "react";
import { useLocation } from "react-router-dom";

// The last part that was open in a book, kept on this device only. A convenience of reading: it is no research state and is sent nowhere.
// A place is the name of a part, and the passage in it when the reader stood inside the part: `judgment#s167`.
// A browser that refuses its storage throws on the very name of it, so it is asked for inside the guard only.
const key = slug => `sod2029:book-place:${slug}`;
export const readBookPlace = (slug, store = null) => { try { return (store || globalThis.localStorage).getItem(key(slug)) || null; } catch { return null; } };
export const keepBookPlace = (slug, part, store = null, at = "") => { try { (store || globalThis.localStorage).setItem(key(slug), spot(part, at)); } catch { /* storage unavailable: the book simply opens at its entrance */ } };
// The page of the scan that was open last, for the entrance of any book. It stands apart from the part, because a book can be read in both ways.
const pageKey = slug => `sod2029:book-page:${slug}`;
const PLACE = /^[\w-]+(?:#[^\s#]+)?$/, spot = (part, at) => (at ? `${part}#${at}` : part);
/** A kept place in its two halves; whatever else stands in the storage is no place. */
export const splitPlace = place => { const [part, at = ""] = PLACE.test(place || "") ? place.split("#") : [""]; return { part, at }; };
const pageLine = (slug, store) => { try { return ((store || globalThis.localStorage).getItem(pageKey(slug)) || "").split(" "); } catch { return [""]; } };
export const readBookPage = (slug, pages, store = null) => { const page = Number(pageLine(slug, store)[0]); return Number.isInteger(page) && page > 1 && page <= pages ? page : null; };
/** The passage of that page, for a book that is read by parts. */
export const readBookSpot = (slug, store = null) => splitPlace(pageLine(slug, store)[1]);
export const keepBookPage = (slug, page, store = null, part = "", at = "") => { try { (store || globalThis.localStorage).setItem(pageKey(slug), part ? `${page} ${spot(part, at)}` : String(page)); } catch { /* as above */ } };
/** `#contents` on the entrance of a book: what brings the contents into view is fetched only when the address names it. */
export function useContentsPlace() {
  const { hash, key: entry } = useLocation();
  useEffect(() => { let on = hash === "#contents"; if (on) import("./bookContents.js").then(({ landOnContents }) => on && landOnContents(), () => {}); return () => { on = false; }; }, [hash, entry]);
}
