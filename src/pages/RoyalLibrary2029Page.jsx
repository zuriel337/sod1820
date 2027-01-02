// The Hall of Books, the page of /books: the books themselves, in their bindings, each at one place. What stands between the books is a tab of its own.
//   /books                  the books: the one that leads the library stands on the lectern, after it the Tanakh, and then the shelves in their order
//   /books?shelf=<slug>     the same, with one book opened under its shelf
//   /books?view=relations   connections and findings (LibraryRelations.jsx); `?subject=` alone leads there as well, as it was shared before
//   &manage                 for an admin only: how far the preparation has come, what is still missing, the scans of closed books and the desk. Without it an admin sees what a reader sees
// A new book needs nothing here: its shelf, its cover, its place and its door are read from its record (bookReader2029.js, royalLibrary2029.js).
import React, { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useNavigationType } from "react-router-dom";
import Sod2029Shell, { RoomTitle } from "../components/experience2029/Sod2029Shell.jsx";
import { FLAGSHIP_BOOK } from "../data/bookAcceptance2029.js";
import { bookDoor, booksInWords, intakeGaps, pageDoor } from "../data/bookIntake.js";
import { getAllBookReaderManifests } from "../data/bookReader2029.js";
import { ALL_PRODUCT_REGISTRATIONS, bookProductId } from "../data/bookRegistrations2029.js";
import { characterOf, LIBRARY_METADATA, LIBRARY_TANAKH, loadRoyalLibrary, shelvesFor } from "../data/royalLibrary2029.js";
import { useAuth } from "../lib/AuthContext.jsx";
import { royalRoomVars, use2029Palette } from "../lib/palette2029.js";
import { applySeo } from "../lib/seo.js";
import { useProducts2029 } from "../lib/useProducts2029.js";
import ProductProgress2029, { progressWords } from "../components/products2029/ProductProgress2029.jsx";
import BookOnShelf from "../components/books2029/royal/library/BookOnShelf.jsx";
import RoyalBookSign2029 from "../components/books2029/royal/library/RoyalBookSign2029.jsx";
import EditionLine from "../components/books2029/EditionLine.jsx";
import HallRow2029 from "../components/heichal/HallRow2029.jsx";
import RoyalGate2029 from "../components/books2029/royal/walk/RoyalGate2029.jsx";
import "../components/books2029/royal/royalMuseum2029.css";
import "../components/books2029/royal/library/royalLibrary2029.css";

const RoyalSource2029 = lazy(() => import("../components/books2029/royal/RoyalSource2029.jsx")), LibraryRelations = lazy(() => import("../components/books2029/royal/library/LibraryRelations.jsx"));
const MANIFESTS = getAllBookReaderManifests(), SLUGS = MANIFESTS.map(book => book.slug), BOOK = Object.fromEntries(MANIFESTS.map(book => [book.slug, book])), SHELVES = shelvesFor(SLUGS), ORDERED = SHELVES.flatMap(shelf => shelf.books).map(slug => BOOK[slug]);
const PAGES = MANIFESTS.reduce((sum, book) => sum + book.pdfPages, 0), number = v => v.toLocaleString("he-IL"), COUNT = booksInWords(SLUGS.length), SUBJECT = "chariot";
// Six covers to a line. Shelves share a line while there is room for them; a short shelf that has a line to itself says a few words beside each book, so no line stands half empty.
const LINE = 6;
const placed = shelves => { let room = 0; return shelves.map((shelf, i) => { const n = Math.min(LINE, shelf.books.length), next = shelves[i + 1]?.books.length ?? LINE, opens = n > room; room = (opens ? LINE : room) - n; const told = opens && n < 3 && next > room; if (told) room = 0; return { ...shelf, n, told }; }); };
const short = slug => characterOf(BOOK[slug]).short || BOOK[slug].title;

