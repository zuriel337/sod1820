// The life of one product, to press through: the same registrations and the same functions as the site (productLifecycle2029.js), with the
// owner's decisions and the flag played by hand. Nothing here is saved and nothing here can reach the site.
import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Sod2029Shell from "../../../src/components/experience2029/Sod2029Shell.jsx";
import ProductProgress2029 from "../../../src/components/products2029/ProductProgress2029.jsx";
import { ALL_PRODUCT_REGISTRATIONS, bookFlag, bookProductId } from "../../../src/data/bookRegistrations2029.js";
import { ACCEPTANCE_CHECKS, productAcceptance } from "../../../src/lib/productAcceptance2029.js";
import { projectProducts } from "../../../src/lib/productLifecycle2029.js";
import { royalRoomVars, use2029Palette } from "../../../src/lib/palette2029.js";
import { publicMapGroups2029, withOpenHalls2029 } from "../../../src/lib/publicMap2029.js";
import { bilingualDateLabel } from "../../../src/lib/relativeTime2029.js";
import { loadBookPreparation } from "../../../src/lib/useProducts2029.js";
import { siteLinkById } from "../../../supabase/functions/_shared/siteLinkRegistry.js";
import "../../../src/components/books2029/royal/royalMuseum2029.css";
import "./stages.css";

const TRY = [["sefer-habahir", "ספר הבהיר"], ["ahavat-torah", "אהבת תורה"], ["raziel", "רזיאל"]].map(([key, name]) => ({ key, name, id: key === "raziel" ? "product:raziel" : bookProductId(key), flag: key === "raziel" ? "lock_raziel_site" : bookFlag(key) }));
const CHECKS = Object.entries(ACCEPTANCE_CHECKS), TODAY = new Date().toISOString().slice(0, 10), RECORD = { on: TODAY, evidence: "הדמיה", decision: "00000000-0000-4000-8000-000000000001" };
const FRESH = { steps: [], checks: [], approved: false, promo: false, open: false };

