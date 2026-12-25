import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../lib/AuthContext.jsx";
import { verseIdentity } from "../../lib/research/tanakhVerseIdentity.js";
import { WorldLens, RegularEvidence, ResearchEvidence, SourceEvidence } from "./WorldEvidence2029.jsx";
import CanonicalMediaFigure2029 from "../experience2029/CanonicalMediaFigure2029.jsx";
import { GemValue2029, GemExpression2029 } from "../experience2029/GemOperand2029.jsx";
import { useRememberedOpen, useReturnPlace } from "../../lib/returnPlace2029.js";
import { worldReturnLinkState } from "../../lib/historyEntryMemory2029.js";

import { worldAccessLocation as url, worldReviewFilter } from "../../lib/research/worldLandingNavigation.js";
import { mapHref, treeHref, letterHref, worldMapLinks } from "../../lib/research/worldCapabilityNavigation2029.js";
import { readStationIndex } from "../../lib/research/worldSemanticLenses2029.js";
import { actions, families, management, size, fetchAccessPage } from "../../lib/research/worldAccessReader2029.js";
export { families, fetchAccessPage };

const Player = React.lazy(() => import("../../pages/VideoAssetPage.jsx").then(m => ({ default: m.Player })));
const ExternalVideoFacade2029 = React.lazy(() => import("../experience2029/ExternalVideoFacade2029.jsx"));
const CipherCardImage2029 = React.lazy(() => import("../experience2029/CipherCardDetails2029.jsx").then(m => ({ default: m.CipherCardImage2029 })));
function RecordBody({ id, body }) {
  const [open, toggle] = useRememberedOpen("world-access-" + id, false);
  return <details open={open} onToggle={toggle}>
    <summary>לרשומה המלאה</summary>
    <p style={{ whiteSpace: "pre-wrap" }}>{body}</p>
  </details>;
}

const reviewMap = import.meta.env.VITE_WORLD_DRAFTS_REVIEW === "true";
const Inventory = React.lazy(() => import("./WorldNavigationInventory2029.jsx"));
const LetterTools = React.lazy(() => import("./WorldStructuredFinding2029.jsx").then(m=>({default:m.LetterTools})));

function KnowledgeMap() {
  const location = useLocation();
  const [open,toggle] = useRememberedOpen("world-map-inventory",false);
  return <>
    <h3>מפת יכולות העולם</h3>
    <p>המשפחות למעלה פותחות את הקטלוג. כאן אפשר לעבור ישירות לכלי, לעדשה או למקורות בנושא.</p>
    <nav className="sod29-list" aria-label="מסלולי ידע וכלים">
      {worldMapLinks({admin:true}).map(({label,type,href,note},i)=>
        <div className="sod29-row" key={label} id={"world-route-"+i} data-world-return-anchor="">
          <Link className="sod29-action" data-world-return-control={label} to={href}
            state={worldReturnLinkState(location.pathname+location.search)}>{label}</Link>
          <div>{type} · {note}</div>
        </div>)}
    </nav>
    <details open={open} onToggle={toggle}><summary>אינדקס הידע, קטגוריות הפרסומים והספריות</summary>
      {open && <React.Suspense fallback={<p data-world-return-pending="inventory">טוען את האינדקס…</p>}>
        <Inventory mapAvailable={import.meta.env.VITE_MAP_READING_RELEASE === "true"}/>
      </React.Suspense>}
    </details>
    <p>מסע החיים כפוף לנעילת הגישה שלו. ההיכל סגור לציבור.</p>
  </>;
}

