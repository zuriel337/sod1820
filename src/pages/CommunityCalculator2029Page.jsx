import { buildCalculatorSavedEntity, matchingSavedCalculatorPhrase } from "../lib/research/calculatorSavedEntity2029.js";
import { MethodSymbol } from "../components/gematria2029/RoyalMethods2029.jsx";
import React, { createContext, Fragment, lazy, Suspense, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import CommunityCalculatorPage from "./CommunityCalculatorPage.jsx";
import CalculatorWordsBar2029 from "../components/gematria2029/CalculatorWordsBar2029.jsx";
import Sod2029Shell from "../components/experience2029/Sod2029Shell.jsx";
import NavigationIcon2029 from "../components/experience2029/NavigationIcon2029.jsx";
import HumanDateInput from "../components/HumanDateInput.jsx";
import ShareActions from "../components/ShareActions.jsx";
import { useAuth } from "../lib/AuthContext.jsx";
import { supabase } from "../lib/supabase.js";
import { storedAccount } from "../lib/keepTyping2029.js";
import { useResearch } from "../lib/research/ResearchProvider.jsx";
import { actionAccess2029 } from "../lib/actionAccess2029.js";
import { canonicalMethodPublicLabel } from "../lib/presentation/canonicalPresentation.js";
import { applySeo } from "../lib/seo.js";
import {
  selectCommunityCalculatorResult, communityCalculatorHref, communityCalculatorNumberNavigation,
  communityCalculatorArrival, communityCalculatorKeep, communityCalculatorReturnHref,
} from "../lib/research/communityCalculatorContinuity2029.js";
import {
  COMMUNITY_CALCULATOR_EXPLAINER, COMMUNITY_CALCULATOR_FAQ, COMMUNITY_CALCULATOR_PATH, COMMUNITY_CALCULATOR_SEO, communityCalculatorJsonLd,
} from "../lib/research/communityCalculatorSeo2029.js";
import { COMMUNITY_CALCULATOR_METHODS, communityPairExpression, communityPairMeetings } from "../lib/research/communityCalculatorEquals2029.js";
import "../components/experience2029/royal2029.css";
import "./communityCalculator2029.css";
import { GemExpression2029, GemValue2029 } from "../components/experience2029/GemOperand2029.jsx";
import { PrivateSearch } from "../components/gematria2029/CalculatorPrivate337.jsx";

// Speed Law: the save control is a secondary tool; it loads only when a saved entity exists (337, 17.12.2026).
const PersonalSaveButton2029 = lazy(() => import("../components/userCenter/PersonalSaveButton2029.jsx"));
const Continuation = createContext(null);
// "למי אתם שווים?" loads when there is a result to show it for (Speed Law: the calculator opens without it).
const CommunityEqualsCard2029 = lazy(() => import("../components/gematria2029/CommunityEqualsCard2029.jsx"));
// "מה השם אומר?" — name reading by phrases of the same value (click-only AI, behind the same action lock as the AI button below). Lazy: the calculator opens without it.
const CalculatorNameAnalysis2029 = lazy(() => import("../components/gematria2029/CalculatorNameAnalysis2029.jsx"));
const CORE_METHODS = COMMUNITY_CALCULATOR_METHODS;
const MODES = [
  ["name", "שם או ביטוי", "number"],
  ["compare", "שני שמות", "research"],
  ["baby", "שם לתינוק", "community"],
  ["date", "תאריך עברי", "now"],
];

function NumberLink({ value, expression, method = "רגיל", children, className = "", ...props }) {
  const continuation = useContext(Continuation);
  const destination = communityCalculatorNumberNavigation({ value, expression, method,
    returnHref: continuation.returnHref, current: continuation.research.context });
  if (!destination) return <span className={className}>{children}</span>;
  return <Link {...props} className={className} to={destination.href} state={{ sodResearchIntent: "continue" }}
    onClick={event => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      continuation.research.setResearchContext?.(destination.context);
    }}>{children}</Link>;
}