export default function RoyalLibrary2029Page() {
  const location = useLocation(), navigate = useNavigate(), arrived = useNavigationType(), asked = new URLSearchParams(location.search), { isAdmin } = useAuth(), { products, loading: reading } = useProducts2029(ALL_PRODUCT_REGISTRATIONS, { books: true });
  const [hall, setHall] = useState(null), [failed, setFailed] = useState(false), [leaf, setLeaf] = useState(null);
  const chosen = BOOK[asked.get("shelf")] ? asked.get("shelf") : null, relations = asked.get("view") === "relations" || (!asked.has("view") && asked.has("subject")), manage = isAdmin && asked.has("manage");
  const state = useMemo(() => Object.fromEntries(products.map(item => [item.id, item])), [products]), of = name => state[bookProductId(name)];
  // A book opens for reading by its own state, for an admin as for everyone. The scan of a closed book is offered in the admin's view only.
  const opened = name => Boolean(of(name)?.open), readable = name => manage || opened(name);
  const lead = FLAGSHIP_BOOK && opened(FLAGSHIP_BOOK) ? FLAGSHIP_BOOK : null;
  const open = useCallback(() => { setFailed(false); loadRoyalLibrary().then(setHall, () => setFailed(true)); }, []);
  useEffect(open, [open]);
  useEffect(() => { applySeo(LIBRARY_METADATA); }, []);
  // The choice lives in the address, so that the frame returns to the same book and the same subject. An untouched library keeps a clean one.
  const address = change => { const q = new URLSearchParams(location.search); for (const [key, value] of Object.entries(change)) if (value == null) q.delete(key); else q.set(key, value); const text = q.toString().replace(/(^|&)manage=(?=&|$)/, "$1manage"); return `${location.pathname}${text ? `?${text}` : ""}`; };
  const pick = change => navigate(address(change), { replace: true, state: location.state, preventScrollReset: true });
  // The chosen book opens under its own shelf, so the book that was pressed stays under the finger when another one closes above it.
  const pressed = useRef(null), wanted = useRef(chosen && (arrived !== "POP" || location.key === "default")), press = (name, node) => { pressed.current = [node, node.getBoundingClientRect().top]; pick({ shelf: name === chosen ? null : name }); };
  useLayoutEffect(() => { if (!pressed.current) return; const [node, top] = pressed.current; pressed.current = null; window.scrollBy({ top: node.getBoundingClientRect().top - top, behavior: "instant" }); }, [chosen]);
  // A tab opens at its head; a book that was chosen in the map of the pages opens at its place on the shelf.
  const tab = useRef(relations); useEffect(() => { if (tab.current === relations) return; tab.current = relations; if (arrived === "POP") return; if (chosen && !relations) wanted.current = true; else window.scrollTo({ top: 0, behavior: "instant" }); }, [relations, arrived, chosen]);
  // A book that was pressed inside the live walk, or that an address names (?shelf=…), is shown on its shelf. A return keeps the place that was left.
  useEffect(() => { if (!wanted.current || asked.has("walk") || relations) return; const stage = document.querySelector(".arh29-stage"); if (!stage) return; wanted.current = false; (stage.closest("section[data-shelf]") || stage).scrollIntoView({ block: "center", behavior: "instant" }); });
  const show = (name, page, subject) => { if (subject) pick({ subject }); if (readable(name)) setLeaf([name, page]); };

  const stage = name => { const book = BOOK[name], nature = characterOf(book), product = of(name), isOpen = opened(name), { edition, rooms } = book.intake, waits = manage ? intakeGaps(book).open : [];
    return <article className="arh29-stage" aria-label={short(name)} key={name}>
      <span className="arh29-sign-place">{hall && <RoyalBookSign2029 sign={nature.sign} signs={hall.signs} chapters={book.chapters} label={`הסימן של ${short(name)}: ${nature.line}`} />}</span>
      <div className="arh29-tell"><h2 className="arb29-display">{short(name)}</h2><p className="arh29-who">{book.author}</p><p>{nature.line}</p>
        <p className="arh29-edition"><EditionLine edition={edition} />{waits.length > 0 && <span>עוד לא סגור: {waits.join("; ")}.</span>}</p>
        {manage && product && <ProductProgress2029 state={product} title={short(name)} size="stage" waiting={reading} />}
        {!isOpen && <p className="arh29-soon">הספר בהכנה. הקריאה בו תיפתח כשההכנה תושלם.</p>}
        {(isOpen || manage) && <div className="arb29-actions">{isOpen && <Link className="r29-btn is-primary arh29-door" to={bookDoor(name, isOpen)}>לפתוח את הספר</Link>}
          {isOpen && rooms && <Link className="arh29-quiet" to={rooms}>{nature.door}</Link>}<button type="button" className="r29-btn" onClick={() => show(name, nature.page || 1)}>{edition.typed ? pageDoor(book) : "לראות את הצילום"}</button>
          {manage && !isOpen && <Link className="arh29-quiet" to={`/book/${name}?view=reader`}>כפי שהקורא יראה</Link>}
          {manage && book.intake.registered && <Link className="arh29-quiet" to={`/book/${name}?view=desk`}>שולחן העבודה</Link>}{manage && !isOpen && book.experience && <Link className="arh29-quiet" to={book.experience.href}>{nature.door}</Link>}</div>}</div>
    </article>; };

  const tanakh = state["product:books:tanakh"], shelves = placed(SHELVES.map(shelf => ({ ...shelf, books: shelf.books.filter(name => name !== lead) })).filter(shelf => shelf.books.length));
  const tabs = <nav className="arh29-tabs" aria-label="היכל הספרים"><Link data-action-id="books.shelves" to={address({ view: null, subject: null, walk: null })} aria-current={relations ? undefined : "page"}>הספרים</Link><Link data-action-id="books.relations" to={address({ view: "relations", shelf: null, walk: null })} aria-current={relations ? "page" : undefined}>קשרים וגילויים</Link></nav>;
  const title = <RoomTitle help="books"><h1 className="arb29-title">היכל הספרים</h1></RoomTitle>;
  return <Sod2029Shell wide surface="books" introVariant="none" title="היכל הספרים"><div className="arb29 arh29" dir="rtl" style={royalRoomVars(use2029Palette())}>
    {relations ? <header className="arh29-head">{title}<HallRow2029 title={LIBRARY_METADATA.title} surface="library" /></header>
      : <RoyalGate2029 beside={<HallRow2029 title={LIBRARY_METADATA.title} surface="library" />} picture={lead ? "book" : "shelf"} at={lead ? 4 : 3} bookOpen={Boolean(lead)} alt={lead ? `${short(lead)} עומד על כן אבן מואר, וספרי הספרייה מאחוריו` : `${COUNT} על מדפי אבן`} onBook={name => { if (BOOK[name]) { wanted.current = true; pick({ shelf: name, walk: null }); } }}>
        {title}
        {lead ? <><p className="arh29-flag">ספר הדגל, {of(lead).reading}</p><p className="arh29-lead"><b>{short(lead)}</b>, {BOOK[lead].author}. {of(lead).line}</p>
          <div className="arb29-actions"><Link className="r29-btn is-primary arg29-main" to={bookDoor(lead, true)}>לפתוח את {short(lead)}</Link><button type="button" data-action-id="books.lead" className="arh29-quiet" aria-expanded={chosen === lead} onClick={() => pick({ shelf: chosen === lead ? null : lead })}>על הספר</button></div></> : <p>{COUNT}, {number(PAGES)} עמודים.</p>}
      </RoyalGate2029>}
    {!relations && lead && chosen === lead && stage(lead)}
    <div className="arh29-bar">{tabs}
      <form className="arh29-search" role="search" onSubmit={event => { event.preventDefault(); navigate(`/books?q=${encodeURIComponent(new FormData(event.currentTarget).get("q").trim())}`); }}><input name="q" type="search" autoComplete="off" aria-label="לחפש ספר או מקור לפי שם" placeholder="שם של ספר או מקור" /><button type="submit" data-action-id="books.search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.500 15.500 5 5" /></svg><span className="arh29-unseen">לחפש</span></button></form></div>
    {failed && <div className="arb29-actions arh29-fault" role="status"><p>מפת העמודים לא נטענה.</p><button type="button" className="r29-btn" onClick={open}>לנסות שוב</button></div>}
    {relations ? <Suspense fallback={<div className="arh29-ties" aria-busy="true" />}><LibraryRelations hall={hall} books={ORDERED} asked={asked.get("subject")} start={SUBJECT} readable={readable} opened={opened} onSubject={subject => pick({ subject, view: "relations" })} onPage={show} onBook={name => navigate(address({ view: null, subject: null, shelf: name }))} /></Suspense>
      : <div className="arh29-wall"><h2 className="arh29-unseen">המדפים</h2>
        {tanakh && <section id="tanakh" className="arh29-tanakh" aria-labelledby="arh29-tanakh"><h3 id="arh29-tanakh"><span>המקרא</span><small>{tanakh.title}, {progressWords(tanakh, true, manage)}</small></h3>
          <div>{LIBRARY_TANAKH.map(([part, list]) => <ul key={part} aria-label={part} style={{ "--books": list.length }}>{list.map(([id, name]) => <li key={id}><span>{name}</span></li>)}</ul>)}</div></section>}
        {shelves.map(({ id, title: name, line, books, n, told }) => <React.Fragment key={id}><section data-shelf={id} data-alone={n === 1 || undefined} data-told={told || undefined} style={{ "--n": n, "--span": told ? LINE : n }} aria-labelledby={`arh29-${id}`}><h3 id={`arh29-${id}`}><span>{name}</span><small>{line}</small></h3>
          <ul>{books.map(slug => <BookOnShelf key={slug} data-action-id="books.book" book={BOOK[slug]} product={of(slug)} waiting={reading} manage={manage} signs={hall?.signs} chosen={slug === chosen} onPress={node => press(slug, node)}
            beside={(told || n === 1) && <p className="arh29-aside"><b>{short(slug)}</b><span>{BOOK[slug].author}</span>{characterOf(BOOK[slug]).line}</p>} />)}</ul></section>
          {books.includes(chosen) && stage(chosen)}</React.Fragment>)}
      </div>}
    {isAdmin && <nav className="arh29-admin" aria-label="ניהול הספרים"><Link data-action-id="books.manage" to={address({ manage: manage ? null : "" })} replace>{manage ? "לחזור לתצוגת הקורא" : "תצוגת ניהול"}</Link>{manage && <Link to="/books?view=desk">שולחן העבודה</Link>}</nav>}
    {leaf && readable(leaf[0]) && <Suspense fallback={null}><RoyalSource2029 slug={leaf[0]} page={leaf[1]} onClose={() => setLeaf(null)} /></Suspense>}
  </div></Sod2029Shell>;
}
