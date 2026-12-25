// Royal Community tour v4 · alternative "היכל הכתרים" — architecture and light (337, 24.12.2026). PREVIEW ONLY.
// Front: an oculus (the week clock) throws one beam of light onto the newest finding; below it the floor is inlaid with the others.
// Square: an arcade. Every researcher stands in an arch; the keystone carries the gold seal of a verified researcher, a public name without it carries a quiet ring.
import React, { useMemo } from "react";
import { WeekClock } from "./CommunityRoyalFigures2029.jsx";
import { frontView, numeralOf } from "../../lib/community/communityRoyalTour4.js";
import { people } from "../../lib/community/communityRoyalTour3.js";
import { Num, Voice, Credit, Ago, VerifiedSeal, Hue, Numeral, initialOf, nf, useOpenEntry } from "./RoyalT4Parts2029.jsx";

export function HallFront({ entries, viewer }) {
  const { lead, rest } = useMemo(() => frontView(entries), [entries]);
  const [openEntry, dialog] = useOpenEntry(entries, viewer);
  if (!lead) return null;
  const n = numeralOf(lead);
  return <div className="t4-hall">
    <div className="t4-oculus" aria-hidden="false">
      <span className="t4-beam" aria-hidden="true" />
      <div className="t4-oculus-ring"><WeekClock quiet /></div>
    </div>
    <Hue entry={lead} className="t4-plaque" data-lead="true">
      <p className="t4-plaque-top"><Voice id={lead.source} /><Ago iso={lead.at} occurred={lead.occurredAt} /></p>
      {n != null && <p className="t4-plaque-num"><Num n={n} size="xxl" /></p>}
      <h2><button type="button" className="t4-open" onClick={() => openEntry(lead)}>{lead.title}</button></h2>
      <p className="t4-plaque-foot"><Credit entry={lead} /></p>
    </Hue>
    <ul className="t4-floor" aria-label="הגילויים האחרונים">
      {rest.slice(0, 18).map(e => <li key={e.id}><Hue entry={e} className="t4-tile">
        <p className="t4-tile-top"><Voice id={e.source} /><Ago iso={e.at} occurred={e.occurredAt} /></p>
        {numeralOf(e) != null ? <p className="t4-tile-num"><Num n={numeralOf(e)} size="l" /></p> : <p className="t4-tile-num t4-letter" aria-hidden="true">{initialOf(e.title)}</p>}
        <h3><button type="button" className="t4-open" onClick={() => openEntry(e)}>{e.title}</button></h3>
        {e.credit && <p className="t4-tile-foot"><Credit entry={e} /></p>}
      </Hue>
      </li>)}
    </ul>
    {dialog}
  </div>;
}

export function HallSquare({ entries, onOpen }) {
  const rs = useMemo(() => people(entries), [entries]);
  const top = Math.max(1, ...rs.map(r => r.total));
  const now = useMemo(() => Math.max(...rs.map(r => Date.parse(r.lastAt) || 0)), [rs]);
  return <ul className="t4-arcade" aria-label="החוקרים">
    {rs.map(r => {
      const lit = Math.max(0.18, 1 - ((now - (Date.parse(r.lastAt) || 0)) / 864e5) / 400);
      return <li key={r.slug}>
        <button type="button" className="t4-arch" data-verified={r.verified || undefined} style={{ "--lit": lit.toFixed(2), "--mass": (0.55 + 0.45 * Math.sqrt(r.total / top)).toFixed(2) }} onClick={() => onOpen(r.slug)}>
          <span className="t4-keystone" aria-hidden={!r.verified}>{r.verified ? <VerifiedSeal on size={20} /> : <i className="t4-ring" />}</span>
          <span className="t4-mono" aria-hidden="true">{initialOf(r.name)}</span>
          <b className="t4-name">{r.name}</b>
          {r.field && <small className="t4-field">{r.field}</small>}
          {r.numbers.length > 0 && <span className="t4-engraved">{r.numbers.slice(0, 3).map(x => <Numeral key={x} n={x} size="s" />)}</span>}
          <span className="t4-count"><b>{nf(r.total)}</b> <span>תרומות</span></span>
        </button>
      </li>;
    })}
  </ul>;
}
