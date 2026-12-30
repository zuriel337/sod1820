// The two address rules of the books, for every book alike. No data is read here, so that any page can ask without loading the books.
/** An open book opens. A book in preparation opens at its place on the shelf, where what is ready and what is not is written. */
export const bookDoor = (slug, open) => (open ? `/book/${slug}` : `/books?shelf=${slug}`);
// A bare address opens the entrance of a book. An address that names a place inside it (a page, a unit, a finding, a search) opens the reader at that
// place, so every link that was ever shared still leads where it led.
const PASSING = /^(?:walk|utm_[a-z]+|fbclid|gclid|ref|igshid|si)$/;
export const isBookEntrance = (search = "", hash = "") => !hash.replace(/^#/, "") && [...new URLSearchParams(search).keys()].every(key => PASSING.test(key));
