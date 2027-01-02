import LatestCipherRowSlot2029 from "../components/experience2029/LatestCipherRowSlot2029.jsx";
import { CipherCardDate2029, CipherCardImage2029, CipherCardTitle2029 } from "../components/experience2029/CipherCardDetails2029.jsx";
import ElsSavedPoster2029 from "../components/experience2029/ElsSavedPoster2029.jsx";
import SectionPulseSlot2029 from "../components/experience2029/SectionPulseSlot2029.jsx";
import { recordSiteActivity } from "../lib/siteActivity2029.js";
import React, { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Link, useLocation, useParams, useSearchParams } from "react-router-dom";
import Sod2029Shell, { FrameState } from "../components/experience2029/Sod2029Shell.jsx";
import NavigationIcon2029 from "../components/experience2029/NavigationIcon2029.jsx";
import BookSourceReader2029 from "../components/books2029/BookSourceReader2029.jsx";
import { cipherLibrarySort2029, cipherSourceLabel, fetchPublicCipherPosts2029, fetchPublicLibrary2029, fetchPublicLibraryItem2029, publicLibraryMetadata2029 } from "../lib/research/publicLibraryContinuity2029.js";
import { publicBookReadingLocation2029 } from "../lib/research/bookPublicReadingLocation2029.js";
import { applySeo } from "../lib/seo.js";
import ShareActions from "../components/ShareActions.jsx";
import { savedMatrixWorkspaceHref } from "../lib/elsSavedMatrix.js";
import { BookCard, PreparationStatus } from "../components/books2029/BooksLibraryCards2029.jsx";
import "./publicLibraryContinuity2029.css";

const RESEARCH_PATH = `/codes/${encodeURIComponent("מחקר")}`;
// A book that has a reader of its own in the public sources. Whether it opens is the state of the book, like any other.
const OWN_READER = { "ahavat-torah": { Page: lazy(() => import("./AhavatTorahSystem2029Page.jsx")), waiting: <FrameState kind="loading" title="פותח את קורא אהבת תורה">המקור הציבורי אומת; טוען את הקורא הקיים.</FrameState> } };
const CipherComments = lazy(() => import("../components/experience2029/CipherComments2029.jsx"));
const CipherWorkspace = import.meta.env.VITE_ELS_UNIFIED_WORKSPACE === "true"
  ? lazy(() => import("./Els2029Page.jsx")) : null;
const rootHref = (kind, collection) => kind === "books" ? "/books" : collection === "research" ? RESEARCH_PATH : "/codes";

function returnHref(kind, collection, location) {
  const requested = new URLSearchParams(location.search).get("returnTo") || location.state?.publicLibraryReturn;
  if (requested) {
    try {
      const url = new URL(requested, "https://sod1820.co.il");
      if (url.origin === "https://sod1820.co.il" && !url.username && !url.password
        && ["/books", "/codes", RESEARCH_PATH, "/codes/מחקר"].includes(url.pathname)) return url.pathname + url.search + url.hash;
    } catch { /* keep the named library as the exact safe alternative */ }
  }
  return rootHref(kind, collection);
}

