// Books, new gates in books and published journeys, as news of "עדכונים אחרונים" (ZURIEL 29.12.2026).
// A projection over what already owns them: the registered books and their real openings (bookRegistrations2029.js, productLifecycle2029.js) and the public
// library of journeys. No Post is made for a book: the news is the book itself, at its own address.
// A book that is not registered, not approved or not open is never told here, not even by its name. No store, no model, no tokens.
import { BOOK_REGISTRATIONS, bookProductId } from "../data/bookRegistrations2029.js";
import { BOOK_ACCEPTANCE } from "../data/bookAcceptance2029.js";
import { getAllBookReaderManifests } from "../data/bookReader2029.js";
import { projectProducts } from "./productLifecycle2029.js";
import { closedAreaFlag, releasedFlags } from "./closedAreas2029.js";

const books = new Map(getAllBookReaderManifests().map(book => [book.slug, book]));
// A line such as "attributed to…" or "a volume of…" describes the book and is not a person to follow.
const writerOf = book => book?.author && !/^(מיוחס|כרך|מקור|מחבר)/.test(book.author) ? book.author : null;

/** The follow subjects of one book, the nearest first: [topic, name]. The book has one follow; the author is the subject readers already follow. */
export function bookSubjects(slug) {
  const book = books.get(slug), writer = writerOf(book); if (!book) return [];
  return [[`book:${slug}`, book.title], ...(writer ? [[`author:${writer}`, writer]] : [])];
}

/** The name of a followed book, for the personal follow center. Only a book that is open is named: a saved follow never tells about a book in preparation. */
export function bookTopicLabel(topic) {
  const slug = /^book:(.+)$/.exec(topic || "")?.[1]; if (!slug) return null;
  return books.has(slug) && BOOK_ACCEPTANCE[slug]?.open ? { label: books.get(slug).title, link: `/book/${slug}`, kind: "ספר" } : { label: "ספר מהספרייה", link: "/books", kind: "ספר" };
}

// An opening is recorded by its day alone. It stands at the end of that day, so a reader who came in the morning does not miss it.
const dayEnd = (on, now) => new Date(Math.min(Date.parse(`${on}T20:59:00Z`), now)).toISOString();
const israelDay = now => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(now);
const model = ({ id, kind, title, at, href, line = null, cover = null, subjects }) => ({ id, title, at, href, thumb: null, cover, line, subjects, item: { sourceKind: kind }, row: {}, shelf: false });

/** Approved books that opened, and gates that were opened in books that are open. `records` = the renewals of a book in its own acceptance record: { on, decision, text, href }.
    Nothing is told before its recorded opening: a lock that moved, or a day that has not come, is not one. Only a gate with a decision and a name is news. A correction or a small change of a book is never told. */
export function bookNews(flags = null, { now = Date.now(), registrations = BOOK_REGISTRATIONS, records = BOOK_ACCEPTANCE } = {}) {
  if (closedAreaFlag("/books", flags)) return [];
  const slugOf = new Map(registrations.map(item => [item.surfaceId, item.surfaceId.slice(bookProductId("").length)]));
  const known = registrations.map(item => { const renewed = (item.product.renewed || records[slugOf.get(item.surfaceId)]?.renewed || []).filter(gate => gate.decision && gate.text); return renewed.length ? { ...item, product: { ...item.product, renewed } } : item; });
  const products = projectProducts(known, { flags: releasedFlags(flags) }), today = israelDay(now);
  const source = new Map(registrations.map(item => [item.surfaceId, item.product])), approved = new Set(products.open.filter(item => item.approved).map(item => item.id));
  const recorded = news => news.kind === "renewed" || source.get(news.id).opened?.decision && source.get(news.id).opened.on === news.on;
  return products.news.filter(news => approved.has(news.id) && recorded(news) && /^\d{4}-\d\d-\d\d$/.test(news.on || "") && news.on <= today).map(news => {
    const slug = slugOf.get(news.id), gate = news.kind === "renewed", at = dayEnd(news.on, now);
    return model({ id: gate ? `gate:${news.on}:${slug}:${news.href}|${news.text}` : `book:${slug}`, kind: gate ? "book_gate" : "book", title: gate ? `${news.title} · ${news.text}` : news.title, line: gate ? null : news.text, at, href: news.href, cover: source.get(news.id).cover || null, subjects: bookSubjects(slug) });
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
