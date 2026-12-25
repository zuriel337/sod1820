// The stage of the gauges (ZURIEL 337, 25.12.2026), for the Home and for "Now": one drawing of light, a large figure and one plain line, 64px, with no frame.
// The Home draws a scene by lot at every visit, never the same one twice in a row, with the latest expressions beside it. "Now" changes while it is open.
// Every scene is a true answer of a public reader; a scene without an answer is not in the draw. A press opens the same depth as every other gauge.
import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import RoyalGauge2029 from "./RoyalGauges2029.jsx";
import { readAll } from "./RoyalGaugeTop2029.jsx";
import { GAUGE_SCREENS, SCENE_READS, formsFor, gaugeFacts, gaugeSentence, he, monthLabel, sceneOrder, sceneReel } from "./gaugeModels2029.js";
import { numberExpressionFocusHref } from "../../lib/research/numberExpressionFocus.js";
import { relativeTimeLabel } from "../../lib/relativeTime2029.js";
import "./royalGauges2029.css";

const Depth = lazy(() => import("./RoyalGaugeDepth2029.jsx"));
export const SCENE_MS = 7000;
const KEY = "sod2029:gauge-scene";
const lastScene = () => { try { return sessionStorage.getItem(KEY); } catch { return null; } };
const keepScene = id => { try { sessionStorage.setItem(KEY, id); } catch { /* the draw works without a memory */ } };

/** [figure, what it counts, one line under them] */
export function sceneWords(id, f) {
  if (id === "trends") {
    const list = f.trends.numbers.length ? f.trends.numbers : f.trends.phrases, x = f.lead || list[0], up = x.turn ? (x.turn > 0 ? "בעלייה מהשבוע שעבר" : "בירידה מהשבוע שעבר") : "בשבועיים האחרונים";
    return [x.phrase ? x.value : x.n, x.place === 1 && list.filter(y => y.place === 1).length === 1 ? "הנחקר ביותר" : "נחקר עכשיו", x.phrase ? `${x.phrase}, ${up}` : up];
  }
  if (id === "searches") return [f.searches.total, "חיפושים השבוע", `${he(f.searches.calc.value)} במחשבונים ו־${he(f.searches.els.value)} בצופן`];
  if (id === "people") return [f.people.value, "חקרו השבוע", f.people.hour ? `${he(f.people.hour)} מהם בשעה האחרונה` : "במחשבונים ובצופן"];
  if (id === "total") return [f.total.value, "חישובי גימטריה", `מאז ${monthLabel(f.total.since)}`];
  if (id === "ring") return [f.findings.approved, "ממצאים אושרו", `מתוך ${he(f.findings.total)} שנקלטו`];
  return [f.word.value, f.word.at ? relativeTimeLabel(f.word.at) : "בגימטריה", f.word.phrase];
}

/** What stops the change: a reader who looks at it or stands on it, a page that is not seen, a sheet that is open, and a system that asked for no motion. */
function useTurning(ref, held) {
  const [seen, setSeen] = useState(false), [still, setStill] = useState(true);
  useEffect(() => {
    const el = ref.current; if (!el) return undefined;
    const media = matchMedia("(prefers-reduced-motion: reduce)"), quiet = () => setStill(media.matches || el.closest("[data-frame-reduced-motion]")?.dataset.frameReducedMotion === "true"), watch = new IntersectionObserver(list => setSeen(list.at(-1).isIntersecting && !document.hidden)), hide = () => setSeen(!document.hidden);
    quiet(); watch.observe(el); media.addEventListener("change", quiet); document.addEventListener("visibilitychange", hide);
    return () => { watch.disconnect(); media.removeEventListener("change", quiet); document.removeEventListener("visibilitychange", hide); };
  }, [ref]);
  return { turning: seen && !still && !held, still };
}