function usePublicReading(kind, slug, collection, query, offset, sort, anchor) {
  const [attempt, setAttempt] = useState(0), abortRef = useRef(null);
  const key = JSON.stringify([kind, slug, collection, query, offset, sort, anchor, attempt]);
  const [state, setState] = useState({ key: null, status: "loading", value: null });
  useEffect(() => {
    const abort = new AbortController(); abortRef.current = abort;
    setState({ key, status: "loading", value: null });
    let read = slug ? fetchPublicLibraryItem2029(kind, slug, { signal: abort.signal })
      : fetchPublicLibrary2029({ kind, collection, q: query, offset, sort, anchor, signal: abort.signal });
    if (kind === "books") read = Promise.all([read, fetch("/book-data/books.preparation.json", {signal:abort.signal})
      .then(response=>response.ok?response.json():null).catch(()=>null), slug ? [] : import("../lib/bookOpen2029.js").then(books => books.openBooks2029())])
      .then(([value,preparation,open])=>value?{...value,...(value.items ? {items:value.items.map(item=>({...item,open:open.some(book=>book.slug===item.slug)}))} : {}),
        preparation:preparation?.schema === "books-preparation-projection.v1" ? preparation.books : {}}:null);
    read.then(value => { if (!abort.signal.aborted) { setState({ key, status: "ready", value });
      // S4: a public cipher opened (the first 12 characters of its public id, as a token; once per session).
      if (slug && kind === "codes" && value?.id) import("../lib/measurementNav2029.js").then(m => m.itemView("cipher", value.id), () => {}); } })
      .catch(() => { if (!abort.signal.aborted) setState({ key, status: "failed", value: null }); });
    return () => abort.abort();
  }, [key]);
  return {
    ...(state.key === key ? state : { status: "loading", value: null }),
    retry: () => setAttempt(value => value + 1),
    cancel: () => { abortRef.current?.abort(); setState({ key, status: "canceled", value: null }); },
  };
}

function PublicationImage({ src, title }) {
  const [failed, setFailed] = useState(null);
  if (!src || failed === src) return <FrameState kind="unavailable" title="תמונת המטריצה אינה זמינה לקריאה"><p>אפשר לקרוא את הפרסום ואת מראה־המקום השמור בהמשך העמוד.</p></FrameState>;
  return <ElsSavedPoster2029 src={src} alt={`תמונת המטריצה שפורסמה: ${title}`} eager onError={() => setFailed(src)} />;
}

function LibraryCard({ item, returnTo, preparation }) {
  if (item.kind === "books") return <BookCard
    book={{id:item.id,label:item.title,description:item.description,metadata:{slug:item.slug}}}
    preparation={preparation} returnTo={returnTo} readable={false}
    readingHref={item.open && item.readerState === "source_bound" && item.manifest ? `${item.href}?returnTo=${encodeURIComponent(returnTo)}` : undefined} />;
  return <article className="public-library29-card" data-public-source-ref={item.sourceRef || undefined}>
    <Link data-action-id="library.open" to={item.href} state={{ publicLibraryReturn: returnTo }}>
      <CipherCardImage2029 className="public-library29-card-art" width={540}
        row={{ id: item.id, visibility: "public", status: "published", saved_shape: item.matrixImage, deferredImageAt: item.deferredImageAt, saved_mini: item.miniImage, saved_library: item.libraryImage, image_url: item.image }} />
      <div className="public-library29-card-copy">
        <span className="public-library29-eyebrow">{cipherSourceLabel(item.authorType) || "צופן שפורסם"}</span>
        <CipherCardTitle2029 as="h2">{item.title}</CipherCardTitle2029>
        {item.description ? <p>{item.description}</p> : null}
        {item.kind === "codes" ? <div className="public-library29-meta"><span>{item.scope === "tanakh" ? "תנ״ך" : item.scope === "torah" ? "תורה" : "היקף לא צוין"}</span>{item.skip != null ? <span>דילוג <bdi>{item.skip}</bdi></span> : null}
          {item.quality ? <span>איכות שמורה <bdi>{item.quality.stars}/5</bdi></span> : null}
          {item.quality?.rarity ? <span>נדירות <bdi>1:{item.quality.rarity}</bdi>{item.quality.rarityCapped ? " · תקרה" : ""}</span> : null}
          {item.primaryAnchor ? <span>עוגן <bdi>{item.primaryAnchor}</bdi></span> : null}</div> : null}
        <CipherCardDate2029 value={item.createdAt} label="נשמר" />
        <span className="public-library29-open">{item.kind === "books" && !["source_bound", "ready"].includes(item.readerState) ? "פרטי הספר וזמינות המקור" : "פתיחה לקריאה"}<span aria-hidden="true"> ←</span></span>
      </div>
    </Link>
  </article>;
}

