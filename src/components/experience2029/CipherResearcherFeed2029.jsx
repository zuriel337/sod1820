import React, { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../../lib/AuthContext.jsx";
import { communityPersonHref } from "../../lib/community/communityPersonNavigation.js";
import { moderateMatrix } from "../../lib/elsMatrices.js";
import { fetchPublicLibrary2029 } from "../../lib/research/publicLibraryContinuity2029.js";
import { CipherCardImage2029, CipherCardDate2029 } from "./CipherCardDetails2029.jsx";
import "./cipherResearcherFeed2029.css";

const actions = {
  published: ["הבלטה בראש הספרייה", "הצופן יצורף לספרייה המרכזית עם הקרדיט לחוקר. הפרסום עשוי להפעיל את התראות הספרייה והטיקר."],
  draft: ["הסרת ההבלטה", "הצופן יישאר ציבורי בתיק החוקר ובמדור החוקרים."],
  hidden: ["הסתר מהציבור", "הצופן יוסר גם מדף החוקר הציבורי ומהקישור הישיר. המחקר יישאר ב״הצפנים שלי״ של החוקר."],
};

export function CipherReviewActions({ id, title, featured, requested, onChanged, hide = true }) {
  const { isAdmin, loading } = useAuth();
  const [choice, choose] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  if (!isAdmin || loading) return null;
  const allowed = [featured ? "draft" : requested ? "published" : null, hide && "hidden"].filter(Boolean);
  async function confirm() {
    if (busy || !allowed.includes(choice)) return;
    setBusy(true);
    try {
      await moderateMatrix(id, choice);
      choose("");
      onChanged();
    } catch { setFailed(true); }
    finally { setBusy(false); }
  }
  return <div className="cr337-actions">
    {choice && allowed.includes(choice) ? <>
      <p>״{title}״ · {actions[choice][1]}</p>
      {failed && <p role="alert">הפעולה נכשלה. יש לבדוק את מצב הצופן לפני ניסיון נוסף.</p>}
      <button type="button" className="sod29-action primary" disabled={busy} onClick={confirm}>אישור {actions[choice][0]}</button>
      <button type="button" className="sod29-action" disabled={busy} onClick={() => choose("")}>ביטול</button>
    </> : allowed.map(key => <button type="button" className="sod29-action" key={key} onClick={() => {setFailed(false);choose(key);}}>{actions[key][0]}</button>)}
  </div>;
}

function Spotlight({ item, back, changed }) {
  const system = item.authorType === "system";
  return <section className="cr337-feature">
    <Link to={item.href} state={{publicLibraryReturn:back}}>
      <div><span>✧ {system ? "צפני המערכת" : "בחירת המערכת"}</span>
        <h2>{item.title}</h2>{!system && item.author && <p>מחקר של {item.author}</p>}
        <span>לפתיחת הצופן ←</span>
      </div>
      <CipherCardImage2029 width={540} className="cr337-art" fallbackText={item.term}
        row={{id:item.id, status:"published",visibility:"public",image_url:item.image,saved_shape:item.matrixImage,
          saved_library:item.libraryImage,saved_mini:item.miniImage,deferredImageAt:item.deferredImageAt}} />
    </Link>
    {!system && <CipherReviewActions {...item} featured onChanged={changed} />}
  </section>;
}

export default function CipherResearcherFeed2029({ onChanged }) {
  const location = useLocation();
  const [revision, refresh] = useState(0);
  const [offset, setOffset] = useState(0);
  const [state, setState] = useState(null);
  const [top, setTop] = useState([]);
  const [failed, setFailed] = useState(false);
  const [topFailed, setTopFailed] = useState(false);
  useEffect(() => {
    const abort = new AbortController();
    setTopFailed(false);
    Promise.all(["system","editorial"].map(collection => fetchPublicLibrary2029({
      kind:"codes", collection, sort:"date", limit:1, signal:abort.signal
    }))).then(pages => {
      if (!abort.signal.aborted) setTop(pages.flatMap(page => page.items.slice(0,1)));
    }).catch(() => { if (!abort.signal.aborted) setTopFailed(true); });
    return () => abort.abort();
  }, [revision]);
  useEffect(() => {
    const abort = new AbortController();
    setFailed(false);
    fetchPublicLibrary2029({ kind:"codes", collection:"researchers", sort:"date", limit:5, offset, signal:abort.signal })
      .then(page => {
        if (abort.signal.aborted) return;
        setState(prev => {
          const rows = [...(offset ? prev?.items || [] : []), ...page.items];
          return { ...page, offset, items:[...new Map(rows.map(row => [row.id,row])).values()] };
        });
      }).catch(() => { if (!abort.signal.aborted) setFailed(true); });
    return () => abort.abort();
  }, [offset, revision]);
  const changed = () => {
    setTop([]); setState(null); setOffset(0); refresh(n => n + 1); onChanged();
  };
  const back = location.pathname + location.search + location.hash;
  const cards = top.map(item => <Spotlight key={item.id} item={item} back={back} changed={changed}/>);
  if (!failed && !topFailed && !state?.items.length && !state?.more) return <>{cards}</>;
  return <>{cards}<section className="cr337" aria-label="צפנים חדשים מהחוקרים">
    <h2>צפנים חדשים מהחוקרים</h2>
    <p>צפנים שהחוקרים בחרו לפרסם בתיק הציבורי שלהם</p>
    {state?.items.filter(item => !top.some(t => t.id === item.id)).map(item => {
      const person = item.ownerKey && communityPersonHref("user:" + item.ownerKey);
      return <article key={item.id}>
        <div>נוסף צופן בתיק הציבורי של {person ? <Link to={person}>{item.author || "חוקר"}</Link> : item.author || "חוקר"}</div>
        <Link className="cr337-title" to={item.href} state={{publicLibraryReturn:back}}>{item.title} ←</Link>
        <CipherCardDate2029 value={item.createdAt} label="נשמר" />
        <CipherReviewActions {...item} onChanged={changed} />
      </article>;
    })}
    {failed || topFailed ? <button type="button" className="sod29-action" onClick={changed}>טעינת המדורים מחדש</button>
      : state?.more && <button type="button" className="sod29-action" disabled={offset !== state.offset} onClick={() => setOffset(state.nextOffset)}>עוד צפנים מהחוקרים</button>}
  </section></>;
}
