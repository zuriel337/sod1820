// "Connections and findings": everything the library knows between its books. The subjects that light the pages, the map of the pages of every book, the
// printed lines, what was not looked at yet, what the books say to one another, the rooms of research and the floor of the Torah. Read only when its tab is
// asked for. The choice of a subject stays in the address (`?subject=`), so every link that was shared before still leads to the same subject.
import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AHAVAT_MUSEUM_PATH } from "../../../../data/ahavatParts2029.js";
import { characterOf, LIBRARY_RELATIONS, LIBRARY_SOURCE_NOTES, pagesOf } from "../../../../data/royalLibrary2029.js";
import RoyalLeaves2029 from "./RoyalLeaves2029.jsx";

const NONE = { seen: [], maybe: [] }, CHUMASH = [12, 23, 33, 43, 54], number = v => v.toLocaleString("he-IL");
const books = n => (n === 1 ? "ספר אחד" : `${n} ספרים`), pages = n => (n === 1 ? "עמוד אחד" : `${n} עמודים`), nameOf = book => characterOf(book).short || book.title;

function Printed({ lines, subject, label, name, page, row, onOpen }) {
  return <li className="arh29-line"><button type="button" data-action-id="books.printed" onClick={onOpen} aria-label={`${label} בצילום של ${name}, עמוד ${page}`}>
    <span className="arh29-ink" aria-hidden="true" style={{ "--strip": `url("${lines.url(subject)}")`, "--row": row, "--rows": lines.rows[subject].length }} /><b>{name}<i>עמוד {page}</i></b></button></li>;
}