function DateField({ value, onChange, afterSunset, onAfterSunset, label = "תאריך לידה לועזי" }) {
  return <fieldset className="sod29-community-calc-date-field">
    <legend>{label}</legend>
    <HumanDateInput value={value} onChange={onChange} disableFuture />
    <label className="sod29-community-calc-check">
      <input type="checkbox" checked={afterSunset} onChange={event => onAfterSunset(event.target.checked)} />
      <span>אחרי השקיעה — היום העברי הבא</span>
    </label>
  </fieldset>;
}

// Four methods and no more (ZURIEL 20.11.2026). Every other method is in the professional calculator, opened with the same expression.
function MethodResults({ expression, result, selectedMethod, onSelect, comparison }) {
  const rows = CORE_METHODS.map(key => result.all.find(row => row.key === key)).filter(Boolean);
  const selected = rows.find(row => row.key === selectedMethod || canonicalMethodPublicLabel(row.key) === selectedMethod);
  return <section className="sod29-community-calc-methods" aria-label={`שיטות החישוב של ${expression}`}>
    <header className="sod29-community-calc-section-heading">
      <h2>ארבע השיטות המרכזיות</h2>
      <Link className="sod29-community-calc-text-button" to={`/gematria?q=${encodeURIComponent(expression)}`} state={{ calculatorMethod: selected?.key }}>כל השיטות במחשבון המקצועי ←</Link>
    </header>
    <div className="sod29-community-calc-method-grid">
      {rows.map(row => {
        const other = comparison?.all.find(item => item.key === row.key);
        return <div key={row.key} data-rf-method={row.key} className={`sod29-community-calc-method${row === selected ? " is-selected" : ""}`}>
          <button type="button" aria-pressed={row === selected} onClick={() => onSelect(row.key)}>
            <MethodSymbol methodKey={row.key} />
            <span>{canonicalMethodPublicLabel(row.key)}</span>
            <strong className="sod29-community-calc-number">{row.value}</strong>
            {other && <span className="sod29-community-calc-comparison-value">מול <b className="sod29-community-calc-number">{other.value}</b>{other.value === row.value ? " · שווים" : ""}</span>}
            <small>{row.sub}</small>
          </button>
          <NumberLink value={row.value} expression={expression} method={row.key}>למספר ולביטוי ←</NumberLink>
        </div>;
      })}
    </div>
  </section>;
}

function RelatedPhrases({ phrases, value }) {
  if (!phrases.length) return null;
  return <section className="sod29-community-calc-related" aria-label="ביטויים באותו ערך">
    <h3>נפגשים באותו מספר</h3>
    <p>ביטויים שפורסמו במאגר ושווים בגימטריה רגילה.</p>
    <div className="sod29-community-calc-chips">
      {phrases.slice(0, 8).map(phrase => <NumberLink key={phrase.phrase} value={value} expression={phrase.phrase}>{phrase.phrase}</NumberLink>)}
    </div>
  </section>;
}