function CipherSourcePosts({ item }) {
  const [posts, setPosts] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    fetchPublicCipherPosts2029(item, { signal: controller.signal }).then(
      rows => { if (!controller.signal.aborted) setPosts(rows); },
      () => { if (!controller.signal.aborted) setPosts([]); },
    );
    return () => controller.abort();
  }, [item]);
  if (!posts) return <p role="status">טוען פוסטים מקושרים…</p>;
  return posts.length ? <ul aria-label="פוסטים מקושרים">{posts.map(post =>
    <li key={post.id}><Link to={post.href}>{post.title}</Link></li>
  )}</ul> : null;
}

function PublicCipher({ item }) {
  const { hash } = useLocation();
  const discussionRef = useRef(null);
  const [sourceOpen, setSourceOpen] = useState(false);
  const [matrixOpen, setMatrixOpen] = useState(false);
  const matrixHref = savedMatrixWorkspaceHref({ id: item.id }, "classic");
  const matrixState = { cipherPoster: { recordId: item.id, src: item.matrixImage } };
  const discussionHref = `${item.href}#cipher-research`;
  const poster = item.matrixImage ? <figure className="public-library29-source-image"><PublicationImage src={item.matrixImage} title={item.title} /></figure>
    : <FrameState kind="unavailable" title="תצוגת המטריצה השמורה אינה זמינה"><p>הפרסום זמין לקריאה. לא נשמרה עבורו תמונת מטריצה ציבורית שניתן לפתוח כאן.</p></FrameState>;
  useEffect(() => {
    if (hash !== "#cipher-research") return undefined;
    const frame = requestAnimationFrame(() => {
      discussionRef.current?.scrollIntoView({ block: "start" });
      discussionRef.current?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [hash, item.id]);
  return <article className="public-library29-detail public-library29-cipher-detail r29" data-public-source-ref={item.sourceRef}>
    <header className="public-library29-source-head r29-card">
      <h1>{item.title}</h1>
      <div className="public-library29-meta">
        {item.skip != null ? <span>דילוג <bdi>{item.skip}</bdi></span> : null}
        {item.primaryAnchor ? <Link data-action-id="cipher.anchor" to={`/number/${item.primaryAnchor}`}>עוגן <bdi>{item.primaryAnchor}</bdi></Link> : null}
        <span>{item.scope === "tanakh" ? "תנ״ך" : item.scope === "torah" ? "תורה" : "היקף המקור לא צוין"}</span>
      </div>
      <div className="public-library29-cipher-credit">
        <span>{item.author || cipherSourceLabel(item.authorType)}</span>
        <CipherCardDate2029 value={item.createdAt} label="נשמר" />
      </div>
    </header>
    <div className={`public-library29-matrix-slot${matrixOpen ? " is-open" : ""}`} data-experience-capability="cipher-classic-search">
      <div className="public-library29-matrix-navigation">
        {CipherWorkspace ? <button data-action-id="cipher.matrix" type="button" className={`r29-btn public-library29-matrix-entry ${matrixOpen ? "is-quiet" : "is-gold"}`}
          aria-expanded={matrixOpen} aria-controls="cipher-matrix" onClick={() => setMatrixOpen(open => !open)}>
          <NavigationIcon2029 name={matrixOpen ? "back" : "els"} />
          {matrixOpen ? "חזרה לפרטי הצופן" : "כניסה למטריצה"}
        </button> : <Link data-action-id="cipher.matrix" className="r29-btn is-gold public-library29-matrix-entry" to={matrixHref} state={matrixState}>
          <NavigationIcon2029 name="els" />כניסה למטריצה
        </Link>}
      </div>
      <div id="cipher-matrix">
        {matrixOpen && CipherWorkspace ? <Suspense fallback={poster}>
          <CipherWorkspace publication={{ recordId: item.id, poster: item.matrixImage }} />
        </Suspense> : poster}
      </div>
    </div>
    {!matrixOpen && item.quality ? <p className="public-library29-quality"><strong>איכות הצופן</strong> · <bdi>{item.quality.stars}/5</bdi> כוכבים
      {item.quality.rarity ? <> · נדירות שמורה <bdi>1:{item.quality.rarity}</bdi>{item.quality.rarityCapped ? " · תקרה" : ""}</> : null}
      {" · הערכת המנוע"}</p> : null}
    <section className="public-library29-prose" id="description"><h3>הטקסט שפורסם עם הצופן</h3>{item.description ? <p>{item.description}</p> : <p>לא צורף לפרסום טקסט הסבר.</p>}</section>
    {item.annotations?.length ? <section className="public-library29-prose" id="findings"><span className="public-library29-eyebrow">סימונים נלווים לפרסום</span><h3>המילים שסומנו במטריצה</h3><p>אלו סימונים מתוך אותו פרסום. הקשר והמשמעות שלהם דורשים עיון; הם אינם מקורות עצמאיים נוספים.</p><ul className="public-library29-terms">{item.annotations.map(annotation => <li key={annotation.term}>{annotation.term}</li>)}</ul></section> : null}
    <details className="public-library29-locator" onToggle={event => setSourceOpen(event.currentTarget.open)}><summary data-action-id="cipher.source">פרטי המקור ומראה־המקום</summary><dl><div><dt>מזהה הפרסום</dt><dd><bdi>{item.sourceRef}</bdi></dd></div>
      {item.exactLocator ? <><div><dt>מזהה קורפוס</dt><dd><bdi>{item.exactLocator.corpusId}</bdi></dd></div><div><dt>מיקום התחלה שמור</dt><dd><bdi>{item.exactLocator.startIndex}</bdi></dd></div><div><dt>כיוון הדילוג</dt><dd>{item.exactLocator.direction === "back" ? "לאחור" : "קדימה"}</dd></div></> : <div><dt>מראה־מקום</dt><dd>לא נשמר מראה־מקום מלא שניתן לשחזר במדויק.</dd></div>}
    </dl>{sourceOpen ? <CipherSourcePosts key={item.id} item={item} /> : null}</details>
    {/* Every public cipher (library or the owner's page) shares through the one existing share component, with its permanent address. */}
    <section className="public-library29-capability" data-experience-capability="cipher-share">
      <ShareActions type="code" url={`${typeof window === "undefined" ? "https://sod1820.co.il" : window.location.origin}${item.href}`} title={item.title}
        image={item.image || item.matrixImage || null} entityId={item.id} sourceSurface="public-cipher-2029" force />
    </section>
    <div className="sod29-actions public-library29-cipher-related">
      {!CipherWorkspace ? <Link data-action-id="cipher.research" className="sod29-action" to={savedMatrixWorkspaceHref({ id: item.id }, "research")} state={matrixState}>פתח למחקר</Link> : null}
      {item.term ? <Link data-action-id="cipher.gematria" className="sod29-action" to={`/gematria?q=${encodeURIComponent(item.term)}`}>גימטריה של ציר הצופן</Link> : null}
      {item.anchorNumbers?.filter(number => number !== item.primaryAnchor).map(number =>
        <Link data-action-id="cipher.number" key={number} className="sod29-action" to={`/number/${number}`}>מספר עוגן <bdi>{number}</bdi></Link>
      )}
    </div>
    <section ref={discussionRef} tabIndex={-1} id="cipher-research" className="public-library29-capability" aria-label="תגובות לצופן">
      {hash === "#cipher-research" ? <><h2>תגובות לצופן</h2>
        <Suspense fallback={<p role="status">טוען תגובות…</p>}><CipherComments key={item.id} cipherId={item.id} /></Suspense>
      </> : <Link data-action-id="cipher.comment" className="r29-btn is-quiet" to={discussionHref}>תגובה לצופן</Link>}
    </section>
  </article>;
}

function PublicBook({ item, retry }) {
  const location = useLocation();
  const external = item.readerState === "external_source_reader_unavailable";
  const locator = external && item.manifest ? publicBookReadingLocation2029(item.manifest, location) : null;
  const externalHref = locator && !locator.issue ? `${item.sourceHref}#page=${locator.page}&view=FitH` : item.sourceHref;
  if (item.readerState === "preparation_closed") return <article className="public-library29-detail" data-public-source-ref={item.sourceRef || undefined} data-book-preparation-closed="true">
    <h2>{item.title}</h2>{item.description ? <p>{item.description}</p>:null}
    <PreparationStatus entry={item.preparation?.[item.slug]} title={item.title}/>
    <FrameState title="הספר בהכנה"><p>המקור והעבודה הקיימת נשמרים. הספר ייפתח לקריאה בנפרד; זה אינו סימון שההכנה הושלמה.</p><Link className="sod29-action" to="/books">חזרה לספרייה</Link></FrameState>
  </article>;
  return <article className="public-library29-detail" data-public-source-ref={item.sourceRef || undefined}>
    <header className="public-library29-source-head"><span className="public-library29-eyebrow">ספר ומקור</span><h2>{item.title}</h2>{item.description ? <p>{item.description}</p> : null}</header>
    {item.readerState === "ready" && item.manifest ? <BookSourceReader2029 key={item.id} manifest={item.manifest} publicReadOnly />
      : <section data-experience-capability="public-book-source-reading" data-capability-state={item.readerState}><FrameState kind="unavailable" title="קורא המקור של הספר אינו זמין כרגע">
        <p>{external ? "הספר מפנה לקובץ באתר חיצוני. לא ניתן לבדוק ולהציג אותו בתוך הקורא כרגע; אפשר לפתוח את המקור בחלון נפרד." : item.readerState === "public_source_file_unavailable" ? "קובץ המקור אינו נטען כרגע. אפשר לנסות שוב או לבחור מקור אחר בספרייה." : "פרטי הספר זמינים לציבור, אך אין כרגע חיבור מאומת לקובץ המקור שניתן לקרוא כאן."}</p>
        {locator?.issue ? <p>מראה־המקום שבקישור אינו מזוהה בקובץ הזה. הקישור הבא פותח את המקור המלא.</p> : null}
        <div className="sod29-actions">{external && item.sourceHref ? <a data-action-id="book.source" className="sod29-action" href={externalHref} target="_blank" rel="noreferrer">פתיחת המקור החיצוני ↗</a> : <button data-action-id="library.retry" className="sod29-action" type="button" onClick={retry}>ניסיון טעינה נוסף</button>}<Link className="sod29-action" to="/books">לספרים ומקורות</Link></div>
      </FrameState></section>}
    <section className="public-library29-capability" data-experience-capability="book-research-unavailable"><h3>מחקר בספר</h3><p>כלי המחקר וההסברים של המערכת ייפתחו בנפרד מקריאת המקור.</p></section>
  </article>;
}

// Route owner supplies kind; /codes/מחקר is a filtered public collection of
// published records, distinct from the closed /code search capability.
export default function PublicLibraryContinuity2029Page({ kind = "codes", collection = "published" }) {
  const { slug: routeSlug } = useParams(), location = useLocation(), [params, setParams] = useSearchParams();
  const researchCollection = kind === "codes" && (collection === "research" || routeSlug === "מחקר");
  const selectedCollection = researchCollection ? "research" : "published";
  const slug = researchCollection ? null : routeSlug || null;
  const query = slug ? "" : params.get("q") || "", page = Math.max(0, Math.min(4166, Math.trunc(Number(params.get("page")) || 1) - 1));
  const [draft, setDraft] = useState(query);
  useEffect(() => setDraft(query), [query]);
  const cipherList = kind === "codes" && !slug;
  const sort = cipherList ? cipherLibrarySort2029(params.get("sort")) : "date";
  const anchor = cipherList ? params.get("anchor") : null;
  const data = usePublicReading(kind, slug, selectedCollection, query, page * 24, sort, anchor);
  const item = slug && data.status === "ready" ? data.value : null;
  const title = kind === "books" ? "ספרים ומקורות" : researchCollection ? "פרסומי מחקר בצפנים" : "ספריית הצפנים";
  const href = rootHref(kind, selectedCollection);
  useEffect(() => {
    if (data.status !== "ready" || !item) return;
    const id = location.hash.slice(1);
    if (!["description", "findings", "cipher-research", "book-reader29-source"].includes(id)) return;
    const frame = requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: "start", behavior: "auto" }));
    return () => cancelAnimationFrame(frame);
  }, [data.status, item, location.hash]);
  useEffect(() => {
    const meta = publicLibraryMetadata2029({ kind, item, detail: Boolean(slug), collection: selectedCollection,
      loading: data.status === "loading", failed: ["failed", "canceled"].includes(data.status) });
    const cipherList = kind === "codes" && !slug;
    const filtered = cipherList && [...params.keys()].some(key => key !== "page");
    const invalidPage = cipherList && params.has("page") && (params.getAll("page").length !== 1 || String(page + 1) !== params.get("page"));
    const emptyPage = cipherList && page > 0 && data.status === "ready" && !data.value?.items?.length;
    const listHref = cipherList && page > 0 && !filtered && !invalidPage ? href + "?page=" + (page + 1) : href;
    applySeo({ ...meta, noindex: meta.noindex || filtered || invalidPage || emptyPage, follow: cipherList,
      title: cipherList && page > 0 ? meta.title + " · עמוד " + (page + 1) : meta.title,
      path: slug ? item?.href || `${kind === "books" ? "/book" : "/codes"}/${encodeURIComponent(slug)}` : listHref });
  }, [kind, slug, selectedCollection, data.status, data.value, item, href, page, params]);
  const pageHref = nextPage => {
    const next = new URLSearchParams(params);
    if (nextPage > 0) next.set("page", String(nextPage + 1));
    else next.delete("page");
    return href + (next.size ? "?" + next.toString() : "");
  };
  const own = kind === "books" ? OWN_READER[item?.slug] : null;
  if (own && item.readerState === "ready" && item.manifest && params.get("reader") !== "source") return <Suspense fallback={<Sod2029Shell surface="books" title={item.title}>{own.waiting}</Sod2029Shell>}>
    <own.Page publicReadOnly preparation={item.preparation?.[item.slug]} returnTo={returnHref(kind,selectedCollection,location)}/>
  </Suspense>;
  const cipherDetail = kind === "codes" && Boolean(slug && item);
  return <Sod2029Shell surface={kind === "books" ? "books" : "els"} introVariant={cipherDetail ? "none" : undefined} symbol={<NavigationIcon2029 name={kind === "books" ? "books" : "els"} />} eyebrow="קריאה במקורות" title={title}
    description={kind === "books" ? "פותחים ספר, מוצאים את המקום וממשיכים לקרוא במקור." : "חוזרים לצפנים שפורסמו, לטקסט ולמראה־המקום שנשמרו עמם."}>
    <main className="public-library29" dir="rtl" data-experience-capability={kind === "books" ? "public-book-library" : "public-cipher-library"}>

      {kind === "codes" && !slug ? <nav className="public-library29-breadcrumb" aria-label="אוספי צפנים"><Link data-action-id="library.collection" to={researchCollection ? "/codes" : RESEARCH_PATH}>{researchCollection ? "כל הצפנים שפורסמו" : "פרסומי מחקר בצפנים"}</Link></nav> : null}
      {cipherList ? <SectionPulseSlot2029 weekly section="els" /> : null}
      {cipherList && !researchCollection ? <LatestCipherRowSlot2029 layoutReady={data.status !== "loading"} library /> : null}
      {slug ? <nav className="public-library29-breadcrumb" aria-label="חזרה לספרייה"><Link data-action-id="library.back" to={returnHref(kind, item?.sourceCollection || selectedCollection, location)}>→ חזרה ל{title}</Link></nav> : <form className="public-library29-search" onSubmit={event => { event.preventDefault(); if (draft.trim()) recordSiteActivity("search"); const next = new URLSearchParams(params); if (draft.trim()) next.set("q", draft.trim()); else next.delete("q"); next.delete("page"); setParams(next); }}><label htmlFor="public-library29-query">חיפוש ב{title}<input id="public-library29-query" type="search" value={draft} maxLength={120} onChange={event => setDraft(event.target.value)} placeholder={kind === "books" ? "שם הספר" : "מילה או שם הצופן"} /></label><button data-action-id="library.search" className="sod29-action" type="submit"><NavigationIcon2029 name="search" /> חיפוש</button></form>}
      {cipherList ? <label className="public-library29-sort">מיון הספרייה
        <select data-action-id="library.sort" value={sort} onChange={event => {
          const next = new URLSearchParams(params);
          if (event.target.value === "quality") next.delete("sort"); else next.set("sort", event.target.value);
          next.delete("page");
          setParams(next);
        }}>
          <option value="quality">איכות שמורה</option><option value="rarity">נדירות שמורה</option>
          <option value="date">תאריך</option><option value="anchor">מספר עוגן</option>
        </select>
      </label> : null}
      {data.status === "loading" ? <FrameState kind="loading" title={slug ? "פותח את המקור" : "טוען את הספרייה"} progress={{ onCancel: data.cancel }}>בודק זמינות לקריאה ציבורית.</FrameState>
        : data.status === "failed" ? <FrameState kind="error" title="הטעינה לא הושלמה"><p>המקור לא נטען. אפשר לנסות שוב.</p><button data-action-id="library.retry" className="sod29-action" type="button" onClick={data.retry}>ניסיון טעינה נוסף</button></FrameState>
          : data.status === "canceled" ? <FrameState title="הטעינה בוטלה"><button data-action-id="library.retry" className="sod29-action" type="button" onClick={data.retry}>חידוש הטעינה</button></FrameState>
            : slug ? item ? kind === "books" ? <PublicBook item={item} retry={data.retry} /> : <PublicCipher key={item.id} item={item} />
              : <FrameState kind="empty" title="הפריט אינו זמין לציבור בכתובת הזאת"><Link data-action-id="library.back" className="sod29-action" to={href}>חזרה ל{title}</Link></FrameState>
              : <>
                {data.value?.items.length ? <div className={kind === "books" ? "sod29-book-grid" : "public-library29-grid"}>{data.value.items.map(row => <LibraryCard key={row.id} item={row} preparation={data.value.preparation?.[row.slug]} returnTo={location.pathname + location.search + location.hash} />)}</div>
                  : <FrameState kind="empty" title={query ? "לא נמצאו פרסומים לחיפוש הזה" : page ? "אין פרסומים נוספים בעמוד הזה" : "אין כרגע פרסומים זמינים בספרייה הזאת"}>{query ? "אפשר לנסות שם או מילה אחרת." : "הספרייה מציגה מקורות הזמינים לקריאה ציבורית."}</FrameState>}
                {page > 0 || data.value?.more ? <nav className="public-library29-pagination" aria-label="דפי הספרייה">{page > 0 ? <Link data-action-id="library.previous" className="sod29-action" rel="prev" to={pageHref(page - 1)}>→ הקודם</Link> : null}<span>עמוד <bdi>{page + 1}</bdi></span>{data.value?.more ? <Link data-action-id="library.next" className="sod29-action" rel="next" to={pageHref(page + 1)}>הבא ←</Link> : null}</nav> : null}
              </>}
      {kind === "books" && !slug && data.status !== "loading" ? <section className="sod29-section" aria-labelledby="public-books29-tanakh-title"><h2 id="public-books29-tanakh-title">ספרי התנ״ך — בהכנה</h2><p>כ״ד ספרי התנ״ך יקבלו כאן מקום לקריאה לפי ספר, פרק ופסוק. הקריאה בהם מתוך הספרייה עדיין אינה זמינה.</p></section>:null}
    </main>
  </Sod2029Shell>;
}

export function PublicBooks2029Page() { return <PublicLibraryContinuity2029Page kind="books" />; }
export function PublicCiphers2029Page() { return <PublicLibraryContinuity2029Page kind="codes" />; }
