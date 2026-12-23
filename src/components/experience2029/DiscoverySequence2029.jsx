// The river of one discovery's own development (ZURIEL 23.12.2026): the record, then each step it opened, ending in the addition. It stands
// beside the family-16 river and never mixes with it. Opens in place; closing returns to the entry. The record picture is shown only when a
// verified, permitted source picture exists; until then the station says what is missing.
import React, { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { DISCOVERY_SEQUENCES, SOURCE_ADDITIONS } from "../../lib/research/timeDiscoveries2029.js";
import { Peaks } from "./SourceAddition2029.jsx";
import "./discoverySequence2029.css";

function Station({ station, sequence, index }) {
  const addition = station.kind === "addition" ? SOURCE_ADDITIONS[sequence.sourceRef] : null;
  return <li className={`seq29-station is-${station.kind}`} style={{ animationDelay: `${index * 110}ms` }}>
    <span className="seq29-node" aria-hidden="true" />
    {station.kind === "record" ? <div className="seq29-record">
      <strong>{station.label}</strong><span>{station.text}</span>
      {sequence.picture ? <figure><img src={sequence.picture.src} alt={station.text} loading="lazy" /><figcaption><a href={sequence.picture.href} target="_blank" rel="noreferrer noopener">{sequence.picture.credit}</a></figcaption></figure>
        : <p className="seq29-pending">{station.pending}</p>}
    </div> : <>
      {addition && <><p className="seq29-note"><span>{station.note}</span></p><p className="seq29-phrase">{addition.phrase} <small>ב{addition.method}</small></p><Peaks letters={addition.letters} className="sa29-peaks seq29-peaks" /></>}
      <p className="seq29-value" dir="ltr"><Link to={`/number/${station.value}`}>{station.value.toLocaleString("en-US")}</Link></p>
      <p className="seq29-label">{station.kind === "word" ? <><b>{station.phrase}</b>{station.label !== station.phrase && <> · {station.label}</>}</> : station.label}</p>
      {station.note && !addition && <p className="seq29-small">{station.note}</p>}
    </>}
  </li>;
}

export default function DiscoverySequence2029({ sequences = DISCOVERY_SEQUENCES }) {
  const [open, setOpen] = useState(null);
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
      {sequences.map(item => <button key={item.id} type="button" className="seq29-entry" aria-expanded={open === item.id}
        onClick={event => { opener.current = event.currentTarget; setOpen(open === item.id ? null : item.id); }}>
        <b dir="ltr">{item.lead} → {item.end}</b><span>{item.title}</span></button>)}
    </div>
    {sequence && <section className="seq29-river" aria-label={sequence.title}>
      <ol>{sequence.stations.map((station, index) => <Station key={index} station={station} sequence={sequence} index={index} />)}</ol>
      <p className="seq29-foot"><Link to={sequence.sourceHref}>להודעת המקור בקהילה ←</Link>
        <button type="button" onClick={close}>סגירה ⌃</button></p>
    </section>}
  </div>;
}
