// The river of one discovery's own development (ZURIEL 23.12.2026): the drawn number, its record, then each step it opened, ending in the addition.
// It stands beside the family-16 river and never mixes with it. It is open when the page arrives, with the drawn number first (ZURIEL 1.1.2027);
// closing returns to the entry. The record picture is shown only when a
// verified, permitted source picture exists; until then the station says what is missing.
import React, { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { DISCOVERY_SEQUENCES, SOURCE_ADDITIONS } from "../../lib/research/timeDiscoveries2029.js";
import { Peaks } from "./SourceAddition2029.jsx";
import "./discoverySequence2029.css";

// Gematria values are written without a separator; the sum of money keeps it.
// ZURIEL 23.12.2026: the face of a station is the gematria and its value (or the picture) only. The words about it open on entering it.
const comma = value => value.toLocaleString("en-US");
const NumberLink = ({ value }) => <Link to={`/number/${value}`}>לדף {value} ←</Link>;

/** The drawn number as three golden spheres that land one by one, and the year they spell. */
function Draw({ station }) {
  return <>
    <span className="seq29-orbs" dir="ltr" aria-hidden="true">{[...String(station.value)].map((digit, index) =>
      <span key={index} className="seq29-orb" style={{ animationDelay: `${250 + index * 320}ms` }}>{digit}</span>)}</span>
    <span className="seq29-year">{station.phrase}</span>
  </>;
}

/** One sum that opens into the two words it carries. */
function Split({ station }) {
  return <>
    <span className="seq29-sum" dir="ltr">{comma(station.value)} <small>₪</small></span>
    <svg className="seq29-fork" viewBox="0 0 300 46" aria-hidden="true"><path pathLength="1" d="M150 0C150 24 225 18 225 46" /><path pathLength="1" d="M150 0C150 24 75 18 75 46" /></svg>
    <span className="seq29-parts">{station.parts.map(part => <span key={part.value}>
      <span className="seq29-phrase">{part.phrase}</span><span className="seq29-value" dir="ltr">{part.value}</span></span>)}</span>
  </>;
}

function face(station, addition) {
  if (station.kind === "draw") return <Draw station={station} />;
  if (station.kind === "split") return <Split station={station} />;
  return <>
    <span className="seq29-phrase">{addition.phrase}<small> ב{addition.method}</small></span>
    <Peaks letters={addition.letters} className="sa29-peaks seq29-peaks" />
    <span className="seq29-value" dir="ltr">{station.value}</span>
  </>;
}

const named = (station, addition) => station.kind === "split" ? `${comma(station.value)} · ${station.parts.map(part => `${part.phrase} ${part.value}`).join(" · ")}`
  : `${addition ? addition.phrase : station.phrase} ${station.value}`;

function Station({ station, sequence }) {
  const picture = sequence.picture;
  if (station.kind === "record" && !picture) return null;
  const addition = station.kind === "addition" ? SOURCE_ADDITIONS[sequence.sourceRef] : null;
  return <li className={`seq29-station is-${station.kind}`}>
    <details>
      {station.kind === "record"
        ? <summary><img className="seq29-picture" src={picture.small} alt={picture.alt} width={picture.width} height={picture.height} loading="lazy" />
          <span className="seq29-words">{picture.words.map(line => <span key={line}>{line}</span>)}</span></summary>
        : <summary aria-label={named(station, addition)}>{face(station, addition)}</summary>}
      <div className="seq29-inside">
        {station.kind === "record" ? <>
          <p>{picture.caption}</p>
          <p><a href={picture.href} target="_blank" rel="noreferrer noopener">{picture.credit} ←</a></p>
        </> : <>
          {[station.label, station.note].filter(Boolean).map(line => <p key={line}>{line}</p>)}
          <p className="seq29-links">{(station.parts ? station.parts.map(part => part.value) : [station.value]).map(value => <NumberLink key={value} value={value} />)}</p>
        </>}
      </div>
    </details>
  </li>;
}

export default function DiscoverySequence2029({ sequences = DISCOVERY_SEQUENCES }) {
  const [open, setOpen] = useState(sequences[0]?.id ?? null);
  const opener = useRef(null);
  const sequence = sequences.find(item => item.id === open);
  function close() {
    setOpen(null);
    opener.current?.focus({ preventScroll: true });
    opener.current?.scrollIntoView({ block: "nearest" });
  }
  return <div className="seq29" dir="rtl" onKeyDown={event => { if (sequence && event.key === "Escape") close(); }}>
    <div className="seq29-entries" role="group" aria-label="נהר הרמזים">
      <span className="seq29-title">נהר הרמזים</span>
      <Link className="seq29-entry" to="/#river16"><b dir="ltr">16</b><span>משפחת המספרים</span></Link>
      {sequences.map(item => <button key={item.id} type="button" className="seq29-entry" aria-expanded={open === item.id} aria-label={`${item.title} · ${item.lead} → ${item.end}`}
        onClick={event => { opener.current = event.currentTarget; setOpen(open === item.id ? null : item.id); }}>
        <b dir="ltr">{item.lead} → {item.end}</b></button>)}
    </div>
    {sequence && <section className="seq29-river" aria-label={sequence.title}>
      <ol>{sequence.stations.map((station, index) => <Station key={index} station={station} sequence={sequence} />)}</ol>
      <p className="seq29-foot"><Link to={sequence.sourceHref}>להודעת המקור בקהילה ←</Link>
        <button type="button" onClick={close}>סגירה ⌃</button></p>
    </section>}
  </div>;
}
