import React, { Fragment, lazy, Suspense, useCallback, useEffect, useState } from "react";
import BookGate2029 from "../components/books2029/royal/BookGate2029.jsx";
import { Link, useLocation } from "react-router-dom";
import CanonicalProgress from "../components/CanonicalProgress.jsx";
import Sod2029Shell from "../components/experience2029/Sod2029Shell.jsx";
import { GemExpression2029, GemValue2029 } from "../components/experience2029/GemOperand2029.jsx";
import ShareActions from "../components/ShareActions.jsx";
import { AHAVAT_BOOK_METADATA, AHAVAT_BOOK_PATH, AHAVAT_MUSEUM_PATH, AHAVAT_PARTS, ahavatPartHref, ahavatPartLine, ahavatPartMetadata, ahavatPartTitle, isPortion } from "../data/ahavatParts2029.js";
import { calcGem } from "../lib/gematriaCore.js";
import { keepBookPlace } from "../lib/bookReadingPlace2029.js";
import { royalRoomVars, use2029Palette } from "../lib/palette2029.js";
import { applySeo } from "../lib/seo.js";
import { SHARE_SITE } from "../lib/share.js";
import "../components/books2029/royal/royalMuseum2029.css";
import "../components/books2029/royal/royalReading2029.css";

const RoyalSource2029 = lazy(() => import("../components/books2029/royal/RoyalSource2029.jsx")), number = v => v.toLocaleString("he-IL");
const LIVE = { exact: "נספר מחדש, ויצא כמו בספר", near: "נספר מחדש, ויצא קרוב", differs: "נספר מחדש, ויצא אחרת" }, CHECK = { yes: "מתאים", near: "קרוב", no: "אינו מתאים" };

/** The author's question and what he does with it. */
const Units = ({ units = [], level: H }) => units.map(unit => <div className="arr29-unit" key={unit.title}><H>{unit.ask}</H><p>{unit.text}</p></div>);
// A word whose value is its gematria opens as an expression and as a number; a count of verses or of years opens as a number.
function Term({ label, value, times }) {
  const phrase = calcGem(label) === value ? label : null;
  return <span>{phrase ? <GemExpression2029 phrase={phrase} value={value} method="ragil" /> : label} <bdi><GemValue2029 value={value} phrase={phrase} method={phrase && "ragil"}>{number(value)}</GemValue2029>{times > 1 ? ` × ${times}` : ""}</bdi></span>;
}
function Sum({ sum }) {
  return <li data-exact={sum.exact || undefined}><b>״{sum.open}״</b><p>{sum.terms.map(([label, value, times], i) => <Fragment key={i}>{i > 0 && <i aria-hidden="true"> + </i>}<Term {...{ label, value, times }} /></Fragment>)}<strong> = <GemValue2029 value={sum.total}>{number(sum.total)}</GemValue2029></strong></p>{sum.note && <small>{sum.note}</small>}</li>;
}
const Checks = ({ checks = [], live = [] }) => (checks.length + live.length ? <ul className="arr29-checks">
  {live.map(item => <li key={item.id} data-result={item.result === "exact" ? "yes" : item.result === "near" ? "near" : "no"}><b>{item.title}</b><span>{LIVE[item.result]}. <Link to={`${AHAVAT_MUSEUM_PATH}?lens=scribe&d=${item.id}`}>לספור בעצמכם</Link></span></li>)}
  {checks.map((item, i) => <li key={i} data-result={item.result}><b>{item.what}</b><span>{CHECK[item.result]}{item.printed ? `. בספר: ${item.printed}` : ""}{item.note ? `. ${item.note}` : ""}</span></li>)}</ul> : null);

function Unknown() {
  useEffect(() => { applySeo({ title: "החלק הזה אינו בספר", description: "הכתובת אינה מובילה לחלק של אהבת תורה.", path: AHAVAT_BOOK_PATH, noindex: true }); }, []);
  return <Sod2029Shell surface="books" introVariant="none" title="אהבת תורה"><div className="arb29 arr29 arr29-read" dir="rtl" style={royalRoomVars(use2029Palette())}><header className="arr29-head"><h1 className="arb29-title">אין חלק כזה בספר</h1><p>ייתכן שהקישור נקטע. כל החלקים מופיעים בתוכן הספר.</p><div className="arb29-actions"><Link className="r29-btn is-primary arg29-main" to={`${AHAVAT_BOOK_PATH}#contents`}>לתוכן הספר</Link></div></header></div></Sod2029Shell>;
}

