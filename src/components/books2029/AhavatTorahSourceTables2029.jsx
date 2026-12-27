import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import StepArrow2029 from "../experience2029/StepArrow2029.jsx";
import { AHAVAT_PEOPLE_BOOKS, ahavatPeopleRows, ahavatPeopleCsv } from "../../data/ahavatTorahPeople2029.js";
import { ahavatLetterNumber } from "../../data/ahavatTorahLetters2029.js";
import { AHAVAT_TORAH_SOURCE } from "../../data/ahavatTorahSystem2029.js";
import { AHAVAT_ROOT_SECTIONS, AHAVAT_ROOT_COLUMNS, ahavatRootColumnJourney } from "../../data/ahavatTorahRoots2029.js";
import { ahavatReviewedRootFragments } from "../../data/ahavatTorahRootsCorrections2029.js";
import { AHAVAT_MEGILLOT, AHAVAT_MEGILLAH_LETTER_ROWS, ahavatMegillahRows, ahavatMegillahBars, ahavatMegillahCsv, ahavatMegillahBalance } from "../../data/ahavatTorahMegillot2029.js";
import { ahavatReaderQuery, ahavatReaderUnit, ahavatReaderUnitDomId } from "../../data/ahavatTorahReaderUnits2029.js";
import { AHAVAT_ATTRIBUTION_WINDOWS, AHAVAT_ATTRIBUTION_METHOD, AHAVAT_ERRATA_LINKS } from "../../data/ahavatTorahContentDepth2029.js";
import WaitingLine from "../WaitingLine.jsx";

