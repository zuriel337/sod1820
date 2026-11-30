import React, { useEffect, useState } from "react";
import { numberPageHref } from "../../lib/research/numberPageAddress.js";
import { fetchGematriaMethodTrace } from "../../lib/research/gematriaTrace.js";

import "./royal2029.css";

const REGULAR_METHOD = "רגיל";

function AxisGematria({ expression, onSource }) {
  const [result, setResult] = useState(undefined);
  useEffect(() => {
    let active = true;
    fetchGematriaMethodTrace(REGULAR_METHOD, expression).then(finding => {
      if (active) setResult(finding);
    }).catch(() => { if (active) setResult(null); });
    return () => { active = false; };
  }, [expression]);

  const verified = result?.source.method === REGULAR_METHOD && result.subject.key === expression;
  const value = verified ? result.subject.value : null;
  return <>
    {verified ? <dl><dt>גימטריה · {result.source.method}</dt><dd><bdi>{value}</bdi></dd></dl>
      : result === undefined ? <p role="status">בודקים את הגימטריה במנוע…</p>
      : <p>תוצאת גימטריה מאומתת אינה זמינה.</p>}
    <div className="r29-btn-group">
      <a className="r29-btn is-quiet" href={numberPageHref(expression)} target="_blank" rel="noopener noreferrer">חישוב הביטוי בשיטות נוספות</a>
      {verified && <a className="r29-btn is-quiet" href={numberPageHref(value)} target="_blank" rel="noopener noreferrer">דף המספר {value}</a>}
      <button className="r29-btn is-quiet" type="button" onClick={onSource}>הצג את פסוק תחילת הציר</button>
    </div>
  </>;
}

export default function ElsAxisResearch2029({ state, pending, onSource }) {
  const axis = state?.verification?.state === "MATCH" && state.axis;
  const term = axis && state.term ? (state.termRaw || state.term).trim() : "";
  return <section id="els29-axis-view" className="els29-axis-research r29" aria-label="פעולות לציר">
    {term && !pending ? <>
      <h3><bdi>{term}</bdi></h3>
      <p>{state.scope === "tanakh" ? "תנ״ך" : "תורה"} · דילוג <bdi>{axis.skip}</bdi> · {axis.direction === "back" ? "לאחור" : "קדימה"}</p>
      <AxisGematria key={term} expression={term} onSource={onSource} />
    </> : <p>{pending ? "ממתינים לאימות הציר." : "בחרו מופע מאומת כדי לראות את הגימטריה ופעולות הציר."}</p>}
  </section>;
}
