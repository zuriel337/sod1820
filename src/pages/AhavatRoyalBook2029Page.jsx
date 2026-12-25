import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import StepArrow2029 from "../components/experience2029/StepArrow2029.jsx";
import BookGate2029 from "../components/books2029/royal/BookGate2029.jsx";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Sod2029Shell from "../components/experience2029/Sod2029Shell.jsx";
import { AHAVAT_JOURNEYS_2029 } from "../data/ahavatTorahMuseum2029.js";
import { AHAVAT_BOOK_PATH, AHAVAT_MUSEUM_METADATA } from "../data/ahavatParts2029.js";
import { LETTER_PAGES } from "../data/ahavatTorahMethods2029.js";
import { setExperienceMode, useExperienceMode } from "../lib/experiencePreset2029.js";
import { royalRoomVars, use2029Palette } from "../lib/palette2029.js";
import { makeEntity } from "../lib/research/entity.js";
import { useResearch } from "../lib/research/ResearchProvider.jsx";
import { NUMBER_PAGE_BASE } from "../lib/research/numberPageAddress.js";
import HallRow2029 from "../components/heichal/HallRow2029.jsx";
import PersonalSaveButton2029 from "../components/userCenter/PersonalSaveButton2029.jsx";
import { applySeo } from "../lib/seo.js";
import { prefersReducedMotion } from "../lib/spatial/gpuCapability.js";
import RoyalEmblem2029 from "../components/books2029/royal/RoyalEmblem2029.jsx";
import RoyalFindings2029 from "../components/books2029/royal/RoyalFindings2029.jsx";
import RoyalScroll2029 from "../components/books2029/royal/RoyalScroll2029.jsx";
import RoyalTable2029 from "../components/books2029/royal/RoyalTable2029.jsx";
import RoyalTower2029 from "../components/books2029/royal/RoyalTower2029.jsx";
import { LENSES, THE_NAME, kindOf, label, normalizeSubject, occurrences, parashaAt, placeOf, stonesOf, verseIndex } from "../components/books2029/royal/museumModel2029.js";
import { loadTorahRoom, number, reference, verseAt, yissacharRule } from "../components/books2029/royal/torahRoom2029.js";
import "../components/books2029/royal/royalMuseum2029.css";

const ROOMS = {
  tower: RoyalTower2029,
  hall: lazy(() => import("../components/books2029/royal/RoyalHall2029.jsx")),
  sapphire: lazy(() => import("../components/books2029/royal/RoyalSapphire2029.jsx")),
  case: lazy(() => import("../components/books2029/royal/RoyalTypeCase2029.jsx")),
  sieve: lazy(() => import("../components/books2029/royal/RoyalSieve2029.jsx")),
  proof: lazy(() => import("../components/books2029/royal/RoyalProof2029.jsx")),
  builds: lazy(() => import("../components/books2029/royal/RoyalBuilds2029.jsx")),
  scribe: lazy(() => import("../components/books2029/royal/RoyalScribe2029.jsx")),
  molad: lazy(() => import("../components/books2029/royal/RoyalMolad2029.jsx")),
  silence: lazy(() => import("../components/books2029/royal/RoyalSilence2029.jsx")),
  voices: lazy(() => import("../components/books2029/royal/RoyalVoices2029.jsx")),
  seals: lazy(() => import("../components/books2029/royal/RoyalSeals2029.jsx")),
};
const RoyalSource2029 = lazy(() => import("../components/books2029/royal/RoyalSource2029.jsx"));
const ACTS = [...new Set(LENSES.map(lens => lens.act))], FIRST = [0, 2, 4];

function fromAddress(search) {
  const q = new URLSearchParams(search), lens = q.get("lens"), at = Number(q.get("at"));
  const journey = AHAVAT_JOURNEYS_2029.find(item => item.id === q.get("j")), step = Number(q.get("step")) || 0;
  return { lens: ROOMS[lens] ? lens : "tower", subject: normalizeSubject(q.get("s")), at: q.has("at") && Number.isInteger(at) && at >= 0 ? at : null, detail: q.get("d") || null, journey: journey ? journey.id : null, step: journey?.steps[step] ? step : 0, silent: q.get("shin") !== "text" };
}
function toAddress(state, { pathname, search, hash }) {
  const q = new URLSearchParams(search), put = (key, value) => (value == null || value === "" ? q.delete(key) : q.set(key, value));
  put("lens", state.lens); put("s", state.subject === THE_NAME ? null : state.subject); put("at", state.at); put("d", state.detail); put("j", state.journey); put("step", state.journey ? state.step : null); put("shin", state.silent ? null : "text");
  return `${pathname}?${q}${hash}`;
}

