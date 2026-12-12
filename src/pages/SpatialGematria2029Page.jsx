import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import NavigationIcon2029 from "../components/experience2029/NavigationIcon2029.jsx";
import Sod2029Shell from "../components/experience2029/Sod2029Shell.jsx";
import { StageOperandContext, stageOperandFor2029 } from "../components/experience2029/GemOperand2029.jsx";
import SpatialMethodStage from "../components/gematria2029/SpatialMethodStage2029.jsx";
import WorldSpatialJourney from "../components/research/WorldSpatialJourney2029.jsx";
import { fetchNumberMethodProfile } from "../lib/research/numberCoreProjection.js";
import { fetchGematriaMethodTrace } from "../lib/research/gematriaTrace.js";
import { isVerifiedMethodTrace, projectGematriaTrace } from "../lib/research/gematriaTracePresentation.js";
import { getPublicResearchClient } from "../lib/research/researchViewMode.js";
import { discoveryModels, readSpatialAddress, spatialSurfaceHref } from "../lib/research/worldSpatialAddress2029.js";
import { ZVI_SPATIAL_WORLD } from "../lib/research/zviSpatialWorldProjection.js";
import { worldReturnLinkState } from "../lib/historyEntryMemory2029.js";
import "../components/experience2029/royal2029.css";
import "./spatialGematria2029.css";

const sample = "ישר גדי איזנקוט";
const methods = ["מסתתר", "רגיל"];
const structures = discoveryModels.map(slug => ZVI_SPATIAL_WORLD.cards.find(card => card.slug === slug));
const valid = text => text && text.length <= 80 && /^[א-ת\s]+$/.test(text) && /[א-ת]/.test(text);

async function readMethod(expression, methodKey, profile, client) {
  const row = profile.find(item => item.methodKey === methodKey && item.lifecycleActive);
  if (row?.computedValue == null) return null;
  const finding = await fetchGematriaMethodTrace(methodKey, expression, { client });
  const trace = finding?.projection?.dimensions?.trace;
  const props = { expression, methodKey, expectedValue: row.computedValue };
  if (!isVerifiedMethodTrace(trace, props)) return null;
  const model = projectGematriaTrace(trace, props);
  return model.state === "ready" ? { props, trace, model } : null;
}

// The desktop scene positions letters and SVG edges in one coordinate space.
// Move each whole word together, using only the trace indices, never user text.
function WordSpacing({ steps }) {
  if (steps.length < 2) return null;
  return <style>{steps.map((_, index) => `
    .sd-stage .sod29-spatial-method-stage__tension [data-node-id^="mistater-letter:${index}:"],
    .sd-stage .sod29-spatial-method-stage__tension [data-connector-id^="tension:${index}:"] {
      translate: calc(${steps.length - 1 - index} * var(--sd-word-gap)) 0;
    }`).join("")}</style>;
}

function Comparison({ expression, method, select }) {
  const [results, setResults] = useState(null);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let active = true;
    const client = getPublicResearchClient();
    fetchNumberMethodProfile(expression, { client }).then(profile =>
      Promise.all(methods.map(key => readMethod(expression, key, profile, client).catch(() => null)))
    ).then(rows => { if (active) setResults(rows); }, () => { if (active) setResults([]); });
    return () => { active = false; };
  }, [expression, attempt]);
  const current = results?.[methods.indexOf(method)];
  const words = current?.model.groups;
  const sceneSteps = method === "מסתתר" ? current?.trace.steps : null;
  return <>
    <div className="r29 r29-btn-group sd-methods" role="group" aria-label="שיטות לאותו ביטוי">
      {methods.map((key, index) => <button type="button" key={key}
        className={method === key ? "r29-btn is-primary" : "r29-btn"}
        aria-pressed={method === key} onClick={() => select(key)}>
        <span className="sd-method-label">{key}</span>
        <span className="sd-method-value">
          <NavigationIcon2029 name={key === "רגיל" ? "hash" : "scan-line"} size={20} />
          <strong>{results?.[index]?.trace.result ?? "—"}</strong>
        </span>
      </button>)}
    </div>
    <div className="sd-stage" style={{ "--sd-breaks": (sceneSteps?.length || 1) - 1 }} aria-live="polite">
      {!results ? <p role="status">טוען את חישובי הביטוי…</p> : current ?
        <StageOperandContext.Provider value={stageOperandFor2029(expression)}>
          {sceneSteps && <WordSpacing steps={sceneSteps} />}
          {words.length > 1 && words.every(word => word.subtotal != null) &&
            <div className="sd-sum"><bdi dir="ltr">{words.map(word => word.subtotal).join(" + ")} = <strong>{current.trace.result}</strong></bdi></div>}
          <SpatialMethodStage key={method} {...current.props} trace={current.trace} />
        </StageOperandContext.Provider>
        : <p role="status">לא התקבל חישוב מאומת לשיטה זו. <button className="sod29-action"
          onClick={() => { setResults(null); retry(n => n + 1); }}>ניסיון נוסף</button></p>}
    </div>
  </>;
}