export default function AhavatPart2029Page({ part }) { return <BookGate2029 slug="ahavat-torah">{part ? <Reading part={part} /> : <Unknown />}</BookGate2029>; }
function Reading({ part }) {
  const { hash } = useLocation(), [data, setData] = useState(null), [failed, setFailed] = useState(false), [leaf, setLeaf] = useState(null), [narrow] = useState(() => globalThis.matchMedia?.("(max-width:900px)").matches || false), at = AHAVAT_PARTS.indexOf(part), before = AHAVAT_PARTS[at - 1], after = AHAVAT_PARTS[at + 1], title = ahavatPartTitle(part), url = `${SHARE_SITE}${ahavatPartHref(part.id)}`;
  const load = useCallback(() => { setFailed(false); fetch(`/book-data/ahavat-torah/${part.id}.json`).then(r => (r.ok ? r.json() : Promise.reject(new Error(r.status)))).then(setData, () => setFailed(true)); }, [part.id]);
  useEffect(load, [load]);
  useEffect(() => { keepBookPlace("ahavat-torah", part.id); }, [part]);
  useEffect(() => { applySeo({ ...ahavatPartMetadata(part, (data?.items || data?.pages || []).map(item => item.open || item.title)), image: AHAVAT_BOOK_METADATA.image, type: "article" }); }, [part, data]);
  // An address that names one passage opens at that passage, also when the text came after the page.
  useEffect(() => { const node = data && hash.length > 1 && document.getElementById(decodeURIComponent(hash.slice(1))); if (node) { node.scrollIntoView({ block: "start" }); node.focus({ preventScroll: true }); } }, [data, hash]);
  const share = (id, name) => <ShareActions type="page" variant="icon" appearance="quiet" url={`${url}#${id}`} title={`${name} · ${title} · אהבת תורה`} entityId={`book:ahavat-torah:${id}`} sourceSurface="book-part" iconLabel="לשתף את הקטע" iconCopiedLabel="הקישור לקטע הועתק" />;
  const grouped = data?.items?.some(item => item.portion);
  const scan = page => <button type="button" className="arr29-page" onClick={() => setLeaf(page)} aria-label={`עמוד ${page} בצילום הדפוס`}>עמוד {page}</button>;
  const passages = data?.items?.map(item => ({ id: item.id, name: item.open, page: item.page })) || data?.pages?.map(item => ({ id: `p${item.page}`, name: item.title.replace(/^(?:חתימת )?מגדל עוז · /, ""), page: item.page })) || [];
  const head = <header className="arr29-head"><p className="arr29-crumb"><Link to={AHAVAT_BOOK_PATH}>אהבת תורה</Link></p><h1 className="arb29-title">{title}</h1><p>{ahavatPartLine(part)}</p>
      <div className="arb29-actions"><button type="button" className="r29-btn" onClick={() => setLeaf(part.from)}>לראות את הדפוס</button><ShareActions type="page" url={url} title={`${title} · אהבת תורה`} image={AHAVAT_BOOK_METADATA.image} entityId={`book:ahavat-torah:${part.id}`} sourceSurface="book-part" shareLabel={isPortion(part) ? "הפרשה" : "הפרק"} /></div></header>;
  return <Sod2029Shell wide surface="books" introVariant="none" title={title}><div className="arb29 arr29 arr29-read" dir="rtl" style={royalRoomVars(use2029Palette())}>
    <div className="arr29-body">
      {head}
      <nav className="arr29-side" aria-label={`בתוך ${title}`}>{data && <details open={!narrow}><summary>{passages.length === 1 ? "קטע אחד" : `${passages.length} קטעים`}</summary><ol>{passages.map(item => <li key={item.id}><a href={`#${item.id}`}>{item.name}</a></li>)}</ol></details>}</nav>
      <div className="arr29-text">
        {!data && <div className="arr29-wait">{failed ? <><p>הפרק לא נטען.</p><div className="arb29-actions"><button type="button" className="r29-btn" onClick={load}>לנסות שוב</button></div></> : <CanonicalProgress compact title={`פותח את ${title}`} />}</div>}
        {data?.items?.map((item, i) => { const start = item.portion && item.portion !== data.items[i - 1]?.portion, H = grouped ? "h3" : "h2"; return <Fragment key={item.id}>{start && <h2 className="arb29-display arr29-portion">{item.portion}</h2>}
          <article id={item.id} tabIndex={-1}><header><H className="arb29-display">״{item.open}״</H>{scan(item.page)}{share(item.id, item.open)}</header><p className="arr29-subject">{item.subject}.</p><Units units={item.units} level={grouped ? "h4" : "h3"} /><Checks checks={item.checks} live={item.live} /></article></Fragment>; })}
        {data?.pages?.map((item, i) => <article key={item.page} id={`p${item.page}`} tabIndex={-1}><header><h2 className="arb29-display">{passages[i].name}</h2>{scan(item.page)}{share(`p${item.page}`, item.title)}</header><p className="arr29-subject">{item.text}</p><Units units={item.units} level="h3" />
          {item.sums?.length > 0 && <><h3 className="arr29-sums-title">החשבונות שבעמוד, מחוברים מחדש</h3><ul className="arr29-sums">{item.sums.map((sum, k) => <Sum key={k} sum={sum} />)}</ul></>}</article>)}
        {data && <><nav className="arr29-turn" aria-label="המשך הקריאה">{before && <Link to={ahavatPartHref(before.id)} rel="prev"><small>לפני כן</small><b className="arb29-display">{ahavatPartTitle(before)}</b></Link>}{after && <Link to={ahavatPartHref(after.id)} rel="next"><small>ממשיכים אל</small><b className="arb29-display">{ahavatPartTitle(after)}</b></Link>}</nav>
          <p className="arr29-back"><Link to={`${AHAVAT_BOOK_PATH}#contents`}>לתוכן הספר</Link></p></>}
      </div></div>
    {leaf != null && <Suspense fallback={null}><RoyalSource2029 page={leaf} onClose={() => setLeaf(null)} /></Suspense>}
  </div></Sod2029Shell>;
}
