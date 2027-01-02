// One part of a book, read in the royal rooms: the words of the book in the middle and the explanation of every page beside them, as a page of an old
// book carries its commentary in the margin. One page for every book whose words were prepared by parts (scripts/build-book-parts.mjs, `intake.parts`).
//   /book/<slug>/<part>          the part from its beginning      /book/<slug>/<part>#s48   one passage
//   /book/<slug>?page=19         the part that holds page 19, open at that page; every address that was shared before still leads to its place
import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import CanonicalProgress from "../components/CanonicalProgress.jsx";
import EditionLine from "../components/books2029/EditionLine.jsx";
import JourneyReturn2029, { useJourneyBehind } from "../components/books2029/royal/JourneyReturn2029.jsx";
import Sod2029Shell from "../components/experience2029/Sod2029Shell.jsx";
import HallRow2029 from "../components/heichal/HallRow2029.jsx";
import Steps2029, { Arrow } from "../components/heichal/Steps2029.jsx";
import ShareActions from "../components/ShareActions.jsx";
import WaitingLine from "../components/WaitingLine.jsx";
import PrintLeaf from "../components/books2029/royal/PrintLeaf.jsx";
import { chapterForBookPage } from "../data/bookReader2029.js";
import { bookPlace, pageDoor, pageWitness } from "../data/bookIntake.js";
import { keepBookPage } from "../lib/bookReadingPlace2029.js";
import { landAt, useReadingPlace } from "../lib/useReadingPlace.js";
import { findInBook, searchablePages } from "../lib/bookSearch.js";
import { wasReturnedEntry } from "../lib/historyEntryMemory2029.js";
import { royalRoomVars, use2029Palette } from "../lib/palette2029.js";
import { publicBookReadingLocation2029 } from "../lib/research/bookPublicReadingLocation2029.js";
import { useReturnPlace } from "../lib/returnPlace2029.js";
import { fetchBookFile } from "../lib/bookFile2029.js";
import { applySeo } from "../lib/seo.js";
import { SHARE_SITE } from "../lib/share.js";
import "../components/books2029/royal/royalMuseum2029.css";
import "../components/books2029/royal/royalReading2029.css";
import "../components/heichal/writing.css";
import "../components/books2029/royal/bookPart.css";

const RoyalSource2029 = lazy(() => import("../components/books2029/royal/RoyalSource2029.jsx"));
const json = url => fetchBookFile(url).then(answer => (answer.ok ? answer.json() : Promise.reject(new Error(String(answer.status)))));
const partHref = (book, part) => `/book/${book.slug}/${part.id}`;
/** The name of a part beside an arrow: a title with an explanation after a colon is known there by its first words. */
const near = part => part.title.split(": ")[0];
const opening = item => (item.words?.split(/\s+/).slice(0, 5).join(" ") || item.ask || "").replace(/[\s,.:;?\-–]+$/, "");
/** Long words are set in paragraphs at the end of a sentence, for the eye only: no letter is added, moved or left out. */
export function paragraphs(words, least = 420) {
  const out = []; let line = "";
  for (const sentence of words.split(/(?<=[.:?!])\s+/)) { line = line ? `${line} ${sentence}` : sentence; if (line.length >= least) { out.push(line); line = ""; } }
  if (line) { if (out.length && line.length < 90) out[out.length - 1] += ` ${line}`; else out.push(line); }
  return out;
}

