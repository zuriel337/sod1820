import React, { useMemo, useState } from "react";
import { makeEntity } from "../../../lib/research/entity.js";
import PersonalSaveButton2029 from "../../userCenter/PersonalSaveButton2029.jsx";
import { AHAVAT_FINDINGS_2029, FINDING_STATES } from "../../../data/ahavatTorahMuseum2029.js";

const ORDER = ["checked", "plain", "literary", "open"];
// A finding is saved as what it is: the author's page, the text, the control that tried to break it, and no canonical status.
function Keep({ item, link }) {
  const entity = useMemo(() => makeEntity({ type: "book", title: `אהבת תורה: ${item.title}`, ref: `book:hebrewbooks:5635#p${item.page}:${item.id}`, link, metadata: { book: "book:ahavat-torah", page: item.page, statement: item.text, control: item.control, review: item.state, status: null } }), [item, link]);
  return <PersonalSaveButton2029 royal entity={entity} />;
}

export default function RoyalFindings2029({ onOpen, onSource, addressOf }) {
  const [state, setState] = useState(null), shown = AHAVAT_FINDINGS_2029.filter(item => !state || item.state === state);
  return <section className="arb29-findings" aria-labelledby="arb29-findings-title">
    <h2 id="arb29-findings-title" className="arb29-display">מה התגלה עד עכשיו</h2>
    <p className="arb29-lead">ליד כל ממצא עומד המבחן שניסה להפיל אותו. מה שנכון אבל אינו נדיר מסומן כך.</p>
    <div className="arb29-switch" role="group" aria-label="סינון לפי מצב"><button type="button" className="r29-btn" aria-pressed={!state} onClick={() => setState(null)}>הכול</button>{ORDER.map(id => <button type="button" className="r29-btn" key={id} aria-pressed={state === id} onClick={() => setState(id)}>{FINDING_STATES[id]}</button>)}</div>
    <ol>{shown.map(item => <li key={item.id} data-state={item.state}>
      <strong className="arb29-display">{item.value}</strong>
      <div><h3 className="arb29-display">{item.title}</h3><p>{item.text}</p></div>
      <p className="arb29-control"><b>{FINDING_STATES[item.state]}.</b> {item.control}</p>
      <div className="arb29-actions"><button type="button" className="r29-btn is-primary" onClick={() => onOpen(item.go)}>לראות בעדשה</button><button type="button" className="r29-btn" onClick={() => onSource(item.page)}>בספר</button><Keep item={item} link={addressOf(item.go)} /></div>
    </li>)}</ol>
  </section>;
}