function BabyNames({ model }) {
  const { names, analyzed, fam, heb } = model;
  return <div className="sod29-community-calc-baby">
    <section className="sod29-community-calc-panel">
      <div className="sod29-community-calc-section-heading"><h2>איזה שם תרצו לגלות?</h2></div>
      <p>בדקו עד שלושה שמות. הקשרים מוצגים להשוואה, והבחירה נשארת שלכם.</p>
      <div className="sod29-community-calc-name-fields">
        {names.map((name, index) => <label key={index}>שם {index + 1}
          <input value={name} dir="auto" maxLength={500} onChange={event => model.setName(index, event.target.value)} placeholder="שם בעברית" />
        </label>)}
      </div>
      {names.length < 3 && <button type="button" className="sod29-community-calc-text-button" onClick={model.addName}>+ הוספת שם להשוואה</button>}
      <button type="button" className="sod29-community-calc-context-button" aria-expanded={model.showCtx} onClick={() => model.setShowCtx(!model.showCtx)}>
        <span>שם משפחה ותאריך לידה</span><span>{model.showCtx ? "סגירה −" : "הוספה +"}</span>
      </button>
      {model.showCtx && <div className="sod29-community-calc-family">
        <label>שם המשפחה<input value={model.family} dir="auto" maxLength={500} onChange={event => model.setFamily(event.target.value)} placeholder="לא חובה" /></label>
        <DateField value={model.bDate} onChange={model.setBDate} afterSunset={model.afterSunset} onAfterSunset={model.setAfterSunset} />
        {heb && <p className="sod29-community-calc-date-summary"><time dateTime={model.bDate}>{model.bDate}</time><span>{heb.pretty}</span><b className="sod29-community-calc-number">{heb.value}</b></p>}
      </div>}
    </section>
    <div className="sod29-community-calc-baby-results">
      {analyzed.map((item, index) => {
        if (!item) return null;
        const matches = fam ? item.all.filter(row => fam.all.some(other => other.key === row.key && other.value === row.value)) : [];
        const phrases = model.phraseMap[item.value] || [];
        return <article className="sod29-community-calc-panel" key={index}>
          <h2>{item.name}</h2>
          <div className="sod29-community-calc-baby-core">
            {item.core.map(row => <NumberLink key={row.key} value={row.value} expression={item.name} method={row.key}>
              <MethodSymbol methodKey={row.key} />
              <span>{canonicalMethodPublicLabel(row.key)}</span><strong className="sod29-community-calc-number">{row.value}</strong>
            </NumberLink>)}
          </div>
          {fam && <p>שם המשפחה <b><GemExpression2029 phrase={fam.name} value={fam.value} method="רגיל">{fam.name}</GemExpression2029></b>: <b className="sod29-community-calc-number"><GemValue2029 value={fam.value} phrase={fam.name} method="רגיל">{fam.value}</GemValue2029></b> בגימטריה רגילה.</p>}
          {matches.length > 0 && <p>השם ושם המשפחה שווים ב{matches.length === 1 ? "שיטה" : "שיטות"}: {matches.map(row => canonicalMethodPublicLabel(row.key)).join(" · ")}.</p>}
          {heb?.value === item.value && <p>השם ותאריך הלידה העברי שווים בגימטריה רגילה.</p>}
          {item.geula && <p><NumberLink value={item.geula.num} expression={item.name} method={item.geula.method}>{item.geula.meaning} · <b className="sod29-community-calc-number">{item.geula.num}</b></NumberLink></p>}
          <RelatedPhrases phrases={phrases.filter(phrase => phrase.phrase !== item.name)} value={item.value} />
          <NumberLink className="sod29-community-calc-button" value={item.value} expression={item.name}>המשך עם השם {item.name} ←</NumberLink>
        </article>;
      })}
    </div>
  </div>;
}

// Loaded on demand, like SiteSearch2029/ResearchProvider: the measurement transport stays
// out of this route's static graph (cost vs a static import measured at ~7 B gzip, 20.11.2026).
const recordCommunity = action => void import("../lib/siteActivity2029.js")
  .then(m => m.recordSiteActivity(action, { section: "calculator_community" })).catch(() => {});
const recordCommunityCompute = () => recordCommunity("compute");
// Private search wall (ZURIEL 21.11.2026): loaded on demand; admin-only, never public. Settles in the module.
import { draftPrivacy } from "../lib/privacyHold.js";
const logSearch = (...args) => void import("../lib/searchLog2029.js").then(m => m.logSearch2029(...args)).catch(() => {});