function TreeStations({station, onReady}) {
  const location = useLocation();
  const [state,set] = useState(null);
  const [attempt,retry] = useState(0);
  useEffect(()=>{
    const controller = new AbortController();
    readStationIndex({admin:true,signal:controller.signal}).then(rows=>{
      if (!controller.signal.aborted) set({rows});
    }).catch(()=>{if (!controller.signal.aborted) set({failed:true});});
    return ()=>controller.abort();
  },[attempt]);
  useEffect(()=>{if (state) onReady(true);},[state,onReady]);
  if (!state) return <p role="status" data-world-return-pending="tree">בודק את זהויות הספירות…</p>;
  if (state.failed) return <button className="sod29-action" onClick={()=>{set(null);retry(n=>n+1);}}>טעינת הספירות נכשלה · ניסיון נוסף</button>;
  const selected = state.rows.find(r=>r.id===station);
  const here = worldReturnLinkState(location.pathname+location.search);
  return <section data-world-stations="">
    <h3>עץ החיים · עשר הספירות</h3>
    <p>בחרו ספירה לפתיחת הקשרים בעץ ולאיתור אזכורים בחילוץ המחקר. דעת מוצגת בנפרד ותלויה במקור.</p>
    <nav className="sod29-actions" aria-label="בחירת ספירה בעץ החיים">
      {state.rows.map(item=><Link className="sod29-action" key={item.id} aria-current={station===item.id ? "page" : undefined}
        to={treeHref+"&station="+item.id} state={here}>{item.title}{item.sourceDependent && " · לפי מקור"}</Link>)}
    </nav>
    {!state.rows.length && <p>אין זהויות זמינות בהרשאה הנוכחית.</p>}
    {station && !selected && <p role="alert">הספירה המבוקשת אינה זמינה בקריאה זו.</p>}
    {selected && <article className="sod29-card" key={selected.id} id={"world-station-"+selected.id} data-world-return-anchor="">
      <h3>{selected.title}</h3>
      <Link className="sod29-action" data-world-return-control={"station-"+selected.id} to={selected.href} state={here}>
        לקשרים המתועדים של {selected.title}</Link>
      <WorldLens family="entity" item={selected}/>
    </article>}
  </section>;
}

function LetterReading({word}) {
  const navigate = useNavigate();
  return <section>
    <h3>אותיות, אנגרמות, נוטריקון ושיטת המפתח</h3>
    <form className="sod29-actions" onSubmit={e=>{
      e.preventDefault();
      navigate(letterHref(e.currentTarget.elements.word.value));
    }}>
      <input name="word" aria-label="מילה בעברית" required pattern="[א-ת]+" maxLength={120} defaultValue={word} autoComplete="off"/>
      <button className="sod29-action">פתיחת כלי האותיות למילה</button>
    </form>
    {!/^[א-ת]{1,120}$/u.test(word) ? <p>יש להזין מילה אחת באותיות עבריות ללא ניקוד.</p> :
      <React.Suspense fallback={<p data-world-return-pending="letters">טוען כלי מחקר…</p>}>
        <RegularEvidence text={word}/>
        <LetterTools key={word} expression={word} showDecomposition/>
        {(word.length<2 || word.length>6) && <p>נוטריקון במקרא זמין למילים באורך שתיים עד שש אותיות.</p>}
      </React.Suspense>}
  </section>;
}

function MapReading({mode,params}) {
  const location = useLocation();
  const [ready,onReady] = useState(false);
  useReturnPlace({entryKey:location.key,ready:mode !== "sephirot" || ready});
  return <section className="sod29-section" data-world-reader-private="true" data-world-map={mode}>
    <h2>כל הידע בעולם</h2>
    <nav className="sod29-actions" aria-label="קטלוג העולם">
      <Link className="sod29-action" to="/world">לעולם</Link>
      {mode !== "index" ? <Link className="sod29-action" to={mapHref}>למפת היכולות</Link> :
        Object.entries({...families,...management}).map(([key,label])=>
          <Link key={key} className="sod29-action" data-world-family={key} to={url(key,0)}>{label}</Link>)}
    </nav>
    {mode === "index" ? <KnowledgeMap/> : mode === "sephirot" ?
      <TreeStations station={params.get("station")} onReady={onReady}/> : <LetterReading word={params.get("q") || ""}/>}
  </section>;
}

export default function WorldAccess2029() {
  const { isAdmin, loading, user } = useAuth();
  const {search,key} = useLocation();
  const params = new URLSearchParams(search);
  const mode = params.get("map")==="1" ? "index" : params.get("lens");
  if (!reviewMap || !["index","sephirot","letters"].includes(mode)) return <Catalog/>;
  if (loading) return <p role="status">בדיקת הרשאה…</p>;
  if (isAdmin !== true || !user?.id) return <p>נדרשת הרשאת מנהל למפת הבדיקה. <Link to={url("number",0)}>לקטלוג העולם</Link></p>;
  return <MapReading key={JSON.stringify([user.id,key,search])} mode={mode} params={params}/>;
}

