import React, { useEffect, useId, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { heroCalculatorExpression2029, heroCalculatorHref2029, heroCalculatorRows2029 } from "../../lib/research/postHeroCalculator2029.js";
import "./postHeroCalculator2029.css";

// The calculator in a post's opening (ZURIEL, 10.12.2026). The nine methods come from the one engine the Home calculator already loads on typing;
// the full professional calculator is a link that carries the typed expression (?q=). The page itself is never embedded, and there is no second engine.
const T = Object.freeze({
  heading: "מחשבון גימטריה",
  label: "הקלד מילה או ביטוי",
  placeholder: "למשל: שלום",
  main: "ערך רגיל",
  other: "שיטות נוספות",
  pro: "לפתיחה במחשבון המקצועי המלא",
  note: "אין ערך בעברית להצגה. המחשבון המקצועי יודע לטפל גם בקלט אחר.",
});

function useFastPreview(needed) {
  const [build, setBuild] = useState(null);
  useEffect(() => {
    if (!needed || build) return undefined;
    let live = true;
    import("../../lib/research/calculator2029FastPreview.js")
      .then((module) => { if (live) setBuild(() => module.buildCalculator2029FastPreview); })
      .catch(() => {});
    return () => { live = false; };
  }, [needed, build]);
  return build;
}

export default function PostHeroCalculator2029() {
  const inputId = useId();
  const [text, setText] = useState("");
  const expression = heroCalculatorExpression2029(text);
  const build = useFastPreview(Boolean(expression));
  const rows = useMemo(() => heroCalculatorRows2029(build, text), [build, text]);
  const href = heroCalculatorHref2029(text);
  return (
    <section className="sod29-hero-calc" data-post-hero-calculator="gematria" aria-labelledby={`${inputId}-h`}>
      <h2 id={`${inputId}-h`} className="sod29-hero-calc-title">{T.heading}</h2>
      <label className="sod29-hero-calc-field" htmlFor={inputId}>
        <span className="sod29-hero-calc-label">{T.label}</span>
        <input id={inputId} className="sod29-hero-calc-input" type="text" dir="auto" inputMode="text" autoComplete="off" spellCheck="false"
          lang="he" maxLength={120} placeholder={T.placeholder} value={text} onChange={(event) => setText(event.target.value)} />
      </label>
      {rows.headline ? (
        <div className="sod29-hero-calc-result" aria-live="polite">
          <p className="sod29-hero-calc-main"><span>{T.main}</span><strong>{rows.headline.value}</strong></p>
          {rows.others.length ? (
            <ul className="sod29-hero-calc-others" aria-label={T.other}>
              {rows.others.map((row) => <li key={row.key}><span>{row.label}</span><b>{row.value}</b></li>)}
            </ul>
          ) : null}
        </div>
      ) : expression && build ? <p className="sod29-hero-calc-note" aria-live="polite">{T.note}</p> : null}
      <Link className="sod29-hero-calc-pro" to={href}>{T.pro} <span aria-hidden="true">←</span></Link>
    </section>
  );
}