export default function SpatialGematria2029Page() {
  const input = useRef(null);
  const journey = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(location.search);
  const expression = valid(params.get("phrase")) ? params.get("phrase").trim().replace(/\s+/g, " ") : sample;
  const method = methods.includes(params.get("method")) ? params.get("method") : methods[0];
  const card = structures.find(item => readSpatialAddress(location, item.slug, item.operations.length));
  const href = location.pathname + location.search + location.hash;
  function calculate(phrase, key) {
    params.set("phrase", phrase);
    params.set("method", key);
    navigate({ search: params.toString(), hash: location.hash }, { state: location.state, preventScrollReset: true });
  }
  // A route may point at an operation that mounts only after the anonymous
  // evidence reader finishes. Wait for the active model, not a fixed delay.
  useEffect(() => {
    if (!card) return;
    const root = journey.current;
    const anchor = location.hash.slice(1);
    const reveal = () => {
      const target = document.getElementById(anchor);
      if (!target || !root.contains(target)) return false;
      target.scrollIntoView({ block: "start" });
      return true;
    };
    if (reveal()) return;
    const observer = new MutationObserver(() => { if (reveal()) observer.disconnect(); });
    observer.observe(root, { childList: true, subtree: true });
    const timeout = window.setTimeout(() => observer.disconnect(), 10000);
    return () => { observer.disconnect(); window.clearTimeout(timeout); };
  }, [card, location.hash]);

  return <Sod2029Shell surface="world" wide title="גימטריה מרחבית" introVariant="none">
    <div className="sd-discovery" dir="rtl">
      <header>
        <h1>מרחב הגילוי</h1>
        <nav aria-label="מסלולי גילוי">
          <Link to={spatialSurfaceHref(location, card?.slug, true)} state={location.state}>
            <NavigationIcon2029 name="shapes" size={20} /> מבנים בעולם
          </Link>
          <a className="sd-skip" href="#discovery-structures" onClick={event => {
            event.preventDefault();
            journey.current.focus();
          }}>מבני צבי ↓</a>
        </nav>
      </header>
      <form key={`form:${expression}`} onSubmit={event => {
        event.preventDefault();
        const text = event.currentTarget.elements.expression.value.trim().replace(/\s+/g, " ");
        if (valid(text)) calculate(text, method);
      }}>
        <input ref={input} aria-label="ביטוי בעברית" name="expression" required maxLength={80} pattern="[א-ת ]*[א-ת][א-ת ]*"
          title="אותיות עבריות ורווחים" defaultValue={expression} />
        <button className="sod29-action primary">חישוב</button>
      </form>
      <Comparison key={expression} expression={expression} method={method} select={key => calculate(expression, key)} />
      <section id="discovery-structures" ref={journey} tabIndex={-1} className="sd-journey" aria-label="מחקר מרחבי">
        <h2>מהאות אל הצורה</h2>
        <p>במחקר של צבי אפשר לעקוב אחר ערכי המילים על פני מבנה גאומטרי.</p>
        <nav aria-label="בחירת מבנה">{structures.map(item =>
          <Link key={item.slug} className="sod29-action" state={location.state} to={spatialSurfaceHref(location, item.slug)}
            aria-current={item === card ? "true" : undefined}>{item.form} · {item.value}</Link>)}</nav>
        {card && <article key={card.slug} id={"spatial-" + card.slug}>
          <h3>{card.title}</h3>
          <details><summary>בדיקת מילים בחישוב רגיל</summary>
            {card.gematria.map(([word]) => <button className="sod29-action" key={word} onClick={() => {
              calculate(word, "רגיל");
              input.current.focus();
            }}>{word}</button>)}
          </details>
          <WorldSpatialJourney card={card} publicClient={getPublicResearchClient()}
            state={readSpatialAddress(location, card.slug, card.operations.length)} />
          <details><summary>המקור · {card.source.contributor}</summary>
            {card.source.locators.map(item => <p key={item.ref}><Link to={item.href} state={worldReturnLinkState(href)}>
              {item.exact ? "להופעה בספריית צבי" : "לספריית צבי"} · <bdi>{item.ref}</bdi></Link></p>)}
          </details>
          {card.interpretation && <details><summary>פרשנות המקור</summary><p>{card.interpretation}</p></details>}
          <Link className="sod29-action" state={location.state} to={spatialSurfaceHref(location, card.slug, true)}>להמשך המסלול בעולם</Link>
        </article>}
      </section>
    </div>
  </Sod2029Shell>;
}