function Find({ book, go }) {
  const [words, setWords] = useState(""), [pages, setPages] = useState(null), [failed, setFailed] = useState(false), asked = useRef(false);
  const load = () => { if (asked.current) return; asked.current = true; setFailed(false); json(book.pageTextUrl).then(text => setPages(searchablePages(text)), () => { asked.current = false; setFailed(true); }); };
  const found = useMemo(() => (pages ? findInBook(pages, words) : []), [pages, words]), wanted = words.trim().length > 1;
  return <form className="bkp-find" role="search" onSubmit={event => { event.preventDefault(); if (found.length) go(found[0]); }}>
    <label className="write337"><input aria-label={`חיפוש בתוך ${book.title}`} data-action-id="book.find" type="search" value={words} maxLength={80} placeholder="הקש מילה לחיפוש בספר" onFocus={load} onChange={event => { load(); setWords(event.target.value); }} /></label>
    <div className="bkp-found" aria-live="polite">{wanted && (failed ? <p>החיפוש לא נטען. <button data-action-id="book.retry" type="button" className="arr29-page" onClick={load}>לנסות שוב</button></p> : !pages ? <WaitingLine>פותח את החיפוש בספר…</WaitingLine>
      : <><p>{found.length ? (found.length === 1 ? "נמצא בעמוד אחד" : `נמצא ב־${found.length} עמודים`) : book.intake.edition.typed ? "המילה לא נמצאה בספר" : "לא נמצאה. החיפוש קורא את הצילום באופן אוטומטי ואינו שלם, ולכן ייתכן שהמילה מופיעה בספר."}</p>{found.length > 0 && <ul>{found.map(page => <li key={page}><button data-action-id="book.found" type="button" className="arr29-page" onClick={() => go(page)} aria-label={`עמוד ${page}, ${chapterForBookPage(book, page)?.title}`}>{page}</button></li>)}</ul>}</>)}</div>
  </form>;
}

const Deep = ({ label, entries }) => { const said = entries.filter(entry => entry.say); return said.length > 0 && <details><summary data-action-id="book.deep">{label}</summary><div>{said.map((entry, i) => <div className="arr29-unit" key={i}>{entry.ask && <h3>{entry.ask}</h3>}<p>{entry.say}</p></div>)}</div></details>; };

function Gloss({ gloss, part, notes, scan, share, children, leaf, as: Name = "h3" }) {
  const title = gloss.title?.replace(`${part.title} · `, ""), said = <>{gloss.say && <p>{gloss.say}</p>}{gloss.points && <ul>{gloss.points.map(point => <li key={point}>{point}</li>)}</ul>}
    {notes.filter(note => note.page === gloss.page).map(note => <p className="bkp-note" key={note.text}>{note.text}</p>)}{gloss.voices && <p className="bkp-voices">הפירושים בחלק הזה של הספר: {gloss.voices.join(" · ")}</p>}{children}</>;
  return <section className="bkp-gloss" id={`p${gloss.page}`} tabIndex={-1} aria-label={`הסבר לעמוד ${gloss.page}`}><header>{title && <Name>{title}</Name>}<span className="bkp-acts">{scan(gloss.page)}{share?.(`p${gloss.page}`, `עמוד ${gloss.page}`, "העמוד")}</span></header>{leaf ? <div className="bkp-open">{leaf}<div className="bkp-say">{said}</div></div> : said}</section>;
}

/** The words of a passage with the places marked where the edition says something else; `only` keeps one kind of place. */
function Words({ item, only = () => true, near }) {
  const marks = (item.readings || []).filter(only); let count = 0;
  const lines = paragraphs(item.words).map(text => { const words = text.split(/\s+/), start = count; count += words.length; return { words, start, end: count }; });
  const shown = near ? lines.filter(line => near.from >= line.start && near.from <= line.end && (near.from < line.end || line === lines.at(-1)) || (near.from < line.end && near.to > line.start)) : lines;
  return shown.map(({ words, start, end }) => { const here = marks.filter(mark => mark.to > mark.from && mark.from < end && mark.to > start); if (!here.length) return <p key={start}>{words.join(" ")}</p>;
    const out = []; let at = start; for (const mark of here) { const a = Math.max(mark.from, start), b = Math.min(mark.to, end); if (a < at) continue; out.push(words.slice(at - start, a - start).join(" "), " ", <mark key={a}>{words.slice(a - start, b - start).join(" ")}</mark>, " "); at = b; }
    return <p key={start}>{out}{words.slice(at - start).join(" ")}</p>; });
}
const missing = text => text || "אין";
/** What each witness says at one place, in the order of the words, and the way to the page of the edition. Neither is called the right one. */
function Witnesses({ item, change, compare, note }) {
  const words = change.closing ? <p>{change.other}</p> : change.long ? <>{change.other && <p><q>{change.other}</q></p>}{!note && <p>{change.words ? "המילים המסומנות כתובות אחרת בעמודי המהדורה." : "המילים האלה נמצאות רק בעמודי המהדורה."}</p>}</> : <p><span>{change.before} </span><mark>{missing(change.words)}</mark><span> {change.after}</span><small>במהדורה: <b>{missing(change.other)}</b></small></p>;
  return <>{words}{note && <p className="bkp-why">{note}</p>}<button type="button" data-action-id="book.compare" className="arr29-page" onClick={() => compare(item, change)} aria-label={`להשוות לעמוד ${change.page} במהדורה`}>להשוות לעמוד {change.page}</button></>;
}
function Readings({ item, compare, said }) {
  const all = item.readings || [], long = all.filter(change => change.long), rest = all.filter(change => !change.long), note = said?.[item.id];
  return <>{long.map(change => <aside className="bkp-variant" key={change.from} aria-label="הבדל נוסח"><b>הבדל נוסח</b><Witnesses {...{ item, change, compare, note }} /></aside>)}
    {rest.length > 0 && <details className="bkp-readings"><summary data-action-id="book.readings">{rest.length === 1 ? "הבדל נוסח אחד בסעיף" : `${rest.length} הבדלי נוסח בסעיף`}</summary><ul>{rest.map(change => <li key={`${change.from}-${change.other}`}><Witnesses {...{ item, change, compare }} /></li>)}</ul>{note && !long.length && <p className="bkp-why">{note}</p>}</details>}
    {note && !all.length && <details className="bkp-readings"><summary data-action-id="book.readings">הערת מקור</summary><p className="bkp-why">{note}</p></details>}</>;
}

