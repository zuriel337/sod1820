import React, { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useNavigationType } from "react-router-dom";
import Sod2029Shell, { RoomTitle } from "../components/experience2029/Sod2029Shell.jsx";
import { AHAVAT_BOOK_PATH, AHAVAT_MUSEUM_PATH } from "../data/ahavatParts2029.js";
import { getAllBookReaderManifests } from "../data/bookReader2029.js";
import { ALL_PRODUCT_REGISTRATIONS, bookProductId } from "../data/bookRegistrations2029.js";
import { characterOf, LIBRARY_METADATA, LIBRARY_RELATIONS, LIBRARY_SOURCE_NOTES, loadRoyalLibrary, pagesOf, shelvesFor } from "../data/royalLibrary2029.js";
import { useAuth } from "../lib/AuthContext.jsx";
import { royalRoomVars, use2029Palette } from "../lib/palette2029.js";
import { applySeo } from "../lib/seo.js";
import { useProducts2029 } from "../lib/useProducts2029.js";
import ProductProgress2029, { progressWords } from "../components/products2029/ProductProgress2029.jsx";
import RoyalBookSign2029 from "../components/books2029/royal/library/RoyalBookSign2029.jsx";
import RoyalLeaves2029 from "../components/books2029/royal/library/RoyalLeaves2029.jsx";
import HallRow2029 from "../components/heichal/HallRow2029.jsx";
import RoyalGate2029 from "../components/books2029/royal/walk/RoyalGate2029.jsx";
import "../components/books2029/royal/royalMuseum2029.css";
import "../components/books2029/royal/library/royalLibrary2029.css";

// Private review build only. No change to the registry, product eligibility or the library lock.
const Reading337 = lazy(() => import("../components/books2029/reading337/Reading.jsx"));
const RoyalSource2029 = lazy(() => import("../components/books2029/royal/RoyalSource2029.jsx"));
// Every book that has a manifest stands here; a new one finds its shelf by itself (shelvesFor).
const MANIFESTS = getAllBookReaderManifests(), SLUGS = MANIFESTS.map(book => book.slug), BOOK = Object.fromEntries(MANIFESTS.map(book => [book.slug, book])), SHELVES = shelvesFor(SLUGS);
const LONGEST = Math.max(...MANIFESTS.map(book => book.pdfPages)), PAGES = MANIFESTS.reduce((sum, book) => sum + book.pdfPages, 0), number = v => v.toLocaleString("he-IL"), NONE = { seen: [], maybe: [] };
const short = slug => characterOf(BOOK[slug]).short || BOOK[slug].title, START = { shelf: "ahavat-torah", subject: "chariot" };
const CHUMASH = [12, 23, 33, 43, 54], books = n => (n === 1 ? "ספר אחד" : `${n} ספרים`), pages = n => (n === 1 ? "עמוד אחד" : `${n} עמודים`), COUNT = ["", "ספר אחד", "שני ספרים", "שלושה ספרים", "ארבעה ספרים", "חמישה ספרים", "שישה ספרים", "שבעה ספרים", "שמונה ספרים", "תשעה ספרים", "עשרה ספרים"][SLUGS.length] || books(SLUGS.length);
// Torah, Prophets, Writings: the twenty-four books, before any page of them is here.
const TANAKH = [["תורה", 5], ["נביאים", 8], ["כתובים", 11]];
const NARROW = "(max-width:900px)";
function useNarrow() { const [narrow, set] = useState(() => globalThis.matchMedia?.(NARROW).matches || false); useEffect(() => { const media = matchMedia(NARROW), read = () => set(media.matches); read(); media.addEventListener("change", read); return () => media.removeEventListener("change", read); }, []); return narrow; }

function Printed({ lines, subject, label, slug, page, row, onOpen }) {
  return <li><button type="button" className="arh29-line" onClick={() => onOpen(slug, page)} aria-label={`${label} בצילום של ${short(slug)}, עמוד ${page}`}>
    <span className="arh29-ink" aria-hidden="true" style={{ "--strip": `url("${lines.url(subject)}")`, "--row": row, "--rows": lines.rows[subject].length }} /><b>{short(slug)}<i>עמוד {page}</i></b></button></li>;
}

