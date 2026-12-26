import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import RoyalSheet2029 from "../experience2029/RoyalSheet2029.jsx";
import ElsOperationMeter2029 from "../experience2029/ElsOperationMeter2029.jsx";
import StationArt2029 from "./StationArt2029.jsx";
import Steps2029 from "../heichal/Steps2029.jsx";
import { publicCreditName } from "../../lib/publicIdentity.js";
import {
  ARTS, HOUSES, artFits, JOURNEY_KINDS, MARKS, PUBLISH_REASONS, STATION_TYPES, TONES, editStation, journeyHref, makeStation, moveStation,
  journeyHouse, myJourneysHref, parseJourneysPath, parseRoyalContinueId, publishCheck, removeStation, royalContinueId, setHouse, setStationStyle,
  stationHref, studioHref,
} from "../../lib/journeys2029/journeyModel2029.js";
import { proposeJourney } from "../../lib/journeys2029/journeyProposal2029.js";
import { continueFromRoyal } from "../../lib/journeys2029/journeyWorld2029.js";
import { journeyReturnFromState, journeyStationHref, stationFromHash, STATION_ANCHOR } from "../../lib/journeys2029/journeyLinks2029.js";
import { useReturnPlace } from "../../lib/returnPlace2029.js";
import { holdPlace } from "../../lib/historyEntryMemory2029.js";
import "../experience2029/royal2029.css";
import "./journeys2029.css";

// The Grove (research and composition from the living World) loads when the studio opens it, never with the library.
const JourneyGrove2029 = lazy(() => import("./JourneyGrove2029.jsx"));

// Royal Journeys 2029 (337, package 14a): the public library, a journey's page, my journeys and the studio.
// The component knows one store interface (journeyStore2029.js) and one engine interface (journeyEngine2029.js);
// the page decides which (the site behind lock_journeys, or the private sandbox preview).

const reasonText = (r) => PUBLISH_REASONS[r?.error || r?.reason] || (r?.error === "not_applied" ? "פונקציות המסד של 14א עדיין לא הוחלו." : "הפעולה לא הצליחה. נסו שוב.");
const houseOf = (stations, fallback = "royal") => stations?.find((s) => s.representation?.house)?.representation?.house || fallback;
const firstValue = (stations) => { const s = (stations || []).find((x) => x.entity_type === "number" || x.selection?.resultValue); return s ? (Number(s.entity_type === "number" ? s.entity_ref : s.selection.resultValue) || null) : null; };
// Title and description of a public journey for search and sharing: its own title, its summary, else its first stations.
export function journeySeo(journey) {
  const title = String(journey?.title || "").trim() || "מסע";
  const labels = (journey?.stations || []).map((s) => String(s?.label_key || "").trim()).filter(Boolean);
  const description = String(journey?.summary || "").trim()
    || (labels.length ? `מסע של ${labels.length} תחנות: ${labels.slice(0, 4).join(" · ")}${labels.length > 4 ? " ועוד" : ""}` : "מסע מחקר ציבורי באתר סוד 1820.");
  return { title, description: description.slice(0, 300) };
}

// The seed a journey grows from, for its new buds: its first number or topic station, or the first computed value.
function rootOf(stations) {
  const n = (stations || []).find((s) => s.entity_type === "number" && /^\d{1,7}$/.test(s.entity_ref));
  if (n) return { number: Number(n.entity_ref) };
  const t = (stations || []).find((s) => s.entity_type === "topic");
  if (t) return { topic: { slug: t.entity_ref, title: t.label_key, highlight: [], numbers: [] } };
  const v = firstValue(stations);
  return v ? { number: v } : null;
}
const dayText = (iso) => (iso ? new Date(iso).toLocaleDateString("he-IL", { day: "numeric", month: "long", year: "numeric" }) : "");

function useOperation() {
  const [phase, setPhase] = useState(null);
  const run = useCallback(async (label, task) => { setPhase(label); try { return await task(); } finally { setPhase(null); } }, []);
  return [phase, run, setPhase];
}

function Mark({ mark }) {
  if (!MARKS[mark]) return null;
  return <span className="j29-chip" data-mark={mark} title={MARKS[mark].label}>{MARKS[mark].short}</span>;
}

function SandboxNote({ sandbox }) {
  if (!sandbox) return null;
  return <p className="j29-sandbox" role="note"><b>פריוויו פרטי.</b> הכול נשמר במכשיר הזה בלבד. המסד של 14א טרם הוחל, ושום דבר אינו מתפרסם באתר.</p>;
}

// ---------------------------------------------------------------- the journey itself (the reading)
// The station's own public address, to send to someone: the system share sheet where there is one, else the clipboard.
function StationLink({ slug, stationKey }) {
  const [said, setSaid] = useState("");
  const share = async () => {
    const url = new URL(journeyStationHref(slug, stationKey), window.location.origin).href;
    try {
      if (navigator.share) { await navigator.share({ url }); return; }
      await navigator.clipboard.writeText(url);
      setSaid("הקישור לתחנה הועתק");
    } catch (error) { if (error?.name !== "AbortError") setSaid("לא הצלחנו להעתיק. הכתובת: " + url); }
  };
  return <><button type="button" className="j29-link" onClick={share}>קישור לתחנה</button>
    {said ? <span className="j29-note" role="status">{said}</span> : null}</>;
}

function Chamber({ station, index, engine, current, onContinue, showPrivate = false, shareSlug = null }) {
  return <li className="j29-chamber" data-n={index + 1} data-size={station.representation?.size || "normal"} data-current={current || undefined}
    id={`${STATION_ANCHOR}${station.station_key}`} tabIndex={-1} aria-current={current ? "location" : undefined}>
    <div className="j29-chamber-head">
      <h3 className="j29-chamber-title">{station.label_key}</h3>
      <span className="j29-chip">{STATION_TYPES[station.entity_type]?.label || station.entity_type}</span>
      <Mark mark={station.representation?.mark} />
    </div>
    <StationArt2029 station={station} engine={engine} />
    {station.public_note ? <p className="j29-note j29-public-note">{station.public_note}</p> : null}
    {showPrivate && station.reason ? <p className="j29-note j29-private-note"><span className="j29-chip">פרטי</span> {station.reason}</p> : null}
    <div className="j29-chamber-foot">
      {station.href ? <a className="j29-link" href={station.href}>לפתוח במקום באתר</a> : null}
      {onContinue ? <button type="button" className="j29-link" onClick={() => onContinue(station)}>להמשיך מכאן במסע שלי</button> : null}
      {shareSlug ? <StationLink slug={shareSlug} stationKey={station.station_key} /> : null}
    </div>
  </li>;
}