function Passage({ item, first, more, share, compare, said }) {
  return <article className="bkp-passage" id={item.id} tabIndex={-1} data-voice={item.speaker ? (first ? "asks" : "answers") : undefined}>
    <header><h2>{item.speaker || opening(item)}</h2>{item.mark && <span>סעיף {item.mark}</span>}{share(item.id, `${item.speaker ? `${item.speaker}, ` : ""}סעיף ${item.mark || ""}`)}</header>
    {item.words && <div className="bkp-words"><Words item={item} only={change => change.long} /></div>}
    <Readings {...{ item, compare, said }} />
    <Deep label="להעמיק בסעיף" entries={[item, ...more]} />
  </article>;
}

/** What an address inside the book asks for: a part, a page in it, or nothing that the book has. */
export function readingPlace(book, place, { search = "", hash = "" } = {}) {
  if (place) { const part = book.chapters.find(item => item.id === place); return part ? { part } : null; }
  const at = publicBookReadingLocation2029(book, { search, hash });
  return at.issue ? null : { part: chapterForBookPage(book, at.page), page: at.page };
}

/** Where the words come from, by the terms of their licence: the page, its version, the licence, and what was changed here. */
function Credit({ credit, differ }) {
  const out = (href, text) => <a href={href} target="_blank" rel="noreferrer">{text}</a>;
  return <div className="bkp-credit"><p>דברי הספר לפי {credit.site || "המקור"}, {out(credit.url, credit.page || "דף המקור")}{credit.revision && <>, {out(credit.revision, `גרסה מיום ${credit.date}`)}</>}, מאת כותבי הדף שם. הנוסח מוגש כאן ברישיון {credit.licenseUrl ? out(credit.licenseUrl, credit.license) : credit.license}, גם אחרי השינויים.</p>
    {credit.changed && <p>מה שונה כאן: {credit.changed.join(". ")}.</p>}<p>ההסברים והתקצירים נכתבו באתר, ואינם חלק מן הנוסח הזה.</p>
    {differ.length > 0 && <p>הבדלי נוסח מן המהדורה, בסעיפים: {differ.map((item, i) => <React.Fragment key={item.id}>{i > 0 && " "}<a className="arr29-page" href={`#${item.id}`}>{item.mark}</a></React.Fragment>)}</p>}</div>;
}

