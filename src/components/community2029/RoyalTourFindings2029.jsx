// Royal Community tour v2 — findings by number (337, 24.12.2026). PREVIEW ONLY: props in, markup out; frozen data; no fetch, no write.
// Clean face: the number, the claim, who and where. Research state is one quiet word. Everything else (other wordings, method, date, source) opens on a click.
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { FINDINGS_NUMBERS, PAGE_SIZE, PROVENANCE, findingsFor, sourceOfFinding, researchLabel, treeHref } from "../../lib/community/communityFindingsList2029.js";
import { Num, Verified, initialOf, when } from "./RoyalTourParts2029.jsx";

const TreeSeal = ({ n }) => <a className="rt-tree" href={treeHref(n)} title="הממצא עומד בעץ האחד">
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="10.5" /><path d="M12 19V9M12 13c-3 0-4.5-1.8-4.5-4M12 11c2.6 0 4-1.5 4-3.6M12 16c-2.2 0-3.3-1.2-3.4-2.8" /></svg>
  <span>בעץ האחד</span>
</a>;

function Finding({ card, number, viewer }) {
  const [open, setOpen] = useState(false);
  const f = card.lead;
  const src = sourceOfFinding(f);
  const wordings = card.group.length;
  return <article className="rt-find" data-state={f.r ? "approved" : "open"} data-art={f.i ? "yes" : undefined}>
    {f.i && <figure className="rt-art"><img src={f.i} alt="" loading="lazy" decoding="async" width="96" height="96" /></figure>}
    <div className="rt-find-main">
      <h3 className="rt-title">{f.t}</h3>
      <p className="rt-foot">
        {f.n && (f.s ? <Link className="rt-credit" to={"/community/researcher/" + f.s}><span className="rt-initial" aria-hidden="true">{initialOf(f.n)}</span><span>{f.n}</span></Link> : <span className="rt-credit"><span>{f.n}</span></span>)}
        <span className="rt-where">{src.label}{src.site && <small className="rt-kind">פרסום האתר</small>}</span>
        <span className="rt-research" data-state={f.r ? "approved" : "open"}>{researchLabel(f)}</span>
        {f.c && <Verified />}
        {card.group.some(g => g.tr) && <TreeSeal n={number} />}
        <button type="button" className="rt-more" aria-expanded={open} onClick={() => setOpen(v => !v)}>{open ? "פחות" : "פרטי מחקר"}</button>
      </p>
      {open && <div className="rt-margin">
        <dl className="rt-facts">
          <dt>שיטת החישוב</dt><dd>{f.m || "לא נרשמה"}</dd>
          <dt>החישוב</dt><dd>{f.c ? "אומת במנוע" : "טרם אומת במנוע"}</dd>
          <dt>אישור מחקרי</dt><dd>{f.r ? "אושר" : "טרם אושר"}</dd>
          <dt>המקור</dt><dd>{src.label}</dd>
          <dt>נקלט במקור</dt><dd>{when(f.d)}</dd>
        </dl>
        {wordings > 1 && <div><h4>עוד {wordings - 1} ניסוחים מאותה הודעה</h4><ul>{card.more.map(m => <li key={m.t}><span>{m.t}</span>{m.r ? <small>אושר</small> : <small>טרם אושר</small>}</li>)}</ul></div>}
      </div>}
    </div>
  </article>;
}

export default function Findings({ number, onNumber, viewer = {} }) {
  const [count, setCount] = useState(PAGE_SIZE);
  const view = findingsFor(number, { count });
  return <div className="rt-findings">
    <nav className="rt-fnums" aria-label="מספרים">
      {FINDINGS_NUMBERS.map(n => <button key={n} type="button" aria-pressed={n === view.number} onClick={() => { setCount(PAGE_SIZE); onNumber(n); }}><b>{n}</b></button>)}
    </nav>
    <header className="rt-fhead">
      <Num n={view.number} size="xl" />
      <p>{view.total === 0 ? "אין עדיין ממצא פתוח למספר הזה." : view.total >= PROVENANCE.limit ? "ממצאים פתוחים לציבור" : `${view.total} ממצאים פתוחים לציבור`}</p>
    </header>
    <div className="rt-flist">{view.cards.map(c => <Finding key={c.lead.sid + c.lead.t} card={c} number={view.number} viewer={viewer} />)}</div>
    {view.hasMore && <button type="button" className="rt-fmore" onClick={() => setCount(c => c + PAGE_SIZE)}>עוד ממצאים</button>}
    {viewer.admin && <p className="rt-fine">{PROVENANCE.note}</p>}
  </div>;
}
