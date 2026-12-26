// The published ciphers of the site in one drawing (ZURIEL 337, 25.12.2026). A cipher leaps over the letters, so it is drawn as a leap: every arc leaves the same first letter and lands as far as its skip.
// It stands under the work of /code and loads only when a reader comes near it. It reads the public library once; the page of a cipher opens from its arc.
import React, { useLayoutEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useGaugeFacts } from "./useGaugeFacts2029.js";
import { he } from "./gaugeModels2029.js";
import { landing, nearestLeap, scaleEnd, scaleMarks } from "./cipherFacts2029.js";
import CanonicalProgress from "../CanonicalProgress.jsx";
import { recordTimeLabel } from "../../lib/relativeTime2029.js";
import "./royalGauges2029.css";
import "./cipherLeaps2029.css";

const pageOf = leap => `/codes/${encodeURIComponent(leap.slug)}`;
const say = leap => `${leap.name}, דילוג ${he(leap.skip)}${leap.scope ? ` ${leap.scope}` : ""}`;

function Leaps({ leaps, most, at, onPick, onOpen }) {
  const box = useRef(null), [size, setSize] = useState(null), drag = useRef(false);
  useLayoutEffect(() => {
    const el = box.current, read = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    read(); if (!window.ResizeObserver) return undefined;
    const watch = new ResizeObserver(read); watch.observe(el); return () => watch.disconnect();
  }, []);
  const end = scaleEnd(most), edge = 16, foot = 34, W = size ? size.w - edge * 2 : 0, base = size ? size.h - foot : 0, x0 = edge + W;
  const k = size ? (base - 14) / (W * landing(most, end) / 2) : 1, x = skip => x0 - landing(skip, end) * W;
  const arc = leap => { const r = landing(leap.skip, end) * W / 2; return `M${x0} ${base}A${r.toFixed(1)} ${(r * k).toFixed(1)} 0 0 0 ${x(leap.skip).toFixed(1)} ${base}`; };
  const find = e => { const b = box.current.getBoundingClientRect(); return nearestLeap(leaps, end, W, k, x0 - (e.clientX - b.left), Math.max(0, base - (e.clientY - b.top))); };
  const step = e => {
    const to = { ArrowLeft: at + 1, ArrowUp: at + 1, ArrowRight: at - 1, ArrowDown: at - 1, PageUp: at + 10, PageDown: at - 10, Home: 0, End: leaps.length - 1 }[e.key];
    if (e.key === "Enter") onOpen(leaps[at]); else if (to === undefined) return; else onPick(Math.max(0, Math.min(leaps.length - 1, to)));
    e.preventDefault();
  };
  const now = leaps[at];
  return <div ref={box} className="cl337-sky" role="slider" tabIndex={0} aria-label="הצפנים לפי גודל הדילוג" aria-valuemin={1} aria-valuemax={leaps.length} aria-valuenow={at + 1} aria-valuetext={say(now)}
    onKeyDown={step} onPointerDown={e => { drag.current = true; onPick(find(e)); }} onPointerMove={e => { if (e.pointerType === "mouse" || drag.current) onPick(find(e)); }}
    onPointerUp={() => { drag.current = false; }} onPointerCancel={() => { drag.current = false; }} onPointerLeave={() => { drag.current = false; }}
    onClick={e => { if (e.nativeEvent.pointerType === "mouse") onOpen(leaps[find(e)]); }}>
    {size && W > 0 ? <svg className="rg29-svg" width={size.w} height={size.h} viewBox={`0 0 ${size.w} ${size.h}`} aria-hidden="true">
      {scaleMarks(end).map(n => <g key={n}><line className="cl337-mark" x1={x(n)} x2={x(n)} y1={base} y2={base + 7} /><text className="rg29-word" x={x(n)} y={base + 25} fontSize="14">{he(n)}</text></g>)}
      <g className="cl337-arcs">{leaps.map((leap, i) => <path key={leap.key} d={arc(leap)} pathLength="1" style={{ "--i": i / leaps.length }} />)}</g>
      <line className="cl337-line" x1={edge} x2={x0} y1={base} y2={base} />
      {leaps.map(leap => <circle key={leap.key} className="cl337-land" cx={x(leap.skip)} cy={base} r="2.2" />)}
      <path className="cl337-now" d={arc(now)} />
      <circle className="rg29-halo" cx={x(now.skip)} cy={base} r="11" /><circle className="rg29-light" cx={x(now.skip)} cy={base} r="5" /><circle className="rg29-dot" cx={x0} cy={base} r="5" />
    </svg> : null}
  </div>;
}

export default function CipherLeaps2029({ readers }) {
  const { facts } = useGaugeFacts("ciphers", { readers }), c = facts?.ciphers, go = useNavigate(), [at, setAt] = useState(null);
  if (!facts) return <div className="rg29 cl337"><h2>ספריית הצפנים</h2><CanonicalProgress compact title="קורא את הצפנים שפורסמו" phase="ספריית הצפנים" /></div>;
  if (!c) return <div className="rg29 cl337"><h2>ספריית הצפנים</h2><p className="cl337-note">הציור לא נטען. הצפנים עצמם זמינים בספרייה.</p><Link to="/codes" aria-label="לכל הצפנים בספרייה">לכל הצפנים</Link></div>;
  const first = c.leaps.findIndex(x => x.key === c.latest[0]?.key), i = at ?? Math.max(0, first), leap = c.leaps[i], open = one => go(pageOf(one));
  return <section className="rg29 cl337" aria-labelledby="cl337-name">
    <h2 id="cl337-name">ספריית הצפנים</h2>
    <p className="cl337-sum"><span><bdi>{he(c.total)}</bdi> צפנים פורסמו</span><span><bdi>{he(c.words)}</bdi> ביטויים שונים</span><span className="cl337-range">דילוגים מ־<bdi>{he(c.least)}</bdi> עד <bdi>{he(c.most)}</bdi></span></p>
    <div className="cl337-one"><b>{leap.name}</b><span>דילוג <bdi>{he(leap.skip)}</bdi>{leap.scope ? ` ${leap.scope}` : ""}</span><Link to={pageOf(leap)} aria-label={`פתיחת הצופן ${say(leap)}`}>פתיחת הצופן</Link></div>
    <Leaps leaps={c.leaps} most={c.most} at={i} onPick={setAt} onOpen={open} />
    <p className="cl337-note">כל קשת היא צופן אחד, מהאות הראשונה ועד האות הבאה שלו. כל שנתה על הקו גדולה פי עשרה מקודמתה. צופן שפורסם פעמיים מופיע פעם אחת.</p>
    {c.latest.length ? <div className="cl337-new"><h3>נוספו לאחרונה</h3>{c.latest.map(x => <Link key={x.key} to={pageOf(x)}><span><b>{x.name}</b> דילוג <bdi>{he(x.skip)}</bdi></span><small>{recordTimeLabel(x.at, "relative")}</small></Link>)}<Link className="is-all" to="/codes" aria-label="לכל הצפנים בספרייה">לכל הצפנים</Link></div> : null}
  </section>;
}