// Between the stations: the Hall's one bar (Steps2029, ZURIEL 25.12.2026: one language of navigation in books, chapters and journeys).
// Back stands on the right, forward on the left, the arrow keys do the same, and each side names the station it leads to.
// The bar follows the station in view; a press brings the next one to view, focuses it and puts its own address in the page.
function StationSteps({ stations, at, onGo }) {
  const i = Math.max(0, stations.findIndex((s) => s.station_key === at));
  const side = (s) => s && { title: s.label_key || s.entity_ref, go: () => onGo(s.station_key) };
  return <div className="j29-steps" data-steps-home="">
    <Steps2029 label="מעבר בין תחנות" back={side(stations[i - 1])} next={side(stations[i + 1])} first="תחילת המסע" last="סוף המסע">
      <span className="j29-steps-at">{i + 1} מתוך {stations.length}</span>
    </Steps2029>
  </div>;
}

function useStationInView(stations, start, enabled) {
  const [at, setAt] = useState(start || stations[0]?.station_key || null);
  useEffect(() => { if (start) setAt(start); }, [start]);
  useEffect(() => {
    if (!enabled || typeof IntersectionObserver !== "function") return undefined;
    const io = new IntersectionObserver((entries) => {
      const seen = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (seen) setAt(seen.target.id.slice(STATION_ANCHOR.length));
    }, { rootMargin: "-35% 0px -55% 0px" });
    for (const s of stations) { const el = document.getElementById(`${STATION_ANCHOR}${s.station_key}`); if (el) io.observe(el); }
    return () => io.disconnect();
  }, [stations, enabled]);
  const go = useCallback((key) => {
    const el = document.getElementById(`${STATION_ANCHOR}${key}`);
    if (!el) return;
    setAt(key);
    const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" });
    el.focus({ preventScroll: true });
    // The station's own address, in place: no new history entry, and the router's state stays as it was.
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${window.location.search}#${STATION_ANCHOR}${encodeURIComponent(key)}`);
  }, []);
  return [at, go];
}

export function JourneyReading({ title, summary, stations, engine, house, meta = null, actions = null, onContinue = null, showPrivate = false, currentKey = null, before = null, shareSlug = null, steps = false }) {
  const stepping = steps && stations.length > 1;
  const [at, goStation] = useStationInView(stations, currentKey, stepping);
  return <article className="j29-house" data-house={house || houseOf(stations)}>
    {before}
    <header className="j29-head">
      <h1 className="j29-title">{title}</h1>
      {summary ? <p className="j29-summary">{summary}</p> : null}
      {meta ? <div className="j29-meta">{meta}</div> : null}
      {actions ? <div className="j29-actions">{actions}</div> : null}
    </header>
    <ol className="j29-thread" aria-label="תחנות המסע">
      {stations.map((s, i) => <Chamber key={s.station_key || i} station={s} index={i} engine={engine} onContinue={onContinue} showPrivate={showPrivate}
        current={Boolean(currentKey) && s.station_key === currentKey} shareSlug={shareSlug} />)}
    </ol>
    {stepping ? <StationSteps stations={stations} at={at} onGo={goStation} /> : null}
  </article>;
}

// The return row: back to the exact place the reader came from (journeyLinks2029). Back when that entry is directly
// behind (its own page restores the reader's place); otherwise the same address as a link. A shared link has none.
function ReturnRow({ back, go }) {
  if (!back) return null;
  return <nav className="j29-return" aria-label="חזרה"><a className="j29-link" href={back.href} onClick={(event) => {
    if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    if (back.canPop) go(-1); else go(back.href);
  }}>{back.text}</a></nav>;
}

function PublicJourney({ slug, store, engine, go, signedIn, hash = "", navState = null, onRead = null }) {
  const [state, setState] = useState({ loading: true });
  const [phase, run] = useOperation();
  useEffect(() => { let live = true; store.publicJourney(slug).then((r) => live && setState({ loading: false, ...r })); return () => { live = false; }; }, [slug, store]);
  // Open Index Law: a public journey has its own title and description; a missing or hidden one is never indexed.
  useEffect(() => { if (!state.loading && onRead) onRead(state.ok ? journeySeo(state) : null); }, [state, onRead]);
  // Opened at a station: only one the public reading holds. A station that was removed or became private opens the journey from its start.
  const wanted = stationFromHash(hash);
  const currentKey = state.ok && wanted && state.stations.some((s) => s.station_key === wanted) ? wanted : null;
  const back = useMemo(() => journeyReturnFromState(navState), [navState]);
  // The reader's place on this journey when they come back to it (the site's existing continuity); the station is brought
  // to view on first arrival only, and focused for keyboard and screen-reader readers.
  useReturnPlace({ active: Boolean(state.ok), ready: !state.loading, entryKey: slug });
  useEffect(() => {
    if (!currentKey) return undefined;
    let stop = () => {};
    const frame = window.requestAnimationFrame(() => {
      const id = `${STATION_ANCHOR}${currentKey}`, el = document.getElementById(id);
      if (!el || document.documentElement.dataset.worldReturnEntry) return;   // a return keeps the reader's own place
      el.focus({ preventScroll: true });
      // The stations above draw their art late and push this one down; the site's existing hold keeps it at the top
      // until they are in, and lets go at the reader's first touch, wheel or key.
      const top = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
      el.scrollIntoView({ block: "start" });
      stop = holdPlace(NaN, { anchor: { id, path: [], offset: top, base: top }, ms: 8000 });
    });
    return () => { window.cancelAnimationFrame(frame); stop(); };
  }, [currentKey]);
  if (state.loading) return <ElsOperationMeter2029 phase="פותח את המסע" />;
  if (!state.ok) return <NotFound go={go} />;   // hidden, withheld and never-existing answer the same: 404
  const fork = async (station = null) => {
    const r = await run("מכין עותק פרטי", () => store.forkPublic(slug, station?.station_key || null));
    if (r?.ok) go(studioHref(r.path_id));
  };
  return <>
    <ElsOperationMeter2029 phase={phase} />
    <JourneyReading title={state.title} summary={state.summary} stations={state.stations} engine={engine} house={journeyHouse(state, state.stations)}
      currentKey={currentKey} before={<ReturnRow back={back} go={go} />} shareSlug={state.slug || slug} steps
      meta={<>{publicCreditName(state.author_name) ? <span>מאת {publicCreditName(state.author_name)}</span> : null}<span>{state.stations.length} תחנות</span>
        {state.published_at ? <span>פורסם {dayText(state.published_at)}</span> : null}
        {state.forked_from ? <a href={journeyHref(state.forked_from.slug)}>הסתעף מ״{state.forked_from.title}״</a> : null}
        {state.in_library ? <span className="j29-chip" data-state="library">בספרייה</span> : null}</>}
      actions={<>{signedIn ? <button type="button" className="r29-btn is-primary" onClick={() => fork(null)}>להמשיך את כל המסע אצלי</button> : null}
        <a className="r29-btn" href="/journeys">לספרייה</a></>}
      onContinue={signedIn ? fork : null} />
  </>;
}