function CalculatorExperience({ model, arrival, location }) {
  const initialState = arrival.state;
  const research = useResearch();
  const { state, r1, r2 } = model;
  const mode = state.babyMode ? "baby" : state.dateMode ? "date" : state.compare ? "compare" : "name";
  const claimStillApplies = state.name1 === initialState.name1 && state.method === initialState.method;
  // Only the four community methods are selectable here; a link that names another method gets the existing "not available here" notice.
  const communityRows = useMemo(() => COMMUNITY_CALCULATOR_METHODS.map(key => (r1?.all || []).find(row => row.key === key)).filter(Boolean), [r1]);
  const selection = selectCommunityCalculatorResult(communityRows, state.method, claimStillApplies ? initialState.resultRaw : "");
  const selected = selection.row;
  // No comparison, dates, annotations or other private form fields enter the saved expression.
  const saveSelection = mode === "name" && !model.actionsLocked && selected && !r2 ? {
    expression: state.name1, methodKey: selected.key, methodLabel: canonicalMethodPublicLabel(selected.key), resultValue: selected.value,
  } : null;
  const savedEntity = saveSelection && buildCalculatorSavedEntity(saveSelection, matchingSavedCalculatorPhrase(saveSelection, research.saved));
  const second = r2?.all.find(row => row.key === selected?.key);
  const nameReadingMethods = useMemo(() => communityRows.map(row => ({ methodKey: row.key, label: canonicalMethodPublicLabel(row.key), computedValue: row.value })), [communityRows]);
  const signature = JSON.stringify(state);
  const arrivalState = useRef(signature);
  const [back] = useState(() => arrival.back || Math.random().toString(36).slice(2, 12).padEnd(10, "0"));
  const returnHref = communityCalculatorReturnHref(back);
  const hash = location.hash || "";
  const address = COMMUNITY_CALCULATOR_PATH + arrival.search + hash;

  useLayoutEffect(() => {
    const form = signature === arrivalState.current ? { ...initialState, ...state, resultRaw: initialState.resultRaw } : state;
    // Nothing is written before the account is known: a form must not be kept under the wrong owner, nor a kept one be overwritten.
    if (arrival.owner !== undefined) communityCalculatorKeep(window, back, form, arrival.fromLink, address, arrival.owner);
  }, [signature]); // eslint-disable-line react-hooks/exhaustive-deps

  // A shared link carries names only when the person asks for it here; any edit withdraws it.
  const [namesFor, setNamesFor] = useState("");
  if (namesFor && namesFor !== signature) setNamesFor("");
  const withNames = namesFor === signature;
  const shareHref = withNames ? communityCalculatorHref({ pathname: COMMUNITY_CALCULATOR_PATH, search: arrival.search, hash }, state, selected?.value) : address;

  // #1461: ONE canonical compute per settled expression the visitor changed (same 650ms settle as
  // the phrase lookup). The arrival/share state is not a new computation (TI v9). Content-free.
  const arrivalNames = useRef([initialState.name1, initialState.name2]);
  // Typing is its own metric: one per editing burst (like Calculator2029Page), never per keystroke;
  // the burst ends when the expression settles into a compute.
  const typingBurst = useRef(false);
  // A name brought back by the return was typed under a choice this page no longer knows: it and its edits stay out until a new start.
  const [[field1, field2]] = useState(() => [initialState.name1, initialState.name2].map(name => draftPrivacy(arrival.restored ? name : "")));
  useEffect(() => {
    if (state.name1 === arrivalNames.current[0] && state.name2 === arrivalNames.current[1]) return;
    if (!typingBurst.current) { typingBurst.current = true; recordCommunity("typing"); }
  }, [state.name1, state.name2]);
  useEffect(() => {
    if (!r1 || state.name1 === arrivalNames.current[0]) return undefined;
    const t = setTimeout(() => { typingBurst.current = false; recordCommunityCompute(); }, 650);
    return () => clearTimeout(t);
  }, [state.name1, r1?.value]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!r2 || state.name2 === arrivalNames.current[1]) return undefined;
    const t = setTimeout(() => { recordCommunityCompute(); }, 650);
    return () => clearTimeout(t);
  }, [state.name2, r2?.value]); // eslint-disable-line react-hooks/exhaustive-deps

  // A typed name is not recorded. Its content goes to the existing search log only when the person acts on its result.
  const used = useRef(new Set());
  function noteUse(event) {
    const target = event.target;
    if (!target?.closest?.("a,button") || !target.closest("#result,.sod29-community-calc-methods,.sod29-community-calc-compat,.sod29-community-calc-equals,.sod29-community-calc-related")) return;
    [[field1, state.name1, r1, arrivalNames.current[0]], [field2, state.name2, r2, arrivalNames.current[1]]].forEach(([field, name, result, arrived]) => {
      const key = field.stamp + ":" + name;
      if (!result || name === arrived || used.current.has(key)) return;
      used.current.add(key);
      logSearch(name, result.value, "gematria", { since: field.stamp });
    });
  }

  useEffect(() => {
    // A link that arrived with inputs stays out of the index, with the same public policy as api/og.js.
    applySeo({ title: COMMUNITY_CALCULATOR_SEO.title, description: COMMUNITY_CALCULATOR_SEO.description,
      path: COMMUNITY_CALCULATOR_PATH, noindex: arrival.fromLink, follow: true });
  }, [arrival.fromLink]);

  function chooseMode(next) {
    model.setBabyMode(next === "baby");
    model.setDateMode(next === "date");
    model.setCompare(next === "compare");
  }
  const origin = typeof window === "undefined" ? "https://sod1820.co.il" : window.location.origin;
  const shareTitle = !withNames ? "מחשבון הקהילה" : state.babyMode ? "שמות, משפחה ותאריך — מחשבון הקהילה"
    : state.dateMode && model.heb ? `${model.heb.pretty} — מחשבון הקהילה`
      : selected ? `${state.name1} · ${canonicalMethodPublicLabel(selected.key)} · ${selected.value}` : "מחשבון הקהילה";

  return <Continuation.Provider value={{ returnHref, research }}>
    <main className="sod29-community-calc r29" dir="rtl" onClickCapture={noteUse}>
      <header className="sod29-community-calc-hero">
        <span className="sod29-community-calc-eyebrow">מחשבון הקהילה · שמות ותאריכים</span>
        <h1>{COMMUNITY_CALCULATOR_SEO.heading}</h1>
        {!state.babyMode && <div className="sod29-community-calc-input-panel">
          <div className="sod29-community-calc-name-fields">
            <label htmlFor="community-calculator-name">{state.compare ? "השם הראשון" : "שם, מילה או ביטוי"}
              <input id="community-calculator-name" value={state.name1} dir="auto" maxLength={500} autoComplete="off" spellCheck="false"
                placeholder="למשל: אור, אהבה, שלום" onChange={event => { field1.type(event.target.value); model.setName1(event.target.value); }} />
            </label>
            {state.compare && <label htmlFor="community-calculator-other">השם השני
              <input id="community-calculator-other" value={state.name2} dir="auto" maxLength={500} autoComplete="off"
                placeholder="שם נוסף להשוואה" onChange={event => { field2.type(event.target.value); model.setName2(event.target.value); }} />
            </label>}
          </div>
          <div className="sod29-community-calc-input-note"><span>החישוב מתעדכן בזמן ההקלדה</span>
            <button type="button" className="sod29-community-calc-text-button" onClick={() => { field1.submit(model.daily.word); model.setName1(model.daily.word); }}>נסו את המילה ״{model.daily.word}״</button>
          </div>
          <PrivateSearch />
          {state.name1.trim() && !r1 && <p role="status">הזינו אותיות בעברית כדי לחשב גימטריה.</p>}
        </div>}
        <p className="sod29-community-calc-hook">{COMMUNITY_CALCULATOR_SEO.hook}</p>
        <div className="r29-rule" aria-hidden="true">◆</div>
      </header>
      <div className="sod29-community-calc-modes" role="group" aria-label="בחירת כלי במחשבון הקהילה">
        {MODES.map(([key, label, icon]) => <button type="button" key={key} aria-pressed={mode === key} onClick={() => chooseMode(key)}>
          <span className="r29-medal" aria-hidden="true"><NavigationIcon2029 name={icon} size={20} /></span><span>{label}</span>
        </button>)}
      </div>

      {state.babyMode ? <>
        {initialState.invalidBirthDate && !state.baby?.bDate && <p role="status" className="sod29-community-calc-notice">תאריך הלידה בקישור אינו תקין. הזינו יום, חודש ושנה כדי לחשב אותו.</p>}
        {model.babyTool}
      </> : <>
        {/* The same words bar as the main calculator (word of the day + words visitors recently calculated), from the one public activity
            reader of #1462; it replaces the activity square on this page (ZURIEL 20.11.2026). A pick fills the first name. */}
        {!state.dateMode && <CalculatorWordsBar2029 currentExpression={state.name1} onPick={word => { field1.submit(word); model.setName1(word); }} />}
        {state.dateMode && <section className="sod29-community-calc-panel sod29-community-calc-date">
          <h2>המספר של התאריך העברי</h2><p>הזינו תאריך לועזי. אחרי השקיעה, התאריך העברי מתקדם ביום אחד.</p>
          <DateField value={state.gDate} onChange={model.setGDate} afterSunset={state.afterSunset} onAfterSunset={model.setAfterSunset} />
          {initialState.invalidDate && !state.gDate && <p role="status">התאריך בקישור אינו תקין. הזינו יום, חודש ושנה.</p>}
          <div aria-live="polite">
            {model.hebBusy ? <p>מחשב את התאריך העברי…</p> : model.heb && <div className="sod29-community-calc-date-result">
              <time dateTime={state.gDate}>{state.gDate}</time><h3>{model.heb.pretty}</h3>
              <NumberLink className="sod29-community-calc-date-number" value={model.heb.value} expression={model.heb.clean}>
                <strong className="sod29-community-calc-number">{model.heb.value}</strong><span>למספר ולתאריך ←</span>
              </NumberLink>
              <button type="button" className="sod29-community-calc-button" onClick={() => { field1.submit(model.heb.clean); model.setName1(model.heb.clean); model.setSelectedMethod("רגיל"); chooseMode("name"); }}>חישוב התאריך בכל השיטות</button>
            </div>}
          </div>
        </section>}

        {r1 && <>
          {selection.unavailable && <p className="sod29-community-calc-notice" role="status">השיטה ״{state.method}״ שבקישור אינה זמינה במחשבון הזה. בחרו אחת מהשיטות המוצגות כדי להמשיך.</p>}
          {selection.mismatch && <p className="sod29-community-calc-notice" role="status">התוצאה שבקישור אינה תואמת לחישוב. מוצגת כאן התוצאה המחושבת עבור השם והשיטה שנבחרו.</p>}
          {selected && <section id="result" className="sod29-community-calc-result" aria-label="תוצאת החישוב">
            <div><span className="sod29-community-calc-eyebrow">{canonicalMethodPublicLabel(selected.key)}</span><h2>{state.name1}</h2>
              <NumberLink value={selected.value} expression={state.name1} method={selected.key} className="sod29-community-calc-result-link">
                <strong className="sod29-community-calc-number">{selected.value}</strong><span>למספר ולביטוי ←</span>
              </NumberLink>
            </div>
            {second && <div><span className="sod29-community-calc-eyebrow">{canonicalMethodPublicLabel(second.key)}</span><h2>{state.name2}</h2>
              <NumberLink value={second.value} expression={state.name2} method={second.key} className="sod29-community-calc-result-link">
                <strong className="sod29-community-calc-number">{second.value}</strong><span>למספר ולביטוי ←</span>
              </NumberLink>
            </div>}
          </section>}
          {/* Name reading (ZURIEL 18.12.2026): opened to the public on its own, right after the result. It is NOT behind actionsLocked: that lock still closes the
              general AI analysis and saving. The worker admits only the name-reading request shape; quotas, budget and entitlement stay in ai-analyze. Click-only, zero calls on render. */}
          {mode === "name" && !r2 && selected && <Suspense fallback={null}><CalculatorNameAnalysis2029 variant="community" surface="community-calculator"
            expression={state.name1.trim()} selection={{ methodKey: selected.key, methodLabel: canonicalMethodPublicLabel(selected.key), resultValue: selected.value }} methods={nameReadingMethods} /></Suspense>}
          {!r2 && selected && <Suspense fallback={null}><CommunityEqualsCard2029 key={state.name1.trim() + "::" + selected.key} name={state.name1.trim()} row={selected} NumberLink={NumberLink} /></Suspense>}
          {r2 && (() => {
            // Two names: where they meet, counted in the community's four methods from the engine's rows; then what they are worth together.
            const meetings = communityPairMeetings(r1.all, r2.all);
            const pairExpression = communityPairExpression(state.name1, state.name2);
            return <>
              <section id="comparison" className="sod29-community-calc-panel sod29-community-calc-compat" data-pair-meetings={meetings.meet.length}>
                <h2><span className="sod29-community-calc-number">{meetings.meet.length}</span> מתוך <span className="sod29-community-calc-number">{meetings.total}</span> שיטות נפגשות</h2>
                <p>{meetings.meet.length ? meetings.meet.map(key => canonicalMethodPublicLabel(key)).join(" · ") : "בארבע השיטות האלה לשמות אין ערך זהה. ביחד הם עדיין שווים משהו:"}</p>
              </section>
              {pairExpression && <Suspense fallback={null}><CommunityEqualsCard2029 key={"pair::" + pairExpression} name={pairExpression}
                row={{ key: "רגיל", value: r1.value + r2.value }} pair={{ first: state.name1.trim(), second: state.name2.trim() }} NumberLink={NumberLink} /></Suspense>}
            </>;
          })()}
          {savedEntity ? <Suspense fallback={null}><PersonalSaveButton2029 key={savedEntity.id} entity={savedEntity} /></Suspense> : null}
          <MethodResults expression={state.name1} result={r1} selectedMethod={selected?.key || state.method} onSelect={model.setSelectedMethod} comparison={r2} />
          {r2 && <RelatedPhrases phrases={model.discoveries} value={r1.value} />}
        </>}
        {!r1 && !state.dateMode && <div className="sod29-community-calc-empty"><NavigationIcon2029 name="number" size={32} /><h2>מתחילים בשם אחד</h2><p>רגיל, מילוי, מסתתר וכל שיטות החישוב של המחשבון מחכות כאן.</p></div>}
      </>}

      {/* Structured data for the bare address only (a query string can carry a private name and is kept out of the index). It is rendered here,
          not by the server: the route SEO gate keeps the server-merged document's structured data to the home identity, and Google reads
          JSON-LD from the rendered page. The questions are the visible questions below (one list). */}
      {!arrival.fromLink && <script type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(communityCalculatorJsonLd()).replace(/</g, "\\u003c") }} />}
      <section className="sod29-community-calc-about" aria-labelledby="community-calculator-about">
        <h2 id="community-calculator-about">{COMMUNITY_CALCULATOR_SEO.introHeading}</h2>
        <p>{COMMUNITY_CALCULATOR_SEO.lead}</p>
        <h2>{COMMUNITY_CALCULATOR_EXPLAINER.heading}</h2>
        {COMMUNITY_CALCULATOR_EXPLAINER.paragraphs.map(text => <p key={text}>{text}</p>)}
        <h2 id="community-calculator-faq">שאלות נפוצות על מחשבון הגימטריה</h2>
        <div className="sod29-community-calc-faq">
          {COMMUNITY_CALCULATOR_FAQ.map(({ q, a }) => <article key={q}><h3>{q}</h3><p>{a}</p></article>)}
        </div>
      </section>

      <footer className="sod29-community-calc-footer">
        <section aria-label="שיתוף המחשבון" className="sod29-community-calc-share">
          <div><h2>ממשיכים מאותה נקודה</h2><p>{withNames ? "הקישור כולל את השמות, השיטה והתאריך שהזנתם." : "הקישור מוביל למחשבון, בלי שמות ותאריכים."}</p>
            <label className="sod29-community-calc-check"><input type="checkbox" checked={withNames} onChange={event => setNamesFor(event.target.checked ? signature : "")} /><span>לצרף לקישור את השמות והתאריך</span></label></div>
          <ShareActions type="calculator" sourceSurface="community-calculator" url={origin + shareHref} title={shareTitle} channels={["native", "whatsapp", "copy"]} force />
        </section>
        {model.actionsLocked ? <p className="sod29-community-calc-availability">חישוב, שיתוף וקריאת השם זמינים. ניתוח AI כללי ושמירה אינם זמינים כאן כרגע.</p>
          : r1 && !state.babyMode ? <div className="sod29-community-calc-ai">
            <button type="button" className="sod29-community-calc-button" disabled={model.aiBusy} onClick={() => model.runAi()}>{model.aiBusy ? "מכין ניתוח…" : "ניתוח AI של השם"}</button>
            {model.aiText && <p>{model.aiText}</p>}
          </div> : null}
        <Link className="sod29-community-calc-text-button" to="/gematria">למחשבון הגימטריה המקצועי ←</Link>
      </footer>
    </main>
  </Continuation.Provider>;
}

