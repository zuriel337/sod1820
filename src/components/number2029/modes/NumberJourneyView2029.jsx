import React from "react";
import StepArrow2029 from "../../experience2029/StepArrow2029.jsx";
import CanonicalVerseCards2029 from "../../experience2029/CanonicalVerseCards2029.jsx";
import { MethodSymbol } from "../../gematria2029/RoyalMethods2029.jsx";
import { publicLabelText } from "../../../lib/publicIdentity.js";
import { canonicalMethodPublicLabel } from "../../../lib/presentation/canonicalPresentation.js";
import { openRazielWithAnalysis, useNumberAnalysis } from "./numberAnalysisBridge2029.js";

// The journey view of one number (ZURIEL 24.12.2026): the stations in the order the creation lab set (מהות, שיטות, גילוי,
// מקור, ממצא, קשרים), built only from material this page already read. A station with nothing is not shown; a number with
// little material says so. It is not a journey engine: "צא למסע" goes through the page's existing research path.
const clean = (value) => String(value ?? "").trim();
const technical = /traffic_intelligence|^[0-9a-f-]{20,}$/i;
const titleOf = (item) => {
  const text = clean(publicLabelText(item?.title || item?.label || item?.name || item?.display_name || item?.summary));
  return text && !technical.test(text) ? (text.length > 90 ? text.slice(0, 89) + "…" : text) : "";
};
const unique = (items) => [...new Set(items.filter(Boolean))];
const fmt = (n) => (n == null ? "" : Number(n).toLocaleString("en-US"));
const methodName = (row) => row?.label || canonicalMethodPublicLabel({ method_key: row?.methodKey, display_label: row?.displayLabel });

// Back and forward between the stations (ZURIEL 25.12.2026), with the one shared arrow.
function toStation(event, step) {
  const at = event.currentTarget.closest("li"), next = step < 0 ? at?.previousElementSibling : at?.nextElementSibling;
  if (!next) return;
  next.scrollIntoView({ block: "center", behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  next.querySelector("button")?.focus({ preventScroll: true });
}

export default function NumberJourneyView2029({ root, expression, methodKey, value, methodRows = [], crossings = [], crossingsLoading,
  verses = [], verseCount = null, versesLoading, topics = [], findings = [], worlds = [], related = [], loading,
  onOpenSection, onSelectMethod, onOpenNumber, onOpenWorld, onOpenCipher, onContinue, journeyActive, shell, research }) {
  const answer = useNumberAnalysis(root);
  const methods = methodRows.filter((row) => row?.computedValue != null).slice(0, 6);
  const active = methodRows.find((row) => row?.methodKey === methodKey);
  const topicNames = unique(topics.map(titleOf)).slice(0, 4);
  const findingNames = unique(findings.map(titleOf)).slice(0, 3);
  const worldNames = unique(worlds.map((w) => clean(publicLabelText(w?.label)))).slice(0, 4);
  const relatedValues = unique(related.map((r) => r?.value).filter((v) => Number.isSafeInteger(v) && v !== root)).slice(0, 6);

  const stations = [
    { id: "mahut", name: "מהות", body: <p className="nm-big">{fmt(root)}{expression ? <span> · {expression}{value != null && value !== root ? " = " + fmt(value) + (active ? " (" + methodName(active) + ")" : "") : ""}</span> : null}</p>,
      action: ["לדף המספר", () => onOpenSection(null)] },
    methods.length && { id: "shita", name: "שיטות", body: <div className="nm-chips">{methods.map((row) => <button type="button" key={row.methodKey} aria-pressed={row.methodKey === methodKey}
      onClick={() => onSelectMethod(row)}><MethodSymbol methodKey={row.methodKey} /><span>{methodName(row)}</span><b>{fmt(row.computedValue)}</b></button>)}</div>,
      action: ["כל השיטות", () => onOpenSection("rf-calc")] },
    crossings.length && { id: "gilui", name: "גילוי", body: <ul>{crossings.slice(0, 4).map((c) => <li key={c.partner}><b>{c.partner}</b><span>{c.methods.length} שיטות משותפות</span></li>)}</ul>,
      action: ["להצלבות", () => onOpenSection("rf-cross")] },
    verses.length && { id: "makor", name: "מקור", body: <CanonicalVerseCards2029 rows={verses.slice(0, 2)} compact />,
      action: [verseCount ? "כל הפסוקים · " + fmt(verseCount) : "לפסוקים", () => onOpenSection("number-verses")] },
    (topicNames.length || findingNames.length) && { id: "mimtza", name: "ממצא", body: <ul>{[...topicNames, ...findingNames].slice(0, 5).map((t) => <li key={t}><b>{t}</b></li>)}</ul>,
      action: ["לחומר ולמקורות", () => onOpenSection("number-content-live")] },
    (worldNames.length || relatedValues.length) && { id: "kesher", name: "קשרים", body: <div className="nm-chips">
      {worldNames.map((name) => <button type="button" key={name} onClick={() => onOpenWorld()}>{name}</button>)}
      {relatedValues.map((v) => <button type="button" key={v} onClick={() => onOpenNumber(v)}><b>{fmt(v)}</b></button>)}</div>,
      action: ["לעולם המספר", () => onOpenWorld()] },
  ].filter(Boolean);
  const waiting = loading || crossingsLoading || versesLoading;

  return <section className="nm-journey" aria-labelledby="nm-journey-title" data-number-journey={root}>
    <header>
      <h2 id="nm-journey-title">מסע {fmt(root)}</h2>
      <p>{waiting ? "אוסף את התחנות מהחומר של הדף…" : stations.length >= 4 ? `${stations.length} תחנות מתוך החומר שנמצא` : `יש כרגע מעט חומר על ${fmt(root)}, ולכן ${stations.length === 1 ? "רק תחנה אחת" : `רק ${stations.length} תחנות`}`}</p>
    </header>
    <div className="nm-answer"><h3>{answer ? answer.label : "ניתוח בינה מלאכותית · רזיאל"}</h3>{answer ? <p>{answer.text.split(/\n+/)[0]}</p> : null}
      <button type="button" onClick={() => onOpenSection("rf-ai")}>{answer ? "לניתוח המלא" : "פתיחת הניתוח"}</button>
      {answer ? <button type="button" className="nm-raziel" onClick={() => openRazielWithAnalysis(shell, research, { root, expression, method: methodKey, value, answer })}>המשך עם רזיאל{shell?.razielLocked ? " · בבנייה" : ""}</button> : null}</div>
    <ol className="nm-path">{stations.map((s, i) => <li key={s.id} data-station={s.id}>
      <span className="nm-node" aria-hidden="true">{i + 1}</span>
      <div><h3>{s.name}</h3>{s.body}<button type="button" className="nm-go" onClick={s.action[1]}>{s.action[0]}</button>
        <nav className="nm-steps" aria-label="בין התחנות">
          <button type="button" disabled={!i} onClick={event => toStation(event, -1)}><StepArrow2029 to="previous" />{stations[i - 1]?.name || "ההתחלה"}</button>
          <button type="button" disabled={i === stations.length - 1} onClick={event => toStation(event, 1)}>{stations[i + 1]?.name || "הסוף"}<StepArrow2029 to="next" /></button>
        </nav></div>
    </li>)}</ol>
    <div className="nm-next">
      <button type="button" className="nm-primary" onClick={onContinue}>{journeyActive ? "המשך במסע" : "צא למסע"}</button>
      <button type="button" onClick={() => onOpenCipher?.()}>חיפוש בצופן התנ״כי</button>
    </div>
  </section>;
}