function NotFound({ go }) {
  return <section className="j29-404" data-journeys-404="true">
    <h1>404</h1>
    <p>המסע הזה אינו זמין בכתובת הזו.</p>
    <button type="button" className="r29-btn is-primary" onClick={() => go("/journeys")}>לספריית המסעות</button>
  </section>;
}

// ---------------------------------------------------------------- the library
function Spine({ item, go }) {
  // The cover is typographic: the journey's title on its house, and its stations as beads on the golden thread.
  const n = Math.min(item.station_count || 0, 14);
  return <li><a className="j29-spine" href={journeyHref(item.slug)} onClick={(e) => { e.preventDefault(); go(journeyHref(item.slug)); }}>
    <div className="j29-house j29-spine-cover" data-house={journeyHouse(item, item.first ? [item.first] : [])}>
      <span className="j29-spine-title">{item.title}</span>
      <span className="j29-beads" aria-hidden="true">{Array.from({ length: n }, (_, k) => <i key={k} />)}</span>
    </div>
    <div className="j29-spine-body">{item.summary ? <p>{item.summary}</p> : null}
      <span className="j29-meta"><span>{item.station_count} תחנות</span>{publicCreditName(item.author_name) ? <span>מאת {publicCreditName(item.author_name)}</span> : null}
        {item.published_at ? <span>{dayText(item.published_at)}</span> : null}</span></div>
  </a></li>;
}

// The royal journeys are the owner's own works, made with the agents, each in its own form. They are never opened in the
// studio: a reader opens the work, or continues from one of its stations into a private journey of their own.
function RoyalShelf({ sources, go, signedIn }) {
  const [res, setRes] = useState(null), [open, setOpen] = useState(null);
  useEffect(() => { let live = true; (sources?.royalJourneys ? sources.royalJourneys() : Promise.resolve({ items: [] }))
    .then((r) => live && setRes(r), () => live && setRes({ items: [] })); return () => { live = false; }; }, [sources]);
  const close = useCallback(() => setOpen(null), []);
  if (!res?.items?.length) return null;
  return <section className="j29-royal" aria-labelledby="j29-royal-title">
    <h2 id="j29-royal-title">מסעות המלכות</h2>
    <p className="j29-note">יצירות מלאות של האתר, כל אחת בצורתה. אפשר להמשיך מכל תחנה במסע משלכם. המסע המלכותי עצמו אינו משתנה.</p>
    <ul className="j29-shelf">{res.items.map((r) => <li key={r.slug}><button type="button" className="j29-spine" onClick={() => setOpen(r)}>
      <div className="j29-house j29-spine-cover" data-house={journeyHouse(r, r.stations || [])}>
        <span className="j29-spine-title">{r.title}</span>
        <span className="j29-beads" aria-hidden="true">{Array.from({ length: Math.min((r.stations || []).length, 14) }, (_, k) => <i key={k} />)}</span>
      </div>
      <div className="j29-spine-body">{r.summary ? <p>{r.summary}</p> : null}
        <span className="j29-meta"><span>{r.credit || "מערכת כי לה׳ המלוכה"}</span>{r.status === "draft" ? <span className="j29-chip">בהכנה</span> : null}</span></div>
    </button></li>)}</ul>
    {open ? <RoyalSheet2029 titleId="j29-royal-sheet" onClose={close}><div className="j29 j29-sheet-body" style={{ padding: 0 }}>
      <h2 id="j29-royal-sheet">{open.title}</h2>
      {open.summary ? <p className="j29-note" style={{ margin: 0 }}>{open.summary}</p> : null}
      {open.href ? <a className="r29-btn is-primary" href={open.href}>לפתוח את המסע</a> : null}
      {(open.stations || []).length ? <>
        <p className="j29-note" style={{ margin: 0 }}>{signedIn ? "להמשיך מתחנה במסע פרטי משלכם:" : "התחברו כדי להמשיך מתחנה במסע משלכם."}</p>
        <ol className="j29-royal-stations">{open.stations.map((s) => <li key={s.station_key}><span>{s.label_key}</span>
          {signedIn ? <button type="button" className="j29-link" onClick={() => { close(); go(studioHref(royalContinueId(open.slug, s.station_key))); }}>להמשיך מכאן</button> : null}</li>)}</ol>
      </> : null}
      <div className="j29-actions"><button type="button" className="r29-btn" onClick={close}>סגירה</button></div>
    </div></RoyalSheet2029> : null}
  </section>;
}

function Library({ store, engine, sources, go, signedIn, sandbox }) {
  const [query, setQuery] = useState(""), [sort, setSort] = useState("new"), [res, setRes] = useState(null);
  useEffect(() => { let live = true; const t = setTimeout(() => store.library({ sort, query: query || null }).then((r) => live && setRes(r)), query ? 250 : 0);
    return () => { live = false; clearTimeout(t); }; }, [store, sort, query]);
  return <section>
    <SandboxNote sandbox={sandbox} />
    <header className="j29-hero">
      <h1>ספריית המסעות</h1>
      <p>מסעות שעוברים מתחנה לתחנה, בין מספרים, ביטויים, פסוקים, ממצאים, תמונות ומסמכים. המנוע מחשב כל ערך מחדש בזמן הצפייה.</p>
      <div className="j29-bar">
        <input className="j29-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="חיפוש לפי כותרת או תקציר" aria-label="חיפוש מסעות" />
        <span className="j29-seg" role="group" aria-label="מיון">
          {[["new", "חדשים"], ["old", "ותיקים"], ["title", "א״ב"]].map(([k, l]) => <button key={k} type="button" className="r29-chip" aria-pressed={sort === k} onClick={() => setSort(k)}>{l}</button>)}
        </span>
        {signedIn ? <button type="button" className="r29-btn" onClick={() => go(myJourneysHref())}>המסעות שלי</button> : null}
        {signedIn ? <button type="button" className="r29-btn is-primary" onClick={() => go(studioHref("new"))}>מסע חדש</button> : null}
      </div>
    </header>
    {query ? null : <RoyalShelf sources={sources} go={go} signedIn={signedIn} />}
    <h2 className="j29-shelf-title">מסעות החוקרים</h2>
    {!res ? <ElsOperationMeter2029 phase="טוען את הספרייה" /> : res.ok === false ? <p className="j29-error">{reasonText(res)}</p>
      : res.items.length ? <ul className="j29-shelf">{res.items.map((it) => <Spine key={it.slug} item={it} go={go} />)}</ul>
      : <div className="j29-empty"><b>{query ? "לא נמצא מסע בשם הזה." : "הספרייה עוד ריקה."}</b>
        <span className="j29-note">{query ? "נסו מילה אחרת מהכותרת." : "כשחוקרים יפרסמו מסעות, הם יופיעו כאן. אפשר להתחיל מסע משלכם מטופיק בעולם או ממספר."}</span>
        {signedIn && !query ? <button type="button" className="r29-btn is-primary" onClick={() => go(studioHref("new"))}>מסע חדש</button> : null}</div>}
  </section>;
}