export default function Stages() {
  const [what, setWhat] = useState(TRY[0].key), [play, setPlay] = useState(FRESH), [live, setLive] = useState(null), item = TRY.find(entry => entry.key === what);
  useEffect(() => { loadBookPreparation().then(setLive, () => setLive({ books: {} })); }, []);
  const choose = key => { setWhat(key); setPlay(FRESH); }, set = change => setPlay(now => ({ ...now, ...change })), flip = (list, id) => (list.includes(id) ? list.filter(x => x !== id) : [...list, id]);
  const { registrations, preparation, flags } = useMemo(() => {
    const books = structuredClone(live?.books || {}), registered = ALL_PRODUCT_REGISTRATIONS.map(entry => {
      if (entry.surfaceId !== item.id) return entry;
      const acceptance = Object.fromEntries(CHECKS.filter(([id]) => play.checks.includes(id)).map(([id]) => [id, RECORD]));
      return { ...entry, product: { ...entry.product, acceptance, ...(play.approved ? { approval: RECORD } : {}), promo: play.approved && play.promo } };
    });
    // The step of the acceptance checks is the number of recorded checks, here as on the site.
    for (const step of books[what]?.steps || []) if (step.id === "reader") step.completed = play.checks.length || null; else if (play.steps.includes(step.id)) step.completed = step.total;
    return { registrations: registered, preparation: live && { ...live, books }, flags: play.open ? { [item.flag]: { enabled: false, mode: "all", updated_at: TODAY } } : {} };
  }, [live, item, what, play]);
  const all = useMemo(() => projectProducts(registrations, { flags, preparation }, siteLinkById), [registrations, flags, preparation]);
  const state = all.products.find(entry => entry.id === item.id), gate = productAcceptance(registrations.find(entry => entry.surfaceId === item.id), Object.fromEntries(registrations.map(entry => [entry.surfaceId, entry])));
  const hall = state.tier === "hall", steps = state.work.steps, work = steps.filter(step => step.id !== "reader"), done = work.every(step => step.completed === step.total), before = live?.books?.[what]?.steps || [], full = gate.ready && done, already = state.open && !play.open;
  const menu = withOpenHalls2029(publicMapGroups2029(true), all.menu)[0].links, news = all.news.slice(0, 3), guide = all.guide.find(entry => entry.id === `product:${item.id}`), promo = all.promo;
  const Station = ({ n, title, on, children }) => <li data-on={on || undefined}><h3><i aria-hidden="true">{n}</i>{title}<small>{on ? "כן" : "עוד לא"}</small></h3>{children}</li>;

  return <Sod2029Shell wide surface="books" introVariant="none" title="דרכו של מוצר"><div className="arb29 rs29" dir="rtl" style={royalRoomVars(use2029Palette())}>
    <header><h1 className="arb29-title">דרכו של מוצר, מהכנה לפתיחה</h1><p>הדמיה של המנגנון המרכזי. לוחצים כמו בעל האתר, ורואים איך כל מקום באתר מתעדכן מאותו רישום אחד. שום לחיצה כאן אינה נשמרת ואינה משנה את האתר.</p>
      <div className="arb29-switch" role="group" aria-label="המוצר שבהדמיה">{TRY.map(entry => <button type="button" className="r29-btn" key={entry.key} aria-pressed={entry.key === what} onClick={() => choose(entry.key)}>{entry.name}</button>)}</div></header>
    {!live ? <p role="status">קורא את מצב הספרים</p> : <div className="rs29-two">
      <section aria-label="ארבע העובדות"><h2 className="arb29-display">ארבע עובדות נפרדות</h2><p>אף אחת מהן אינה מזיזה את האחרת.</p><ol className="rs29-way">
        {Station({ n: 1, title: "העבודה הושלמה", on: work.length > 0 && done, children: steps.length ? <ul className="rs29-steps">{steps.filter(step => step.id !== "reader").map((step, i) => { const was = before[i]?.completed === before[i]?.total; return <li key={step.id}><button type="button" aria-pressed={step.completed === step.total} disabled={was} title={was ? "כבר הושלם" : undefined} onClick={() => set({ steps: flip(play.steps, step.id) })}>{step.label}<bdi>{step.completed ?? 0}/{step.total}</bdi></button></li>; })}</ul> : <p>לרזיאל עוד לא נרשמו שלבי עבודה לספירה. לכן אין אחוז, והאתר אומר זאת במילים.</p> })}
        {Station({ n: 2, title: "בדיקות הקבלה", on: gate.ready, children: <><ul className="rs29-checks">{CHECKS.map(([id, label]) => <li key={id}><button type="button" aria-pressed={play.checks.includes(id)} onClick={() => set({ checks: flip(play.checks, id) })}>{label}</button></li>)}</ul><p>{gate.passed} מתוך {CHECKS.length} נרשמו עם ראיה. החיבור למנגנון נבדק מעצמו: {gate.connected ? "מחובר" : "לא מחובר"}.</p>{!gate.ready && <button type="button" className="rs29-all" onClick={() => set({ checks: CHECKS.map(([id]) => id) })}>לסמן את כולן</button>}</> })}
        {Station({ n: 3, title: "אישור בעל האתר", on: play.approved, children: <><button type="button" className="r29-btn rs29-big" aria-pressed={play.approved} disabled={!full} onClick={() => set({ approved: !play.approved, promo: false })}>{play.approved ? "אושר" : "לאשר"}</button>{!full && <p>נפתח אחרי שהעבודה והבדיקות הושלמו.</p>}{play.approved && <label><input type="checkbox" checked={play.promo} onChange={event => set({ promo: event.target.checked })} />לקדם בדף הבית</label>}</> })}
        {Station({ n: 4, title: "פתוח באתר", on: state.open, children: already ? <p>הספר כבר פתוח לקריאה, לפי החלטה קודמת, גם לפני שהושלם.</p> : <><button type="button" className="r29-btn rs29-big" aria-pressed={play.open} disabled={!play.approved && !play.open} onClick={() => set({ open: !play.open })}>{play.open ? "נפתח ואומת" : "שחרור מורשה ואימות"}</button>{!play.approved && <p>נפתח רק אחרי האישור.</p>}</> })}
      </ol><button type="button" className="rs29-all" onClick={() => setPlay(FRESH)}>להתחיל מחדש</button></section>
      <section aria-label="מה כל מקום באתר אומר" aria-live="polite"><h2 className="arb29-display">מה האתר אומר עכשיו</h2><dl className="rs29-places">
        <div data-on={state.open || undefined}><dt>{hall ? "באזור המוצר" : "על המדף בספרייה"}</dt><dd><b>{state.title}</b><p>{state.line}</p><ProductProgress2029 state={state} title={state.title} />{state.open && !state.work.steps.length && <p>{state.label}</p>}</dd></div>
        <div data-on={news.some(entry => entry.id === item.id) || undefined}><dt>חדש בארמון</dt><dd><ol className="rs29-news">{news.map(entry => <li key={`${entry.id}-${entry.on}-${entry.kind}`} data-this={entry.id === item.id || undefined}><time dateTime={entry.on}>{bilingualDateLabel(entry.on)}</time><b>{entry.title}</b> {entry.kind === "opened" ? "נפתח" : "התחדש"}</li>)}</ol></dd></div>
        <div data-on={hall && state.open || undefined}><dt>התפריט הראשי</dt><dd>{hall ? <p>{menu.map(([href, label]) => <span key={href} data-this={href === state.href || undefined}>{label}</span>)}{!state.open && "רזיאל אינו כאן עד שייפתח."}</p> : <p>ספר אינו נכנס לתפריט הראשי. נכנסים אליו מתוך הספרייה, וכך התפריט נשאר קצר.</p>}</dd></div>
        <div data-on={guide.href || undefined}><dt>ההדרכה וההיכרות</dt><dd><b>{guide.title}</b><p>{guide.text}</p><p>{guide.href ? "המדריך מוביל אליו." : `המדריך מספר עליו: ״${guide.state}״, ואינו מציע להיכנס.`}</p></dd></div>
        <div data-on={state.open || undefined}><dt>קישור להפצה</dt><dd>{state.open ? <bdi dir="ltr">sod1820.co.il{state.href}</bdi> : <p>אין עדיין קישור להפצה.</p>}</dd></div>
        <div data-on={promo?.id === item.id || undefined}><dt>דף הבית</dt><dd>{promo ? <><b>{promo.title}</b><p>{promo.line}</p></> : <p>אין פרומו. הוא מופיע רק כשיש אישור, פתיחה ובחירה לקדם.</p>}</dd></div>
      </dl><p className="rs29-on"><Link to="/map">לראות את ״חדש בארמון״ כפי שהוא באתר</Link></p></section>
    </div>}
  </div></Sod2029Shell>;
}