/** `books` in the order of the shelves, `asked` the subject of the address, `readable` and `opened` the state of a book, `onSubject` and `onPage` the two choices, `onBook` the way to its place on the shelf. */
export default function LibraryRelations({ hall, books: all, asked, start, readable, opened, onSubject, onPage, onBook }) {
  const [every, setEvery] = useState(false), slugs = useMemo(() => all.map(book => book.slug), [all]), BOOK = useMemo(() => Object.fromEntries(all.map(book => [book.slug, book])), [all]), longest = Math.max(...all.map(book => book.pdfPages)), short = slug => nameOf(BOOK[slug]);
  const found = useMemo(() => (hall ? Object.fromEntries(hall.subjects.map(item => [item.id, Object.fromEntries(slugs.map(book => [book, pagesOf(hall, book, item.id)]))])) : null), [hall, slugs]);
  const lines = useMemo(() => hall && { ...hall.lines, url: id => new URL(`${import.meta.env.BASE_URL === "./" ? "./" : "/"}book-data/royal-lines.${id}.webp`, document.baseURI).href }, [hall]);
  const topic = hall && (hall.subjects.find(item => item.id === (asked || start)) || hall.subjects[0]), here = topic && found[topic.id];
  const rows = topic ? (lines.rows[topic.id] || []).map(([name, page], row) => ({ name, page, row })).filter(r => BOOK[r.name] && readable(r.name)) : [];
  // One line from every book first, then the remaining ones.
  const order = slugs.map(name => rows.find(r => r.name === name)).filter(Boolean), shown = rows.length <= 6 ? rows : every ? [...order, ...rows.filter(r => !order.includes(r))] : order;
  const waiting = topic ? slugs.filter(name => readable(name) && here[name].maybe.length) : [], rooms = all.filter(book => opened(book.slug) && book.intake.rooms), inside = readable("ahavat-torah"), Stone = inside ? Link : "a";
  let begin = 0; const floor = hall ? hall.floor.map(([name, letters], i) => { const from = begin; begin += letters; return { name, letters, from, i, book: CHUMASH.findIndex(end => i < end) }; }) : [];

  return <div className="arh29-ties">
    <section className="arh29-lit" aria-labelledby="arh29-lit-title"><h2 id="arh29-lit-title" className="arb29-display">באילו עמודים נמצא הנושא</h2>
      <div className="arh29-topics" role="group" aria-label="נושא שמאיר את הספרים" aria-busy={!hall || undefined}>{hall?.subjects.map(item => { const count = slugs.filter(name => found[item.id][name].seen.length + found[item.id][name].maybe.length).length;
        return <button type="button" data-action-id="books.subject" key={item.id} aria-pressed={item.id === topic.id} onClick={() => { onSubject(item.id); setEvery(false); }}>{item.label}<small>{books(count)}</small></button>; })}</div>
      <ul className="arh29-maps">{all.map(book => { const name = book.slug, { seen, maybe } = here?.[name] || NONE, count = seen.length + maybe.length, own = topic?.own.includes(name);
        return <li key={name}><button type="button" data-action-id="books.map" onClick={() => onBook(name)}><b>{short(name)}</b><small>{own ? "זה הספר עצמו" : count ? pages(count) : `לא נמצא, מתוך ${pages(book.pdfPages)}`}</small></button>
          <RoyalLeaves2029 manifest={book} seen={own ? [] : seen} maybe={own ? [] : maybe} longest={longest} onPage={readable(name) ? page => onPage(name, page) : null} label={topic ? `${short(name)}: ${topic.label} ב־${count} מתוך ${book.pdfPages} עמודים` : `${short(name)}: ${book.pdfPages} עמודים`} /></li>; })}</ul>
      <p className="arh29-key"><span><i className="seen" />נבדק מול הצילום</span><span><i className="maybe" />נמצא בחילוץ מכונה, עוד לא נבדק</span><span><i className="leaf" />עמוד</span></p></section>
    {hall && <>
      {rows.length > 0 && <section className="arh29-printed" aria-labelledby="arh29-printed-title"><h2 id="arh29-printed-title" className="arb29-display">{topic.label}, כפי שנדפס</h2>
        <ul>{shown.map(r => <Printed key={`${r.name}-${r.page}`} lines={lines} subject={topic.id} label={topic.label} name={short(r.name)} page={r.page} row={r.row} onOpen={() => onPage(r.name, r.page)} />)}</ul>
        {rows.length > 6 && <button type="button" className="r29-btn arh29-more" data-action-id="books.lines" aria-expanded={every} onClick={() => setEvery(!every)}>{every ? "פחות שורות" : `כל ${rows.length} השורות`}</button>}</section>}
      {waiting.length > 0 && <section className="arh29-waiting" aria-labelledby="arh29-waiting-title"><h2 id="arh29-waiting-title">עוד לא נבדקו מול הצילום</h2><dl>{waiting.map(name => <div key={name}><dt>{short(name)}</dt><dd>{here[name].maybe.map(page => <button type="button" data-action-id="books.waiting" key={page} onClick={() => onPage(name, page)} aria-label={`${short(name)}, עמוד ${page}`}>{page}</button>)}</dd></div>)}</dl>
        {slugs.filter(name => LIBRARY_SOURCE_NOTES[name] && !topic.own.includes(name)).map(name => <p key={name}>{LIBRARY_SOURCE_NOTES[name]}</p>)}</section>}

      <section className="arh29-relations" aria-labelledby="arh29-relations-title"><h2 id="arh29-relations-title" className="arb29-display">מה הספרים אומרים זה לזה</h2><ul>{LIBRARY_RELATIONS.map(item => <li key={item.id}><h3>{item.title}</h3><p>{item.text}</p>
        <div className="arb29-actions">{item.pages.map(([name, page]) => (readable(name) ? <button type="button" className="r29-btn" data-action-id="books.cited" key={`${name}-${page}`} onClick={() => onPage(name, page, item.subject)}>{short(name)}, {page}</button> : <span className="arh29-place" key={`${name}-${page}`}>{short(name)}, עמוד {page}</span>))}{item.ask && <Link to={`/gematria?q=${encodeURIComponent(item.ask)}`}>{item.ask} במחשבון</Link>}</div></li>)}</ul></section>

      {rooms.length > 0 && <section className="arh29-rooms" aria-labelledby="arh29-rooms-title"><h2 id="arh29-rooms-title" className="arb29-display">גילויים ומסעות מתוך הספרים</h2><ul>{rooms.map(book => <li key={book.slug}><p>{characterOf(book).line}</p><Link className="r29-btn" to={book.intake.rooms}>{nameOf(book)}: {characterOf(book).door}</Link></li>)}</ul></section>}

      <section className="arh29-floor" aria-labelledby="arh29-floor-title"><h2 id="arh29-floor-title" className="arb29-display">הרצפה היא התורה</h2><p>{number(floor.reduce((a, p) => a + p.letters, 0))} אותיות, חמישה חומשים, 54 פרשות. רוחב כל אבן הוא מספר האותיות שבה{inside && ", וכל אבן נפתחת במגדל של אהבת תורה"}.</p>
        <nav aria-label="54 הפרשות" tabIndex={-1}>{CHUMASH.map((_, row) => <div key={row}>{floor.filter(p => p.book === row).map(p => <Stone key={p.name} {...(inside && { to: `${AHAVAT_MUSEUM_PATH}?lens=tower&at=${p.from}` })} style={{ "--letters": p.letters }} data-tone={p.i % 5} data-slim={p.letters < 3800 || undefined} title={`${p.name}, ${number(p.letters)} אותיות`}><span>{p.name}</span></Stone>)}</div>)}</nav></section>
    </>}
  </div>;
}