// ---------------------------------------------------------------- my journeys
const STATE_LABEL = { private: "פרטי", address: "פורסם בכתובת", library: "בספרייה", library_requested: "ממתין לספרייה", withheld: "הורד בידי מנהל" };
function Mine({ store, go, sandbox }) {
  const [res, setRes] = useState(null);
  useEffect(() => { let live = true; store.list().then((r) => live && setRes(r)); return () => { live = false; }; }, [store]);
  return <section>
    <SandboxNote sandbox={sandbox} />
    <header className="j29-hero"><h1>המסעות שלי</h1>
      <p>כל מסע פרטי כברירת מחדל. מסע אישי נשאר שלך בלבד; מסע מחקרי נפתח לציבור רק כשתפרסם אותו. מסע החיים נפרד ואינו מופיע כאן.</p>
      <div className="j29-bar"><button type="button" className="r29-btn is-primary" onClick={() => go(studioHref("new"))}>מסע חדש</button>
        <button type="button" className="r29-btn" onClick={() => go("/journeys")}>לספרייה</button></div>
    </header>
    {!res ? <ElsOperationMeter2029 phase="טוען את המסעות שלך" /> : res.ok === false ? <p className="j29-error">{reasonText(res)}</p>
      : !res.items.length ? <div className="j29-empty"><b>עוד אין לך מסעות.</b><span className="j29-note">התחילו ממספר או מביטוי, והאולפן יציע תחנות מתוך הממצאים הקיימים.</span></div>
      : <ul className="j29-stations">{res.items.filter((it) => !it.life_journey).map((it) => <li key={it.path_id} className="j29-row">
        <button type="button" className="j29-row-head" onClick={() => go(studioHref(it.path_id))}>
          <span className="j29-row-n">{it.station_count}</span>
          <span className="j29-row-label"><b>{it.title}</b><span>
            <span className="j29-chip" data-state={it.state}>{it.kind === "personal" ? "אישי" : STATE_LABEL[it.state] || it.state}</span>
            <span>גרסה {it.revision_no}</span>{it.parent_path_id || it.forked_from ? <span>הסתעפות</span> : null}<span>{dayText(it.updated_at)}</span></span></span>
          <span aria-hidden="true">‹</span>
        </button></li>)}</ul>}
  </section>;
}

// ---------------------------------------------------------------- the studio
const ADDABLE = ["number", "phrase", "verse", "topic", "post", "image", "video", "event", "world", "node", "book", "source"];

function AddStation({ onAdd, onClose, house }) {
  const [type, setType] = useState("number"), [ref, setRef] = useState(""), [label, setLabel] = useState(""), [method, setMethod] = useState("רגיל");
  const isPhrase = type === "phrase";
  const add = () => {
    const r = ref.trim(); if (!r) return;
    const value = type === "number" ? Number(r) : null;
    onAdd(makeStation({ type, ref: r, label: label.trim() || r, house, href: stationHref({ type, ref: r, value }),
      selection: isPhrase ? { expression: r, method, focusKind: "expression" } : null, mark: type === "number" || isPhrase ? "verified" : "source" }));
    onClose();
  };
  return <RoyalSheet2029 titleId="j29-add-title" onClose={onClose}><div className="j29 j29-sheet-body" style={{ padding: 0 }}>
    <h2 id="j29-add-title">תחנה חדשה</h2>
    <div className="j29-picks" role="group" aria-label="סוג התחנה">{ADDABLE.map((t) => <button key={t} type="button" className="j29-pick" aria-pressed={type === t} onClick={() => setType(t)}>{STATION_TYPES[t].label}</button>)}</div>
    <label className="j29-field">{type === "number" ? "המספר" : isPhrase ? "הביטוי" : type === "verse" ? "הפסוק (ספר פרק:פסוק)" : "מזהה או כתובת במקור"}
      <input value={ref} onChange={(e) => setRef(e.target.value)} inputMode={type === "number" ? "numeric" : "text"} autoFocus /></label>
    {isPhrase ? <label className="j29-field">שיטה<select value={method} onChange={(e) => setMethod(e.target.value)}>
      {["רגיל", "מילוי", "מסתתר", "קדמי", "ריבוע", "גדול", "אתבש", "אלבם", "סידורי"].map((m) => <option key={m} value={m}>{m === "קדמי" ? "משולש" : m}</option>)}</select></label> : null}
    <label className="j29-field">כותרת התחנה (אופציונלי)<input value={label} onChange={(e) => setLabel(e.target.value)} maxLength={240} /></label>
    <div className="j29-actions"><button type="button" className="r29-btn is-primary" onClick={add} disabled={!ref.trim()}>להוסיף</button>
      <button type="button" className="r29-btn" onClick={onClose}>ביטול</button></div>
  </div></RoyalSheet2029>;
}

