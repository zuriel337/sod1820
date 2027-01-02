// Books, new gates in books and published journeys, as news of "עדכונים אחרונים" (ZURIEL 29.12.2026).
// A projection over what already owns them: the registered books and their real openings (bookRegistrations2029.js, productLifecycle2029.js) and the public
// library of journeys. No Post is made for a book: the news is the book itself, at its own address.
// A book that is not registered, not approved or not open is never told here, not even by its name. No store, no model, no tokens.
// The Home reads the small list in bookNewsFacts2029.js, generated from the registrations, and not the reader's catalog and the shelf. Approval, opening,
// renewals and whether a book is open are read from the record itself (bookAcceptance2029.js), never from a copy.
import { BOOK_NEWS_FACTS } from "../data/bookNewsFacts2029.js";
import { BOOK_ACCEPTANCE } from "../data/bookAcceptance2029.js";
import { newsOf, opening } from "./productNews2029.js";
import { publicCreditName } from "./publicIdentity.js";
import { closedAreaFlag, releasedFlags } from "./closedAreas2029.js";

const BOOK_ID = "product:book:";
// A line such as "attributed to…" or "a volume of…" describes the book and is not a person to follow.
// A name the public credit replaces is not offered either.
const writerNamed = name => name && publicCreditName(name) === name ? name : null;
const writerOf = author => /^(מיוחס|כרך|מקור|מחבר)/.test(author || "") ? null : writerNamed(author);

// The follow engine knows these three forms by itself, so a book needs no topic, no list and no store of its own.
const NAMED = [[/^number:([1-9]\d{0,5})$/, value => `המספר ${value}`], [/^cat:(\S.{0,119})$/, name => name], [/^author:(\S.{0,119})$/, name => name]];
const named = topic => { for (const [form, name] of NAMED) { const found = form.exec(topic); if (found) return [topic, name(found[1])]; } return null; };
/** The knowledge around one book: [topic, name]. A reader follows knowledge that is renewed and not a page (ZURIEL 29.12.2026), so the book, its gates and its pages
    are no subject. What its registration names from the tree comes first (product.subjects: "number:1820"), then its author. */
export function bookSubjects(slug, around = []) {
  const writer = writerOf(BOOK_NEWS_FACTS.authors[slug]);
  return [...new Map([...around.map(named), writer && [`author:${writer}`, writer]].filter(Boolean)).entries()];
}

// The registered books as the news needs them: the generated names, with what the record of each book says now.
const registered = () => BOOK_NEWS_FACTS.registrations.map(({ surfaceId, availability, product }) => {
  const record = BOOK_ACCEPTANCE[surfaceId.slice(BOOK_ID.length)] || {};
  return { surfaceId, availability: { ...availability, state: record.open === true ? "OPEN" : "BUILDING" },
    product: { ...product, line: record.line || product.line, ...(record.approval ? { approval: record.approval } : {}), ...(record.opened ? { opened: record.opened } : {}) } };
});

// An opening is recorded by its day alone. It stands at the end of that day, so a reader who came in the morning does not miss it.
const dayEnd = (on, now) => new Date(Math.min(Date.parse(`${on}T20:59:00Z`), now)).toISOString();
const israelDay = now => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(now);
const model = ({ id, kind, title, at, href, line = null, cover = null, subjects }) => ({ id, title, at, href, thumb: null, cover, line, subjects, item: { sourceKind: kind }, row: {}, shelf: false });

/** Approved books that opened, and gates that were opened in books that are open. `records` = the renewals of a book in its own acceptance record: { on, decision, text, href }.
    Nothing is told before its recorded opening: a lock that moved, or a day that has not come, is not one. Only a gate with a decision and a name is news. A correction or a small change of a book is never told. */
export function bookNews(flags = null, { now = Date.now(), registrations = registered(), records = BOOK_ACCEPTANCE } = {}) {
  if (closedAreaFlag("/books", flags)) return [];
  const slugOf = new Map(registrations.map(item => [item.surfaceId, item.surfaceId.slice(BOOK_ID.length)]));
  const known = registrations.map(item => { const renewed = (item.product.renewed || records[slugOf.get(item.surfaceId)]?.renewed || []).filter(gate => gate.decision && gate.text); return renewed.length ? { ...item, product: { ...item.product, renewed } } : item; });
  const rows = releasedFlags(flags), today = israelDay(now);
  const open = known.map(({ surfaceId, product, availability }) => ({ ...opening({ product, availability }, rows), id: surfaceId, title: product.title, line: product.line, href: product.href || null, renewed: product.renewed || [] })).filter(item => item.open);
  const source = new Map(registrations.map(item => [item.surfaceId, item.product])), approved = new Set(open.filter(item => item.approved).map(item => item.id));
  const recorded = news => news.kind === "renewed" || source.get(news.id).opened?.decision && source.get(news.id).opened.on === news.on;
  return newsOf(open).filter(news => approved.has(news.id) && recorded(news) && /^\d{4}-\d\d-\d\d$/.test(news.on || "") && news.on <= today).map(news => {
    const slug = slugOf.get(news.id), gate = news.kind === "renewed", at = dayEnd(news.on, now);
    return model({ id: gate ? `gate:${news.on}:${slug}:${news.href}|${news.text}` : `book:${slug}`, kind: gate ? "book_gate" : "book", title: gate ? `${news.title} · ${news.text}` : news.title, line: gate ? null : news.text, at, href: news.href, cover: source.get(news.id).cover || null, subjects: bookSubjects(slug, source.get(news.id).subjects) });
  });
}

/** Journeys stay silent until their own lock is opened by a live row; then the public library is asked once. A private journey and the life journey are not in it. */
export async function journeyNews(flags = null, read = readJourneys) {
  const lock = flags?.lock_journeys; if (!lock || lock.enabled !== false) return [];
  const answer = await read(); if (!answer?.ok || answer.sandbox) return [];
  return (answer.items || []).filter(item => item?.slug && item.title && Date.parse(item.published_at)).map(item => model({ id: `journey:${item.slug}`, kind: "journey", title: item.title, line: item.summary || null, at: item.published_at,
    href: `/journeys/${encodeURIComponent(item.slug)}`, subjects: writerNamed(item.author_name) ? [[`author:${item.author_name}`, item.author_name]] : [] }));
}
async function readJourneys() {
  const [{ supabase }, { createRemoteJourneyStore }] = await Promise.all([import("./supabase.js"), import("./journeys2029/journeyStore2029.js")]);
  return createRemoteJourneyStore({ client: supabase }).library({ sort: "new", limit: 6 });
}

/** What Raziel may offer from the same news once his suggestions open: the identity, the address and the true reason, ready in words. He does not speak yet
    (`active` is false), and nothing here asks a model. Without a follow there is no offer: a suggestion never invents an interest. */
export const razielOffers = (news = []) => news.filter(one => one.follow && ["book", "book_gate", "journey"].includes(one.item.sourceKind)).map(one => ({
  subject: one.id, href: one.href, title: one.title, because: `כי בחרת לעקוב אחרי ${one.follow}`, tokens: 0, active: false }));
