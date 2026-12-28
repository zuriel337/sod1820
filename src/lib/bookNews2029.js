// Books, new gates in books and published journeys, as news of "עדכונים אחרונים" and as subjects to follow (ZURIEL 29.12.2026).
// A projection over what already owns them: the registered books and their real openings (bookRegistrations2029.js, productLifecycle2029.js), the subjects that
// were seen in the scans (royalLibrary2029.js) and the public library of journeys. No Post is made for a book: the news is the book itself, at its own address.
// A book that is not registered, not approved or not open is never told here, not even by its name. No store, no model, no tokens.
import { BOOK_REGISTRATIONS, bookProductId } from "../data/bookRegistrations2029.js";
import { BOOK_ACCEPTANCE } from "../data/bookAcceptance2029.js";
import { getAllBookReaderManifests } from "../data/bookReader2029.js";
import { LIBRARY_SEEN } from "../data/royalLibrary2029.js";
import { projectProducts } from "./productLifecycle2029.js";
import { closedAreaFlag, releasedFlags } from "./closedAreas2029.js";

export const BOOKS_TOPIC = "books:new";
// The names of the library's subjects, as its own index prints them (public/book-data/royal-library.index.json; the test compares the two).
export const BOOK_SUBJECTS = Object.freeze({ yetzirah: "ספר יצירה", letters: "כ״ב אותיות", paths: "ל״ב נתיבות", sefirot: "עשר ספירות", names72: "ע״ב שמות", name: "שם המפורש", chariot: "המרכבה", limbs: "רמ״ח", mitzvot: "תרי״ג" });
const books = new Map(getAllBookReaderManifests().map(book => [book.slug, book]));
// A line such as "attributed to…" or "a volume of…" describes the book and is not a person to follow.
const writerOf = book => book?.author && !/^(מיוחס|כרך|מקור|מחבר)/.test(book.author) ? book.author : null;

/** What a reader may follow from one book, the nearest first: [topic, name]. */
export function bookSubjects(slug) {
  const book = books.get(slug); if (!book) return [];
  const writer = writerOf(book), about = Object.keys(LIBRARY_SEEN).filter(id => LIBRARY_SEEN[id][slug] && BOOK_SUBJECTS[id]);
  return [[`book:${slug}`, book.title], ...(writer ? [[`author:${writer}`, writer]] : []), [BOOKS_TOPIC, "ספריית הספרים"], ...about.map(id => [`subject:${id}`, BOOK_SUBJECTS[id]])];
}
/** The name of a saved follow of the library, for the personal follow center. null when it is not one of the library's. */
export function bookTopicLabel(topic) {
  if (topic === BOOKS_TOPIC) return { label: "ספריית הספרים", link: "/books", kind: "ספר" };
  const [form, id] = String(topic || "").split(/:(.*)/s);
  if (form === "subject" && BOOK_SUBJECTS[id]) return { label: BOOK_SUBJECTS[id], link: "/books", kind: "נושא" };
  // Only a book that is open is named: a follow never tells about a book in preparation.
  return form === "book" ? books.has(id) && BOOK_ACCEPTANCE[id]?.open ? { label: books.get(id).title, link: `/book/${id}`, kind: "ספר" } : { label: "ספר מהספרייה", link: "/books", kind: "ספר" } : null;
}

// An opening is recorded by its day alone. It stands at the end of that day, so a reader who came in the morning does not miss it.
const dayEnd = (on, now) => new Date(Math.min(Date.parse(`${on}T20:59:00Z`), now)).toISOString();
const model = ({ id, kind, title, at, href, line = null, subjects }) => ({ id, title, at, href, thumb: null, line, subjects, item: { sourceKind: kind }, row: {}, shelf: false });

/** Approved books that opened, and gates that were opened in books that are open. `records` = the renewals of a book in its own acceptance record: { on, decision, text, href }. */
export function bookNews(flags = null, { now = Date.now(), registrations = BOOK_REGISTRATIONS, records = BOOK_ACCEPTANCE } = {}) {
  if (closedAreaFlag("/books", flags)) return [];
  const slugOf = new Map(registrations.map(item => [item.surfaceId, item.surfaceId.slice(bookProductId("").length)]));
  const known = registrations.map(item => { const renewed = item.product.renewed || records[slugOf.get(item.surfaceId)]?.renewed; return renewed ? { ...item, product: { ...item.product, renewed } } : item; });
  const products = projectProducts(known, { flags: releasedFlags(flags) }), approved = new Map(products.open.filter(item => item.approved).map(item => [item.id, item]));
  return products.news.filter(news => approved.has(news.id) && /^\d{4}-\d\d-\d\d$/.test(news.on || "")).map(news => {
    const slug = slugOf.get(news.id), gate = news.kind === "renewed", at = dayEnd(news.on, now);
    return model({ id: `${gate ? `gate:${news.on}` : "book"}:${slug}`, kind: gate ? "book_gate" : "book", title: gate ? `${news.title} · ${news.text}` : news.title, line: gate ? null : news.text, at, href: news.href, subjects: bookSubjects(slug) });
  });
}

/** Journeys stay silent until their own lock is opened by a live row; then the public library is asked once. A private journey and the life journey are not in it. */
export async function journeyNews(flags = null, read = readJourneys) {
  const lock = flags?.lock_journeys; if (!lock || lock.enabled !== false) return [];
  const answer = await read(); if (!answer?.ok || answer.sandbox) return [];
  return (answer.items || []).filter(item => item?.slug && item.title && Date.parse(item.published_at)).map(item => model({ id: `journey:${item.slug}`, kind: "journey", title: item.title, line: item.summary || null, at: item.published_at,
    href: `/journeys/${encodeURIComponent(item.slug)}`, subjects: item.author_name ? [[`author:${item.author_name}`, item.author_name]] : [] }));
}
async function readJourneys() {
  const [{ supabase }, { createRemoteJourneyStore }] = await Promise.all([import("./supabase.js"), import("./journeys2029/journeyStore2029.js")]);
  return createRemoteJourneyStore({ client: supabase }).library({ sort: "new", limit: 6 });
}

/** What Raziel may offer from the same news once his suggestions open: the identity, the address and the true reason, ready in words. He does not speak yet
    (`active` is false), and nothing here asks a model. Without a follow there is no offer: a suggestion never invents an interest. */
export const razielOffers = (news = []) => news.filter(one => one.follow && ["book", "book_gate", "journey"].includes(one.item.sourceKind)).map(one => ({
  subject: one.id, href: one.href, title: one.title, because: `כי בחרת לעקוב אחרי ${one.follow}`, tokens: 0, active: false }));
