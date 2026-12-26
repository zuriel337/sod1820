import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Sod2029Shell, { FrameState } from "../components/experience2029/Sod2029Shell.jsx";
import NavigationIcon2029 from "../components/experience2029/NavigationIcon2029.jsx";
import { GemExpression2029, GemValue2029 } from "../components/experience2029/GemOperand2029.jsx";
import { useFeatureState } from "../lib/featureState.js";
import { findTerms, readGlossary } from "../lib/glossary2029.js";
import { applySeo } from "../lib/seo.js";
import GLOSSARY_URL from "../data/glossary2029.json?url";
import "../components/experience2029/royal2029.css";
import "./glossary2029.css";

// /2029/glossary: ten terms for someone who is here for the first time. Every explanation is shown with letters, not only told.
// The open term is in the address (#milui), so it can be sent and survives a refresh. The searched words stay in this history entry only.

// The expression and the number open the Number window, as everywhere on the site, when that window is open to the public.
function Phrase({ figure, phrase, live }) {
  return live ? <GemExpression2029 phrase={phrase} value={figure.value} method={figure.method} /> : phrase;
}
function Total({ figure, phrase, live }) {
  return <strong className="gls29-total">{live ? <GemValue2029 phrase={phrase} value={figure.value} method={figure.method} /> : figure.value}</strong>;
}

const Letters = ({ text, lit = [], from = 0 }) => [...text].map((letter, i) => <i key={i} data-lit={lit.includes(from + i) || undefined}>{letter}</i>);

