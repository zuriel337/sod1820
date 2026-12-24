import React, { useState } from "react";
import GematriaLine2029 from "../experience2029/GematriaLine2029.jsx";

// "הגילויים האחרונים" at the head of a writer page (337, 24.12.2026): the writer's newest public gematria, newest first, each as the site's one gematria line
// (the exact value in the medallion, the phrase, the method). Dates are the source dates; nothing is promoted by re-dating or re-attributed. The full history opens below.
export const WRITER_DISCOVERIES_SHOWN = 6;

export default function WriterDiscoveryFocus2029({ discoveries, name }) {
  const [open, setOpen] = useState(false);
  if (!discoveries || discoveries.availability !== "ok" || !discoveries.history.length) return null;
  const { history, complete } = discoveries, first = history.slice(0, WRITER_DISCOVERIES_SHOWN), rest = history.slice(WRITER_DISCOVERIES_SHOWN);
  const line = row => <li key={row.id}><GematriaLine2029 value={row.value} phrase={row.phrase} method={row.method || null} at={row.createdAt} /></li>;
  return <section className="pc-discoveries" aria-labelledby="pc-discoveries-title">
    <div className="pc-discoveries-head">
      <h2 id="pc-discoveries-title">הגילויים האחרונים</h2>
      <p className="pc-reason">גימטריות ציבוריות שאומתו במנוע ומשויכות ל{name}, מהחדשה לישנה. התאריכים הם תאריכי המקור.</p>
    </div>
    <ul className="pc-discovery-lines">{first.map(line)}</ul>
    {rest.length || !complete ? <details className="pc-discovery-history" onToggle={event => setOpen(event.currentTarget.open)}>
      <summary>{rest.length ? `עוד ${rest.length} גילויים בהיסטוריה` : "ההיסטוריה המלאה"}{complete ? "" : " (חלקית)"}</summary>
      {/* The rest of the history is drawn only when it is opened: a long history is not 200 lines of DOM at the first paint. */}
      {open ? <ul className="pc-discovery-lines">{rest.map(line)}</ul> : null}
    </details> : null}
  </section>;
}
