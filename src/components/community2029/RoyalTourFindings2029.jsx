// Royal Community tour v2 — findings by number (337, 24.12.2026). PREVIEW ONLY: props in, markup out; frozen data; no fetch, no write.
// Clean face: the number, the claim, who and where. Research state is one quiet word. Everything else (other wordings, method, date, source) opens on a click.
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { FINDINGS_NUMBERS, PAGE_SIZE, PROVENANCE, findingsFor, cardLabel, evidenceLabel, treeHref } from "../../lib/community/communityFindingsList2029.js";
import { Num, Verified, initialOf, when } from "./RoyalTourParts2029.jsx";
import { VerifiedSeal } from "./RoyalT3Square2029.jsx";
import { factsOf } from "../../lib/community/communityRoyalTour3.js";

const TreeSeal = ({ n }) => <a className="rt-tree" href={treeHref(n)} title="הממצא עומד בעץ האחד">
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="10.5" /><path d="M12 19V9M12 13c-3 0-4.5-1.8-4.5-4M12 11c2.6 0 4-1.5 4-3.6M12 16c-2.2 0-3.3-1.2-3.4-2.8" /></svg>
  <span>בעץ האחד</span>
</a>;

function Finding({ card, number }) {
  const [open, setOpen] = useState(false);
  const f = card.lead;
  return <article className="rt-find" data-state={card.state} data-art={card.image ? "yes" : undefined}>
    {card.image && <figure className="rt-art"><img src={card.image} alt="" loading="lazy" decoding="async" width="96" height="96" /></figure>}
    <div className="rt-find-main">
      <h3 className="rt-title">{f.t}</h3>
      <p className="rt-foot">
        {card.names.map(p => p.slug ? <Link key={p.slug} className="rt-credit" to={"/community/researcher/" + p.slug}><span className="rt-initial" aria-hidden="true">{initialOf(p.name)}</span><span>{p.name}</span><VerifiedSeal on={factsOf(p.slug).verified} size={12} /></Link> : <span key={p.name} className="rt-credit"><span>{p.name}</span></span>)}
        <span className="rt-where">{card.sources.map(s => s.label).join(" · ")}{card.sources.some(s => s.site) && <small className="rt-kind">פרסום האתר</small>}</span>
        {cardLabel(card) && <span className="rt-research" data-state={card.state}>{cardLabel(card)}</span>}
        {card.verified && <Verified />}
        {card.tree && <TreeSeal n={number} />}
        <button type="button" className="rt-more" aria-expanded={open} onClick={() => setOpen(v => !v)}>{open ? "פחות" : "פרטי מחקר"}</button>
      </p>
      {open && <div className="rt-margin">
        <dl className="rt-facts">
          <dt>שיטת החישוב</dt><dd>{f.m || "לא נרשמה"}</dd>
                    <dt>נקלט במקור</dt><dd>{when(f.d)}</dd>
        </dl>
        <div><h4>{card.evidences.length > 1 ? `הראיות · ${card.approvedCount} מתוך ${card.decidableCount} שעברו הכרעה אושרו` : "הראיה"}</h4>
          <ul className="rt-evid">{card.evidences.map(e => <li key={e.sid + e.d} data-state={e.status}>
            <span>{e.source}{e.who ? " · " + e.who : ""}</span><b>{evidenceLabel(e)}</b><small>{e.verified ? "אומת במנוע" : "טרם אומת"}{e.method ? " · " + e.method : ""}</small>
          </li>)}</ul></div>
        {card.more.length > 0 && <div><h4>ניסוחים נוספים</h4><ul>{card.more.map(w => <li key={w}><span>{w}</span></li>)}</ul></div>}
      </div>}
    </div>
  </article>;
}

export default function Findings({ number, onNumber, viewer = {} }) {
  const [count, setCount] = useState(PAGE_SIZE);
  const view = findingsFor(number, { count });
  return <div className="rt-findings">
    <nav className="rt-fnums" aria-label="מספרים">
      {FINDINGS_NUMBERS.map(n => <button key={n} type="button" className="r29-chip" aria-pressed={n === view.number} onClick={() => { setCount(PAGE_SIZE); onNumber(n); }}><b>{n}</b></button>)}
    </nav>
    <header className="rt-fhead">
      <Num n={view.number} size="xl" />
      <p>{view.total === 0 ? "אין עדיין ממצא פתוח למספר הזה." : view.capped ? "ממצאים פתוחים לציבור" : `${view.total} ממצאים פתוחים לציבור`}</p>
    </header>
    <div className="rt-flist">{view.cards.map(c => <Finding key={c.lead.sid + c.lead.t} card={c} number={view.number} />)}</div>
    {view.hasMore && <button type="button" className="rt-fmore" onClick={() => setCount(c => c + PAGE_SIZE)}>עוד ממצאים</button>}
    {viewer.admin && <p className="rt-fine">{PROVENANCE.note} הקיבוץ לפי הזהות הקנונית של 20א (fn_research_claim_uid) ושיטת החישוב; אישור נשמר לכל ראיה בנפרד.</p>}
  </div>;
}