export default function CommunityCalculator2029Page() {
  const location = useLocation();
  // One switch for the page: the short analysis and saving open together.
  // A guest is a person on a device that holds no session. One that was not confirmed (refused, expired, no network) is not known yet.
  const auth = useAuth(), owner = auth.loading ? undefined : auth.user?.id || (storedAccount() ? undefined : "");
  // The device's store is reached inside the adapter's try, so a browser that refuses it still opens the page.
  const arrival = useMemo(() => communityCalculatorArrival(location, window.history.state, { getItem: key => window.sessionStorage.getItem(key) }, owner), [location.key, location.search, owner]); // eslint-disable-line react-hooks/exhaustive-deps
  // A session that is replaced while its account is still being recognised leaves the page mounted: it starts again, empty, for the next one.
  const [turn, setTurn] = useState(0);
  // The message about a change in another tab can arrive before this tab's storage shows it: the page looks again when it does.
  const [, setStored] = useState(storedAccount);
  useEffect(() => {
    const look = () => setStored(storedAccount());
    look();
    window.addEventListener("storage", look);
    let holder = storedAccount();
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      const id = session?.user?.id;
      if (holder && holder !== id) setTurn(n => n + 1);
      holder = id;
    });
    return () => { window.removeEventListener("storage", look); data.subscription.unsubscribe(); };
  }, []);
  const actionsLocked = ["calculator.assist", "calculator.save"].some(id => !actionAccess2029(id, auth).allowed);
  return <Sod2029Shell surface="community" symbol={<NavigationIcon2029 name="letters" />} title="מחשבון הקהילה" introVariant="none">
    <Fragment key={`${turn} ${owner}`}><CommunityCalculatorPage key={location.key} initialState={arrival.state} passive actionsLocked={actionsLocked} initialShowAll
      renderCalculator={model => <CalculatorExperience model={model} arrival={arrival} location={location} />}
      renderBabyTool={model => <BabyNames model={model} />} /></Fragment>
  </Sod2029Shell>;
}