function Catalog() {
  const { isAdmin, loading, user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(location.search);
  const allowed = isAdmin === true && !loading && Boolean(user?.id);
  const options = allowed ? { ...families, ...management } : families;
  const family = params.get("family") || "number";
  const chapter = family === "verse" && params.has("book") && /^\d+$/u.test(params.get("book"))
    ? verseIdentity({ bookIdx: Number(params.get("book")), chapter: params.get("chapter"), verse: params.get("verse") }) : null;
  const requested = chapter ? 0 : Number(params.get("page"));
  const page = Number.isSafeInteger(requested * size) && Number.isInteger(requested) && requested >= 0 ? requested : 0;
  const restricted = Object.hasOwn(management, family);
  const search = chapter ? "" : (params.get("q") || "").slice(0, 150);
  const filter = restricted ? worldReviewFilter(family, search) : null;
  const invalid = (restricted && !filter) || (family === "verse" && params.has("book") && !chapter);
  const hint = family === "raw" ? "מזהה הודעה" : "ערך מספרי, מזהה ממצא או הפניית הודעה";
  const authorized = Object.hasOwn(options, family);
  const key = JSON.stringify([family, chapter?.verseIdentity, page, search, allowed, user?.id]);
  const [result, set] = useState(null);
  const [attempt, retry] = useState(0);
  const state = !invalid && authorized && result?.key === key ? result : null;
  useReturnPlace({ entryKey: location.key, ready: Boolean(state) });
  const refresh = () => { set(null); retry(n => n + 1); };
  useEffect(() => {
    if (!authorized || invalid) { set(null); return; }
    const controller = new AbortController();
    fetchAccessPage(family, page, allowed, search, controller.signal, chapter).then(data => {
      if (!controller.signal.aborted) set({ key, ...data });
    }).catch(() => { if (!controller.signal.aborted) set({ key, error: true }); });
    return () => controller.abort();
  }, [key, attempt, authorized, invalid]);
  return <section className="sod29-section" aria-label="גישה לכל הידע">
    <div className="sod29-section-head"><h2>כל הידע בעולם</h2><Link className="sod29-action" to="/world">לעולם</Link></div>
    {reviewMap && allowed && <Link className="sod29-action" to={mapHref}>מפת יכולות העולם</Link>}
    <div className="sod29-actions">{Object.entries(options).map(([k, title]) => <Link key={k} to={url(k, 0)}
      className={"sod29-action" + (family === k ? " primary" : "")} aria-current={family === k ? "page" : undefined}>{title}</Link>)}</div>
    {loading && restricted ? <p role="status">בדיקת הרשאה…</p> : !authorized ? <p>נדרשת הרשאה לצפייה בחומר הזה.</p> : <>
      <form className="sod29-actions" key={key} onSubmit={e => {
        e.preventDefault();
        const field = e.currentTarget.elements.term;
        const value = field.value.trim();
        if (restricted && !worldReviewFilter(family, value)) {
          field.setCustomValidity("יש להזין " + hint);
          field.reportValidity();
          return;
        }
        navigate(url(family, 0, value));
      }}>
        <input name="term" aria-label={restricted ? hint : "חיפוש במשפחה"} maxLength={150}
          placeholder={restricted ? hint : undefined} autoComplete="off" defaultValue={invalid ? "" : search}
          onInput={e => e.currentTarget.setCustomValidity("")} />
        <button className="sod29-action">חיפוש</button>
        {(search || chapter || invalid) && <Link to={url(family,0)} className="sod29-action">לכל הרשומות במשפחה</Link>}
      </form>
      {invalid ? <p role="alert">כתובת הסינון אינה תקינה.</p> :
        !state ? <p role="status" data-world-return-pending="page">טוען…</p> :
        state.error ? <button className="sod29-action" onClick={refresh}>הקריאה נכשלה · נסו שוב</button> : <>
        {state.items.some(r => r.retry) && <button className="sod29-action" onClick={refresh}>ניסיון חוזר לקריאת המקורות שלא נטענו</button>}
        {state.items.length === 0 && !chapter && <p role="status">{page
          ? <Link to={url(family,0,search)}>אין רשומות בעמוד הזה · חזרה לעמוד הראשון</Link>
          : "לא נמצאו רשומות מתאימות בהרשאה הנוכחית"}</p>}
        <p role="status" data-total={state.total}>{chapter ? chapter.hebrewLabel + " · פרק " + chapter.chapter : options[family]} · {state.total.toLocaleString("he-IL")} רשומות
          {!chapter && " · עמוד " + (page + 1) + " מתוך " + Math.max(1, Math.ceil(state.total / size))}</p>
        {state.items.some(r => r.gap) && <p>{state.items.filter(r => r.href || r.body).length} מתוך {state.items.length} ניתנות לפתיחה בעמוד הנוכחי לפי הרשאה ומקור</p>}
        {chapter && !state.items.some(r => r.id === chapter.verseIdentity) && <p role="alert">הפסוק המבוקש לא נמצא בפרק.</p>}
        <div className="sod29-list">{state.items.map((item,i) => <article className="sod29-row"
          style={{overflowWrap:"anywhere",display:"grid",gridTemplateColumns:"minmax(0,1fr)",gap:8}}
          data-world-return-anchor="" key={item.id || i} id={"world-access-" + (item.id || i)} data-access-row={item.id}
          aria-current={chapter && item.id === chapter.verseIdentity ? "location" : undefined}>
          {chapter && item.id === chapter.verseIdentity && <strong>הפסוק שנבחר</strong>}
          {item.gap ? <small>{item.gap}</small> : <>
            <React.Suspense fallback={<p data-world-return-pending="media" role="status">טוען מדיה…</p>}>
            {item.media && <div className="sod29-world-story-source" style={{display:"block",margin:0,width:"100%",maxWidth:535}}><CanonicalMediaFigure2029 item={item.media} thumbnail alt={item.title} /></div>}
            {item.external && <ExternalVideoFacade2029 link={item.poster ? {...item.external,thumbnail:item.poster} : item.external} title={item.title} />}
            {!item.external && !item.video && item.poster && <img src={item.poster} loading="lazy" alt="תמונת פוסט המקור" style={{width:"100%",objectFit:"contain",height:230}}/>}
            {item.video && <div style={{maxWidth:535,width:"100%"}}><Player asset={item.video} poster={item.poster || "/logo.png"} /></div>}
            {item.cipher && <div style={{maxWidth:460}}><CipherCardImage2029 row={item.cipher} width={460} className="" fallbackText="המטריצה המלאה בקורא הצופן" /></div>}
            </React.Suspense>
            {item.avatar && <img width="60" height="60" loading="lazy" src={item.avatar} alt="" />}
            {item.verse || family === "expression" ? <RegularEvidence text={item.text || item.title} recorded={item.value} verse={item.verse} />
              : family === "message" || family === "raw" ? <SourceEvidence source={item.source} />
              : <strong>{family === "number" && item.title ? <GemValue2029 value={String(item.title)}>{item.title}</GemValue2029> : item.title || "רשומה חסרת כותרת"}</strong>}
            {item.examples?.length > 0 && <div>דוגמאות מהמילון בגימטריה רגילה · {item.examples.map((text,k) =>
              <React.Fragment key={k}>{k > 0 && " · "}<GemExpression2029 value={item.value} phrase={text} method="ragil" /></React.Fragment>)}</div>}
            {item.detail && item.detail !== item.title && <div>{item.detail}</div>}
            {Array.isArray(item.values) && item.values.length > 0 && <div>מספרים משויכים · {item.values.map((value,k) =>
              <React.Fragment key={k}>{k > 0 && " · "}<GemValue2029 value={value} /></React.Fragment>)}</div>}
            {allowed && <WorldLens key={[user.id,family,item.id].join("-")} family={family} item={item}/>}
            {item.retry && <small>המקור לא נטען במלואו</small>}
            {item.note && <small>{item.note}</small>}
            {item.research && <ResearchEvidence row={item.research} source={item.source}/>}
            {item.body && <RecordBody id={item.id} body={item.body} />}
            <div className="sod29-actions">
              {item.drive && <a className="sod29-action" href={item.drive} target="_blank" rel="noopener noreferrer">לסרטון ב־Drive ↗</a>}
              {item.href ? <Link className="sod29-action" data-access-open={family} data-world-return-control={"open-"+family+"-"+item.id} state={worldReturnLinkState(location.pathname + location.search)} to={item.href}>{item.action || actions[family]}</Link>
                : !item.body && <small>חסר יעד מאומת</small>}
              {item.chapterHref && <Link className="sod29-action" state={worldReturnLinkState(location.pathname + location.search)} to={item.chapterHref}>לקריאה בפרק</Link>}
            </div>
          </>}
          {allowed && item.reviewHref && <Link className="sod29-action" data-world-return-control={"review-"+item.id}
            state={worldReturnLinkState(location.pathname + location.search)} to={item.reviewHref}>לבדיקת הרשומה בהרשאת מנהל</Link>}
        </article>)}</div>
        <div className="sod29-actions">
          {page > 0 && <Link className="sod29-action" to={url(family, page - 1, search)}>הקודם</Link>}
          {!chapter && (page + 1) * size < state.total && <Link className="sod29-action" to={url(family, page + 1, search)}>הבא</Link>}
          {!chapter && state.total > size && <form onSubmit={e => { e.preventDefault(); navigate(url(family, Number(e.currentTarget.elements.p.value) - 1, search)); }}>
            <input name="p" type="number" required min="1" max={Math.ceil(state.total / size)} aria-label="מספר עמוד" />
            <button className="sod29-action">מעבר לעמוד</button></form>}
        </div>
      </>}
    </>}
  </section>;
}