const SpatialScene = lazy(() => import("./AhavatTorahSpatialScene2029.jsx"));
function setReaderUrl(key, value) {
  const url = new URL(window.location.href);
  if (value) url.searchParams.set(key, value);
  else url.searchParams.delete(key);
  window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
}
const readerParams = () => new URLSearchParams(window.location.search);
const initialUnit = () => ahavatReaderUnit(readerParams().get("readerUnit"));
function useReaderQuery(key) {
  const [query, setQuery] = useState(() => ahavatReaderQuery(readerParams(), key));
  const updateQuery = useCallback(value => { setQuery(value); setReaderUrl(key, value); }, [key]);
  return [query, updateQuery];
}
function downloadCsv(csv, filename) {
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function AhavatTorahPeopleReader2029({ onPage, activeScene, onScene }) {
  const [bookId, setBookId] = useState(() => {
    if (initialUnit()?.bookId) return initialUnit().bookId;
    const id = new URLSearchParams(window.location.search).get("peopleBook");
    return AHAVAT_PEOPLE_BOOKS.some(book => book.id === id) ? id : "bereshit";
  });
  const [query, setQuery] = useReaderQuery("peopleQuery");
  const [metric, setMetric] = useState(() => readerParams().get("peopleMetric") === "times" ? "times" : "words");
  const showScene = activeScene === "people";
  const [showDivisions, setShowDivisions] = useState(false);
  const [selectedBar, setSelectedBar] = useState("");
  const book = AHAVAT_PEOPLE_BOOKS.find(item => item.id === bookId);
  const rows = useMemo(() => ahavatPeopleRows(bookId, query), [bookId, query]);
  const unresolved = AHAVAT_PEOPLE_BOOKS.flatMap(item => item.rows).flatMap(row => [row.times, row.words]).filter(cell => cell.value === null).length;
  const bars = rows.filter(row => Number.isSafeInteger(row[metric].value)).map(row => ({ id: row.id, label: row.entity, count: row[metric].value }));
  const unit = metric === "words" ? "תיבות מיוחסות" : "פעמים בדברי המחבר";
  const openSource = (page, unitId = "") => onPage(page, "DS-05", unitId);
  const selectBook = next => {
    setBookId(next); setQuery(""); setSelectedBar("");
    setReaderUrl("peopleBook", next);
    openSource(AHAVAT_PEOPLE_BOOKS.find(item => item.id === next).pages[0]);
  };
  const selectBar = id => {
    const row = rows.find(item => item.id === id);
    if (row) { setSelectedBar(id); openSource(row.page, `people:${row.id}`); }
  };
  return <section id="ahavat29-people" className="ahavat29-letters" aria-labelledby="ahavat29-people-title">
    <header><div><span>אוריין תליתאי · דברי הספר</span><h3 id="ahavat29-people-title">אנשים, קבוצות וייחוסים</h3></div><strong>5<small>סיכומי חומשים</small></strong></header>
    <p className="ahavat29-ds01-guide"><b>הסבר נלווה:</b> המחבר מבחין בין כמה פעמים מיוחס דבר לאדם או לקבוצה, לבין כמה תיבות הוא כולל. אלה שני מדדים שונים: בחרו חומש, חפשו דמות והשוו כל מדד בנפרד. השמות המשותפים נשמרים יחד כפי שנדפסו.</p>
    <nav className="ahavat29-letter-books" aria-label="בחירת חומש בייחוסים">{AHAVAT_PEOPLE_BOOKS.map(item => <button type="button" key={item.id} aria-pressed={item.id === bookId} onClick={() => selectBook(item.id)}>{item.title}</button>)}</nav>
    <details className="ahavat29-source-details" onToggle={event => setShowDivisions(event.currentTarget.open)}><summary>קראו את הייחוסים לפי פרשה</summary>
      {showDivisions ? <>
      <p><b>הסבר נלווה:</b> {AHAVAT_ATTRIBUTION_METHOD.explanation}</p>
      <div className="ahavat29-data-table-wrap"><table className="ahavat29-data-table"><caption>חלוקות {book.title} כפי שנדפסו בספר</caption><thead><tr><th>יחידה</th><th>הסבר נלווה</th><th>דברי הספר</th></tr></thead><tbody>{AHAVAT_ATTRIBUTION_WINDOWS.filter(item => item.book === book.title).map(item => <tr key={item.id}><td>{item.title}</td><td>{item.explanation}</td><td>{item.pdfPages.map(page => <button type="button" key={page} onClick={() => openSource(page)}>PDF {page}</button>)}</td></tr>)}</tbody></table></div>
      </> : null}
    </details>
    <div className="ahavat29-table-tools"><label><span>חיפוש באנשים ובייחוסים</span><input type="search" maxLength={200} value={query} onChange={event => setQuery(event.target.value)} placeholder="דמות, קבוצה או מניין בדפוס" /></label><strong aria-live="polite">{rows.length} ייחוסים</strong></div>
    <nav className="ahavat29-letter-books" aria-label="מדד הייחוסים בתלת־ממד">{[["words", "תיבות מיוחסות"], ["times", "פעמים"]].map(([id, label]) => <button type="button" key={id} aria-pressed={id === metric} onClick={() => { setMetric(id); setReaderUrl("peopleMetric", id); }}>{label}</button>)}</nav>
    <div className="ahavat29-ds01-controls"><button type="button" aria-expanded={showScene} disabled={!bars.length} onClick={() => onScene(showScene ? "" : "people")}>{showScene ? "סגור מבנה ייחוסים בתלת־ממד" : "פתח מבנה ייחוסים בתלת־ממד"}</button>{book.pages.map(page => <button key={page} type="button" onClick={() => openSource(page)}>סיכום {book.title} · PDF {page}</button>)}<button type="button" disabled={!rows.length} onClick={() => downloadCsv(ahavatPeopleCsv(bookId, query, AHAVAT_TORAH_SOURCE.pdfUrl), `ahavat-torah-people-${bookId}.csv`)}>הורד ייחוסים למחקר · {rows.length} שורות</button></div>
    {showScene ? <><div className="ahavat29-letter-scene"><Suspense fallback={<WaitingLine>טוען את מבנה הייחוסים…</WaitingLine>}><SpatialScene mode="source-count" letterLabel={`${unit} · ${book.title}`} bars={bars} activeId={selectedBar} onSelect={selectBar} /></Suspense><p>ייצוג של מבנה הספר · גובה = {unit} בכל ייחוס · לחיצה פותחת את המקור</p></div><div className="ahavat29-letter-books" aria-label="נתוני מבנה הייחוסים">{bars.map(bar => <button type="button" key={bar.id} aria-pressed={selectedBar === bar.id} onClick={() => selectBar(bar.id)}>{bar.label} · {ahavatLetterNumber(bar.count)}</button>)}</div></> : null}
    {rows.length ? <div className="ahavat29-data-table-wrap"><table className="ahavat29-data-table"><caption>סיכום {book.title} · ייחוסים בדברי הספר</caption><thead><tr><th>ייחוס בדפוס</th><th>פעמים בדפוס</th><th>פעמים</th><th>תיבות בדפוס</th><th>תיבות</th><th>מקור</th></tr></thead><tbody>{rows.map(row => <tr key={row.id} id={ahavatReaderUnitDomId(`people:${row.id}`)} data-reader-unit={`people:${row.id}`}><td>{row.entity}</td><td>{row.times.printed === "?" ? "לא הוכרע" : row.times.printed}</td><td>{ahavatLetterNumber(row.times.value)}</td><td>{row.words.printed === "?" ? "לא הוכרע" : row.words.printed}</td><td>{ahavatLetterNumber(row.words.value)}</td><td><button type="button" onClick={() => openSource(row.page, `people:${row.id}`)}>PDF {row.page}</button></td></tr>)}</tbody></table></div> : <p role="status">לא נמצא ייחוס מתאים בחומש זה.</p>}
    <details className="ahavat29-source-details"><summary>פרטי המקור והכיסוי</summary><p>הקריאה המספרית כאן היא של סיכומי חמשת החומשים ב־PDF 26–30. טבלת כל פרשה וסיכום כלל התורה נשארים לקריאה במקור PDF 25–31 ואינם מוצגים כאילו תועתקו כולם. {unresolved} תאי מניין עמומים נשארו פתוחים, אינם אפס ואינם כלולים בגרף או כסכום מספרי ביצוא. מניין „פעמים” הוא יחידת הייחוס של המחבר, לא ספירת הופעות של שם ולא המניין הנפרד של „משה” ב־PDF 70. „תורה”, „דבר ה׳”, אנשים וקבוצות נשמרים כקטגוריות המקור; שורות משותפות אינן מפוצלות או מסוכמות יחד לסכום מומצא. הקריאה אינה אימות מנוע. הפרשנויות והתעתיק כאן אינם תחליף לצילום.</p><div className="ahavat29-ds01-controls">{[25, 26, 27, 28, 29, 30, 31].map(page => <button type="button" key={page} onClick={() => openSource(page)}>הסעיף המלא · PDF {page}</button>)}</div></details>
  </section>;
}

export function AhavatTorahPrintedNotes2029({ onPage }) {
  const [notesOpen, setNotesOpen] = useState(() => initialUnit()?.layer === "printed-note");
  return <section id="ahavat29-printed-notes" className="ahavat29-letters" aria-labelledby="ahavat29-printed-notes-title">
    <header><div><span>הגהות מודפסות</span><h3 id="ahavat29-printed-notes-title">הערות לצד דברי הספר</h3></div><strong>9<small>הערות</small></strong></header>
    <p className="ahavat29-ds01-guide">ההערות נדפסו בסוף הספר. אפשר לקרוא כל הערה במקור ולפתוח את הקטע שהיא עוסקת בו כאשר הוא אותר.</p>
    <details className="ahavat29-source-details" open={notesOpen} onToggle={event => setNotesOpen(event.currentTarget.open)}><summary>פתחו את ההערות והקטעים</summary>
      {AHAVAT_ERRATA_LINKS.map(note => <article id={ahavatReaderUnitDomId(note.id)} data-reader-unit={note.id} className="ahavat29-letter-reading" key={note.id}>
        <h4>{note.printedWork} · {note.printedOpening}</h4>
        <p><b>הגהות מודפסות:</b> {note.readableExcerpt}</p>
        <p><b>הסבר נלווה:</b> {note.explanation}</p>
        <div className="ahavat29-ds01-controls"><button type="button" onClick={() => onPage(note.sourcePdfPage, "DS-12", note.id)}>פתחו את ההערה · PDF {note.sourcePdfPage}</button>{note.targetPdfPage ? <button type="button" onClick={() => onPage(note.targetPdfPage, "DS-12", note.id)}>פתחו את הקטע · PDF {note.targetPdfPage}</button> : <span>עמוד הקטע טרם אותר</span>}{note.relatedPdfPages.filter(page => page !== note.targetPdfPage).map(page => <button type="button" key={page} onClick={() => onPage(page, "DS-12", note.id)}>תחילת הקטע · PDF {page}</button>)}</div>
      </article>)}
    </details>
  </section>;
}

function RootColumnNavigation({ columnId, onSelect }) {
  const journey = ahavatRootColumnJourney(columnId);
  if (!journey) return null;
  return <nav className="ahavat29-ds01-controls" aria-label={`המשך הקריאה בטור ${journey.position}`}>
    <button type="button" disabled={!journey.previous} title={journey.previous?.title} onClick={() => onSelect(journey.previous)}><StepArrow2029 to="previous" /> הטור הקודם</button>
    <span>טור {journey.position} מתוך {journey.total}</span>
    <button type="button" disabled={!journey.next} title={journey.next?.title} onClick={() => onSelect(journey.next)}>המשך לטור הבא <StepArrow2029 to="next" /></button>
  </nav>;
}

function RootColumnSourceDetails({ fragment, onSource }) {
  const [showReadings, setShowReadings] = useState(false);
  const [showWindowReviews, setShowWindowReviews] = useState(false);
  return <details className="ahavat29-source-details">
    <summary>תעתיק המכונה המקורי ופרטי ההגהה</summary>
    <p>בטור זה תועדו {fragment.appliedReadings.length} רשומות קריאה בהשוואה לצילום. קריאה שנמשכה מסומנת בהיסטוריה ואינה הנוסח הפעיל. יתר הטור עדיין דורש הגהה; התעתיק אינו ציטוט מאומת.</p>
    <p style={{ whiteSpace: "pre-wrap" }}>{fragment.originalOcr}</p>
    <details onToggle={event => { if (event.target === event.currentTarget) setShowReadings(event.currentTarget.open); }}>
      <summary>השוואת תיקוני הקריאה למקור · {fragment.readingDetails.length}</summary>
      {showReadings ? <ol aria-label="תיקוני הקריאה בטור">{fragment.readingDetails.map(reading => <li key={reading.id} data-root-reading={reading.id} data-root-reading-state={reading.supersededBy ? "withdrawn" : reading.restoresReadingId ? "restoration" : "current"}>
        {reading.supersededBy ? <p><b>קריאה זו נמשכה בבדיקה חוזרת ואינה משמשת בתעתיק העזר הנוכחי.</b></p> : null}
        <p>{reading.restoresReadingId ? "קריאה קודמת:" : "תעתיק המכונה:"} <del>{reading.before}</del><br />{reading.restoresReadingId ? "תעתיק העזר שהוחזר, עד להכרעה:" : "קריאה לאחר השוואה לצילום:"} <ins>{reading.after}</ins></p>
        <p>שורת תעתיק {reading.originalOcrLine} · מיקום בתעתיק העזר, לא מספר שורה בדפוס.</p>
        <div className="ahavat29-ds01-controls"><button type="button" onClick={onSource}>מקור התיקון · PDF {reading.pdfPage}</button></div>
      </li>)}</ol> : null}
    </details>
    <details><summary>מוקדים שנותרו להגהה</summary><p>אלה מוקדים תחומים להמשך, לא רשימה ממצה של כל שגיאות הטור. קריאה חלקית אינה הכרעה של המילה כולה.</p>{fragment.openReadings.length ? fragment.openReadings.map(reading => <p key={reading.id}><q>{reading.reading ?? reading.originalOcr}</q> · {reading.explanation}</p>) : <p>לא נותר מוקד פתוח מרשימת המעקב התחומה בטור זה; אין בכך הכרזה שהטור כולו הוגה.</p>}</details>
    <details onToggle={event => { if (event.target === event.currentTarget) setShowWindowReviews(event.currentTarget.open); }}>
      <summary>קריאה חוזרת במוקדים שנבדקו · {fragment.windowReviews.length}</summary>
      {showWindowReviews ? <ul aria-label="תוצאות הקריאה החוזרת">{fragment.windowReviews.map(review => <li key={review.id} data-root-window-review={review.id}>
        <p><b>{review.displayStatus}</b> · בתעתיק המקורי: <q>{review.originalOcr}</q>{review.reading ? <> · בקריאה החוזרת: <q>{review.reading}</q></> : null}</p>
        <p>{review.explanation}</p><div className="ahavat29-ds01-controls"><button type="button" onClick={onSource}>מקור הקריאה החוזרת · PDF {review.pdfPage}</button></div>
      </li>)}</ul> : null}
    </details>
  </details>;
}

export function AhavatTorahRootsReader2029({ onPage }) {
  const [expanded, setExpanded] = useState(() => readerParams().get("rootsOpen") === "1" || initialUnit()?.datasetId === "DS-11");
  const [bundle, setBundle] = useState(null);
  const [loadState, setLoadState] = useState("idle");
  const [retry, setRetry] = useState(0);
  const [query, setQuery] = useReaderQuery("rootsQuery");
  const [pendingColumn, setPendingColumn] = useState(null);
  const restoredColumn = useRef(false);
  const [page, setPage] = useState(() => {
    if (initialUnit()?.datasetId === "DS-11") return initialUnit().page;
    const requested = Number(new URLSearchParams(window.location.search).get("rootsPage"));
    return AHAVAT_ROOT_SECTIONS.some(section => section.page === requested) ? requested : 31;
  });
  useEffect(() => {
    if (!expanded || bundle) return;
    const controller = new AbortController();
    setLoadState("loading");
    fetch("/book-data/ahavat-torah.roots.json", { signal: controller.signal }).then(async response => {
      if (!response.ok) throw new Error("Root source unavailable");
      const data = await response.json();
      const fragments = ahavatReviewedRootFragments(data);
      if (fragments.length !== 10 || new Set(fragments.map(fragment => fragment.id)).size !== 10) throw new Error("Incomplete root source");
      if (!controller.signal.aborted) { setBundle(data); setLoadState("ready"); }
    }).catch(() => { if (!controller.signal.aborted) setLoadState("error"); });
    return () => controller.abort();
  }, [expanded, bundle, retry]);
  useEffect(() => {
    if (!bundle || restoredColumn.current) return;
    restoredColumn.current = true;
    const unit = initialUnit();
    // Preserve the real search on return. A conflicting hand-written query can
    // only be adjudicated after lazy source loading; clear it rather than hide
    // the explicitly requested source column. Subsequent user searches are free.
    if (unit?.datasetId === "DS-11" && query && !ahavatReviewedRootFragments(bundle, query).some(fragment => fragment.id === unit.id)) setQuery("");
  }, [bundle, query, setQuery]);
  const openSource = (next, unitId = "") => {
    setPage(next); setReaderUrl("rootsPage", String(next)); onPage(next, "DS-11", unitId);
  };
  const fragments = useMemo(() => ahavatReviewedRootFragments(bundle, query).filter(fragment => query || fragment.pdf_page === page), [bundle, query, page]);
  const continueColumn = column => {
    if (!column) return;
    setQuery("");
    setReaderUrl("rootsOpen", "1");
    openSource(column.page, column.id);
    setPendingColumn(column.id);
  };
  useEffect(() => {
    if (!pendingColumn) return;
    const target = document.getElementById(ahavatReaderUnitDomId(pendingColumn));
    if (!target) return;
    target.scrollIntoView({ block: "start", behavior: "instant" });
    target.focus({ preventScroll: true });
    setPendingColumn(null);
  }, [pendingColumn, fragments]);
  return <section id="ahavat29-roots" className="ahavat29-letters" aria-labelledby="ahavat29-roots-title">
    <header><div><span>שרשים בתורה · דברי הספר</span><h3 id="ahavat29-roots-title">קוראים את הרשימה ברצף</h3></div><strong>5<small>עמודי מקור</small></strong></header>
    <p className="ahavat29-ds01-guide"><b>הסבר נלווה:</b> המחבר אוסף צורות ומילים לאורך התורה. זו דרך להיכנס אל אוצר הלשון שלו: מעשה בראשית, האבות, יציאת מצרים, המשכן והמצוות, ועד חתימת התורה. בכל עמוד קוראים תחילה את הטור הימני ואחריו את השמאלי.</p>
    <nav className="ahavat29-letter-books" aria-label="עמודי רשימת השרשים">{AHAVAT_ROOT_SECTIONS.map(section => <button type="button" key={section.page} aria-pressed={section.page === page} onClick={() => openSource(section.page)}>{section.title} · PDF {section.page}</button>)}</nav>
    <p className="ahavat29-ds01-guide"><b>הסבר נלווה:</b> {AHAVAT_ROOT_SECTIONS.find(section => section.page === page).explanation}</p>
    <div className="ahavat29-ds01-controls"><button type="button" onClick={() => openSource(page)}>פתח רשימה מלאה · PDF {page}</button><button type="button" aria-expanded={expanded} onClick={() => { setReaderUrl("rootsOpen", expanded ? "" : "1"); setExpanded(value => !value); }}>{expanded ? "סגור תעתיק וחיפוש בשרשים" : "פתח תעתיק וחיפוש בשרשים"}</button></div>
    {expanded ? <>
      <div className="ahavat29-table-tools"><label><span>חיפוש ברשימת השרשים</span><input type="search" maxLength={200} value={query} onChange={event => setQuery(event.target.value)} placeholder="צורה כלשונה בספר או נושא העמוד" /></label><strong aria-live="polite">{fragments.length} טורים</strong></div>
      {loadState === "loading" ? <WaitingLine>טוען את תעתיק הרשימה…</WaitingLine> : loadState === "error" ? <div role="status"><p>התעתיק לא נטען. הרשימה המלאה זמינה ב־PDF שלצדו.</p><button type="button" onClick={() => setRetry(value => value + 1)}>נסה לטעון שוב</button></div> : null}
      {fragments.map(fragment => <article key={fragment.id} id={ahavatReaderUnitDomId(fragment.id)} data-reader-unit={fragment.id} className="ahavat29-letter-reading" tabIndex={-1} style={{ scrollMarginTop: 90 }}><h4>{AHAVAT_ROOT_SECTIONS.find(section => section.page === fragment.pdf_page).title} · טור {fragment.column === "right" ? "ימני" : "שמאלי"}</h4><p className="ahavat29-ds01-guide"><b>הסבר נלווה:</b> {AHAVAT_ROOT_COLUMNS.find(column => column.id === fragment.id).explanation}</p><div className="ahavat29-ds01-controls"><button type="button" onClick={() => openSource(fragment.pdf_page, fragment.id)}>מקור הרשימה · PDF {fragment.pdf_page}</button></div><div className="ahavat29-machine-text"><p>תעתיק עזר לקריאה · הגהה חלקית</p><pre>{fragment.text}</pre></div><RootColumnSourceDetails fragment={fragment} onSource={() => openSource(fragment.pdf_page, fragment.id)} /><RootColumnNavigation columnId={fragment.id} onSelect={continueColumn} /></article>)}
      {loadState === "ready" && !fragments.length ? <p role="status">לא נמצאה צורה מתאימה בתעתיק. אפשר לבדוק את עמודי המקור המלאים.</p> : null}
    </> : null}
    <details className="ahavat29-source-details"><summary>פרטי המקור והקריאה</summary><p>הסעיף מתחיל באמצע PDF 31, לא ב־PDF 30, ומסתיים בחלקו העליון של PDF 35. עשרת הטורים חולצו בנפרד, בסדר הקריאה, בלי טבלת האנשים שקודמת להם ובלי טבלת האותיות שאחריהם. מילות שומר־דף הושמטו מגבולות החילוץ כדי לא להכפילן. התעתיק הוא כלי איתור בלבד ואינו ציטוט מאומת: זיהוי ד׳/ר׳, סימני דפוס ומילים רבות דורשים הגהה מול הצילום. המניין 1,820 נשמר כטענת מחבר מן המחקר הקודם, לא כמספר יחידות שתועתקו ואומתו כאן. לא הוחלו פיצול לשלשות, איחוד צורות או כללי שורש מודרניים; לא נוצרו משפחות דקדוקיות או ספירות תלת־ממדיות משוערות.</p></details>
  </section>;
}

export function AhavatTorahMegillotReader2029({ onPage, selectedDatasetId, activeScene, onScene }) {
  const [kind, setKind] = useState(() => {
    if (initialUnit()?.kind) return initialUnit().kind;
    const requested = new URLSearchParams(window.location.search).get("scrollKind");
    return selectedDatasetId === "DS-10" || requested === "words" ? "words" : "letters";
  });
  const [megillahId, setMegillahId] = useState(() => {
    if (initialUnit()?.megillahId) return initialUnit().megillahId;
    const id = new URLSearchParams(window.location.search).get("scroll");
    return AHAVAT_MEGILLOT.some(item => item.id === id) ? id : "all";
  });
  const [query, setQuery] = useReaderQuery("scrollQuery");
  const showScene = activeScene === "scrolls";
  const [selectedBar, setSelectedBar] = useState("");
  const datasetId = kind === "words" ? "DS-10" : "DS-09";
  const unit = kind === "words" ? "תיבות" : "אותיות";
  const rows = ahavatMegillahRows(kind, megillahId, query);
  const bars = ahavatMegillahBars(kind, megillahId, query);
  const selected = AHAVAT_MEGILLOT.find(item => item.id === megillahId);
  const unresolved = AHAVAT_MEGILLAH_LETTER_ROWS.filter(row => row.count === null);
  const openSource = (page, unitId = "") => onPage(page, datasetId, unitId);
  useEffect(() => {
    const nextKind = selectedDatasetId === "DS-09" ? "letters" : selectedDatasetId === "DS-10" ? "words" : null;
    if (!nextKind || nextKind === kind) return;
    setKind(nextKind); setQuery(""); setSelectedBar("");
    setReaderUrl("scrollKind", nextKind);
    onPage(nextKind === "words" ? 43 : 42, selectedDatasetId);
  }, [selectedDatasetId, kind, onPage]);
  const selectKind = next => {
    setKind(next); setQuery(""); setSelectedBar(""); setReaderUrl("scrollKind", next);
    onPage(next === "words" ? 43 : 42, next === "words" ? "DS-10" : "DS-09");
  };
  const selectMegillah = next => {
    setMegillahId(next); setQuery(""); setSelectedBar(""); setReaderUrl("scroll", next);
    openSource(43, next === "all" ? "" : `scrolls-total:${next}:${kind}`);
  };
  const selectBar = id => {
    if (AHAVAT_MEGILLOT.some(item => item.id === id)) selectMegillah(id);
    else {
      const row = rows.find(item => item.id === id);
      if (row) { setSelectedBar(id); openSource(row.page, `scrolls:${row.id}`); }
    }
  };
  return <section id="ahavat29-scrolls" className="ahavat29-letters" aria-labelledby="ahavat29-scrolls-title">
    <header><div><span>אותיות ותיבות חמש מגילות · דברי הספר</span><h3 id="ahavat29-scrolls-title">נכנסים אל חמש המגילות</h3></div><strong>5<small>מגילות בדפוס</small></strong></header>
    <p className="ahavat29-ds01-guide"><b>הסבר נלווה:</b> כאן המחבר עובר מן התורה אל אסתר, שיר השירים, רות, איכה וקהלת. לכל מגילה מניין תיבות, מניין אותיות כולל ופירוט לפי צורות האותיות. בוחרים מגילה ומדד, ורואים את המניין לצד עמוד המקור שלו.</p>
    <nav className="ahavat29-letter-books" aria-label="בחירת מניין המגילות"><button type="button" aria-pressed={kind === "letters"} onClick={() => selectKind("letters")}>מניין האותיות</button><button type="button" aria-pressed={kind === "words"} onClick={() => selectKind("words")}>מניין התיבות</button></nav>
    <div className="ahavat29-letter-checkpoints" aria-label="סיכומי חמש המגילות בדפוס">{AHAVAT_MEGILLOT.map(item => <button type="button" key={item.id} id={ahavatReaderUnitDomId(`scrolls-total:${item.id}:${kind}`)} data-reader-unit={`scrolls-total:${item.id}:${kind}`} aria-pressed={item.id === megillahId} onClick={() => selectMegillah(item.id)}><span>{item.title}</span><strong>{ahavatLetterNumber(item[kind][1])}</strong><small>{unit} · סיכום המחבר</small></button>)}</div>
    <nav className="ahavat29-letter-books" aria-label="בחירת מגילה"><button type="button" aria-pressed={megillahId === "all"} onClick={() => selectMegillah("all")}>כל חמש המגילות</button>{AHAVAT_MEGILLOT.map(item => <button type="button" key={item.id} aria-pressed={megillahId === item.id} onClick={() => selectMegillah(item.id)}>{item.title}</button>)}</nav>
    <div className="ahavat29-table-tools"><label><span>חיפוש בטבלת המגילות</span><input type="search" maxLength={200} value={query} onChange={event => setQuery(event.target.value)} placeholder="מגילה, צורת אות או מספר בדפוס" /></label><strong aria-live="polite">{rows.length} שורות</strong></div>
    <div className="ahavat29-ds01-controls"><button type="button" aria-expanded={showScene} disabled={!bars.length} onClick={() => onScene(showScene ? "" : "scrolls")}>{showScene ? "סגור מבנה מגילות בתלת־ממד" : "פתח מבנה מגילות בתלת־ממד"}</button>{(kind === "letters" ? [42, 43] : [43]).map(page => <button key={page} type="button" onClick={() => openSource(page)}>מקור המגילות · PDF {page}</button>)}<button type="button" disabled={!rows.length} onClick={() => downloadCsv(ahavatMegillahCsv(kind, megillahId, query, AHAVAT_TORAH_SOURCE.pdfUrl), `ahavat-torah-megillot-${kind}-${megillahId}.csv`)}>הורד מגילות למחקר · {rows.length} שורות</button></div>
    {showScene ? <><div className="ahavat29-letter-scene"><Suspense fallback={<WaitingLine>טוען את מבנה המגילות…</WaitingLine>}><SpatialScene mode="source-count" letterLabel={`${unit} · ${selected?.title || "חמש המגילות"}`} bars={bars} activeId={selectedBar || megillahId} onSelect={selectBar} /></Suspense><p>ייצוג של מבנה הספר · גובה = {unit} {megillahId === "all" && !query ? "בסיכום כל מגילה" : "בשורת המקור"} · לחיצה פותחת את המקור</p></div><div className="ahavat29-letter-books" aria-label="נתוני מבנה המגילות">{bars.map(bar => <button type="button" key={bar.id} aria-pressed={selectedBar === bar.id} onClick={() => selectBar(bar.id)}>{bar.label} · {ahavatLetterNumber(bar.count)}</button>)}</div></> : null}
    {rows.length ? <div className="ahavat29-data-table-wrap"><table className="ahavat29-data-table"><caption>{unit} · {selected?.title || "חמש המגילות"} · קריאת דברי הספר</caption><thead><tr><th>מגילה</th><th>צורה</th><th>המניין בדפוס</th><th>מספר</th><th>מקור</th></tr></thead><tbody>{rows.map(row => <tr key={row.id} id={ahavatReaderUnitDomId(`scrolls:${row.id}`)} data-reader-unit={`scrolls:${row.id}`}><td>{row.megillah}</td><td>{row.form}</td><td>{row.printed === "?" ? "לא הוכרע" : row.printed}</td><td><b>{ahavatLetterNumber(row.count)}</b></td><td><button type="button" onClick={() => openSource(row.page, `scrolls:${row.id}`)}>PDF {row.page}</button></td></tr>)}</tbody></table></div> : <p role="status">לא נמצאה שורה מתאימה בחיפוש.</p>}
    <details className="ahavat29-source-details"><summary>פרטי המקור והקריאה</summary><p>מטריצת 28 צורות × חמש מגילות מתחילה ב־PDF 42 וממשיכה מ־ף׳ ב־PDF 43. שׁין ושׂין וחמש הצורות הסופיות נשמרות בנפרד. {unresolved.length} מתוך 140 תאים נשארו ללא הכרעה מספרית: הם אינם אפס, אינם נגזרים מסיכומי המגילות, אינם מוצגים כעמודות ומיוצאים כתא מספר ריק. הסיכומים הכוללים ומנייני התיבות מודפסים בנפרד ב־PDF 43; לחיצה על סיכום פותחת אותו ולא את העמוד שבו מתחילה המטריצה. הסדר הוא סדר הדפוס. זו קריאת דברי המחבר, לא ספירת קורפוס או אימות מנוע.</p><ul>{AHAVAT_MEGILLOT.map(item => {
      const balance = ahavatMegillahBalance(item.id);
      return <li key={item.id}>{item.title}: {item.letters[0]} אותיות; {item.words[0]} תיבות. {balance.rowTotal === null ? "סכום שורות האותיות פתוח עד להכרעת התאים." : `סכום קריאת השורות: ${ahavatLetterNumber(balance.rowTotal)}; פער מן הסיכום המודפס: ${balance.delta}.`}</li>;
    })}</ul><p>תאים להשלמת קריאה: {unresolved.map(row => `${row.megillah} / ${row.form}`).join("; ")}.</p></details>
  </section>;
}