export default function AhavatRoyalBook2029Page() { return <BookGate2029 slug="ahavat-torah"><Museum /></BookGate2029>; }
function Museum() {
  const location = useLocation(), navigate = useNavigate(), { search } = location, [room, setRoom] = useState(null), [failed, setFailed] = useState(false), [state, setState] = useState(() => fromAddress(search)), [leaf, setLeaf] = useState(null);
  const mode = useExperienceMode(), calm = prefersReducedMotion() || mode === "observatory", research = useResearch(), stage = useRef(null), lenses = useRef(null);
  const open = useCallback(() => { setFailed(false); loadTorahRoom().then(setRoom, () => setFailed(true)); }, []);
  useEffect(open, [open]);
  useEffect(() => { applySeo(AHAVAT_MUSEUM_METADATA); }, []);
  // On a phone the lenses are one moving line: the chosen one stays in sight.
  useEffect(() => { const strip = lenses.current, on = strip?.querySelector("[aria-pressed=true]"); if (on && strip.scrollWidth > strip.clientWidth) { const a = strip.getBoundingClientRect(), b = on.getBoundingClientRect(); strip.scrollBy({ left: b.left + b.width / 2 - a.left - a.width / 2 }); } }, [room, state.lens]);

  const go = useCallback(patch => setState(old => {
    const next = { ...old, ...patch };
    if (patch.subject) next.subject = normalizeSubject(patch.subject);
    if (patch.lens && patch.lens !== old.lens && !("detail" in patch)) next.detail = null;
    return next;
  }), []);
  const at = state.at ?? (room ? room.starts[verseIndex(room, FIRST)] : 0);
  // At the start we stand on the first occurrence of what is counted.
  useEffect(() => { if (room && state.at == null) setState(old => ({ ...old, at: old.subject === THE_NAME ? placeOf(room, THE_NAME, FIRST) : occurrences(room, old.subject).at[0] ?? 0 })); }, [room, state.at]);
  // A new lens or a new step of a journey is a place the back button returns to; moving inside a lens only updates the address.
  // The address goes through the router, so the frame and every way back know exactly where the reader stands.
  const stop = useRef(null), written = useRef(null);
  useEffect(() => {
    if (!room || state.at == null) return undefined;
    const here = `${state.lens}|${state.journey}|${state.step}`, address = toAddress(state, location), fresh = stop.current != null && stop.current !== here;
    stop.current = here;
    const write = replace => { written.current = address.slice(address.indexOf("?")).split("#")[0]; if (address !== `${location.pathname}${search}${location.hash}`) navigate(address, { replace, state: location.state, preventScrollReset: true }); };
    if (fresh) { write(false); return undefined; }
    const wait = setTimeout(() => write(true), 200);
    return () => clearTimeout(wait);
  }, [room, state]); // eslint-disable-line react-hooks/exhaustive-deps
  // An address this page did not write came from the back button, a journey or a link: the page follows it.
  useEffect(() => {
    if (written.current == null || written.current === search) return;
    const next = fromAddress(search); written.current = search; stop.current = `${next.lens}|${next.journey}|${next.step}`; setLeaf(null); setState(next);
  }, [search]);

  const marks = useMemo(() => (room ? occurrences(room, state.subject) : null), [room, state.subject]);
  const rule = useMemo(() => (room ? yissacharRule(room, room.parashot.map(p => p.author.counts)) : null), [room]);
  const parasha = room ? parashaAt(room, at) : 0, lens = LENSES.find(item => item.id === state.lens), Room = ROOMS[state.lens];
  const journey = AHAVAT_JOURNEYS_2029.find(item => item.id === state.journey), step = journey?.steps[state.step];
  const enter = target => { if (target.lens === "source") { setLeaf(target.page); return; } go({ lens: target.lens, subject: target.subject, detail: target.detail || null, at: placeOf(room, normalizeSubject(target.subject), target.ref), ...("silent" in target ? { silent: target.silent } : {}) }); };
  const walk = (id, i) => { const next = AHAVAT_JOURNEYS_2029.find(item => item.id === id); go({ journey: id, step: i }); enter(next.steps[i]); stage.current?.scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" }); };
  const show = target => { go({ journey: null }); enter(target); stage.current?.scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" }); };
  const pageOf = form => LETTER_PAGES[form] || 35;

  // Everything that leaves the museum carries the same selection into the existing research system.
  const verse = room ? verseAt(room, at) : 0, place = room ? reference(room, verse) : "", address = room ? toAddress(state, location) : "";
  const addressOf = target => toAddress({ ...state, journey: null, step: 0, lens: target.lens, subject: normalizeSubject(target.subject), detail: target.detail || null, at: placeOf(room, normalizeSubject(target.subject), target.ref) }, location);
  const heldPlace = useMemo(() => (room && marks ? makeEntity({ type: "verse", title: `${label(state.subject)}, ${place}`, ref: `ahavat-torah:${state.lens}:${state.subject}:${at}`, link: address, metadata: { text: room.verses[verse].join(" "), book: "book:ahavat-torah", lens: state.lens, subject: state.subject, letter: at, total: marks.total } }) : null), [room, marks, address, place, verse, at, state.lens, state.subject]);
  // The way back is this lens, this selection and this letter, not the door of the book.
  const carry = lensName => {
    const subject = { id: "book:ahavat-torah", type: "book", label: "אהבת תורה", href: address }, selection = { expression: state.subject === THE_NAME ? "יהוה" : state.subject, resultValue: marks.total, sourceRef: `book:hebrewbooks:5635#p6:${state.subject === THE_NAME ? "DS-01" : "museum"}`, locator: place }, dimensions = { surfaceContextHref: address };
    research.updateResearchContext?.(() => ({ subject, selection, lens: lensName, dimensions, returnTo: { href: address, label: `אהבת תורה, ${lens.title}`, subject, selection, lens: state.lens, dimensions } }));
  };
  const term = state.subject === THE_NAME ? "יהוה" : state.subject.replace(/[\u05c1\u05c2]/g, "");

  const context = room && marks && { room, marks: state.lens === "tower" || state.lens === "hall" ? stonesOf(marks) : marks, at, parasha, subject: state.subject, detail: state.detail, go, calm, onSource: setLeaf, pageOf, rule, yissachar: rule.perParasha, silent: state.silent, onSilent: silent => go({ silent }) };
  const table = room && marks && <RoyalTable2029 room={room} marks={marks} parasha={parasha} go={go} />;
  return <Sod2029Shell wide surface="books" introVariant="none" title="אהבת תורה"><div className="arb29" dir="rtl" style={royalRoomVars(use2029Palette())} data-mode={mode} data-kind={kindOf(state.subject)}>
    <header className="arb29-gate">
      <h1 className="arb29-title">אהבת תורה</h1>
      <p>ר׳ פנחס זלמן הורוויץ מקרקא ספר את התורה ביד: כל אות, כל תיבה וכל שם. כאן אפשר לספור איתו מחדש, דרך שתים עשרה עדשות על אותה בחירה.</p>
      <div className="arb29-gate-tools"><div className="arb29-switch" role="group" aria-label="אופן החוויה"><button type="button" className="r29-btn" aria-pressed={mode === "royal"} onClick={() => setExperienceMode("royal")}>מלכות</button><button type="button" className="r29-btn" aria-pressed={mode === "observatory"} onClick={() => setExperienceMode("observatory")}>מצפה</button></div>
        <button type="button" className="r29-btn" onClick={() => setLeaf(1)}>לפתוח את הספר</button><Link className="arb29-hall-link" to={AHAVAT_BOOK_PATH}>לעמוד הספר</Link><Link className="arb29-hall-link" to="/books?shelf=ahavat-torah">היכל הספרים</Link></div><HallRow2029 title={AHAVAT_MUSEUM_METADATA.title} surface="book-museum" />
      <span className="arb29-wave" aria-hidden="true" />
    </header>
    {!room ? <div className="arb29-opening" role="status">{failed ? <><p>טקסט התורה לא נטען, ולכן אין מה לספור.</p><button type="button" className="r29-btn" onClick={open}>לנסות שוב</button></> : <p>פותחים את 304,805 האותיות…</p>}</div> : <>
      <RoyalScroll2029 room={room} marks={marks} at={at} go={go} />
      <div className="arb29-room" ref={stage}>
        <nav className="arb29-lenses" ref={lenses} aria-label="עדשות על אותה בחירה">{ACTS.map(act => <div key={act}><h2>{act}</h2>{LENSES.filter(item => item.act === act).map(item => <button type="button" key={item.id} aria-pressed={item.id === state.lens} onClick={() => go({ lens: item.id })}><RoyalEmblem2029 id={item.id} /><span><b>{item.title}</b><small>{item.line}</small></span></button>)}</div>)}</nav>
        <section className="arb29-stage" aria-labelledby="arb29-stage-title" data-lens={state.lens}>
          {journey && <div className="arb29-guide" role="region" aria-label={`מסע: ${journey.title}`}><p aria-live="polite">{step.text}</p><div><button type="button" className="r29-btn" disabled={!state.step} onClick={() => walk(journey.id, state.step - 1)}><StepArrow2029 to="previous" /> הקודם</button><span>{state.step + 1} מתוך {journey.steps.length}</span>{state.step + 1 < journey.steps.length ? <button type="button" className="r29-btn is-primary" onClick={() => walk(journey.id, state.step + 1)}>הלאה במסע <StepArrow2029 to="next" /></button> : <button type="button" className="r29-btn is-primary" onClick={() => go({ journey: null, step: 0 })}>סיום המסע</button>}<button type="button" className="r29-btn" onClick={() => go({ journey: null, step: 0 })}>לצאת</button></div></div>}
          <h2 id="arb29-stage-title" className="arb29-display">{lens.title}<small>{lens.line}</small></h2>
          <Suspense fallback={<p className="arb29-wait" role="status">פותחים את {lens.title}…</p>}><Room {...context} /></Suspense>
        </section>
        {mode === "observatory" && table}
      </div>
      <section className="arb29-carry" aria-labelledby="arb29-carry-title"><h2 id="arb29-carry-title" className="arb29-display">{label(state.subject)} ממשיך מכאן</h2>
        <div><PersonalSaveButton2029 royal entity={heldPlace} />
          <Link className="r29-btn" to={`${NUMBER_PAGE_BASE}/${marks.total}`} onClick={() => carry("number")}>דף המספר {number(marks.total)}</Link>
          <Link className="r29-btn" to={`/gematria?q=${encodeURIComponent(term)}`} onClick={() => carry("gematria")}>{kindOf(state.subject) === "letter" ? "האות" : "התיבה"} במחשבון</Link>
          {term.length > 1 && <Link className="r29-btn" to={`/code?mode=classic&term=${encodeURIComponent(term)}`} onClick={() => carry("els")}>בצופן התנ״כי</Link>}
          <Link className="r29-btn" to="/world?focus=context" onClick={() => carry("tree")}>בעץ האחד</Link></div>
      </section>
      <section className="arb29-journeys" aria-labelledby="arb29-journeys-title"><h2 id="arb29-journeys-title" className="arb29-display">מסעות בין העדשות</h2>
        <ul>{AHAVAT_JOURNEYS_2029.map(item => <li key={item.id}><button type="button" aria-current={item.id === state.journey || undefined} onClick={() => walk(item.id, 0)}><b className="arb29-display">{item.title}</b><span>{item.line}</span><i aria-hidden="true">{item.steps.map((one, i) => (one.lens === "source" ? null : <RoyalEmblem2029 key={i} id={one.lens} />))}</i></button></li>)}</ul></section>
      <RoyalFindings2029 onOpen={show} onSource={setLeaf} addressOf={addressOf} />
      {mode !== "observatory" && <details className="arb29-numbers"><summary>{label(state.subject)} במספרים, פרשה אחר פרשה</summary>{table}</details>}
    </>}
    {leaf != null && <Suspense fallback={null}><RoyalSource2029 page={leaf} onClose={() => setLeaf(null)} /></Suspense>}
  </div></Sod2029Shell>;
}