function Proposal({ sources, house, onAdd, onClose, seed: initialSeed = "" }) {
  const [seed, setSeed] = useState(initialSeed), [res, setRes] = useState(null), [pick, setPick] = useState({});
  const [phase, run] = useOperation();
  const PH = { engine: "מחשב במנוע", material: "קורא ממצאים, טופיקים ומדיה", compose: "מרכיב תחנות" };
  const go = async () => {
    const r = await run("מכין הצעה", () => proposeJourney(seed, sources, { house, onPhase: (p) => PH[p] && setPhaseLabel(PH[p]) }));
    setRes(r); setPick(Object.fromEntries((r.stations || []).map((s) => [s.station_key, true])));
  };
  const [phaseLabel, setPhaseLabel] = useState(null);
  return <RoyalSheet2029 titleId="j29-prop-title" onClose={onClose}><div className="j29 j29-sheet-body" style={{ padding: 0 }}>
    <ElsOperationMeter2029 phase={phase ? (phaseLabel || phase) : null} />
    <h2 id="j29-prop-title">הצעת מסע אוטומטית</h2>
    <p className="j29-note" style={{ margin: 0 }}>מתחילים ממספר או מביטוי. כל ערך מגיע מהמנוע, וכל קשר מממצא שכבר שמור. כל תחנה מסומנת: מקור, מאומת או מחקר. פרשנות כותבים בעצמכם.</p>
    <div className="j29-bar"><input className="j29-search" value={seed} onChange={(e) => setSeed(e.target.value)} placeholder="למשל 1237, או נגיף קורונה תשובה דוד" aria-label="נקודת התחלה" />
      <button type="button" className="r29-btn is-primary" onClick={go} disabled={!seed.trim() || Boolean(phase)}>להציע</button></div>
    {res && !res.ok ? <p className="j29-error">{res.notes?.[0]}</p> : null}
    {res?.ok ? <>
      <div className="j29-proposal">{res.stations.map((s) => <label key={s.station_key}>
        <input type="checkbox" checked={Boolean(pick[s.station_key])} onChange={(e) => setPick({ ...pick, [s.station_key]: e.target.checked })} />
        <span><b>{s.label_key}</b> <span className="j29-chip">{STATION_TYPES[s.entity_type]?.label}</span> <Mark mark={s.representation?.mark} />
          {s.reason ? <><br /><small className="j29-note">{s.reason}</small></> : null}</span></label>)}</div>
      {res.notes.map((n) => <p key={n} className="j29-note" style={{ margin: 0 }}>{n}</p>)}
      <div className="j29-actions"><button type="button" className="r29-btn is-primary" onClick={() => { onAdd(res.stations.filter((s) => pick[s.station_key])); onClose(); }}
        disabled={!res.stations.some((s) => pick[s.station_key])}>להוסיף את המסומנות</button>
        <button type="button" className="r29-btn" onClick={onClose}>סגירה</button></div>
    </> : null}
  </div></RoyalSheet2029>;
}

function Versions({ store, pathId, current, onRestore, onClose }) {
  const [res, setRes] = useState(null), [look, setLook] = useState(null);
  useEffect(() => { store.revisions(pathId).then(setRes); }, [store, pathId]);
  const view = async (no) => { const r = await store.revisions(pathId, { revisionNo: no }); setLook(r.items?.[0] || null); };
  return <RoyalSheet2029 titleId="j29-rev-title" onClose={onClose}><div className="j29 j29-sheet-body" style={{ padding: 0 }}>
    <h2 id="j29-rev-title">גרסאות</h2>
    <p className="j29-note" style={{ margin: 0 }}>כל שמירה היא גרסה. שחזור יוצר גרסה חדשה ואינו מוחק דבר. גרסה שפורסמה והוחלפה נשמרת אצלך, ואינה מוצגת לציבור.</p>
    {!res ? <ElsOperationMeter2029 phase="טוען גרסאות" /> : <ul className="j29-revs">{(res.items || []).map((r) => <li key={r.revision_no}>
      <span><b>גרסה {r.revision_no}</b> · {r.station_count} תחנות · {dayText(r.created_at)}
        {r.public ? <> · <span className="j29-chip" data-state="address">ציבורית</span></> : null}
        {r.was_public ? <> · <span className="j29-chip">הייתה ציבורית</span></> : null}
        {r.restored_from_revision_no ? <> · שוחזרה מגרסה {r.restored_from_revision_no}</> : null}</span>
      <span className="j29-actions"><button type="button" className="r29-btn" onClick={() => view(r.revision_no)}>הצצה</button>
        <button type="button" className="r29-btn" disabled={r.revision_no === current} onClick={() => onRestore(r.revision_no)}>שחזור</button></span>
    </li>)}</ul>}
    {look ? <div className="j29-empty"><b>גרסה {look.revision_no}</b><ol style={{ margin: 0, paddingInlineStart: 20 }}>{(look.steps || []).map((s) => <li key={s.station_key}>{s.label_key}</li>)}</ol></div> : null}
  </div></RoyalSheet2029>;
}

function Publish({ store, pathId, revisionNo, kind, defaultTitle, published, onDone, onClose, go }) {
  const [title, setTitle] = useState(defaultTitle || ""), [summary, setSummary] = useState(""), [showName, setShowName] = useState(false), [library, setLibrary] = useState(true);
  const [preview, setPreview] = useState(null), [result, setResult] = useState(null);
  const [phase, run] = useOperation();
  const args = { title, summary: summary || null, showName, library };
  const doPreview = async () => setPreview(await run("בודק כמו אורח", () => store.publish(pathId, revisionNo, { ...args, preview: true })));
  const doPublish = async () => { const r = await run("מפרסם", () => store.publish(pathId, revisionNo, args)); setResult(r); if (r.ok) onDone(r); };
  const doHide = async () => { const r = await run("מסתיר", () => store.hide(pathId)); setResult({ ...r, hidden: true }); if (r.ok) onDone(r); };
  return <RoyalSheet2029 titleId="j29-pub-title" onClose={onClose}><div className="j29 j29-sheet-body" style={{ padding: 0 }}>
    <ElsOperationMeter2029 phase={phase} />
    <h2 id="j29-pub-title">פרסום המסע</h2>
    {kind === "personal" ? <p className="j29-error">{PUBLISH_REASONS.personal_journey}</p> : <>
      <p className="j29-note" style={{ margin: 0 }}>מפרסמים גרסה {revisionNo} בדיוק. הכתובת נקבעת בפרסום הראשון ונשארת. עריכה אחרי הפרסום נשארת פרטית עד פרסום נוסף. אורחים רואים רק את התחנות, בלי ההערות הפרטיות שלך.</p>
      <label className="j29-field">כותרת ציבורית<input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} /></label>
      <label className="j29-field">תקציר (עד 600 תווים)<textarea value={summary} onChange={(e) => setSummary(e.target.value)} maxLength={600} /></label>
      <label style={{ display: "flex", gap: 8 }}><input type="checkbox" checked={showName} onChange={(e) => setShowName(e.target.checked)} />להציג את שמי</label>
      <label style={{ display: "flex", gap: 8 }}><input type="checkbox" checked={library} onChange={(e) => setLibrary(e.target.checked)} />לבקש להופיע בספרייה ובדפי המספרים (באישור מנהל)</label>
      <div className="j29-actions">
        <button type="button" className="r29-btn" onClick={doPreview}>לראות כמו אורח</button>
        <button type="button" className="r29-btn is-primary" onClick={doPublish}>פרסום</button>
        {published ? <button type="button" className="r29-btn" onClick={doHide}>הסתרה מהציבור</button> : null}
      </div>
      {preview && !preview.ok ? <p className="j29-error">{reasonText(preview)}{Number.isInteger(preview.station_index) ? ` (תחנה ${preview.station_index + 1})` : ""}</p> : null}
      {preview?.ok ? <div className="j29-empty"><b>{preview.title}</b><span className="j29-note">{preview.stations.length} תחנות. אלה השדות היחידים שאורח מקבל.</span>
        <ol style={{ margin: 0, paddingInlineStart: 20 }}>{preview.stations.map((s) => <li key={s.station_key}>{s.label_key}</li>)}</ol></div> : null}
      {result && !result.ok ? <p className="j29-error">{reasonText(result)}{Number.isInteger(result.station_index) ? ` (תחנה ${result.station_index + 1})` : ""}</p> : null}
      {result?.ok && result.hidden ? <p className="j29-ok">המסע הוסתר. הכתובת שלו מחזירה עכשיו 404, והמסע נשאר אצלך.</p> : null}
      {result?.ok && result.slug && !result.hidden ? <p className="j29-ok">פורסם. <a href={journeyHref(result.slug)} onClick={(e) => { e.preventDefault(); go(journeyHref(result.slug)); }}>לפתוח את המסע</a></p> : null}
    </>}
  </div></RoyalSheet2029>;
}

