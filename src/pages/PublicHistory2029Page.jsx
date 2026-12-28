import NavigationIcon2029 from "../components/experience2029/NavigationIcon2029.jsx";
import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import Sod2029Shell from "../components/experience2029/Sod2029Shell.jsx";
import { readAnonymousSourceRows2029 } from "../lib/readAnonymousSourceRows2029.js";
import { PUBLIC_HISTORY_READING, readPublicHistory2029 } from "../lib/publicHistoryReading2029.js";
import { applySeo } from "../lib/seo.js";
import { ResearchText2029 } from "../components/research/ResearchNumbers2029.jsx";
import CanonicalProgress from "../components/CanonicalProgress.jsx";
import { RESEARCHER_HALLS_REVIEW } from "../components/contributor2029/hall/hallSwitch2029.js";
import WaitingLine from "../components/WaitingLine.jsx";

// ציר ההתגלות, לסקירה בפריוויו בלבד. בחבילת שחרור הדגל כבוי, והדף נשאר רשימת האירועים כפי שהיא היום.
const RevelationPage2029 = RESEARCHER_HALLS_REVIEW ? React.lazy(() => import("../components/research/RevelationPage2029.jsx")) : null;

// כותרת שנכתבו בה שוויון או "בגימטריה": הגימטריה נלחצת בנפרד, ושאר הכותרת ממשיכה לפתוח את הפריט. תאריכים אינם נוגעים בזה.
const readable = data => ({ ...data, sections: data.sections.map(section => ({ ...section,
  items: section.items.map(item => ({ ...item, title: <ResearchText2029 text={item.title} /> })) })) });

export default function PublicHistory2029Page({ path }) {
  const { search, hash } = useLocation();
  const focusedItem = useRef(null);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);
  const address = path === "/timeline" && !hash.startsWith("#ev-") ? `${path}?page=${new URLSearchParams(search).get("page") || ""}` : path + search + hash; // בחירה בתוך הציר אינה קוראת שוב את הרשימה
  const { title, description } = PUBLIC_HISTORY_READING[path];
  const data = result?.address === address ? result.data : null;
  const failed = result?.address === address && result.failed;
  // קישור לאירוע אחד (#ev-) ועמוד של הרשימה (?page=) ממשיכים להיפתח על הרשימה עצמה
  const axis = Boolean(RevelationPage2029) && path === "/timeline" && !hash.startsWith("#ev-") && !new URLSearchParams(search).has("page");
  const empty = data && !data.sections.some(section => section.items.length);

  useEffect(() => {
    applySeo({ title, description, path, noindex: Boolean(search || empty || failed), follow: true });
  }, [title, description, path, search, empty, failed]);

  useEffect(() => {
    const controller = new AbortController();
    const readRows = source => readAnonymousSourceRows2029(source, controller.signal);
    readPublicHistory2029(readRows, path, search, hash).then(data => {
      if (!controller.signal.aborted) setResult({ address, data: readable(data) });
    }).catch(() => {
      if (!controller.signal.aborted) setResult({ address, failed: true });
    });
    return () => controller.abort();
  }, [address, path, search, hash, attempt]);

  useEffect(() => {
    if (data?.focusedId) focusedItem.current?.scrollIntoView({ block: "center" });
  }, [data]);

  const list = failed ? <div className="sod29-section" role="alert">
    <p>טעינת המקורות נכשלה.</p>
    <button data-action-id="history.retry" className="sod29-action" onClick={() => { setResult(null); setAttempt(n => n + 1); }}>ניסיון נוסף</button>
  </div> : !data ? <WaitingLine>טוען מקורות…</WaitingLine> : <>
    {data.notice && <p className="sod29-section" role="status">{data.notice}</p>}
    {empty && !data.notice && <p className="sod29-section" role="status">אין פריטים בבחירה הזו.</p>}
    {data.sections.map(section => <section className="sod29-section" key={section.title}>
      <h2>{section.title}</h2>
      <ul className="sod29-list">{section.items.map(item => <li key={item.id || item.href} id={item.id}
        ref={item.id && item.id === data.focusedId ? focusedItem : undefined}>
        {item.href ? <Link data-action-id="history.open" className="sod29-row" to={item.href}>{item.title}</Link> : <strong>{item.title}</strong>}
        {item.detail && <p>{item.detail}</p>}
      </li>)}</ul>
    </section>)}
    {(data.previousHref || data.nextHref) && <nav className="sod29-actions" aria-label="דפדוף בפרסומים">
      {data.previousHref && <Link data-action-id="history.previous" className="sod29-action" to={data.previousHref === "/timeline" ? "/timeline?page=1" : data.previousHref}>לעמוד הקודם</Link>}
      {data.nextHref && <Link data-action-id="history.next" className="sod29-action" to={data.nextHref}>לעמוד הבא</Link>}
    </nav>}
  </>;

  return <Sod2029Shell surface="world" symbol={<NavigationIcon2029 name={path === "/timeline" ? "now" : "video"} />} title={axis ? "ציר ההתגלות" : title} introVariant="none">
    <article dir="rtl" data-public-history={path.slice(1)}>
      {axis ? <React.Suspense fallback={<div style={{ minHeight: "100svh" }}><CanonicalProgress compact title="פותח את ציר ההתגלות" /></div>}><RevelationPage2029>{list}</RevelationPage2029></React.Suspense> : <>
        <header className="sod29-section"><h1>{title}</h1><p>{description}</p></header>
        {list}
      </>}
    </article>
  </Sod2029Shell>;
}
