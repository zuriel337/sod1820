// The pulse of reality (337, 26.12.2026): every number is a thread of ninety days, and every light on it is a day on which it came up. Today is at the end of the reading line.
// A disc is a documentation, a ring is a finding and a diamond is a cipher, so the source is never told by colour alone.
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { he } from "./gaugeModels2029.js";
import { AWAKE_NOTE, KINDS, RISING_NOTE, awakeRoots, awakeSources, awakeWhy } from "./awake2029.js";
import "./awake2029.css";

export const AwakeThread = ({ x, span }) => <span className="aw337-thread" aria-hidden="true">{x.marks.map(m => <i key={m.ago + m.kind} data-kind={m.kind} data-fresh={m.ago < 30 || undefined} style={{ "--at": 1 - m.ago / span, "--n": Math.min(4, m.n) }} />)}</span>;
export const AwakeKeys = ({ span }) => <p className="aw337-keys"><span>לפני {he(span)} יום</span><span className="aw337-key">{Object.entries(KINDS).map(([k, [one]]) => <span key={k}><i data-kind={k} aria-hidden="true" />{one}</span>)}</span><span>היום</span></p>;
export function AwakeRows({ awake: facts, rising = false, first = 7, onGo = null }) {
  const awake = rising ? { span: facts.span, list: facts.rising } : facts;
  const [all, setAll] = useState(false), list = all ? awake.list : awake.list.slice(0, first), rest = awake.list.length - first;
  return <div className="rg29 aw337"><AwakeKeys span={awake.span} />
    <ol>{list.map(x => <li key={x.n} data-fresh={x.month ? "" : undefined}><Link to={`/number/${x.n}`} onClick={onGo || undefined}><bdi>{he(x.n)}</bdi><AwakeThread x={x} span={awake.span} />
      <span className="aw337-say"><b>{awakeWhy(x)}</b><small>{[awakeSources(x), awakeRoots(x)].filter(Boolean).join(" · ")}</small></span></Link></li>)}</ol>
    {rest > 0 ? <button type="button" className="aw337-more" aria-expanded={all} onClick={() => setAll(v => !v)}>{all ? "פחות" : `עוד ${he(rest)} מספרים`}</button> : null}
    <p className="aw337-note">{rising ? RISING_NOTE : AWAKE_NOTE}</p></div>;
}
/** One number on its own page: its thread, with what stands on it. */
export const AwakeOwn = ({ x, span }) => <div className="rg29 aw337 is-own"><p className="aw337-own"><b>{x.awake ? "מתעורר במציאות" : "מתעורר במחקר"} · {awakeWhy(x)}</b><span>{awakeSources(x)}</span></p><AwakeThread x={x} span={span} /><AwakeKeys span={span} /></div>;