function StationEditor({ station, index, count, onChange, onMove, onRemove, onFork, engine, error }) {
  const [open, setOpen] = useState(false);
  const rep = station.representation || {};
  return <li className="j29-row" data-error={error || undefined}>
    <button type="button" className="j29-row-head" aria-expanded={open} onClick={() => setOpen(!open)}>
      <span className="j29-row-n">{index + 1}</span>
      <span className="j29-row-label"><b>{station.label_key}</b><span><span>{STATION_TYPES[station.entity_type]?.label || station.entity_type}</span>
        <span>{ARTS.find((a) => a.id === rep.art)?.label}</span><Mark mark={rep.mark} /></span></span>
      <span aria-hidden="true">{open ? "▾" : "◂"}</span>
    </button>
    {open ? <div className="j29-row-body">
      <div className="j29-house" data-house={rep.house || "royal"} style={{ padding: 12, borderRadius: 16 }}><StationArt2029 station={station} engine={engine} /></div>
      <label className="j29-field">כותרת התחנה<input value={station.label_key || ""} maxLength={240} onChange={(e) => onChange(editStation, { label: e.target.value })} /></label>
      <label className="j29-field">הערה לקוראים (מתפרסמת עם המסע, עד 600 תווים)<textarea value={station.public_note || ""} maxLength={600} onChange={(e) => onChange(editStation, { publicNote: e.target.value })} /></label>
      <label className="j29-field">הערה פרטית (נשארת אצלך)<textarea value={station.reason || ""} maxLength={240} onChange={(e) => onChange(editStation, { reason: e.target.value })} /></label>
      <div className="j29-field">צורת התחנה<div className="j29-picks">{ARTS.filter((a) => artFits(a.id, station)).map((a) => <button key={a.id} type="button" className="j29-pick" aria-pressed={rep.art === a.id} onClick={() => onChange(setStationStyle, { art: a.id })}>{a.label}</button>)}</div></div>
      <div className="j29-field">גוון<div className="j29-picks">{TONES.map((t) => <button key={t.id} type="button" className="j29-tone j29-art-host" data-tone={t.id} aria-pressed={(rep.tone || "gold") === t.id} aria-label={t.label}
        style={{ background: "var(--t)" }} onClick={() => onChange(setStationStyle, { tone: t.id })} />)}</div></div>
      <div className="j29-picks">
        <button type="button" className="j29-pick" aria-pressed={rep.size === "wide"} onClick={() => onChange(setStationStyle, { size: rep.size === "wide" ? "normal" : "wide" })}>תחנה רחבה</button>
        <button type="button" className="j29-pick" aria-pressed={rep.motion === "calm"} onClick={() => onChange(setStationStyle, { motion: rep.motion === "calm" ? null : "calm" })}>בלי תנועה</button>
        {Object.entries(MARKS).map(([k, m]) => <button key={k} type="button" className="j29-pick" aria-pressed={rep.mark === k} onClick={() => onChange(setStationStyle, { mark: k })}>{m.short}</button>)}
      </div>
      <div className="j29-actions">
        <button type="button" className="r29-btn" disabled={index === 0} onClick={() => onMove(index, index - 1)}>למעלה</button>
        <button type="button" className="r29-btn" disabled={index === count - 1} onClick={() => onMove(index, index + 1)}>למטה</button>
        {onFork ? <button type="button" className="r29-btn" onClick={() => onFork(index)}>פיצול מכאן</button> : null}
        <button type="button" className="r29-btn" onClick={() => onRemove(index)}>הסרה</button>
      </div>
      <small className="j29-note">מפתח התחנה: <code dir="ltr">{station.station_key}</code> · נשמר מהיצירה ועד הפרסום.</small>
    </div> : null}
  </li>;
}

