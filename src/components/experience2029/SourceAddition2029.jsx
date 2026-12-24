// An approved addition beside a source message: clearly ours, never the writer's words. Each letter rises as a peak and only the result is
// shown (ZURIEL 23.12.2026: "I need 2212, not values"). Data: SOURCE_ADDITIONS, verified in the engine before it was written there.
import React, { useId } from "react";
import { Link } from "react-router-dom";
import { DRAW_787_PICTURE, SOURCE_ADDITIONS, YAAKOV_HREF, YAAKOV_SOURCE_REF } from "../../lib/research/timeDiscoveries2029.js";
import "./sourceAddition2029.css";

export function Peaks({ letters, width = 320, height = 120, className }) {
  const id = useId().replace(/:/g, "");
  const slots = letters.reduce((sum, letter) => sum + (letter ? 1 : 0.55), 0);
  const step = (width - 24) / slots;
  const top = Math.max(...letters.filter(Boolean).map(letter => letter[1]));
  const base = height - 22;
  let x = width - 12;
  const peaks = [], names = [];
  letters.forEach((letter, index) => {
    if (!letter) { x -= step * 0.55; return; }
    const [char, value] = letter;
    const at = x - step / 2;
    x -= step;
    const rise = 6 + Math.sqrt(value / top) * (base - 14);
    const half = step * (0.6 + 0.5 * Math.sqrt(value / top));
    const delay = { animationDelay: `${index * 90}ms` };
    peaks.push({ rise, node: <g key={index} className="sa29-peak" style={delay}>
      <path d={`M${at - half} ${base}L${at} ${base - rise}L${at + half} ${base}Z`} fill={`url(#${id}f)`} />
      <path d={`M${at - half} ${base}L${at} ${base - rise}L${at + half} ${base}`} fill="none" stroke="currentColor" strokeOpacity=".75" />
      <circle cx={at} cy={base - rise} r="2.4" />
    </g> });
    names.push(<text key={index} x={at} y={base + 17} className="sa29-peak" style={delay}>{char}</text>);
  });
  return <svg className={className || "sa29-peaks"} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
    <defs><linearGradient id={`${id}f`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="currentColor" stopOpacity=".3" /><stop offset="1" stopColor="currentColor" stopOpacity="0" /></linearGradient></defs>
    {peaks.sort((a, b) => b.rise - a.rise).map(peak => peak.node)}
    <line x1="0" x2={width} y1={base} y2={base} stroke="currentColor" strokeOpacity=".3" />
    {names}
  </svg>;
}

export default function SourceAddition2029({ sourceRef }) {
  const addition = SOURCE_ADDITIONS[sourceRef];
  if (!addition) return null;
  return <>{DRAW_787_PICTURE && sourceRef === YAAKOV_SOURCE_REF && <details className="sa29 sa29-record">
    <summary><img src={DRAW_787_PICTURE.small} alt={DRAW_787_PICTURE.alt} width={DRAW_787_PICTURE.width} height={DRAW_787_PICTURE.height} loading="lazy" />
      <span className="sa29-inside">{DRAW_787_PICTURE.words.join(" · ")}</span></summary>
    <p className="sa29-inside">{DRAW_787_PICTURE.caption} · <a href={DRAW_787_PICTURE.href} target="_blank" rel="noreferrer noopener">{DRAW_787_PICTURE.credit} ←</a></p>
  </details>}
  <details className="sa29">
    <summary aria-label={`${addition.phrase} ב${addition.method} ${addition.value}`}>
      <span className="sa29-phrase"><b>{addition.phrase}</b> <small>ב{addition.method}</small></span>
      <Peaks letters={addition.letters} />
      <span className="sa29-result" dir="ltr">{addition.value}</span>
    </summary>
    <p className="sa29-inside">תוספת · {addition.day} · היום שבו נכתבה ההודעה · <Link to={`/number/${addition.value}`}>לדף המספר ←</Link></p>
  </details></>;
}

/** The room's opening hint: the gematria and its value, nothing else; it leads to the message. */
export function CommunityHint2029() {
  const addition = SOURCE_ADDITIONS[YAAKOV_SOURCE_REF];
  return <p className="sa29-hint"><Link to={YAAKOV_HREF}><span>{addition.phrase}</span><b dir="ltr">{addition.value}</b></Link></p>;
}
