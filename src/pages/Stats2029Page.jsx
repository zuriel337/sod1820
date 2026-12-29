import React, { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Sod2029Shell from "../components/experience2029/Sod2029Shell.jsx";
import NavigationIcon2029 from "../components/experience2029/NavigationIcon2029.jsx";
import { applySeo } from "../lib/seo.js";
import { keepReadingPlace } from "../lib/keepReadingPlace2029.js";
import CanonicalProgress from "../components/CanonicalProgress.jsx";
import { PULSE_WINDOWS, readAdaptivePulse, readResearchPulse, pulseUsable, pulseCount, pulseLevels2029, recentNumbers2029 } from "../lib/researchPulse2029.js";
import { fetchHomeSystemPulse2029 } from "../lib/research/home2029Projection.js";
import { behaviourTrends, halfWeekTrends, addedTrends, weeklyTrend, trendText, trendArrow } from "../lib/weeklyTrend2029.js";
import { useDiscoveryCenter, DiscoveryTotals, DiscoveryFeatured, DiscoveryLatest, DiscoveryContributions, DiscoveryWriters } from "../components/experience2029/DiscoveryCenter2029.jsx";
import { useAuth } from "../lib/AuthContext.jsx";
import OpenActivity2029 from "../components/experience2029/OpenActivity2029.jsx";
import { readOpenActivity } from "../lib/researchOpenActivity2029.js";
import RoyalGaugeSlot2029 from "../components/gauges2029/RoyalGaugeSlot2029.jsx";
import ErrorBoundary2029 from "../components/experience2029/ErrorBoundary2029.jsx";
import { evaluateS4Capability } from "../lib/spatial/gpuCapability.js";
import "./stats2029.css";

// ZURIEL 337, 25.12.2026: the whole page in the palace. The royal gauges stand first, in their full size; the activity hall opens after a press; every earlier block stays, without its box.
const ActivityHall = lazy(() => import("../components/stats2029/ActivityHall2029.jsx"));

/** The seat of the gauges. It says what it is doing until the first answer, and offers another try when no reader answered. */
function BoardSeat() {
  const [round, setRound] = useState(0), [answer, setAnswer] = useState("loading");
  return <div className="stats29-board" data-board={answer}>
    {answer === "loading" ? <div className="stats29-board-wait"><CanonicalProgress compact title="פותח את המדים" phase="קורא מה מחפשים וחוקרים באתר" /></div> : null}
    {answer === "none" ? <p className="stats29-retry" role="status">המדים לא נפתחו הפעם. <button type="button" className="r29-btn is-quiet" onClick={() => { setAnswer("loading"); setRound(n => n + 1); }}>לנסות שוב</button></p>
      : <RoyalGaugeSlot2029 key={round} screen="stats" height="auto" onState={setAnswer} />}
  </div>;
}

/** The seat of the trends, the first thing on the page (ZURIEL 29.12.2026). Its height is kept, so the gauges below it do not move when it arrives. */
function TrendSeat({ admin }) {
  const [round, setRound] = useState(0), [answer, setAnswer] = useState("loading");
  return <div className="stats29-trend-seat" data-trend-board={answer}>
    {answer === "loading" ? <div className="stats29-board-wait"><CanonicalProgress compact title="קורא את המגמות" phase="משווה את השבוע לשבועות שלפניו" /></div> : null}
    {answer === "none" ? <p className="stats29-retry" role="status">המגמות לא נקראו הפעם. <button type="button" className="r29-btn is-quiet" onClick={() => { setAnswer("loading"); setRound(n => n + 1); }}>לנסות שוב</button></p>
      : <RoyalGaugeSlot2029 key={round} screen="movement" height="auto" admin={admin} Meter={PulseMeter} onState={setAnswer} />}
  </div>;
}

/** The gate of the activity hall: its pillars are the sections of the window above it. */
function HallGate({ sections, hours, latest, onOpen, admin }) {
  const [open, setOpen] = useState(false), [able] = useState(() => evaluateS4Capability().ok), top = sections.slice(0, 11), max = top[0]?.views || 1;
  if (!top.length || !able) return null;
  // The tallest stands in the middle.
  const row = top.reduce((list, x, i) => (i % 2 ? [...list, x] : [x, ...list]), []);
  return <section className="stats29-hall" aria-labelledby="stats29-hall">
    <h2 id="stats29-hall">היכל הפעילות</h2>
    {open ? <ErrorBoundary2029 fallback={<p role="status">ההיכל לא נפתח הפעם. כל הנתונים שלו מופיעים בהמשך.</p>}><Suspense fallback={<CanonicalProgress compact title="פותח את היכל הפעילות" phase="טוען את ההיכל" />}><ActivityHall hours={hours} latest={latest} sections={SECTIONS} bots={BOTS} exact={admin} onClose={() => setOpen(false)} /></Suspense></ErrorBoundary2029>
      : <div className="stats29-gate"><div className="stats29-gate-row" aria-hidden="true">{row.map(x => <i key={x.section} style={{ "--k": Math.max(.06, x.views / max) }} />)}</div>
        <p>כל הפעילות באתר כהיכל אחד בתלת־ממד: עמוד לכל מדור, מנורה לכל מספר נחקר, נר לכל דף שנפתח.</p>
        <button type="button" className="r29-btn is-primary" data-hall-open="true" onClick={() => { onOpen(); setOpen(true); }}>להיכנס להיכל</button></div>}
  </section>;
}

// ZURIEL 29.11.2026: a strength meter instead of counts for the public (pulseLevels2029, researchPulse2029.js); the count is the administrator's.
const LEVEL_LOW = Object.freeze(["low", "פחות"]);
function PulseMeter({ level, count, unit, admin }) {
  const [key, label] = level || LEVEL_LOW;
  return <small className={`stats29-meter is-${key}`} data-stats-meter={key}>
    <i aria-hidden="true"><b /><b /><b /></i>{label}{admin && count != null ? <span className="stats29-admin-count"> · {pulseCount(count)} {unit}</span> : null}
  </small>;
}

// /stats (ZURIEL 21.11.2026): the public statistics page. One reader (research_pulse_2029, TI) plus the existing
// home system pulse for the corpus. Lists only above the privacy floor; people are never counted; machines
// (crawlers) are shown apart from people; a block without data is not drawn.
const BOTS = { Googlebot: "Google", Bingbot: "Bing", Applebot: "Apple", Meta: "Meta · פייסבוק ווואטסאפ", ClaudeBot: "Claude · Anthropic", GPTBot: "ChatGPT · OpenAI", CCBot: "Common Crawl", Amazonbot: "Amazon", Baidu: "Baidu", Yandex: "Yandex", DuckDuckBot: "DuckDuckGo" };
const BUCKETS = { "/number": "דפי מספר", community: "קהילה", "post/slug": "פוסטים", home: "דף הבית", posts: "רשימת הפוסטים", "/topic": "נושאים", gallery: "גלריה", research: "מחקר", index: "מפת האתר", journey: "מסע", "/cross": "הצלבות" };
const SECTIONS = { home: "בית", world: "עולם", calculator: "מחשבון", calculator_advanced: "מחשבון מתקדם", calculator_community: "מחשבון הקהילה", els: "צופן תנ״כי", cipher: "צפנים", number: "דפי מספר", posts: "פוסטים", books: "ספרים", videos: "סרטונים", community: "קהילה", now: "עכשיו", heichal: "היכל הספרים" };

const TREND_NOTE = { average: "מול ממוצע השבוע בשלושת השבועות שלפניו", exact: "מול השבוע שלפניו" };
function Trend({ trend }) {
  if (!trend) return null;
  return <em className={`stats29-trend is-${trend.dir}`} title={`${trend.recent.toLocaleString("he-IL")} השבוע · ${trend.earlier.toLocaleString("he-IL")} ${trend.basis === "average" ? "בשבוע ממוצע קודם" : "בשבוע שלפניו"}`}>{trendText(trend)}</em>;
}

function Tile({ value, label, note, to, trend }) {
  const v = typeof value === "number" ? pulseCount(value) : value;
  if (!v) return null;
  const body = <><b>{v}</b><span>{label}{trend ? <> <Trend trend={trend} /></> : null}</span>{note ? <small>{note}</small> : null}</>;
  return to ? <Link className="stats29-tile" to={to}>{body}</Link> : <div className="stats29-tile">{body}</div>;
}

/** A detail that waits closed (ZURIEL 25.12.2026: "תקצר את דף הסטטיסטיקה"): its name and one line of what is inside stay on the page, and nothing was removed. */
function Fold({ id, title, hint, onOpen = null, children }) {
  return <details className="stats29-fold" data-fold={id} onToggle={e => e.currentTarget.open && onOpen?.()}><summary><h2 id={id}>{title}</h2>{hint ? <small>{hint}</small> : null}</summary><div>{children}</div></details>;
}

/** What was opened is asked for only when a reader opens it. The section itself draws nothing while it waits or when it has no answer, so the wait and the failure are said here. */
function OpenedFold({ children }) {
  const [state, setState] = useState("closed");
  const load = () => { if (state === "ready" || state === "loading") return; setState("loading"); readOpenActivity("week").then(a => setState(a ? "ready" : "failed"), () => setState("failed")); };
  return <Fold id="stats29-opened" title="פעילות מצטברת" hint="כל דף שנפתח, גם פעם אחת" onOpen={load}>
    {state === "failed" ? <p className="stats29-retry" role="status">הנתונים לא נקראו הפעם. <button type="button" className="r29-btn is-quiet" data-opened-retry="true" onClick={load}>לנסות שוב</button></p>
      : state === "closed" ? null : <div className="stats29-fold-wait">{state === "ready" ? children : <CanonicalProgress compact title="טוען פעילות מצטברת" phase="קורא את הימים שהושלמו" />}</div>}
  </Fold>;
}

export default function Stats2029Page() {
  const { isAdmin } = useAuth();
  const admin = isAdmin === true;   // the exact counts are for the administrator (ZURIEL 29.11.2026)
  const [state, setState] = useState({ loading: true });
  const [corpus, setCorpus] = useState(null);
  const [manual, setManual] = useState(null), [round, setRound] = useState(0);
  // The weekly trend (ZURIEL 25.11.2026): this week against the week before, from the SAME reader and its cache: the 168h payload and the 720h payload
  // (the average week before = (720h minus 168h) over the number of weeks that is). Independent of the window buttons above; a part without data is left out, never drawn as zero.
  // The discoveries are the slowest answers of the page and stand far below its top: they are asked for when a reader comes toward them (or opens the hall), and not in the first second beside everything else.
  const [wanted, setWanted] = useState(false), center = useDiscoveryCenter(wanted), want = useCallback(() => setWanted(true), []), nearing = useRef(null);
  // The discovery slot is the one block that can change height after the page is drawn (a late answer); a reader below it keeps their place (src/lib/keepReadingPlace2029.js).
  const stopKeeping = useRef(null);
  const slotRef = useCallback(node => { stopKeeping.current?.(); stopKeeping.current = node ? keepReadingPlace(node) : null;
    nearing.current?.disconnect(); if (!node) return; if (!window.IntersectionObserver) { want(); return; }
    nearing.current = new IntersectionObserver(list => { if (list.some(e => e.isIntersecting)) { nearing.current.disconnect(); want(); } }, { rootMargin: "1600px" }); nearing.current.observe(node); }, [want]);
  const [weekly, setWeekly] = useState(null);
  const [before, setBefore] = useState(null);
  // The page appears ONCE (27-28.11.2026, mobile jump): the pulse, the weekly trend, the corpus tiles, the week before and the discovery center are separate readers that
  // used to land one after another, each pushing everything below it (weekly +375 px, corpus +146 px, discoveries +1,608 px; a reader who scrolled early saw the rows and
  // the footer move, CLS 1.59). The data area now waits for all of them to settle (success or failure) or for a short ceiling, then draws in one step; a later answer
  // is not drawn above what the reader already sees.
  const [settled, setSettled] = useState({ weekly: false, before: false, corpus: false });
  const settle = key => setSettled(v => v[key] ? v : { ...v, [key]: true });
  const [grace, setGrace] = useState(false);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    let live = true;
    Promise.all([readResearchPulse(168), readResearchPulse(720)]).then(([d168, d720]) => {
      if (live && pulseUsable(d168) && pulseUsable(d720)) {
        // Week against the average week before it where the measurement is old enough; otherwise the server's own halves of the week (never both for one measure).
        const weeks = behaviourTrends(d168, d720), have = new Set(weeks.map(t => t.key));
        setWeekly({ behaviour: [...weeks, ...halfWeekTrends(d168).filter(t => !have.has(t.key))].filter(t => !(d720.moves && (t.key === "compute" || t.key === "els"))) /* the board at the top already says these two */, added: addedTrends(d168, d720) });
      }
      if (live) settle("weekly");
    }, () => { if (live) settle("weekly"); });
    import("../lib/research/homeWeekBefore2029.js").then(m => m.fetchHomeWeekBefore2029()).then(v => { if (live) { setBefore(v); settle("before"); } }, () => { if (live) settle("before"); });
    return () => { live = false; };
  }, []);
  useEffect(() => {
    applySeo({ title: "סטטיסטיקה · מה קורה עכשיו באתר", description: "מה נחקר, נקרא ונסרק באתר: מספרים, פוסטים, מחשבונים, צפנים, קהילה ומנועי חיפוש. נתונים מצרפיים בלבד.", path: "/stats", noindex: true });
    fetchHomeSystemPulse2029().then(v => { setCorpus(v); settle("corpus"); }, () => { setCorpus(null); settle("corpus"); });
  }, []);
  useEffect(() => {
    let live = true;
    setState(s => ({ ...s, loading: true }));
    const job = manual ? readResearchPulse(manual).then(data => pulseUsable(data) ? { data, hours: manual, label: PULSE_WINDOWS.find(w => w[0] === manual)[1] } : null) : readAdaptivePulse();
    // A round in which no window answered comes back as null: that is a failure to be said, with another try, and never an endless wait (25.12.2026, statement timeout 57014).
    job.then(r => live && setState(r ? { result: r } : { failed: true }), () => live && setState({ failed: true }));
    return () => { live = false; };
  }, [manual, round]);

  const r = state.result, d = r?.data;
  // The discoveries (the slowest reader) are not waited for: their slot reserves its height (stats2029.css), so they land without moving what is above or below by a screen.
  const everything = !state.loading && settled.weekly && settled.before && settled.corpus;
  // The other readers get a short grace after the pulse arrives (the pulse is the main data and always the first to land); after it the page draws with what it has.
  const open = shown || Boolean(d && !state.loading && (everything || grace));
  useEffect(() => { if (open && !shown) setShown(true); }, [open, shown]);
  useEffect(() => { if (!d || grace) return undefined; const t = setTimeout(() => setGrace(true), 900); return () => clearTimeout(t); }, [Boolean(d), grace]);
  const human = d?.totals?.human || {}, unknown = d?.totals?.unknown || {};
  // A number a person typed or computed is never listed: the server sends only a total behind a fixed mask (an older server answer, a list, is ignored).
  const computedTotal = d?.computed && !Array.isArray(d.computed) && Number.isSafeInteger(d.computed.events) ? d.computed.events : 0;
  const visitorFloor = d?.threshold?.floor_unit === "distinct_visitor";
  const crawlers = d?.crawlers;
  const added = d?.added || {};
  const behaviour = weekly?.behaviour || [];
  const sections = (d?.sections || []).filter(x => SECTIONS[x.section]), viewsAll = sections.reduce((n, x) => n + x.views, 0);
  return <Sod2029Shell surface="world" help="stats" introVariant="compact" symbol={<NavigationIcon2029 name="now" />}
    eyebrow="סטטיסטיקה" title="מה קורה בסוד 1820" description="מה נחקר, נקרא ונסרק באתר. נתונים מצרפיים בלבד: פעולות, לא אנשים.">
    <main className="stats29" dir="rtl" data-experience-surface="stats" aria-busy={!open && !state.failed ? "true" : undefined}>
      <TrendSeat admin={admin} />
      <BoardSeat />
      <div className="stats29-window" role="group" aria-label="טווח הנתונים">
        <span aria-live="polite">{r && !state.loading ? `מוצג: ${r.label}` : shown && state.loading ? "טוען את הטווח…" : ""}</span>
        {PULSE_WINDOWS.map(([h, , short]) => <button key={h} type="button" aria-pressed={r?.hours === h} onClick={() => setManual(h)}>{short}</button>)}
      </div>
      {!open && !state.failed ? <CanonicalProgress compact title="טוען את נתוני האתר" phase={manual ? "קורא את הטווח שנבחר" : "בוחר את הטווח הקצר ביותר שיש בו נתונים מלאים"} /> : null}
      {state.failed ? <p className="stats29-retry" role="status">הנתונים לא נקראו הפעם. <button type="button" className="r29-btn is-quiet" data-stats-retry="true" onClick={() => setRound(n => n + 1)}>לנסות שוב</button></p> : null}
      {d && open ? <>
        <HallGate sections={sections} hours={r.hours} latest={center.model?.latest} onOpen={want} admin={admin} />
        <section className="stats29-block" aria-labelledby="stats29-site">
          <h2 id="stats29-site">האתר במספרים · {r.label}</h2>
          <div className="stats29-grid">
            {/* The exact counts of entries are the administrator's (ZURIEL 29.12.2026); everyone reads their trend, at the top and in the weekly list. */}
            {admin ? <><Tile value={human.page_views} label="צפיות בדפים" note="גולשים שסווגו כאנושיים" /><Tile value={unknown.page_views} label="צפיות שלא סווגו" note="ייתכן אדם, ייתכן אוטומציה" /></> : null}
            <Tile value={human.calculator} label="פעולות במחשבון" note="חישובים, בחירת תוצאות ופתיחת שיטות" />
            <Tile value={human.els_searches} label="חיפושים בצופן התנ״כי" to="/code" />
            <Tile value={crawlers?.served} label="דפים שהוגשו למנועי חיפוש ובינה מלאכותית" note={crawlers?.days > 1 ? `ב־${crawlers.days} הימים האחרונים` : "ביממה האחרונה"} />
          </div>
        </section>
        {behaviour.length ? <section className="stats29-block" aria-labelledby="stats29-weekly" data-stats-weekly="true">
          <h2 id="stats29-weekly">מגמה שבועית</h2>
          <p className="stats29-note">כל שורה אומרת מול מה נמדדה. אירועים, לא אנשים; מוצג רק כשבשני הצדדים יש 10 אירועים לפחות. המדידה צעירה, ולכן חלק מהשורות הן חצי שבוע מול החצי שלפניו.</p>
          <ul className="stats29-trends">{behaviour.map(t => <li key={t.key}>
            {t.href ? <Link to={t.href}>{t.label}</Link> : <span>{t.label}</span>}
            <b className={`stats29-trend is-${t.dir}`}>{trendArrow(t.dir)} {t.pct != null ? `${Math.abs(t.pct).toLocaleString("he-IL")}%` : ""}</b>
            <small>{admin ? <>{pulseCount(t.recent)} {t.basis === "halves" ? "בחצי השבוע האחרון" : "השבוע"} · {pulseCount(t.earlier)} {t.basis === "halves" ? "בחצי השבוע שלפניו" : "בשבוע ממוצע קודם"}</> : t.basis === "halves" ? "חצי השבוע האחרון מול החצי שלפניו" : "השבוע מול שבוע ממוצע קודם"}</small>
            <span className="stats29-pair" aria-hidden="true"><i style={{ "--k": t.recent / Math.max(t.recent, t.earlier) }} /><i style={{ "--k": t.earlier / Math.max(t.recent, t.earlier) }} /></span>
          </li>)}</ul>
        </section> : null}
        {(d.numbers?.length || d.content?.length || computedTotal > 0 || d.phrases?.length) ? <section className="stats29-block" aria-labelledby="stats29-hot">
          <h2 id="stats29-hot">חם עכשיו</h2>
          {d.numbers?.length ? (() => { const numbers = recentNumbers2029(d.numbers).slice(0, 12), levels = pulseLevels2029(numbers); return <><h3>המספרים שנפתחו לאחרונה</h3><ol className="stats29-chips" data-stats-numbers="recent">{numbers.map(x => <li key={x.n}><Link to={"/number/" + x.n}><b>{x.n.toLocaleString("he-IL")}</b><PulseMeter level={levels.get(x)} count={x.events} unit="פתיחות" admin={admin} /></Link></li>)}</ol></>; })() : null}
          {computedTotal > 0 ? <><h3>חישובים אישיים</h3><ol className="stats29-chips"><li><span><b dir="ltr">*****</b><PulseMeter count={computedTotal} unit="חישובים" admin={admin} /></span></li></ol></> : null}
          {Array.isArray(d.content) && d.content.length ? (() => { const levels = pulseLevels2029(d.content); return <><h3>הפוסטים שנקראים הכי הרבה</h3><ol className="stats29-list">{d.content.map(x => <li key={x.href}><Link to={x.href}>{x.title}</Link><PulseMeter level={levels.get(x)} count={x.events} unit="קריאות" admin={admin} /></li>)}</ol></>; })() : null}
          {Array.isArray(d.phrases) && d.phrases.length ? (() => { const levels = pulseLevels2029(d.phrases); return <><h3>ביטויים מאושרים שנבחרו</h3><ol className="stats29-chips">{d.phrases.map(x => <li key={x.phrase}><span><b>{x.phrase}</b><small>{x.value}</small><PulseMeter level={levels.get(x)} count={x.events} unit="בחירות" admin={admin} /></span></li>)}</ol></>; })() : null}
        </section> : null}
        {sections.length ? <section className="stats29-block" aria-labelledby="stats29-sections">
          <Fold id="stats29-sections" title="פעילות לפי מדורים" hint={sections.slice(0, 3).map(x => SECTIONS[x.section]).join(", ")}>
          <ol className="stats29-bars">{sections.map(x => <li key={x.section}><span>{SECTIONS[x.section]}</span><i style={{ "--k": Math.max(.02, x.views / sections[0].views) }} /><small>{admin ? pulseCount(x.views) : `${Math.max(1, Math.round(100 * x.views / viewsAll))}%`}</small></li>)}</ol>
          </Fold>
        </section> : null}
        <section className="stats29-block" aria-labelledby="stats29-discoveries" data-stats-discoveries="true">
          <h2 id="stats29-discoveries">גילויים ותרומות</h2>
          <div className="stats29-dc-slot" data-dc-state={center.status} ref={slotRef}>
          {center.status === "loading" ? <p className="stats29-dc-wait" role="status">טוען את הגילויים והתרומות…</p> : null}
          {center.status !== "loading" && !center.model ? <p className="stats29-retry" role="status">הגילויים לא נקראו הפעם. <button type="button" className="r29-btn is-quiet" data-center-retry="true" onClick={center.reload}>לנסות שוב</button></p> : null}
          <DiscoveryTotals totals={center.totals} />
          <DiscoveryFeatured featured={center.model?.featured} featuredWith={center.model?.featuredWith} mode="stats" />
          {center.model?.latest.length || center.model?.contributions.length ? <div className={`dc29-grid${center.model.latest.length && center.model.contributions.length ? "" : " dc29-one"}`}>
            {center.model.latest.length || center.model.groups?.length ? <div className="dc29-col"><DiscoveryLatest items={center.model.latest} groups={center.model.groups} model={center.model} mode="stats" admin={false} /></div> : null}
            {center.model.contributions.length ? <div className="dc29-col"><DiscoveryContributions items={center.model.contributions} mode="stats" stack /></div> : null}
          </div> : null}
          </div>
          <h3 id="stats29-added">נוסף לאתר · {r.label}</h3>
            <div className="stats29-grid">
              <Tile value={added.community_messages} label="הודעות בקהילה" note={r.label} to="/community/chat" trend={r.hours === 168 ? weekly?.added?.community_messages : null} />
              <Tile value={added.contributions} label="תרומות מחקר שאושרו" note={r.label} trend={r.hours === 168 ? weekly?.added?.contributions : null} />
              <Tile value={added.posts} label="פוסטים חדשים" note={r.label} to="/post" trend={r.hours === 168 ? weekly?.added?.posts : null} />
              <Tile value={added.codes} label="צפנים חדשים" note={r.label} to="/codes" trend={r.hours === 168 ? weekly?.added?.codes : null} />
              <Tile value={corpus?.corpusAdded7d} label="ביטויים חדשים במאגר" note="השבוע · מול השבוע שלפניו" to="/gematria" trend={weeklyTrend(corpus?.corpusAdded7d, before?.corpusAddedPrev7d) ? { ...weeklyTrend(corpus?.corpusAdded7d, before?.corpusAddedPrev7d), basis: "exact" } : null} />
              <Tile value={corpus?.corpusTotal} label="ביטויים מאומתים במאגר" to="/gematria" />
              <Tile value={d.posts_total} label="פוסטים באתר" to="/post" />
              <Tile value={d.publications?.approved_convergences} label="התכנסויות שאושרו" to="/world" />
            </div>
        </section>
        {center.model?.writers.length ? <section className="stats29-block" aria-labelledby="stats29-writers"><Fold id="stats29-writers" title="כותבים פעילים" hint={center.model.writers.filter(w => !w.siteAccount && w.name).slice(0, 3).map(w => w.name).join(", ")}><DiscoveryWriters writers={center.model.writers} bare /></Fold></section> : center.status === "loading" ? <div className="stats29-writers-wait" aria-hidden="true" /> : null}
        {crawlers?.by_bot?.length ? <section className="stats29-block" aria-labelledby="stats29-bots">
          <Fold id="stats29-bots" title="גוגל וסורקי בינה מלאכותית" hint={crawlers.by_bot.slice(0, 3).map(x => (BOTS[x.bot] || x.bot).split(" · ")[0]).join(", ")}>
          <p className="stats29-note">מכונות, לא אנשים: דפים שהוגשו לסורקים של מנועי חיפוש ובינה מלאכותית. נספר בקצה האתר.</p>
          <ol className="stats29-bars">{crawlers.by_bot.map(x => <li key={x.bot}><span>{BOTS[x.bot] || x.bot}</span><i style={{ "--k": Math.max(.01, x.hits / crawlers.by_bot[0].hits) }} /><small>{pulseCount(x.hits)}</small></li>)}</ol>
          {crawlers.by_section?.length ? <><h3>מה הם סורקים</h3><ol className="stats29-bars">{crawlers.by_section.filter(x => BUCKETS[x.bucket]).map(x => <li key={x.bucket}><span>{BUCKETS[x.bucket]}</span><i style={{ "--k": Math.max(.01, x.hits / crawlers.by_section[0].hits) }} /><small>{pulseCount(x.hits)}</small></li>)}</ol></> : null}
          </Fold>
        </section> : null}
        {d.history?.views_total ? <section className="stats29-block stats29-since" aria-labelledby="stats29-since">
          <h2 id="stats29-since">הנתונים המצטברים מאז 2015</h2>
          <div className="stats29-grid">
            {admin ? <Tile value={d.history.views_total} label="צפיות בדפים מאז תחילת המדידה" note="משני מקורות מדידה לאורך השנים, בלי ספירה כפולה" /> : null}
            <Tile value={d.history.gematria_total} label="חישובי גימטריה שנרשמו" to="/gematria" />
            {/* One count of number-page opens, whatever address or site generation served them (ZURIEL 29.11.2026). */}
            {admin ? <Tile value={d.history.number_views_total} label="פתיחות של דפי מספר" note="כל דפי המספר, בלי ספירה כפולה" /> : null}
          </div>
          {!visitorFloor && d.history.top_values?.length ? <><h3>{d.history.combined ? "הערכים שחושבו הכי הרבה מאז תחילת המדידה" : "הערכים שחושבו הכי הרבה (יוני עד נובמבר 2026)"}</h3>{(() => { const levels = pulseLevels2029(d.history.top_values, x => x.count); return <ol className="stats29-chips">{d.history.top_values.map(x => <li key={x.n}><Link to={"/number/" + x.n}><b>{x.n.toLocaleString("he-IL")}</b><PulseMeter level={levels.get(x)} count={x.count} unit="חישובים" admin={admin} /></Link></li>)}</ol>; })()}</> : null}
        </section> : null}
        <section className="stats29-block" aria-labelledby="stats29-opened"><OpenedFold><OpenActivity2029 /></OpenedFold></section>
        <p className="stats29-note">רשימות הפופולריות מציגות פריטים עם 10 פעולות לפחות ו־{visitorFloor ? "5 מבקרים נפרדים" : "5 ביקורים"} לפחות. הספירות מתארות פעולות.
          {d.computed_at ? " עודכן " + new Date(d.computed_at).toLocaleString("he-IL", { timeZone: "Asia/Jerusalem" }) /* date-rule-exempt: operational snapshot clock */ + "." : ""}</p>
      </> : null}
    </main>
  </Sod2029Shell>;
}
