import React, { lazy, Suspense, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import StepArrow2029 from "../experience2029/StepArrow2029.jsx";
import BookFullscreenButton2029 from "./BookFullscreenButton2029.jsx";
import CanonicalProgress from "../CanonicalProgress.jsx";
import { publicBookReadingLocation2029, publicBookReadingHref2029 } from "../../lib/research/bookPublicReadingLocation2029.js";
import {
  chapterForBookPage,
  clampBookPage,
} from "../../data/bookReader2029.js";
import { keepBookPage } from "../../lib/bookReadingPlace2029.js";
import { fetchBookFile } from "../../lib/bookFile2029.js";
import "./bookSourceReader2029.css";
import WaitingLine from "../WaitingLine.jsx";

const BookInternalMap2029 = lazy(
  () => import("./MaamarEstherInternalMap2029.jsx"),
);
const BookPdfPage2029 = lazy(() => import("./BookPdfPage2029.jsx"));

function pageFromUrl(manifest) {
  if (typeof window === "undefined") return 1;
  return clampBookPage(manifest, new URLSearchParams(window.location.search).get("page"));
}

function replacePageInUrl(page) {
  if (typeof window === "undefined") return;
  const next = new URL(window.location.href);
  next.searchParams.set("page", String(page));
  window.history.replaceState({}, "", `${next.pathname}${next.search}${next.hash}`);
}

function sourcePagesForRow(row) {
  const sourceRef = String(row?.source_ref || "");
  const pages = [];
  for (const match of sourceRef.matchAll(/(?:#|\b)p(?:df)?[:=\s-]?(\d{1,4})(?:[–-](\d{1,4}))?/gi)) {
    const start = Number(match[1]);
    const end = Number(match[2] || match[1]);
    if (!Number.isFinite(start) || !Number.isFinite(end) || end < start || end - start > 50) continue;
    for (let page = start; page <= end; page += 1) pages.push(page);
  }
  return pages;
}

function normalizeSearch(value) {
  return String(value || "")
    .normalize("NFKC")
    .replace(/[\u0591-\u05c7]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLocaleLowerCase("he");
}

async function fetchJsonAsset(url, signal, sourceIdentity) {
  if (!url) return null;
  const response = await fetchBookFile(url, { signal });
  if (!response.ok) throw new Error(`Book asset unavailable (${response.status})`);
  const data = await response.json();
  if (sourceIdentity && data?.source_identity !== sourceIdentity) throw new Error("book_text_source_mismatch");
  return data;
}

export default function BookSourceReader2029({ manifest, researchRows = [], publicReadOnly = false }) {
  const publicLocation = () => publicBookReadingLocation2029(manifest, typeof window === "undefined" ? {} : window.location);
  const [page, setPage] = useState(() => publicReadOnly ? publicLocation().page : pageFromUrl(manifest));
  const [draftPage, setDraftPage] = useState(String(page));
  const [searchQuery, setSearchQuery] = useState(() => publicReadOnly ? publicLocation().q : "");
  const [locationIssue, setLocationIssue] = useState(() => publicReadOnly ? publicLocation().issue : null);
  const [textRetry, setTextRetry] = useState(0);
  const [deepReading, setDeepReading] = useState({ loading: false, pageText: null, commentary: null });
  const [showInternalMap, setShowInternalMap] = useState(false);
  const fullscreenRef = useRef(null);
  const chapter = chapterForBookPage(manifest, page);
  const deferredQuery = useDeferredValue(searchQuery);

  useEffect(() => {
    const syncLocation = () => {
      const location = publicReadOnly ? publicLocation() : { page: pageFromUrl(manifest), q: "", issue: null };
      setPage(location.page);
      setDraftPage(String(location.page));
      setSearchQuery(location.q);
      setLocationIssue(location.issue);
    };
    syncLocation();
    setShowInternalMap(false);
    if (!publicReadOnly) return;
    window.addEventListener("popstate", syncLocation);
    window.addEventListener("hashchange", syncLocation);
    return () => { window.removeEventListener("popstate", syncLocation); window.removeEventListener("hashchange", syncLocation); };
  }, [manifest, publicReadOnly]);

  useEffect(() => {
    let alive = true;
    const abort = new AbortController();
    const commentaryUrl = publicReadOnly ? null : manifest.commentaryUrl;
    if (!manifest.pageTextUrl && !commentaryUrl) {
      setDeepReading({ loading: false, pageText: null, commentary: null });
      return () => { alive = false; abort.abort(); };
    }
    setDeepReading({ loading: true, pageText: null, commentary: null });
    Promise.allSettled([
      fetchJsonAsset(manifest.pageTextUrl, abort.signal, publicReadOnly ? manifest.sourceIdentity : null),
      fetchJsonAsset(commentaryUrl, abort.signal),
    ]).then(([pageTextResult, commentaryResult]) => {
      if (!alive) return;
      setDeepReading({
        loading: false,
        failed: pageTextResult.status === "rejected",
        sourceMismatch: pageTextResult.status === "rejected" && pageTextResult.reason?.message === "book_text_source_mismatch",
        pageText: pageTextResult.status === "fulfilled" ? pageTextResult.value : null,
        commentary: commentaryResult.status === "fulfilled" ? commentaryResult.value : null,
      });
    });
    return () => { alive = false; abort.abort(); };
  }, [manifest.pageTextUrl, manifest.commentaryUrl, manifest.sourceIdentity, publicReadOnly, textRetry]);

  const commentaryByPage = useMemo(() => new Map(
    (deepReading.commentary?.pages || []).map(item => [Number(item.pdf_page), item]),
  ), [deepReading.commentary]);
  const pageCommentary = commentaryByPage.get(page) || null;
  const normalizedQuery = normalizeSearch(deferredQuery);
  const searchIndex = useMemo(() => (deepReading.pageText?.pages || [])
    .filter(item => item.extraction_status === "machine_candidate")
    .map(item => ({ ...item, normalizedText: normalizeSearch(item.text) })), [deepReading.pageText]);
  const searchResults = useMemo(() => {
    if (normalizedQuery.length < 2) return [];
    return searchIndex
      .filter(item => item.normalizedText.includes(normalizedQuery))
      .slice(0, 24)
      .map(item => ({
        page: Number(item.pdf_page),
        title: commentaryByPage.get(Number(item.pdf_page))?.title
          || chapterForBookPage(manifest, Number(item.pdf_page))?.title
          || manifest.title,
      }));
  }, [commentaryByPage, manifest, normalizedQuery, searchIndex]);
  const searchablePages = searchIndex.length;
  const sourceOnlyPages = useMemo(() => (deepReading.pageText?.pages || [])
    .filter(item => item.extraction_status !== "machine_candidate")
    .map(item => item.pdf_page), [deepReading.pageText]);

  const openPage = nextPage => {
    const safePage = clampBookPage(manifest, nextPage);
    setPage(safePage);
    setDraftPage(String(safePage));
    keepBookPage(manifest.slug, safePage);
    setLocationIssue(null);
    if (publicReadOnly) {
      const href = publicBookReadingHref2029(window.location.href, manifest, { page: safePage });
      if (href) window.history.pushState(window.history.state, "", href);
    } else replacePageInUrl(safePage);
  };

  const pdfPageUrl = `${manifest.pdfUrl}#page=${page}&view=FitH`;
  const relatedRows = useMemo(() => researchRows.filter(row => sourcePagesForRow(row).includes(page)).slice(0, 4), [page, researchRows]);

  const submitPage = event => {
    event.preventDefault();
    openPage(draftPage);
  };

  return <section className={`book-reader29${publicReadOnly ? " is-public-reading" : ""}`} aria-labelledby="book-reader29-title" data-public-source-reader={publicReadOnly || undefined}>
    <header className="book-reader29-heading">
      <div>
        <span>{publicReadOnly ? "דברי הספר · קריאת מקור" : "דברי הספר · המקור פתוח תמיד"}</span>
        <h2 id="book-reader29-title">{publicReadOnly ? "קוראים בעמוד המקור" : "קוראים ומבינים באותו מסך"}</h2>
        <p>{manifest.introduction}</p>
      </div>
      <details className="book-reader29-source-details">
        <summary>פרטי המקור</summary>
        <dl>
          <div><dt>שם הספר</dt><dd>{manifest.title}</dd></div>
          <div><dt>מחבר / ייחוס</dt><dd>{manifest.author}</dd></div>
          <div><dt>שפת המקור</dt><dd>{manifest.language}</dd></div>
          {manifest.edition ? <div><dt>המהדורה</dt><dd>{manifest.edition.line}. {manifest.edition.scan}.</dd></div> : null}
          <div><dt>היקף</dt><dd>{manifest.pdfPages} עמודי PDF · {manifest.chapters.length} חטיבות קריאה</dd></div>
          {deepReading.pageText ? <div><dt>חיפוש טקסט</dt><dd>{searchablePages}/{manifest.pdfPages} עמודים · שכבת איתור בלבד</dd></div> : null}
          {sourceOnlyPages.length ? <div><dt>עמודים ללא טקסט לחיפוש</dt><dd>{sourceOnlyPages.join(", ")} · נקראים ישירות מן ה־PDF</dd></div> : null}
          {deepReading.commentary?.source_layers?.printed_commentary ? <div><dt>פירוש מודפס במהדורה</dt><dd>{deepReading.commentary.source_layers.printed_commentary}</dd></div> : null}
          {deepReading.commentary?.source_layers?.translation ? <div><dt>תרגום עברי</dt><dd>{deepReading.commentary.source_layers.translation}</dd></div> : null}
          {pageCommentary?.technical_note ? <div><dt>הבחנת קריאה</dt><dd>{pageCommentary.technical_note}</dd></div> : null}
        </dl>
        {deepReading.commentary?.source_note ? <p className="book-reader29-source-note">{deepReading.commentary.source_note}</p> : null}
      </details>
    </header>

    <div className="book-reader29-layout">
      <aside ref={fullscreenRef} id="book-reader29-source" className="book-reader29-source book-fullscreen29-target" aria-label={`המקור המלא של ${manifest.title}`}>
        <header>
          <div><span>{locationIssue ? "דברי הספר · מראה־המקום אינו זמין" : `דברי הספר · PDF · עמוד ${page} מתוך ${manifest.pdfPages}`}</span><h3>{manifest.title}</h3></div>
          {!locationIssue ? <BookFullscreenButton2029 targetRef={fullscreenRef} fallbackHref={pdfPageUrl} controls="book-reader29-source" /> : null}
        </header>

        <div className="book-reader29-pdf" data-book-pdf-frame>
          {locationIssue ? <div className="sod29-state" role="status">{locationIssue === "chapter_unavailable" ? "הפרק שבקישור אינו מזוהה במפת הספר." : "העמוד שבקישור אינו קיים במקור הזה."} אפשר לבחור עמוד או פרק מן הספר.</div> : manifest.pdfRenderer === "controlled_page" ? <Suspense fallback={<CanonicalProgress compact title="טעינת עמוד המקור" />}><BookPdfPage2029 manifest={manifest} page={page} /></Suspense> : <iframe key={pdfPageUrl} src={pdfPageUrl} title={`${manifest.title}, עמוד ${page}`} loading="eager" />}
        </div>

        <form className="book-reader29-page-nav" onSubmit={submitPage} aria-label={`מעבר בין עמודי ${manifest.title}`} data-book-reader-secondary>
          <button type="button" disabled={page <= 1} onClick={() => openPage(page - 1)}><StepArrow2029 to="previous" /> הקודם</button>
          <label htmlFor={`book-reader29-page-${manifest.slug}`}><span>עמוד</span><input id={`book-reader29-page-${manifest.slug}`} inputMode="numeric" min="1" max={manifest.pdfPages} value={draftPage} onChange={event => setDraftPage(event.target.value)} /></label>
          <button type="submit">פתח</button>
          <button type="button" disabled={page >= manifest.pdfPages} onClick={() => openPage(page + 1)}>הבא <StepArrow2029 to="next" /></button>
        </form>

        {!locationIssue ? <a className="book-reader29-external" href={pdfPageUrl} target="_blank" rel="noreferrer" data-book-reader-secondary>פתח את עמוד {page} בחלון נפרד ↗</a> : null}
      </aside>

      <div className="book-reader29-guide">
        {!publicReadOnly && manifest.internalMapUrl ? <article className="book-reader29-internal-map-entry">
          <span>מפה פנימית · נטענת לפי בקשה</span>
          <h3>לקרוא את הספר מהלך אחר מהלך</h3>
          <p>פסוק או מאמר חז״ל, קושיה, מקורות, שלבי המהלך ומסקנה — כולם נשארים מחוברים לעמוד ה־PDF המדויק.</p>
          <button type="button" aria-expanded={showInternalMap} onClick={() => setShowInternalMap(value => !value)}>
            {showInternalMap ? "סגור את המפה הפנימית" : "פתח את המפה הפנימית"}
          </button>
        </article> : null}
        {!publicReadOnly && manifest.internalMapUrl && showInternalMap ? <Suspense fallback={<article className="book-reader29-internal-map-loading" role="status">מכין את המפה הפנימית…</article>}>
          <BookInternalMap2029 mapUrl={manifest.internalMapUrl} currentPage={page} onOpenPage={openPage} />
        </Suspense> : null}
        {!publicReadOnly && pageCommentary?.hebrew_translation ? <article className="book-reader29-current book-reader29-translation">
          <span>תרגום עברי · PDF {page}</span>
          <h3>{pageCommentary.title || manifest.title}</h3>
          <p lang="he" dir="rtl">{pageCommentary.hebrew_translation}</p>
        </article> : null}
        {!publicReadOnly ? <article className="book-reader29-current" aria-live="polite">
          <span>הסבר נלווה · PDF {pageCommentary ? page : `${chapter?.from}–${chapter?.to}`}</span>
          <h3>{pageCommentary?.title || chapter?.title || manifest.title}</h3>
          <p>{pageCommentary?.companion_explanation || chapter?.guide || manifest.introduction}</p>
          {(pageCommentary?.reading_points || chapter?.points)?.length ? <ul>{(pageCommentary?.reading_points || chapter.points).map(point => <li key={point}>{point}</li>)}</ul> : null}
          <button type="button" onClick={() => openPage(pageCommentary?.pdf_page || chapter?.from || 1)}>{pageCommentary ? `פתח את עמוד ${page} בדברי הספר` : "פתח את תחילת החטיבה במקור"}</button>
        </article> : <article className="book-reader29-current"><span>מפת הקריאה</span><h3>{locationIssue ? "בחירת מקום לקריאה" : chapter?.title || manifest.title}</h3><p>הספר המלא מוצג מן הקובץ המקורי. שמות החטיבות מסייעים להתמצאות; חומר מחקר והסברים של המערכת מוצגים בנפרד מדברי הספר.</p></article>}

        {manifest.pageTextUrl ? <article className="book-reader29-search">
          <span>חיפוש בדברי הספר</span>
          <label htmlFor={`book-reader29-search-${manifest.slug}`}>
            <span>מילה או צירוף</span>
            <input
              id={`book-reader29-search-${manifest.slug}`}
              type="search"
              value={searchQuery}
              onChange={event => {
                setSearchQuery(event.target.value);
                if (publicReadOnly) window.history.replaceState(window.history.state, "", publicBookReadingHref2029(window.location.href, manifest, { q: event.target.value }));
              }}
              maxLength={120}
              placeholder="למשל: קולות, רוח, אברהם"
            />
          </label>
          {deepReading.loading ? <WaitingLine as="small">מכין חיפוש בתוך הספר…</WaitingLine> : null}
          {deepReading.failed ? deepReading.sourceMismatch
            ? <p role="status">שכבת החיפוש אינה תואמת לזהות המקור הנוכחית. אפשר להמשיך לקרוא את עמודי המקור.</p>
            : <p role="alert">שכבת החיפוש לא נטענה. אפשר לקרוא את עמודי המקור או <button type="button" onClick={() => setTextRetry(value => value + 1)}>לנסות שוב</button>.</p> : null}
          {!deepReading.loading && !deepReading.failed && normalizedQuery.length >= 2 ? <div className="book-reader29-search-results" aria-live="polite">
            <small>{searchResults.length ? `${searchResults.length} עמודים ראשונים נמצאו` : "לא נמצאה התאמה בשכבת האיתור"}</small>
            {searchResults.map(result => <button type="button" key={result.page} onClick={() => openPage(result.page)}>
              <strong>PDF {result.page}</strong><span>{result.title}</span>
            </button>)}
          </div> : null}
        </article> : null}

        {publicReadOnly && !manifest.pageTextUrl && searchQuery ? <p role="status">החיפוש שבקישור נשמר. חיפוש טקסט בתוך המקור הזה אינו זמין כרגע; אפשר להמשיך לעמוד או לחטיבת הקריאה.</p> : null}

        <nav className="book-reader29-chapters" aria-label={`מפת הקריאה של ${manifest.title}`}>
          {manifest.chapters.map((item, index) => <button
            type="button"
            key={item.id}
            className={item.id === chapter?.id ? "is-active" : ""}
            aria-pressed={item.id === chapter?.id}
            onClick={() => openPage(item.from)}
          >
            <span>{String(index + 1).padStart(2, "0")}</span>
            <strong>{item.title}</strong>
            <small>PDF {item.from}–{item.to}</small>
          </button>)}
        </nav>

        {!publicReadOnly ? <article className="book-reader29-keys">
          <span>שלושה מפתחות לפני שמעמיקים</span>
          <ol>{manifest.readingKeys.map(key => <li key={key}>{key}</li>)}</ol>
        </article> : null}

        {!publicReadOnly && relatedRows.length ? <article className="book-reader29-related">
          <span>מחקר שמצביע לעמוד הזה</span>
          <div>{relatedRows.map(row => <div key={row.id}><strong>{row.statement || row.kind || "ממצא מחקר"}</strong><small>{row.source_ref}</small></div>)}</div>
        </article> : null}

        {!publicReadOnly && manifest.experience ? <a className="book-reader29-experience" href={manifest.experience.href}>
          <span>ייצוג של מבנה הספר</span>
          <strong>{manifest.experience.label}</strong>
          <small>המפה, המחקר או המרחב המיוחד של הספר ←</small>
        </a> : null}
      </div>
    </div>
  </section>;
}