function Studio({ id, store, engine, sources, go, sandbox }) {
  const [doc, setDoc] = useState(null);           // { pathId, revisionNo, revisionId, slug, title, kind, stations, dirty }
  const [phase, run] = useOperation();
  const [sheet, setSheet] = useState(null), [msg, setMsg] = useState(null), [errIndex, setErrIndex] = useState(null);
  const saving = useRef(false);

  useEffect(() => {
    let live = true;
    (async () => {
      if (id === "new") { setDoc({ pathId: null, revisionNo: null, title: "מסע חדש", kind: "research", stations: [], dirty: false }); setSheet("grove"); return; }
      const royal = parseRoyalContinueId(id);
      if (royal) {
        // A new private draft of the reader's own, from the royal journey's stations up to the one chosen. Nothing is saved
        // until they save, and the royal journey is never touched.
        const page = await run("פותח את המסע המלכותי", () => (sources?.royalJourneys ? sources.royalJourneys() : Promise.resolve({ items: [] })));
        const manifest = (page?.items || []).find((r) => r.slug === royal.slug);
        const c = manifest ? continueFromRoyal(manifest, royal.stationKey) : { ok: false };
        if (!live) return;
        if (!c.ok) { setMsg("התחנה הזאת לא נמצאה במסע המלכותי."); return; }
        setDoc({ pathId: null, revisionNo: null, title: c.title, kind: "research", house: c.house, stations: c.stations, from: c.from, dirty: true });
        return;
      }
      const r = await run("טוען את המסע", () => store.latest(id));
      if (!live) return;
      if (!r?.ok) { setMsg(reasonText(r)); return; }
      const list = await store.list();
      const meta = (list.items || []).find((x) => x.path_id === id) || {};
      setDoc({ pathId: id, revisionNo: r.revision_no, revisionId: r.revision_id, slug: meta.slug || r.slug || null, published: Boolean(meta.published_revision_no),
        title: meta.title || r.representation?.label || "מסע", kind: r.representation?.journey?.kind || meta.kind || "research",
        house: r.representation?.journey?.house || meta.house || null, stations: r.steps, dirty: false });
    })();
    return () => { live = false; };
  }, [id, store, sources, run, go]);

  const update = useCallback((fn) => setDoc((d) => ({ ...d, ...fn(d), dirty: true })), []);
  const closeSheet = useCallback(() => setSheet(null), []);   // one stable close: a dialog keeps its focus while the studio changes
  const addStations = useCallback((list) => update((d) => ({ stations: [...d.stations, ...list].map((x, k) => ({ ...x, step_index: k })),
    title: d.title === "מסע חדש" && list[0] ? `מסע ${list.find((x) => x.entity_type === "number")?.entity_ref || list[0].label_key}` : d.title })), [update]);
  const house = doc ? (doc.house || houseOf(doc.stations)) : "royal";

  const save = useCallback(async () => {
    if (!doc || saving.current) return;
    if (!doc.stations.length) { setMsg("מסע צריך לפחות תחנה אחת."); return; }
    saving.current = true;
    try {
      const representation = { schema: "research-context-v1", label: doc.title, journey: { kind: doc.kind, house } };
      const r = await run("שומר גרסה", () => (doc.pathId
        ? store.save(doc.pathId, { stations: doc.stations, expectedRevisionNo: doc.revisionNo, representation })
        : store.create({ title: doc.title, kind: doc.kind, house, stations: doc.stations })));
      if (r?.ok) {
        setMsg(null);
        if (!doc.pathId) go(studioHref(r.path_id), { replace: true });
        setDoc((d) => ({ ...d, pathId: r.path_id, revisionNo: r.revision_no, revisionId: r.revision_id, stations: r.steps, dirty: false }));
      } else setMsg(reasonText(r));
    } finally { saving.current = false; }
  }, [doc, house, run, store, go]);

  // Quiet autosave: a few seconds after the last change, as a new revision (package 12 pattern: nothing is overwritten).
  useEffect(() => { if (!doc?.dirty || !doc.pathId) return undefined; const t = setTimeout(save, 6000); return () => clearTimeout(t); }, [doc, save]);

  if (msg && !doc) return <section><p className="j29-error">{msg}</p><button type="button" className="r29-btn" onClick={() => go(myJourneysHref())}>למסעות שלי</button></section>;
  if (!doc) return <ElsOperationMeter2029 phase={phase || "פותח את האולפן"} />;

  const check = doc.kind === "research" ? publishCheck(doc.stations, null) : { ok: false, reason: "personal_journey" };
  const fork = async (index) => {
    if (doc.dirty) await save();
    const r = await run("יוצר הסתעפות", () => store.fork(doc.pathId, doc.revisionId, index, { title: `${doc.title} · הסתעפות`, kind: doc.kind, house }));
    if (r?.ok) go(studioHref(r.path_id)); else setMsg(reasonText(r));
  };
  const restore = async (no) => {
    const r = await run("משחזר", () => store.restore(doc.pathId, no, doc.revisionNo));
    if (r?.ok) { setDoc((d) => ({ ...d, revisionNo: r.revision_no, revisionId: r.revision_id, stations: r.steps, dirty: false })); setSheet(null); setMsg(`שוחזרה גרסה ${no} כגרסה ${r.revision_no}.`); }
    else setMsg(reasonText(r));
  };

  return <section className="j29-studio" data-house={house}>
    <ElsOperationMeter2029 phase={phase} />
    <div className="j29-studio-top">
      <SandboxNote sandbox={sandbox} />
      <input className="j29-title-input" value={doc.title} aria-label="שם המסע" maxLength={120} onChange={(e) => update(() => ({ title: e.target.value }))} />
      <div className="j29-bar">
        <span className="j29-seg" role="group" aria-label="סוג המסע">{Object.entries(JOURNEY_KINDS).map(([k, v]) => <button key={k} type="button" className="r29-chip" aria-pressed={doc.kind === k} title={v.note}
          onClick={() => update(() => ({ kind: k }))}>{v.label}</button>)}</span>
        <span className="j29-swatches" role="group" aria-label="סגנון הבית של המסע">{HOUSES.map((h) => <button key={h.id} type="button" className="j29-swatch" data-house={h.id} aria-pressed={house === h.id}
          aria-label={`${h.label}: ${h.note}`} title={h.label} onClick={() => update((d) => ({ house: h.id, stations: setHouse(d.stations, h.id) }))} />)}</span>
        <span className="j29-save" data-dirty={doc.dirty} role="status">{doc.dirty ? "יש שינויים שלא נשמרו" : doc.revisionNo ? `נשמר · גרסה ${doc.revisionNo}` : "טיוטה חדשה"}</span>
      </div>
      <div className="j29-actions">
        <button type="button" className="r29-btn is-primary" onClick={save} disabled={!doc.dirty && Boolean(doc.pathId)}>שמירה</button>
        <button type="button" className="r29-btn" onClick={() => setSheet("grove")}>מן העולם</button>
        <button type="button" className="r29-btn" disabled={!rootOf(doc.stations)} onClick={() => setSheet("buds")}
          title="מה שהעולם הוסיף וטרם נכנס למסע. הצעות בלבד">ניצנים חדשים</button>
        <button type="button" className="r29-btn" onClick={() => setSheet("add")}>תחנה חדשה</button>
        <button type="button" className="r29-btn" onClick={() => setSheet("propose")}>הצעה אוטומטית</button>
        <button type="button" className="r29-btn" disabled={!doc.pathId} onClick={() => setSheet("versions")}>גרסאות</button>
        <button type="button" className="r29-btn" disabled={!doc.pathId || doc.dirty} onClick={() => { const c = publishCheck(doc.stations); setErrIndex(c.ok ? null : c.index ?? null); setSheet("publish"); }}>פרסום</button>
        <button type="button" className="r29-btn" onClick={() => setSheet("view")}>צפייה כמסע</button>
        {doc.slug && doc.published ? <a className="r29-btn" href={journeyHref(doc.slug)} onClick={(e) => { e.preventDefault(); go(journeyHref(doc.slug)); }}>הכתובת הציבורית</a> : null}
      </div>
      {doc.from ? <p className="j29-note" style={{ margin: 0 }}>טיוטה פרטית שממשיכה ממסע מלכותי. המסע המלכותי עצמו אינו משתנה.</p> : null}
      {msg ? <p className={msg.startsWith("שוחזרה") ? "j29-ok" : "j29-error"} role="alert">{msg}</p> : null}
      {doc.kind === "research" && !check.ok && doc.stations.length ? <p className="j29-note" style={{ margin: 0 }}>לפני פרסום: {PUBLISH_REASONS[check.reason]}{Number.isInteger(check.index) ? ` (תחנה ${check.index + 1})` : ""}</p> : null}
    </div>
    <div>
      {doc.stations.length ? <ol className="j29-stations">{doc.stations.map((s, i) => <StationEditor key={s.station_key} station={s} index={i} count={doc.stations.length} engine={engine}
        error={errIndex === i || (!check.ok && check.index === i)}
        onChange={(fn, patch) => update((d) => ({ stations: fn === editStation ? editStation(d.stations, i, patch) : fn(d.stations, i, patch) }))}
        onMove={(a, b) => update((d) => ({ stations: moveStation(d.stations, a, b) }))}
        onRemove={(k) => update((d) => ({ stations: removeStation(d.stations, k) }))}
        onFork={doc.pathId && !doc.dirty ? fork : null} />)}</ol>
        : <div className="j29-empty"><b>המסע עוד ריק.</b><span className="j29-note">בחרו טופיק מהעולם או מספר, ובחרו מהחומר שלו. אפשר גם להוסיף תחנה ביד.</span>
          <div className="j29-actions"><button type="button" className="r29-btn is-primary" onClick={() => setSheet("grove")}>מן העולם</button>
            <button type="button" className="r29-btn" onClick={() => setSheet("propose")}>הצעה אוטומטית</button>
            <button type="button" className="r29-btn" onClick={() => setSheet("add")}>תחנה חדשה</button></div></div>}
    </div>
    {doc.dirty ? <div className="j29-savebar" role="status"><span>יש שינויים שלא נשמרו</span>
      <button type="button" className="r29-btn is-primary" onClick={save}>שמירה</button></div> : null}
    <aside className="j29-studio-aside">
      {doc.stations.length ? <JourneyReading title={doc.title} stations={doc.stations.slice(0, 3)} engine={engine} house={house} showPrivate
        meta={<span>תצוגה מקדימה · {doc.stations.length} תחנות</span>} /> : null}
    </aside>
    {sheet === "add" ? <AddStation house={house} onClose={() => setSheet(null)} onAdd={(s) => update((d) => ({ stations: [...d.stations, s].map((x, k) => ({ ...x, step_index: k })) }))} /> : null}
    {sheet === "propose" ? <Proposal sources={sources} house={house} onClose={closeSheet} onAdd={addStations} /> : null}
    {sheet === "grove" || sheet === "buds" ? <Suspense fallback={<ElsOperationMeter2029 phase="פותח את עץ המסע" />}>
      <JourneyGrove2029 sources={sources} house={house} stations={doc.stations} mode={sheet === "buds" ? "buds" : "grow"} root={sheet === "buds" ? rootOf(doc.stations) : null}
        publicJourney={doc.kind === "research"} onAdd={addStations} onClose={closeSheet} /></Suspense> : null}
    {sheet === "versions" ? <Versions store={store} pathId={doc.pathId} current={doc.revisionNo} onRestore={restore} onClose={() => setSheet(null)} /> : null}
    {sheet === "publish" ? <Publish store={store} pathId={doc.pathId} revisionNo={doc.revisionNo} kind={doc.kind} defaultTitle={doc.title} published={doc.published} go={go}
      onDone={(r) => setDoc((d) => ({ ...d, slug: r.slug || d.slug, published: r.state !== "private" }))} onClose={() => setSheet(null)} /> : null}
    {sheet === "view" ? <RoyalSheet2029 titleId="j29-view-title" onClose={() => setSheet(null)}><div className="j29" style={{ padding: 0 }}>
      <h2 id="j29-view-title" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>צפייה במסע</h2>
      <JourneyReading title={doc.title} stations={doc.stations} engine={engine} house={house} showPrivate actions={<button type="button" className="r29-btn" onClick={() => setSheet(null)}>חזרה לאולפן</button>} />
    </div></RoyalSheet2029> : null}
  </section>;
}

