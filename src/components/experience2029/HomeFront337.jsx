// The first part of "עדכונים אחרונים" (ZURIEL 29.12.2026, 2.1.2027): the two newest Posts with their pictures, and the unit added last to a Post with the
// discovery inside it, in the order homeNews gave them. Design V2 §14.20.
// It draws what homeNews chose and what the unit says (unitGlance2029.js). It decides no order, reads nothing and calculates nothing.
// "Meet" was chosen by ZURIEL, 29.12.2026: the expressions run in lines of light into the one number.
import React, { useContext, useId, useLayoutEffect, useRef, useState } from "react";
import { aboutOf } from "../../lib/homeSince.js";
import { GemControls2029 } from "./gemControls2029.js";
import WaitingLine from "../WaitingLine.jsx";
import "./homeFront337.css";

const PLAIN = { Expression: ({ phrase, className }) => <span className={className}>{phrase}</span>, Value: ({ value, className }) => <span className={className}>{value}</span> };
/** Each expression on its own line, with its result as written. One result they all share is said once, and the lines run into it. */
function Equations({ glance }) {
  const { equations: list, meet, more } = glance;
  const { Expression, Value } = useContext(GemControls2029) || PLAIN;
  const phrase = one => <span className="hf-line" key={one.phrase + one.value}><Expression phrase={one.phrase} value={one.value} method={one.method} className="hf-word" />{one.method ? <small>{one.method}</small> : null}</span>;
  const value = one => <Value value={one.value} phrase={one.phrase} method={one.method} className="hf-sum" />;
  const rest = more ? <small className="hf-more">{more === 1 ? "ועוד ביטוי אחד ביחידה" : `ועוד ${more} ביטויים ביחידה`}</small> : null;
  // The lines and the drawing say "equals" to the eye; the name of the group says it in words.
  const told = { role: "group", "aria-label": list.map(one => `${one.phrase} = ${one.value}`).join(", ") };
  if (meet && list.length > 1) return <div className="hf-eq is-meet" {...told}>
    <span className="hf-words">{list.map(phrase)}</span>
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{list.map((one, i) => { const y = (i + .5) / list.length * 100; return <path key={one.phrase} d={`M100 ${y}C55 ${y} 50 50 0 50`} />; })}</svg>
    {value({ value: meet })}{rest}</div>;
  return <div className="hf-eq" {...told}>{list.map(one => <span className="hf-row" key={one.phrase + one.value}>{phrase(one)}<i aria-hidden="true" />{value(one)}</span>)}{rest}</div>;
}

/** One form for every unit (ZURIEL 29.12.2026): the discovery has the place of a whole one, as it is today. A longer one is cut there, and "הצג עוד" opens the rest in its place. */
function Told({ children }) {
  const id = useId(), ref = useRef(null), [long, setLong] = useState(false), [open, setOpen] = useState(false);
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node || open) return undefined;
    // The whole place, and not the place that was already shortened by the button.
    const measure = () => setLong(node.scrollHeight > parseFloat(getComputedStyle(node).getPropertyValue("--hf-told")) + 1);
    measure();
    if (typeof ResizeObserver === "undefined") return undefined;
    // A picture that arrives and a turned phone change the height of what is inside.
    const watch = new ResizeObserver(measure);
    watch.observe(node); for (const part of node.children) watch.observe(part);
    return () => watch.disconnect();
  }, [open, children]);
  return <><div className="hf-told" id={id} ref={ref} data-long={long && !open ? "" : undefined} data-open={open ? "" : undefined}>{children}</div>
    {long ? <button type="button" className="r29-btn is-quiet hf-rest" data-action-id="updates.unit" aria-expanded={open} aria-controls={id} onClick={() => setOpen(was => !was)}>{open ? "הצג פחות" : "הצג עוד"}</button> : null}</>;
}

/** glance: undefined = on its way, and its place is held; null = the Post could not be read, so the registered words are told. */
function Unit({ x, glance, Go, updates, when, words, id }) {
  const name = glance ? glance.title : x.added || x.model.item.label, says = glance ? glance.text : words, picture = glance?.picture;
  const inside = <Go x={x} updates={updates} className="hf-in"><span>{glance?.video ? "לצפייה בתוך הפוסט" : "לקריאה בתוך הפוסט"}</span> <b>{x.model.item.label}</b></Go>;
  return <article className="hs337-lead hs337-beyond hf-unit" data-home-update-item={id} aria-busy={glance === undefined || undefined} aria-label={x.added || "היחידה האחרונה שנוספה"}>
    <span className="hf-kind">היחידה האחרונה שנוספה</span>{glance === undefined ? null : <small>{when}</small>}
    {glance === undefined ? <WaitingLine>קורא את היחידה…</WaitingLine> : <>
      <Told>{name ? <strong>{name}</strong> : null}
      {glance?.equations.length ? <Equations glance={glance} /> : null}
      {picture ? <span className="hf-pic"><img src={picture} alt="" width="480" height="270" loading="lazy" decoding="async" onError={event => { event.currentTarget.parentElement.hidden = true; }} /></span> : null}
      {glance?.verse ? <blockquote>{glance.verse}{glance.verseAt ? <cite>{glance.verseAt}</cite> : null}</blockquote> : null}
      {says ? <p>{says}</p> : null}</Told>
      {inside}</>}
  </article>;
}

/** One of the newest Posts: its picture, when it was published and what it is about. Only the newest is the lead. */
function Post({ x, lead, leadMedia, Go, updates, when, by }) {
  const about = aboutOf(x.model.item), picture = x.model.thumb && leadMedia ? leadMedia(x.model, lead) : null;
  return <div className={`hs337-lead hf-post${lead ? "" : " hf-second"}`} data-home-update-lead={lead ? x.model.id : undefined} data-home-update-item={x.model.id} data-mine={x.follow ? "" : undefined}>
    <Go x={x} updates={updates}>{picture ? <span className="hs337-pic">{picture}</span> : null}
      <span><span className="hf-kind">{lead ? "הפוסט האחרון" : "הפוסט שלפניו"}{by(x)}</span><small>{when(x)}</small><strong>{x.model.item.label || x.model.title}</strong>{about ? <span className="hs337-why">{about}</span> : null}</span></Go></div>;
}

/** front: what is drawn here, already in order. post and second: the two newest Posts. unit: which of front is the unit. */
export default function HomeFront337({ front, post, second, unit, glance, words, leadMedia, updates, Go, when, by, className }) {
  const taken = new Set([post, second].filter(Boolean).map(x => x.model.id));
  return <div className={className ? `hf337 ${className}` : "hf337"}>
    {front.map(x => x === unit
      ? <Unit key={`${x.model.id}:unit`} x={x} glance={glance} words={words} Go={Go} updates={updates} when={when(x)} id={taken.has(x.model.id) ? `${x.model.id}:unit` : x.model.id} />
      : <Post key={x.model.id} x={x} lead={x === post} leadMedia={leadMedia} Go={Go} updates={updates} when={when} by={by} />)}
  </div>;
}