// What each explanation draws. The letters are decoration for a screen reader: the caption says the same in words.
const DRAW = {
  sum: ({ figure, live }) => <>
    <div className="gls29-cells" aria-hidden="true">
      {figure.from ? <span className="gls29-from"><b>{figure.from}</b></span> : null}
      {figure.cells.map(([text, value]) => <span key={text}><b>{text}</b><small>{value}</small></span>)}
    </div>
    <p className="gls29-equation"><Phrase figure={figure} phrase={figure.phrase} live={live} /> = <Total figure={figure} phrase={figure.phrase} live={live} /></p>
  </>,
  mirror: ({ figure, live }) => <>
    <div className="gls29-cells is-mirror" aria-hidden="true">{figure.pairs.map(([from, to]) => <span key={from}><b>{from}</b><b>{to}</b></span>)}</div>
    <p className="gls29-equation"><Phrase figure={figure} phrase={figure.phrase} live={live} /> = <Total figure={figure} phrase={figure.phrase} live={live} /></p>
  </>,
  row: ({ figure }) => <div className="gls29-row" aria-hidden="true" style={{ "--gls29-n": figure.letters.length }}>
    <Letters text={figure.letters} lit={figure.lit} />
    {figure.lit.slice(1).map(at => <small key={at} style={{ gridColumn: `${at - figure.step + 1} / ${at + 2}` }}>{figure.step}</small>)}
  </div>,
  matrix: ({ figure }) => <div className="gls29-matrix" aria-hidden="true" style={{ "--gls29-n": figure.rows[0].length }}>
    {figure.rows.map((row, i) => <Letters key={i} text={row} lit={figure.lit} from={i * row.length} />)}
  </div>,
  initials: ({ figure }) => <div className="gls29-initials" aria-hidden="true">
    <p>{figure.words.map(word => <span key={word}><b>{word[0]}</b>{word.slice(1)}</span>)}</p><strong>{figure.result}</strong>
  </div>,
  equal: ({ figure, live }) => <div className="gls29-equal">
    <span><Phrase figure={figure} phrase={figure.expressions[0]} live={live} /></span>
    <Total figure={figure} phrase={figure.expressions[0]} live={live} />
    <span><Phrase figure={figure} phrase={figure.expressions[1]} live={live} /></span>
  </div>,
  record: ({ figure }) => <dl className="gls29-record">{figure.rows.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>,
};

function Term({ term, open, onToggle, live }) {
  const Draw = DRAW[term.figure.kind], panel = `${term.id}-explanation`;
  return <>
    <h2 className="gls29-term"><button type="button" id={term.id} aria-expanded={open} aria-controls={open ? panel : undefined} onClick={() => onToggle(term.id)}>
      <span>{term.name}</span><small>{term.short}</small>
    </button></h2>
    {open ? <section className="gls29-panel" id={panel} aria-labelledby={term.id}>
      <figure><Draw figure={term.figure} live={live} /><figcaption>{term.figure.caption}</figcaption></figure>
      <p className="gls29-text">{term.text}</p>
      <Link className="r29-btn" to={term.link.href}>{term.link.label}</Link>
    </section> : null}
  </>;
}

export default function Glossary2029Page() {
  const location = useLocation(), navigate = useNavigate(), field = useRef(null);
  const number = useFeatureState("lock_number", { requireFlag: true }), live = !number.loading && number.publicState === "open";
  const [state, setState] = useState({ kind: "loading" }), [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState(() => String(location.state?.glossaryQuery || ""));

  useEffect(() => {
    applySeo({ title: "מילון מונחים", path: "/2029/glossary", description: "עשרה מונחים למי שמגיע לאתר בפעם הראשונה: גימטריה, מילוי, אתב״ש, דילוג, צופן, הצלבה, ממצא ועוד. הסבר קצר ודוגמה באותיות לכל מונח." });
  }, []);
  useEffect(() => {
    const leaving = new AbortController();
    readGlossary(GLOSSARY_URL, { signal: leaving.signal }).then(
      terms => { if (!leaving.signal.aborted) setState({ kind: "ready", terms }); },
      () => { if (!leaving.signal.aborted) setState({ kind: "error" }); });
    return () => leaving.abort();
  }, [attempt]);
  // The button of a retry is gone when the answer arrives, so the reader continues from the search.
  useEffect(() => { if (attempt && state.kind === "ready") field.current?.focus(); }, [attempt, state.kind]);

  const asked = location.hash.slice(1);
  const go = useCallback((hash, glossaryQuery) => navigate({ pathname: location.pathname, search: location.search, hash }, { replace: true, state: { ...location.state, glossaryQuery } }), [navigate, location]);
  const search = text => { setQuery(text); go(asked === "none" ? "" : location.hash, text); };
  const clear = () => { search(""); field.current?.focus(); };
  const retry = () => { setState({ kind: "loading" }); setAttempt(count => count + 1); };

  const terms = state.terms || [], found = findTerms(terms, query);
  // "#none" is a term the reader closed. With no choice yet, or a choice the search left out, the first term is open and shows what a press does.
  const openId = asked === "none" ? null : (found.find(term => term.id === asked) || found[0])?.id;
  const toggle = id => go(id === openId ? "#none" : `#${id}`, query);

  return <Sod2029Shell surface="world" introVariant="compact" symbol={<NavigationIcon2029 name="study" />}
    title="מילון מונחים" description="עשרה מונחים לביקור הראשון. לחצו על מונח לראות איך הוא עובד.">
    <div className="gls29 r29" dir="rtl" data-experience-surface="glossary" data-state={state.kind}>
      {state.kind === "loading" ? <FrameState kind="loading" title="טוענים את המילון" progress={{ compact: true, phase: "מביאים את המונחים", copy: { noRealPercent: "המונחים יופיעו כאן מיד כשיגיעו." } }} /> : null}
      {state.kind === "error" ? <FrameState kind="error" title="המילון לא נטען"
        action={<button type="button" className="r29-btn is-primary" onClick={retry}>לנסות שוב</button>}>בדקו את החיבור לאינטרנט ונסו שוב.</FrameState> : null}
      {state.kind === "ready" ? <>
        <div className="gls29-search" role="search">
          <div className="r29-field"><label htmlFor="gls29-query">חיפוש מונח</label>
            <input ref={field} id="gls29-query" className="r29-input" type="search" value={query} maxLength={40} autoComplete="off" enterKeyHint="search" placeholder="למשל דילוג" onChange={event => search(event.target.value)} /></div>
          <p className="r29-status" role="status">{!found.length ? "" : !query.trim() ? `${terms.length} מונחים` : found.length === 1 ? "נמצא מונח אחד" : `נמצאו ${found.length} מונחים`}</p>
        </div>
        {found.length ? <div className="gls29-terms" style={{ "--gls29-count": found.length }}>
          {found.map(term => <Term key={term.id} term={term} open={term.id === openId} onToggle={toggle} live={live} />)}
        </div> : <FrameState title={`המונח ״${query.trim()}״ לא נמצא במילון`}
          action={<button type="button" className="r29-btn" onClick={clear}>לכל המונחים</button>}>נסו מילה אחרת, או עברו על כל עשרת המונחים.</FrameState>}
      </> : null}
    </div>
  </Sod2029Shell>;
}