export default function RoyalGaugeStage2029({ screen, readers, pick = null, roll = Math.random, onOpen = null }) {
  const spec = GAUGE_SCREENS[screen], changes = screen === "now", ref = useRef(null);
  const [parts, setParts] = useState(null), [scene, setScene] = useState(null), [step, setStep] = useState(0), [open, setOpen] = useState(false), [over, setOver] = useState(false), [paused, setPaused] = useState(false), [from] = useState(() => roll());
  const close = useCallback(() => setOpen(false), []);
  useEffect(() => {
    let live = true;
    (async () => {
      let got = { screen, now: new Date().toISOString().slice(0, 7), ...await readAll(readers, spec.reads, spec.scope) };
      if (!live) return;
      if (changes) { setParts(got); return; }
      for (const id of pick ? [pick] : sceneOrder(spec.stage, lastScene(), from)) {
        const more = SCENE_READS[id];
        if (more) got = { ...got, ...await readAll(readers, more, spec.scope) };
        if (!live) return;
        if (formsFor(gaugeFacts(got), [id]).length) { setScene(id); if (!pick) keepScene(id); break; }
      }
      setParts(got);
    })();
    return () => { live = false; };
  }, [spec, readers, screen, changes, pick, from]);
  const ready = Boolean(parts);
  useEffect(() => {
    if (!open || !ready) return undefined;
    let live = true;
    readAll(readers, spec.more, spec.scope).then(got => { if (live) setParts(now => now && { ...now, ...got }); });
    return () => { live = false; };
  }, [open, ready, spec, readers]);
  const facts = useMemo(() => (parts ? gaugeFacts(parts) : null), [parts]);
  const reel = useMemo(() => (facts && changes ? sceneReel(formsFor(facts, spec.stage).map(g => g.id).filter(id => !pick || id === pick), facts.words, facts.trends) : []), [facts, changes, spec, pick]);
  const { turning, still } = useTurning(ref, open || over || paused || reel.length < 2);
  useEffect(() => { if (!turning) return undefined; const t = setTimeout(() => setStep(s => s + 1), SCENE_MS); return () => clearTimeout(t); }, [turning, step]);
  // Three neighbours among the latest that fit a line, the newest first: another handful at every visit.
  const asked = useMemo(() => (facts?.trends ? [...facts.trends.numbers.slice(scene === "trends" ? 1 : 0), ...facts.trends.phrases].sort((a, b) => a.place - b.place).slice(0, 5) : []), [facts, scene]);
  const beside = useMemo(() => { const list = (facts?.words || []).filter(w => w.phrase.length <= 24).slice(0, 10), start = list.length > 3 ? Math.floor(from * (list.length - 2)) : 0; return list.slice(start, start + 3); }, [facts, from]);
  const now = changes ? reel[step % (reel.length || 1)] : scene ? { id: scene } : null, shown = facts && now ? { ...facts, word: now.word || facts.word, lead: now.lead || null } : null;
  const line = shown ? sceneWords(now.id, shown) : null, isWord = now?.id === "word", forms = shown ? formsFor(facts, [now.id, spec.top, ...spec.deep]) : [];
  return <div ref={ref} className="rg29 rg29-stage" data-gauge-stage={screen} onPointerEnter={() => setOver(true)} onPointerLeave={() => setOver(false)} onFocus={e => { if (e.target.matches(":focus-visible")) setOver(true); }} onBlur={() => setOver(false)}>
    {shown ? <button key={changes ? step : now.id} type="button" className="rg29-scene" data-gauge={now.id} aria-haspopup="dialog" aria-label={`${gaugeSentence(now.id, shown)}. לפתיחת הנתונים`} onClick={() => { setOpen(true); onOpen?.(now.id); }}>
      <RoyalGauge2029 form={now.id} facts={shown} size="line" />
      <span className={isWord ? "rg29-say is-word" : "rg29-say"}><span><bdi>{he(line[0])}</bdi><small>{line[1]}</small></span><span className="rg29-under">{line[2]}</span></span>
    </button> : null}
    {changes && reel.length > 1 ? <button type="button" className="rg29-turn" aria-label={still ? "לנתון הבא" : paused ? "להמשיך להחליף נתונים" : "לעצור את החלפת הנתונים"} onClick={() => (still ? setStep(s => s + 1) : setPaused(p => !p))}>
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">{still ? <path d="M14 6l-6 6 6 6" /> : paused ? <path d="M16 6l-9 6 9 6z" /> : <path d="M9 6v12M15 6v12" />}</svg></button> : null}
    {!changes && asked.length ? <div className="rg29-latest is-asked"><span className="rg29-latest-name">נחקרים עכשיו</span>{asked.map(x => <Link key={x.phrase || x.n} to={x.phrase ? numberExpressionFocusHref(x.value, { expression: x.phrase }) : `/number/${x.n}`}>{x.phrase ? <span>{x.phrase}</span> : null}<bdi>{he(x.phrase ? x.value : x.n)}</bdi>{x.turn ? <i data-turn={x.turn} role="img" aria-label={x.turn > 0 ? "בעלייה" : "בירידה"} /> : null}</Link>)}</div> : null}
    {!changes && !asked.length && beside.length ? <div className="rg29-latest"><span className="rg29-latest-name">גימטריות אחרונות</span>{beside.map(w => <Link key={w.phrase} to={numberExpressionFocusHref(w.value, { expression: w.phrase })}><span>{w.phrase}</span><bdi>{he(w.value)}</bdi></Link>)}</div> : null}
    {open && shown ? <Suspense fallback={null}><Depth screen={screen} facts={shown} forms={forms} first={now.id} onClose={close} /></Suspense> : null}
  </div>;
}
