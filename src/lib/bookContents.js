// "To the contents of the book" (`/book/<slug>#contents`) opens the entrance of the book with its contents in view, for every book alike.
// It is fetched only for an address that asks for it (useContentsPlace in bookReadingPlace2029.js), so an ordinary entrance pays nothing.
import { wasReturnedEntry } from "./historyEntryMemory2029.js";

export const landOnContents = () => { if (!wasReturnedEntry()) document.getElementById("contents")?.scrollIntoView({ block: "start", behavior: "instant" }); };