export default function RoyalLibrary2029Page() {
  const location = useLocation(), navigate = useNavigate(), arrived = useNavigationType(), asked = new URLSearchParams(location.search), narrow = useNarrow(), { isAdmin } = useAuth(), { products, loading: reading } = useProducts2029(ALL_PRODUCT_REGISTRATIONS, { books: true });
  const [hall, setHall] = useState(null), [failed, setFailed] = useState(false), [leaf, setLeaf] = useState(null), [all, setAll] = useState(false);
  const slug = BOOK[asked.get("shelf")] ? asked.get("shelf") : START.shelf, state = useMemo(() => Object.fromEntries(products.map(item => [item.id, item])), [products]), of = name => state[bookProductId(name)];
  // A book opens for reading by its own state. Its place on the shelf, its preparation and the pages that were found in it are shown before that.
  const readable = name => isAdmin || Boolean(of(name)?.open);
  const open = useCallback(() => { setFailed(false); loadRoyalLibrary().then(setHall, () => setFailed(true)); }, []);
  useEffect(open, [open]);
  useEffect(() => { applySeo(LIBRARY_METADATA); }, []);
  // The choice lives in the address, so that the frame returns to the same book and the same subject. An untouched library keeps a clean one.
  const pick = change => { const q = new URLSearchParams(location.search); for (const [key, value] of Object.entries(change)) if (value == null || value === START[key]) q.delete(key); else q.set(key, value); const text = q.toString(); navigate(`${location.pathname}${text ? `?${text}` : ""}`, { replace: true, state: location.state, preventScrollReset: true }); };
  // On a phone the chosen book opens inside its own row, so the row that was pressed stays under the finger when another one closes above it.
  const pressed = useRef(null), wanted = useRef(asked.has("shelf") && (arrived !== "POP" || location.key === "default")), press = (name, node) => { if (narrow) pressed.current = [node, node.getBoundingClientRect().top]; pick({ shelf: name }); };
  useLayoutEffect(() => { if (!pressed.current) return; const [node, top] = pressed.current; pressed.current = null; window.scrollBy({ top: node.getBoundingClientRect().top - top, behavior: "instant" }); }, [slug]);
  // A book that was pressed inside the live walk, or that an address names (?shelf=…), is shown on its shelf. A return keeps the place that was left.
  useEffect(() => { if (!wanted.current || asked.has("walk")) return; const stage = document.querySelector(".arh29-stage"); if (!stage) return; wanted.current = false; stage.scrollIntoView({ block: "center", behavior: "instant" }); });
  const found = useMemo(() => (hall ? Object.fromEntries(hall.subjects.map(item => [item.id, Object.fromEntries(SLUGS.map(book => [book, pagesOf(hall, book, item.id)]))])) : null), [hall]);
  const lines = useMemo(() => hall && { ...hall.lines, url: id => new URL(`${import.meta.env.BASE_URL === "./" ? "./" : "/"}book-data/royal-lines.${id}.webp`, document.baseURI).href }, [hall]);
  const topic = hall && (hall.subjects.find(item => item.id === (asked.get("subject") || START.subject)) || hall.subjects[0]), here = topic && found[topic.id];
  const show = (name, page, more = {}) => { pick({ shelf: name, ...more }); if (readable(name)) setLeaf([name, page]); };
  const rows = topic ? (lines.rows[topic.id] || []).map(([name, page], row) => ({ name, page, row })).filter(r => readable(r.name)) : [], mine = rows.filter(r => r.name === slug), rest = rows.filter(r => r.name !== slug);
  // One line from every book first, then the remaining ones.
  const order = [...mine.slice(0, 2), ...SLUGS.map(name => rest.find(r => r.name === name)).filter(Boolean)], shown = rows.length <= 6 ? rows : all ? [...order, ...rows.filter(r => !order.includes(r))] : order;
  const waiting = topic ? SLUGS.filter(name => readable(name) && here[name].maybe.length) : [];
  let start = 0; const floor = hall ? hall.floor.map(([name, letters], i) => { const from = start; start += letters; return { name, letters, from, i, book: CHUMASH.findIndex(end => i < end) }; }) : [];

  const stage = name => { const book = BOOK[name], nature = characterOf(book), product = of(name), may = readable(name), flagship = name === "ahavat-torah";
    return <section className="arh29-stage" aria-label={short(name)} key={name}>
      <span className="arh29-sign-place">{hall && <RoyalBookSign2029 sign={nature.sign} signs={hall.signs} chapters={book.chapters} label={`הסימן של ${short(name)}: ${nature.line}`} />}</span>
      {!narrow && <h2 className="arb29-display">{short(name)}</h2>}<p className="arh29-who">{book.author}</p><p>{nature.line}</p>
      {product && <ProductProgress2029 state={product} title={short(name)} size="stage" waiting={reading} />}
      {may ? <div className="arb29-actions"><Link className="r29-btn is-primary arh29-door" to={flagship ? AHAVAT_BOOK_PATH : book.experience?.href || `/book/${name}`}>{flagship ? "לפתוח את הספר" : nature.door}</Link>
        {flagship && <Link className="arh29-quiet" to={AHAVAT_MUSEUM_PATH}>{nature.door}</Link>}<button type="button" className="r29-btn" onClick={() => show(name, nature.page || 1)}>לראות את הצילום</button></div>
        : <p className="arh29-soon">הספר בהכנה. הקריאה בו תיפתח כשההכנה תושלם.</p>}
    </section>; };

  // The flagship is offered from the head of the page, from the walk and from the floor, each only while it is open.
  const tanakh = state["product:books:tanakh"], inside = readable("ahavat-torah"), Stone = inside ? Link : "a";
  const roomStyle = royalRoomVars(use2029Palette());
  const review = typeof window !== "undefined" && /^sod1820-[a-z0-9]+-sod1820-s-projects\.vercel\.app$/.test(window.location.hostname);
  if (review && asked.has("reading")) return <Sod2029Shell wide surface="books" introVariant="none" title="היכל הספרים"><div className="arb29" dir="rtl" style={roomStyle}>
    <Suspense fallback={<p role="status">פותח את הספר…</p>}><Reading337 /></Suspense>
  </div></Sod2029Shell>;
  return <Sod2029Shell wide surface="books" introVariant="none" title="היכל הספרים"><div className="arb29 arh29" dir="rtl" style={roomStyle}>
    <RoyalGate2029 beside={<HallRow2029 title={LIBRARY_METADATA.title} surface="library" />} picture="shelf" at={3} bookOpen={inside} alt="שמונה ספרים על מדפי אבן, ואהבת תורה עומד לפניהם על כן מואר" onBook={name => { if (BOOK[name]) { wanted.current = true; pick({ shelf: name, walk: null }); } }}>
      <RoomTitle help="books"><h1 className="arb29-title">היכל הספרים</h1></RoomTitle>
      <p>{COUNT}, {number(PAGES)} עמודים. ליד כל ספר כתוב כמה מההכנה שלו כבר הושלם, ולחיצה מראה מה מוכן.</p>
      {inside && <div className="arb29-actions"><Link className="r29-btn is-primary arg29-main" to={AHAVAT_BOOK_PATH}>לפתוח את אהבת תורה</Link></div>}
      {review && <div className="arb29-actions"><Link className="r29-btn" to={{pathname:"/books",search:"?"+new URLSearchParams({...Object.fromEntries(asked),reading:"book"})}}>המסע לשער החמשים · ציון דוד סיבוני</Link></div>}
    </RoyalGate2029>
    {failed && <div className="arb29-actions arh29-fault" role="status"><p>מפת העמודים לא נטענה.</p><button type="button" className="r29-btn" onClick={open}>לנסות שוב</button></div>}
    <div className="arh29-topics" role="group" aria-label="נושא שמאיר את הספרים" aria-busy={!hall || undefined}>{hall?.subjects.map(item => { const count = SLUGS.filter(name => found[item.id][name].seen.length + found[item.id][name].maybe.length).length;
      return <button type="button" key={item.id} aria-pressed={item.id === topic.id} onClick={() => { pick({ subject: item.id }); setAll(false); }}>{item.label}<small>{books(count)}</small></button>; })}</div>
    <div className="arh29-hall">
      {!narrow && stage(slug)}
      <div className="arh29-shelves"><h2 className="arh29-unseen">המדפים</h2>{SHELVES.map(shelf => <section key={shelf.id} aria-label={shelf.title}><h3>{shelf.title}<small>{shelf.line}</small></h3><ul>{shelf.books.map(name => { const { seen, maybe } = here?.[name] || NONE, count = seen.length + maybe.length, own = topic?.own.includes(name), product = of(name), chosen = name === slug, may = readable(name);
        return <li key={name} data-chosen={chosen || undefined} data-open={product?.open || undefined} style={product?.work.percent != null ? { "--done": product.work.percent / 100 } : undefined}><button type="button" aria-pressed={chosen} onClick={event => press(name, event.currentTarget)}><b>{short(name)}</b><small className="arh29-state">{progressWords(product, reading)}</small><small>{own ? "זה הספר עצמו" : count ? `${topic.label}: ${pages(count)}` : pages(BOOK[name].pdfPages)}</small></button>
          <RoyalLeaves2029 manifest={BOOK[name]} seen={own ? [] : seen} maybe={own ? [] : maybe} longest={LONGEST} onPage={may ? page => show(name, page) : null} label={topic ? `${short(name)}: ${topic.label} ב־${count} מתוך ${BOOK[name].pdfPages} עמודים` : `${short(name)}: ${BOOK[name].pdfPages} עמודים`} />
          {narrow && chosen && stage(name)}</li>; })}</ul></section>)}
        {tanakh && <section id="tanakh" aria-label="המקרא"><h3>המקרא<small>{tanakh.line}</small></h3><ul><li><div className="arh29-coming"><b>{tanakh.title}</b><small className="arh29-state">{tanakh.label}</small></div>
          <span className="arh29-spines" aria-hidden="true">{TANAKH.map(([name, count]) => <span key={name}>{Array.from({ length: count }, (_, i) => <i key={i} />)}</span>)}</span></li></ul></section>}
        <p className="arh29-key"><span><i className="seen" />נבדק מול הצילום</span><span><i className="maybe" />נמצא בחילוץ מכונה, עוד לא נבדק</span><span><i className="leaf" />עמוד</span></p></div>
    </div>
    {hall && <>
      {rows.length > 0 && <section className="arh29-printed" aria-labelledby="arh29-printed-title"><h2 id="arh29-printed-title" className="arb29-display">{topic.label}, כפי שנדפס</h2>
        <ul>{shown.map(r => <Printed key={`${r.name}-${r.page}`} lines={lines} subject={topic.id} label={topic.label} slug={r.name} page={r.page} row={r.row} onOpen={show} />)}</ul>
        {rows.length > 6 && <button type="button" className="arh29-more" aria-expanded={all} onClick={() => setAll(!all)}>{all ? "פחות שורות" : `כל ${rows.length} השורות`}</button>}</section>}
      {waiting.length > 0 && <section className="arh29-waiting" aria-labelledby="arh29-waiting-title"><h2 id="arh29-waiting-title">עוד לא נבדקו מול הצילום</h2><dl>{waiting.map(name => <div key={name}><dt>{short(name)}</dt><dd>{here[name].maybe.map(page => <button type="button" key={page} onClick={() => show(name, page)} aria-label={`${short(name)}, עמוד ${page}`}>{page}</button>)}</dd></div>)}</dl>
        {here["sefer-yetzirah"] && !topic.own.includes("sefer-yetzirah") && <p>{LIBRARY_SOURCE_NOTES["sefer-yetzirah"]}</p>}</section>}

      <section className="arh29-relations" aria-labelledby="arh29-relations-title"><h2 id="arh29-relations-title" className="arb29-display">מה הספרים אומרים זה לזה</h2><ul>{LIBRARY_RELATIONS.map(item => <li key={item.id}><h3>{item.title}</h3><p>{item.text}</p>
        <div className="arb29-actions">{item.pages.map(([name, page]) => (readable(name) ? <button type="button" className="r29-btn" key={`${name}-${page}`} onClick={() => show(name, page, { subject: item.subject })}>{short(name)}, {page}</button> : <span className="arh29-place" key={`${name}-${page}`}>{short(name)}, עמוד {page}</span>))}{item.ask && <Link to={`/gematria?q=${encodeURIComponent(item.ask)}`}>{item.ask} במחשבון</Link>}</div></li>)}</ul></section>

      <section className="arh29-floor" aria-labelledby="arh29-floor-title"><h2 id="arh29-floor-title" className="arb29-display">הרצפה היא התורה</h2><p>{number(floor.reduce((a, p) => a + p.letters, 0))} אותיות, חמישה חומשים, 54 פרשות. רוחב כל אבן הוא מספר האותיות שבה{inside && ", וכל אבן נפתחת במגדל של אהבת תורה"}.</p>
        <nav aria-label="54 הפרשות" tabIndex={-1}>{CHUMASH.map((_, row) => <div key={row}>{floor.filter(p => p.book === row).map(p => <Stone key={p.name} {...(inside && { to: `${AHAVAT_MUSEUM_PATH}?lens=tower&at=${p.from}` })} style={{ "--letters": p.letters }} data-tone={p.i % 5} data-slim={p.letters < 3800 || undefined} title={`${p.name}, ${number(p.letters)} אותיות`}><span>{p.name}</span></Stone>)}</div>)}</nav></section>
    </>}
    <form className="arh29-search" role="search" onSubmit={event => { event.preventDefault(); navigate(`/books?q=${encodeURIComponent(new FormData(event.currentTarget).get("q").trim())}`); }}><label htmlFor="arh29-q">לחפש ספר או מקור לפי שם</label><input id="arh29-q" name="q" type="search" autoComplete="off" /><button type="submit" className="r29-btn">לחפש</button>{isAdmin && <Link className="arh29-quiet" to="/books?view=desk">שולחן העבודה</Link>}</form>
    {leaf && readable(leaf[0]) && <Suspense fallback={null}><RoyalSource2029 slug={leaf[0]} page={leaf[1]} onClose={() => setLeaf(null)} /></Suspense>}
  </div></Sod2029Shell>;
}