export default function BookPartPage({ book, place = "" }) {
  const location = useLocation(), at = readingPlace(book, place, location), palette = use2029Palette();
  useEffect(() => { if (!at) applySeo({ title: `אין מקום כזה בספר · ${book.title}`, description: "הכתובת אינה מובילה למקום בספר.", path: `/book/${book.slug}`, noindex: true }); }, [at, book]);
  if (at) return <Reading key={at.part.id} {...{ book, part: at.part, page: at.page }} />;
  return <Sod2029Shell surface="books" introVariant="none" title={book.title}><div className="arb29 arr29 arr29-read" dir="rtl" style={royalRoomVars(palette)}><header className="arr29-head"><h1 className="arb29-title">אין מקום כזה בספר</h1><p>ייתכן שהקישור נקטע. ב{book.title} יש {book.pdfPages} עמודים, וכל החלקים מופיעים בתוכן הספר.</p><div className="arb29-actions"><Link className="r29-btn is-primary arg29-main" to={`/book/${book.slug}#contents`}>לתוכן הספר</Link></div></header></div></Sod2029Shell>;
}

function Reading({ book, part, page }) {
  const { hash, key } = useLocation(), navigate = useNavigate(), behind = useJourneyBehind(), [data, setData] = useState(null), [failed, setFailed] = useState(false), [leaf, setLeaf] = useState(null), [beside, setBeside] = useState(null), [narrow] = useState(() => globalThis.matchMedia?.("(max-width:900px)").matches || false);
  const k = book.chapters.indexOf(part), before = book.chapters[k - 1], after = book.chapters[k + 1], url = `${SHARE_SITE}${partHref(book, part)}`, notes = book.intake.notes || [], home = `/book/${book.slug}`;
  const items = data?.blocks.flatMap(block => block.items) || [], voice = items.find(item => item.speaker)?.speaker, words = items.some(item => item.words), named = items.filter(item => item.words), pages = data && !words ? data.blocks.map(block => block.glosses[0]) : [];
  const load = useCallback(() => { setFailed(false); json(`/book-data/${book.slug}/${part.id}.json`).then(setData, () => setFailed(true)); }, [book.slug, part.id]);
  useEffect(load, [load]);
  useEffect(() => { applySeo({ title: `${part.title} · ${book.title}`, description: part.guide, path: partHref(book, part), type: "article" }); }, [book, part]);
  const target = page && page !== part.from ? `p${page}` : hash.slice(1);
  useEffect(() => { const node = data && target && !wasReturnedEntry() && document.getElementById(target); return node ? landAt(node) : undefined; }, [data, target, key]);
  useReadingPlace({ ready: Boolean(data), target, entryKey: key, places: words ? ".bkp-passage" : ".bkp-gloss", keep: at => keepBookPage(book.slug, items.find(item => item.id === at)?.page || Number(/^p(\d+)$/.exec(at)?.[1]) || part.from, null, part.id, at) });
  useReturnPlace({ ready: Boolean(data), entryKey: key });
  const open = to => () => navigate(to, { state: behind }), go = to => navigate(bookPlace(book, to).href, { state: behind });
  const back = before ? { title: near(before), go: open(partHref(book, before)) } : { title: "שער הספר", go: open(home) }, next = after && { title: near(after), go: open(partHref(book, after)) };
  const scan = number => <button data-action-id="book.page" type="button" className="arr29-page" onClick={() => setLeaf(number)} aria-label={`עמוד ${number} ${pageWitness(book)}`}>עמוד {number}</button>;
  const compare = (item, change) => { setBeside({ item, change }); setLeaf(change.page); }, close = () => { setLeaf(null); setBeside(null); };
  const share = (id, name, what = "הקטע") => <ShareActions type="page" variant="icon" appearance="quiet" url={`${url}#${id}`} title={`${name} · ${part.title} · ${book.title}`} entityId={`${book.intake.identity}:${id}`} sourceSurface="book-part" iconLabel={`לשתף את ${what}`} iconCopiedLabel="הקישור הועתק" />;
  return <Sod2029Shell wide surface="books" introVariant="none" title={`${part.title} · ${book.title}`}><div className="arb29 arr29 arr29-read bkp" dir="rtl" style={royalRoomVars(use2029Palette())}>
    <header className="arr29-head"><JourneyReturn2029 behind={behind} /><Steps2029 label="חלקי הספר" back={back} next={next} last="סוף הספר"><Link className="arr29-crumb" to={home} state={behind}>{book.title}</Link></Steps2029>
      <h1 className="arb29-title">{part.title}</h1><p>{part.guide}</p>
      <div className="arb29-actions"><button data-action-id="book.print" type="button" className="r29-btn" onClick={() => setLeaf(page || part.from)}>{pageDoor(book)}</button><HallRow2029 url={url} title={`${part.title} · ${book.title}`} entityId={`${book.intake.identity}:${part.id}`} surface="book-part" shareLabel="החלק" /></div>
      <Find {...{ book, go }} /></header>
    <div className="bkp-body" data-words={words || undefined}>
      <nav className="arr29-side" aria-label={`בתוך ${part.title}`}>{named.length > 0 && <details open={!narrow}><summary>{named.length === 1 ? "סעיף אחד" : `${named.length} סעיפים`}</summary><ol>{named.map(item => <li key={item.id}><Link to={`${partHref(book, part)}#${item.id}`} state={behind}>{item.mark ? `${item.mark}. ` : ""}{opening(item)}</Link></li>)}</ol></details>}
        {pages.length > 0 && <details open={!narrow}><summary>{pages.length} עמודים</summary><ol>{pages.map(gloss => <li key={gloss.page}><Link to={`${partHref(book, part)}#p${gloss.page}`} state={behind}>{gloss.page}. {gloss.title?.replace(`${part.title} · `, "")}</Link></li>)}</ol></details>}</nav>
      <div className="bkp-pages">
        {!data && <div className="arr29-wait" data-waiting={!failed || undefined}>{failed ? <><p>החלק לא נטען.</p><div className="arb29-actions"><button data-action-id="book.retry" type="button" className="r29-btn" onClick={load}>לנסות שוב</button></div></> : <CanonicalProgress compact title={`פותח את ${part.title}`} />}</div>}
        {data?.blocks.map(block => { const last = block.items.findLast(item => item.words); return last ? <div className="bkp-block" key={block.glosses[0].page}>
          <div className="bkp-text">{block.items.filter(item => item.words).map(item => <Passage key={item.id} item={item} first={item.speaker === voice} {...{ compare, said: data.credit?.said }} more={item === last ? [...block.items.filter(other => !other.words), ...(block.more || [])] : []} share={share} />)}</div>
          <aside className="bkp-margin">{block.glosses.map(gloss => <Gloss key={gloss.page} {...{ gloss, part, notes, scan }} />)}</aside></div>
          : <div className="bkp-block" data-plain key={block.glosses[0].page}><Gloss as="h2" {...{ gloss: block.glosses[0], part, notes, scan, share }} leaf={book.intake.leaf && <PrintLeaf book={book} page={block.glosses[0].page} open={setLeaf} />}><Deep label="להעמיק בעמוד" entries={block.items} /></Gloss></div>; })}
        {data && <><nav className="arr29-turn" aria-label="המשך הקריאה">{before && <Link to={partHref(book, before)} state={behind} rel="prev"><small><Arrow back /> לפני כן</small><b className="arb29-display">{before.title}</b></Link>}{after && <Link to={partHref(book, after)} state={behind} rel="next"><small>ממשיכים אל <Arrow /></small><b className="arb29-display">{after.title}</b></Link>}</nav>
          <p className="arr29-back"><Link to={`${home}#contents`} state={behind}>לתוכן הספר</Link></p>
          <p className="bkp-credit"><EditionLine edition={book.intake.edition} />{!words && (book.intake.edition.typed ? " דברי הספר נקראים בעמודים עצמם. ההסברים נוספו באתר." : " דברי הספר והפירושים שלידם נקראים בעמודי הדפוס עצמם. ההסברים נוספו באתר.")}</p>
          {data.credit && words && <Credit credit={data.credit} differ={named.filter(item => item.readings || data.credit.said?.[item.id])} />}</>}
      </div></div>
    {leaf != null && <Suspense fallback={null}><RoyalSource2029 slug={book.slug} page={leaf} onClose={close} beside={beside && <><h3>{beside.item.speaker}{beside.item.mark && `, סעיף ${beside.item.mark}`}</h3><p className="bkp-why">נוסח הקריאה. מסומנות המילים שכתובות אחרת בעמוד המהדורה.</p><Words item={beside.item} near={beside.change} />{!beside.change.closing && <p className="bkp-other">במהדורה: <b>{missing(beside.change.other)}</b></p>}</>} /></Suspense>}
  </div></Sod2029Shell>;
}
