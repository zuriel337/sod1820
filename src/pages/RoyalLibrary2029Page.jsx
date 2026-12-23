import React, { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Sod2029Shell from "../components/experience2029/Sod2029Shell.jsx";
import { getBookReaderManifest } from "../data/bookReader2029.js";
import { LIBRARY_CHARACTER, LIBRARY_RELATIONS, LIBRARY_SHELVES, LIBRARY_SOURCE_NOTES, loadRoyalLibrary, pagesOf } from "../data/royalLibrary2029.js";
import { royalRoomVars, use2029Palette } from "../lib/palette2029.js";
import { applySeo } from "../lib/seo.js";
import RoyalBookSign2029 from "../components/books2029/royal/library/RoyalBookSign2029.jsx";
import RoyalLeaves2029 from "../components/books2029/royal/library/RoyalLeaves2029.jsx";
import "../components/books2029/royal/royalMuseum2029.css";
import "../components/books2029/royal/library/royalLibrary2029.css";

const RoyalSource2029 = lazy(() => import("../components/books2029/royal/RoyalSource2029.jsx"));
const SLUGS = LIBRARY_SHELVES.flatMap(shelf => shelf.books), BOOK = Object.fromEntries(SLUGS.map(slug => [slug, getBookReaderManifest(slug)]));
const LONGEST = Math.max(...SLUGS.map(slug => BOOK[slug].pdfPages)), PAGES = SLUGS.reduce((sum, slug) => sum + BOOK[slug].pdfPages, 0), number = v => v.toLocaleString("he-IL");
const short = slug => (slug === "bentov-brief-tour-higher-consciousness" ? "סיור קצר בתודעה" : BOOK[slug].title);
const CHUMASH = [12, 23, 33, 43, 54], MUSEUM = "?surface=books-royal", books = n => (n === 1 ? "ספר אחד" : `${n} ספרים`), pages = n => (n === 1 ? "עמוד אחד" : `${n} עמודים`);

function Printed({ lines, subject, label, slug, page, row, onOpen }) {
  return <li><button type="button" className="arh29-line" onClick={() => onOpen(slug, page)} aria-label={`${label} בצילום של ${short(slug)}, עמוד ${page}`}>
    <span className="arh29-ink" aria-hidden="true" style={{ "--strip": `url("${lines.url(subject)}")`, "--row": row, "--rows": lines.rows[subject].length }} /><b>{short(slug)}<i>עמוד {page}</i></b></button></li>;
}

export default function RoyalLibrary2029Page() {
  const location = useLocation(), navigate = useNavigate(), { search } = location, [hall, setHall] = useState(null), [failed, setFailed] = useState(false), [leaf, setLeaf] = useState(null), [all, setAll] = useState(false);
  const first = new URLSearchParams(search), [slug, setSlug] = useState(BOOK[first.get("shelf")] ? first.get("shelf") : "ahavat-torah"), [subject, setSubject] = useState(first.get("subject") || "chariot");
  const open = useCallback(() => { setFailed(false); loadRoyalLibrary().then(setHall, () => setFailed(true)); }, []);
  useEffect(open, [open]);
  useEffect(() => { applySeo({ title: "היכל הספרים", description: "שמונה ספרים על מדף אחד: כל קו הוא עמוד, ונושא אחד מאיר את כולם.", path: "/2029/control", noindex: true }); }, []);
  // Through the router, so that the frame knows which book and which subject to come back to.
  useEffect(() => { const q = new URLSearchParams(search); if (q.get("shelf") === slug && q.get("subject") === subject) return; q.set("shelf", slug); q.set("subject", subject); navigate(`${location.pathname}?${q}${location.hash}`, { replace: true, state: location.state, preventScrollReset: true }); }, [slug, subject]); // eslint-disable-line react-hooks/exhaustive-deps
  const found = useMemo(() => (hall ? Object.fromEntries(hall.subjects.map(item => [item.id, Object.fromEntries(SLUGS.map(book => [book, pagesOf(hall, book, item.id)]))])) : null), [hall]);
  const lines = useMemo(() => hall && { ...hall.lines, url: id => new URL(`${import.meta.env.BASE_URL === "./" ? "./" : "/"}book-data/royal-lines.${id}.webp`, document.baseURI).href }, [hall]);
  const topic = hall?.subjects.find(item => item.id === subject) || hall?.subjects[0], here = found?.[topic.id], book = BOOK[slug], nature = LIBRARY_CHARACTER[slug];
  const show = (name, page) => { setSlug(name); setLeaf([name, page]); };
  const rows = hall ? (lines.rows[topic.id] || []).map(([name, page], row) => ({ name, page, row })) : [], mine = rows.filter(r => r.name === slug), rest = rows.filter(r => r.name !== slug);
  // One line from every book first, then the remaining ones.
  const order = [...mine.slice(0, 2), ...SLUGS.map(name => rest.find(r => r.name === name)).filter(Boolean)], shown = rows.length <= 6 ? rows : all ? [...order, ...rows.filter(r => !order.includes(r))] : order;
  const waiting = hall ? SLUGS.filter(name => here[name].maybe.length) : [];
  let start = 0; const floor = hall ? hall.floor.map(([name, letters], i) => { const from = start; start += letters; return { name, letters, from, i, book: CHUMASH.findIndex(end => i < end) }; }) : [];

  return <Sod2029Shell wide surface="books" introVariant="none" title="היכל הספרים"><div className="arb29 arh29" dir="rtl" style={royalRoomVars(use2029Palette())}>
    <header className="arb29-gate"><h1 className="arb29-title">היכל הספרים</h1><p>שמונה ספרים, {number(PAGES)} עמודים, וכל קו הוא עמוד. בחרו נושא, והעמודים שמדברים עליו יידלקו בכל הספרים יחד.</p></header>
    {!hall ? <div className="arb29-opening" role="status">{failed ? <><p>מפת הספרים לא נטענה.</p><button type="button" onClick={open}>לנסות שוב</button></> : <p>מדליקים את המדפים…</p>}</div> : <>
      <div className="arh29-topics" role="group" aria-label="נושא שמאיר את הספרים">{hall.subjects.map(item => { const count = SLUGS.filter(name => found[item.id][name].seen.length + found[item.id][name].maybe.length).length;
        return <button type="button" key={item.id} aria-pressed={item.id === topic.id} onClick={() => { setSubject(item.id); setAll(false); }}>{item.label}<small>{books(count)}</small></button>; })}</div>
      <div className="arh29-hall">
        <section className="arh29-stage" aria-labelledby="arh29-name" key={slug}>
          <RoyalBookSign2029 sign={nature.sign} signs={hall.signs} chapters={book.chapters} label={`הסימן של ${short(slug)}: ${nature.line}`} />
          <h2 id="arh29-name" className="arb29-display">{short(slug)}</h2><p className="arh29-who">{book.author}</p><p>{nature.line}</p>
          <div className="arb29-actions">{slug === "ahavat-torah" ? <Link className="arh29-door" to={{ search: MUSEUM }}>{nature.door}</Link> : <Link className="arh29-door" to={book.experience?.href || `/book/${slug}`}>{nature.door}</Link>}
            <button type="button" onClick={() => show(slug, nature.page || 1)}>לפתוח את הצילום</button></div>
        </section>
        <div className="arh29-shelves">{LIBRARY_SHELVES.map(shelf => <section key={shelf.id} aria-label={shelf.title}><h3>{shelf.title}<small>{shelf.line}</small></h3><ul>{shelf.books.map(name => { const { seen, maybe } = here[name], count = seen.length + maybe.length, own = topic.own.includes(name);
          return <li key={name} data-chosen={name === slug || undefined}><button type="button" aria-pressed={name === slug} onClick={() => setSlug(name)}><b>{short(name)}</b><small>{own ? "זה הספר עצמו" : count ? pages(count) : `${BOOK[name].pdfPages} עמודים, ללא התאמה`}</small></button>
            <RoyalLeaves2029 manifest={BOOK[name]} seen={own ? [] : seen} maybe={own ? [] : maybe} longest={LONGEST} onPage={page => show(name, page)} label={`${short(name)}: ${topic.label} ב־${count} מתוך ${BOOK[name].pdfPages} עמודים`} /></li>; })}</ul></section>)}
          <p className="arh29-key"><span><i className="seen" />נבדק מול הצילום</span><span><i className="maybe" />נמצא בחילוץ מכונה, עוד לא נבדק</span><span><i className="leaf" />עמוד</span></p></div>
      </div>

      {rows.length > 0 && <section className="arh29-printed" aria-labelledby="arh29-printed-title"><h2 id="arh29-printed-title" className="arb29-display">{topic.label}, כפי שנדפס</h2>
        <ul>{shown.map(r => <Printed key={`${r.name}-${r.page}`} lines={lines} subject={topic.id} label={topic.label} slug={r.name} page={r.page} row={r.row} onOpen={show} />)}</ul>
        {rows.length > 6 && <button type="button" className="arh29-more" aria-expanded={all} onClick={() => setAll(!all)}>{all ? "פחות שורות" : `כל ${rows.length} השורות`}</button>}</section>}
      {waiting.length > 0 && <section className="arh29-waiting" aria-labelledby="arh29-waiting-title"><h2 id="arh29-waiting-title">עוד לא נבדקו מול הצילום</h2><dl>{waiting.map(name => <div key={name}><dt>{short(name)}</dt><dd>{here[name].maybe.map(page => <button type="button" key={page} onClick={() => show(name, page)} aria-label={`${short(name)}, עמוד ${page}`}>{page}</button>)}</dd></div>)}</dl>
        {here["sefer-yetzirah"] && !topic.own.includes("sefer-yetzirah") && <p>{LIBRARY_SOURCE_NOTES["sefer-yetzirah"]}</p>}</section>}

      <section className="arh29-relations" aria-labelledby="arh29-relations-title"><h2 id="arh29-relations-title" className="arb29-display">מה הספרים אומרים זה לזה</h2><ul>{LIBRARY_RELATIONS.map(item => <li key={item.id}><h3>{item.title}</h3><p>{item.text}</p>
        <div className="arb29-actions">{item.pages.map(([name, page]) => <button type="button" key={`${name}-${page}`} onClick={() => { setSubject(item.subject); show(name, page); }}>{short(name)}, {page}</button>)}{item.ask && <Link to={`/gematria?q=${encodeURIComponent(item.ask)}`}>{item.ask} במחשבון</Link>}</div></li>)}</ul></section>

      <section className="arh29-floor" aria-labelledby="arh29-floor-title"><h2 id="arh29-floor-title" className="arb29-display">הרצפה היא התורה</h2><p>{number(floor.reduce((a, p) => a + p.letters, 0))} אותיות, חמישה חומשים, 54 פרשות. רוחב כל אבן הוא מספר האותיות שבה, וכל אבן נפתחת במגדל של אהבת תורה.</p>
        <nav aria-label="54 הפרשות" tabIndex={-1}>{CHUMASH.map((_, row) => <div key={row}>{floor.filter(p => p.book === row).map(p => <Link key={p.name} to={{ search: `${MUSEUM}&lens=tower&at=${p.from}` }} style={{ "--letters": p.letters }} data-tone={p.i % 5} data-slim={p.letters < 3800 || undefined} title={`${p.name}, ${number(p.letters)} אותיות`}><span>{p.name}</span></Link>)}</div>)}</nav></section>
    </>}
    {leaf && <Suspense fallback={null}><RoyalSource2029 slug={leaf[0]} page={leaf[1]} onClose={() => setLeaf(null)} /></Suspense>}
  </div></Sod2029Shell>;
}
