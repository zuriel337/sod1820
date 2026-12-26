// Royal Community tour v4 · alternative "הקודקס" — the illuminated page (337, 24.12.2026). PREVIEW ONLY.
// Front: findings set like verses under a rubric for each day; the numeral is the illuminated initial, the margin carries voice, time and credit.
// Square: a registry. Name ........ count, with the gold seal before the name; an entry opens into the researcher's plate (the four-year board, the numbers, the latest finding).
import React, { useMemo, useState } from "react";
import { Plate } from "./RoyalTourRhythm2029.jsx";
import { Scene } from "./RoyalTourParts2029.jsx";
import { frontView, byDay, numeralOf } from "../../lib/community/communityRoyalTour4.js";
import { people } from "../../lib/community/communityRoyalTour3.js";
import { dayKey, dayLabel } from "../../lib/community/communityRoyal2029.js";
import { Num, Voice, Credit, Ago, VerifiedSeal, Hue, initialOf, nf, useOpenEntry } from "./RoyalT4Parts2029.jsx";

const BODY = 230;
const trim = s => (s.length <= BODY ? s : s.slice(0, s.lastIndexOf(" ", BODY) > BODY * 0.6 ? s.lastIndexOf(" ", BODY) : BODY).replace(/[\s,.;:־-]+$/, "") + "…");

export function CodexFront({ entries, viewer }) {
  const { lead, rest } = useMemo(() => frontView(entries), [entries]);
  const days = useMemo(() => byDay(lead ? [lead, ...rest] : [], dayKey), [lead, rest]);
  const [openEntry, dialog] = useOpenEntry(entries, viewer);
  return <div className="t4-codex">
    <div className="t4-ex-libris"><Plate id="spiral" /></div>
    {days.slice(0, 6).map(d => <section key={d.key} className="t4-day">
      <h2 className="t4-rubric"><span>{dayLabel(d.key)}</span></h2>
      <div className="t4-verses">
        {d.list.map(e => {
          const n = numeralOf(e);
          return <Hue key={e.id} entry={e} className="t4-verse">
            <div className="t4-initial" aria-hidden={n == null}>{n != null ? <Num n={n} size="l" /> : <span aria-hidden="true">{initialOf(e.title)}</span>}</div>
            <h3><button type="button" className="t4-open" onClick={() => openEntry(e)}>{e.title}</button></h3>
            {e.body && !e.body.startsWith(e.title) && <p className="t4-text">{trim(e.body)}</p>}
            <p className="t4-margin"><Voice id={e.source} /><Ago iso={e.at} occurred={e.occurredAt} />{e.credit && <Credit entry={e} />}</p>
          </Hue>;
        })}
      </div>
    </section>)}
    {dialog}
  </div>;
}

export function CodexSquare({ entries, viewer, onOpen, marksOf }) {
  const rs = useMemo(() => people(entries), [entries]);
  const [slug, setSlug] = useState(null);
  return <><h2 className="t4-registry-head">ספר החוקרים</h2><ol className="t4-registry" aria-label="ספר החוקרים">
    {rs.map(r => {
      const open = slug === r.slug;
      return <li key={r.slug} data-open={open || undefined}>
        <button type="button" className="t4-row" aria-expanded={open} aria-controls={"t4p-" + r.slug} onClick={() => setSlug(open ? null : r.slug)} data-verified={r.verified || undefined}>
          <span className="t4-row-mono" aria-hidden="true">{initialOf(r.name)}</span>
          <span className="t4-row-seal" aria-hidden={!r.verified}>{r.verified ? <VerifiedSeal on size={18} /> : <i className="t4-ring" />}</span>
          <b className="t4-row-name">{r.name}</b>
          {r.field && <small className="t4-row-field">{r.field}</small>}
          <span className="t4-leader" aria-hidden="true" />
          <span className="t4-row-count"><b>{nf(r.total)}</b></span>
        </button>
        {open && <div className="t4-plate" id={"t4p-" + r.slug}>
          {r.numbers.length > 0 && <p className="rt-numbers">{r.numbers.slice(0, 8).map(x => <Num key={x} n={x} size="l" />)}</p>}
          <Plate id="board" marks={marksOf(r.slug)} />
          {r.entries[0] && <Scene entry={r.entries[0]} entries={entries} viewer={viewer} />}
          <p><button type="button" className="rt-go" onClick={() => onOpen(r.slug)}>לדף החוקר</button></p>
        </div>}
      </li>;
    })}
  </ol></>;
}