// ---------------------------------------------------------------- the router of the surface
export default function JourneysApp2029({ pathname, hash = "", navState = null, onPublicRead = null, go, store, engine, sources, signedIn = false, sandbox = false }) {
  const route = useMemo(() => parseJourneysPath(pathname), [pathname]);
  let body;
  if (route.view === "library") body = <Library store={store} engine={engine} sources={sources} go={go} signedIn={signedIn} sandbox={sandbox} />;
  else if (route.view === "journey") body = <PublicJourney key={route.slug} slug={route.slug} store={store} engine={engine} go={go} signedIn={signedIn} hash={hash} navState={navState} onRead={onPublicRead} />;
  else if (route.view === "mine") body = signedIn ? <Mine store={store} go={go} sandbox={sandbox} /> : <SignIn />;
  else if (route.view === "studio") body = signedIn ? <Studio key={route.id || "new"} id={route.id || "new"} store={store} engine={engine} sources={sources} go={go} sandbox={sandbox} /> : <SignIn />;
  else body = <NotFound go={go} />;
  return <div className="j29 r29" data-journeys-2029={route.view} data-journeys-store={store.mode}>{body}</div>;
}

function SignIn() {
  return <section className="j29-empty"><b>האולפן פתוח לחשבונות רשומים.</b><span className="j29-note">המסעות שלך פרטיים כברירת מחדל. התחברו כדי ליצור ולשמור.</span>
    <a className="r29-btn is-primary" href="/login">כניסה</a></section>;
}
