// The priestly blessing as a living example of a crossing (ZURIEL 25.12.2026): fifteen stones, sapphire for the frame and gold for the heart. The heart comes out
// of the structure, and its number meets another expression. One component for the room of the crossings and for Post 5084 (its reserved place, data-spatial-reveal).
// CSS 3D only: no canvas, no library, no request. The values are counted by the site's own letters (birkatKohanim2029.js).
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { BIRKAT_POST, BIRKAT_STONES, FRAME, HEART, MEETS, printed, sumOf } from "../../../lib/research/birkatKohanim2029.js";
import { calcGem } from "../../../lib/gematriaCore.js";
import "../../experience2029/royal2029.css";
import "./birkatCrossing2029.css";

const num = value => value.toLocaleString("en-US"), COUNT = ["", "מילה אחת", "שתי מילים", "שלוש מילים", "ארבע מילים", "חמש מילים", "שש מילים", "שבע מילים", "שמונה מילים", "תשע מילים", "עשר מילים", "אחת עשרה מילים", "שתים עשרה מילים", "שלוש עשרה מילים", "ארבע עשרה מילים", "חמש עשרה מילים"];
const VIEWS = [{ id: "all", say: "הכול" }, { id: "frame", say: "החוץ" }, { id: "heart", say: "הפנים" }];
const still = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const Num = ({ value, children }) => <Link className="bk-number" to={`/number/${value}`} aria-label={`דף המספר ${num(value)}`}>{children || num(value)}</Link>;

export default function BirkatCrossing2029({ place = "hall" }) {
  const [view, setView] = useState(() => (still() ? "heart" : "all")), [own, setOwn] = useState(() => new Set());
  const stage = useRef(null), touched = useRef(false), drag = useRef(null), turn = useRef({ x: -9, y: 11 });
  // Once, when the structure is seen: the heart comes out by itself, unless the reader has already chosen something.
  useEffect(() => {
    if (still() || typeof IntersectionObserver === "undefined") return undefined;
    let timer; const seen = new IntersectionObserver(entries => { if (!entries.some(entry => entry.isIntersecting)) return; seen.disconnect(); timer = setTimeout(() => { if (!touched.current) setView("heart"); }, 1100); }, { threshold: .6 });
    seen.observe(stage.current); return () => { seen.disconnect(); clearTimeout(timer); };
  }, []);
  const choose = id => { touched.current = true; setView(id); setOwn(new Set()); };
  const pick = id => { touched.current = true; const next = new Set(view === "own" ? own : []); if (!next.delete(id)) next.add(id); setOwn(next); setView(next.size ? "own" : "all"); };
  const lit = useMemo(() => (view === "own" ? BIRKAT_STONES.filter(stone => own.has(stone.id)) : view === "frame" ? FRAME : view === "heart" ? HEART : BIRKAT_STONES), [view, own]);
  const total = sumOf(lit), shown = new Set(lit.map(stone => stone.id));

  // Turned by the finger or the mouse, within what stays readable. A press that did not move is a choice of a stone.
  const down = event => { if (event.button) return; drag.current = { x: event.clientX, y: event.clientY, at: { ...turn.current }, moved: false }; };
  const move = event => {
    const from = drag.current; if (!from) return; const dx = event.clientX - from.x, dy = event.clientY - from.y; if (!from.moved && Math.hypot(dx, dy) < 7) return;
    if (!from.moved) { from.moved = true; touched.current = true; stage.current.dataset.turning = ""; stage.current.setPointerCapture?.(event.pointerId); }
    turn.current = { x: Math.max(-26, Math.min(6, from.at.x - dy * .18)), y: Math.max(-42, Math.min(42, from.at.y + dx * .28)) };
    stage.current.style.setProperty("--bk-x", `${turn.current.x}deg`); stage.current.style.setProperty("--bk-y", `${turn.current.y}deg`);
  };
  const up = () => { delete stage.current?.dataset.turning; const moved = drag.current?.moved; drag.current = moved ? { ended: true } : null; if (moved) setTimeout(() => { drag.current = null; }, 0); };
  const swallow = event => { if (drag.current?.ended) { event.preventDefault(); event.stopPropagation(); } };

  const heart = total === MEETS.value, frame = total === sumOf(FRAME), whole = lit.length === BIRKAT_STONES.length;
  return <section className="r29 bk" data-place={place} aria-label="ברכת כהנים, דוגמה להצלבה">
    <header><h2>ברכת כהנים</h2><p>חמש עשרה מילים במשולש אחד. שש המילים הפנימיות יוצאות החוצה, ומספרן נפגש עם ביטוי אחר.</p></header>
    <div className="bk-stage" ref={stage} data-view={view} role="group" aria-label="אבני הברכה, לפי סדר המילים" onPointerDown={down} onPointerMove={event => (drag.current?.ended ? null : move(event))} onPointerUp={up} onPointerCancel={up} onClickCapture={swallow}>
      <div className="bk-solid">{BIRKAT_STONES.map(stone => <button type="button" key={stone.id} className="bk-stone" data-heart={stone.heart || undefined} data-lit={shown.has(stone.id) || undefined}
        aria-pressed={view === "own" && own.has(stone.id)} aria-label={`${printed(stone.word)}, ${stone.value}`} style={{ "--row": stone.row, "--at": stone.at - stone.row / 2 }} onClick={() => pick(stone.id)}><i aria-hidden="true" /><b>{printed(stone.word)}</b><small>{stone.value}</small></button>)}</div>
    </div>
    <div className="r29-btn-group bk-views" role="group" aria-label="מה סופרים">{VIEWS.map(({ id, say }) => <button type="button" key={id} className={`r29-btn${view === id ? " is-primary" : ""}`} aria-pressed={view === id} onClick={() => choose(id)}>{say}</button>)}</div>
    <div className="bk-meet" data-meets={heart || undefined} aria-live="polite">
      <p className="bk-sum" data-tone={heart ? "heart" : frame ? "frame" : undefined}><Num value={total} /><span>{whole ? "כל המבנה" : frame ? "החוץ" : heart ? "הפנים" : "האבנים שבחרתם"}<small>{COUNT[lit.length]}</small></span></p>
      {heart ? <><i className="bk-eq" aria-label="שווה">=</i><p className="bk-sum" data-tone="meet"><Num value={MEETS.value}>{MEETS.phrase}</Num><span><small dir="rtl">{MEETS.words.map(word => `${word} ${calcGem(word)}`).join(" ועוד ")}</small></span></p></> : null}
      <p className="bk-say">{heart ? "זו הצלבה: שני דברים שונים באותו מספר, בשיטת רגיל. התאמה, לא הוכחה." : frame ? "1,820 פעמים כתוב השם בתורה. זה גם המספר של תשע המילים החיצוניות, בשיטת רגיל." : whole ? `${num(sumOf(FRAME))} בחוץ ועוד ${num(sumOf(HEART))} בפנים.` : "אפשר להוסיף ולהסיר אבנים, ולפתוח את המספר שיצא."}</p>
    </div>
    <p className="bk-ways">{place === "post" ? <Link className="r29-btn is-gold" to="/heichal?lab=cross">להצלבה משלכם בהיכל</Link> : <Link className="r29-btn is-quiet" to={BIRKAT_POST}>למאמר על המבנה</Link>}</p>
  </section>;
}
