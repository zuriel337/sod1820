import WaitingLine from "../WaitingLine.jsx";
import React, { lazy, Suspense, useEffect, useId, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { returnDecision, worldReturnLinkState } from "../../lib/historyEntryMemory2029.js";
import { useRememberedOpen } from "../../lib/returnPlace2029.js";
import { worldChannelOccurrenceHref } from "../../lib/research/worldContributorSourceLocator.js";
import { worldVerseLocation } from "../../lib/research/worldLandingNavigation.js";
import { verseIdentity } from "../../lib/research/tanakhVerseIdentity.js";
import { NUMBER_PAGE_BASE, numberPageHref } from "../../lib/research/numberPageAddress.js";
import { RoyalResearchMark } from "./RoyalResearchText2029.jsx";
import "./worldStructuredFinding2029.css";
import { GemExpression2029, GemValue2029 } from "../experience2029/GemOperand2029.jsx";

const SpatialMethodStage = lazy(() => import("../gematria2029/SpatialMethodStage2029.jsx"));
const HEBREW_SEQUENCE = /^[א-ת][א-ת\s׳״'"\u05be-]*$/;
const SPATIAL_OPERATION_RETURN = /^\/world\?[^#\\]*#spatial-[a-z0-9-]+-operation-\d+$/i;
const symbols = { "×": "כפל", "*": "כפל", x: "כפל", X: "כפל", פעמים: "כפל", "÷": "חילוק", "+": "חיבור", "−": "חיסור", "=": "שוויון" };

function Details({ id, label, children, className }) {
  const { hash } = useLocation();
  const fallbackId = useId();
  const restore = Boolean(id && (hash === `#${id}` || hash.startsWith(`#${id}-`)));
  const [open, onToggle] = useRememberedOpen(`world-structured:${id || fallbackId}`, restore);
  const summary = useRef(null);
  useEffect(() => {
    if (!restore || hash !== `#${id}` || returnDecision().returning) return undefined;
    const frame = requestAnimationFrame(() => {
      summary.current?.focus({ preventScroll: true });
      summary.current?.scrollIntoView({ block: "center" });
    });
    return () => cancelAnimationFrame(frame);
  }, [restore, hash, id]);
  return <details open={open} onToggle={onToggle} className={className} id={id ? `${id}-panel` : undefined}
    data-world-return-anchor={id ? true : undefined}>
    <summary ref={summary} id={id}>{label}</summary>
    {open ? children : null}
  </details>;
}

function LoadEvidence({ read, children }) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState(null);
  const loader = useRef(read);
  useEffect(() => {
    let active = true;
    Promise.resolve().then(loader.current)
      .then((value) => { if (active) setState({ value }); })
      .catch(() => { if (active) setState({ error: true }); });
    return () => { active = false; };
  }, [attempt]);
  if (state?.error) return <p role="status">לא ניתן לטעון כרגע.{" "}
    <button className="sod29-action" type="button" data-action-id="world.structureretry" onClick={() => { setState(null); setAttempt((n) => n + 1); }}>נסו שוב</button>
  </p>;
  return state ? children(state.value) : <WaitingLine data-world-return-pending>טוען את הפרטים…</WaitingLine>;
}

function readingHref(location, id) {
  const params = new URLSearchParams(location.search);
  const parent = params.get("returnTo") || location.state?.returnTo;
  params.delete("returnTo");
  if (params.has("finding") && SPATIAL_OPERATION_RETURN.test(parent || "")) params.set("returnTo", parent);
  const search = params.toString();
  return `${location.pathname}${search ? `?${search}` : ""}#${id}`;
}

function NumberLink({ value, id }) {
  const location = useLocation();
  const href = readingHref(location, id);
  return Number.isSafeInteger(value) && value >= 0
    ? <Link className="sod29-action" to={`${NUMBER_PAGE_BASE}/${value}`}
      state={{ ...worldReturnLinkState(href), structuredFindingReturn: href }}>לדף המספר <bdi>{value}</bdi></Link> : null;
}

function FindingSource({ finding, id }) {
  const location = useLocation();
  return finding.structuredSourceHref ? <Link className="sod29-action" to={finding.structuredSourceHref}
    state={worldReturnLinkState(readingHref(location, id))}>למקור המדויק</Link> : null;
}

async function readTrace(step) {
  const [{ fetchMethodRegistry }, { fetchGematriaMethodTrace }, { getPublicResearchClient }] = await Promise.all([
    import("../../lib/research/entityHubProjection.js"), import("../../lib/research/gematriaTrace.js"),
    import("../../lib/research/researchViewMode.js"),
  ]);
  const [method] = await fetchMethodRegistry([step.method], { client: getPublicResearchClient() });
  if (!method) return null;
  const finding = await fetchGematriaMethodTrace(method.method_key, step.expression, { client: getPublicResearchClient() });
  return { method: method.method_key, trace: finding?.projection?.dimensions?.trace };
}

function GematriaStep({ finding, step, id, allowTrace }) {
  const verified = allowTrace && step.verified !== false && Boolean(step.method);
  return <Details id={id} label={<>
    <RoyalResearchMark tone={verified ? "calculation" : "pending"}><GemExpression2029 phrase={step.expression} value={step.value} method={step.method || null}>{step.expression}</GemExpression2029>{" "}
      {step.value == null ? "" : <> = <bdi><GemValue2029 value={step.value} phrase={step.expression} method={step.method || null}>{step.value}</GemValue2029></bdi></>}</RoyalResearchMark>
    {step.method ? <small> · {step.method}</small> : null}
  </>}>
    {verified ? <LoadEvidence read={() => readTrace(step)}>{(item) => item?.trace
      ? <Suspense fallback={<WaitingLine data-world-return-pending>טוען את המחשת השיטה…</WaitingLine>}>
        <SpatialMethodStage expression={step.expression} methodKey={item.method} trace={item.trace} expectedValue={step.value} depth="S2" />
      </Suspense>
      : <p role="status">אין פירוט שיטה זמין לביטוי הזה.</p>}</LoadEvidence>
      : <p>שלב שמור · אימות מלא טרם הוצג.</p>}
    <div className="sod29-actions">
      {verified ? <NumberLink value={step.value} id={id} /> : null}
      <FindingSource finding={finding} id={id} />
    </div>
  </Details>;
}

function ArithmeticStep({ finding, expression, value, id, label }) {
  return <Details id={id} label={label || <><bdi>{expression}</bdi>{value == null ? "" : <> · <bdi><GemValue2029 value={value}>{value}</GemValue2029></bdi></>}</>}>
    <p><bdi>{expression}</bdi>{value == null ? " · לא נשמר ערך מאומת לשלב הזה" : <> · ערך שמור <bdi><GemValue2029 value={value}>{value}</GemValue2029></bdi></>}</p>
    <div className="sod29-actions"><NumberLink value={value} id={id} /><FindingSource finding={finding} id={id} /></div>
  </Details>;
}

function RelatedModels({ finding, id }) {
  const location = useLocation();
  return <Details id={id} label="מבנים מרחביים מקושרים">
    <LoadEvidence read={() => import("../../lib/research/spatialFindingEvidence.js")
      .then(({ readSpatialModelsForFinding }) => readSpatialModelsForFinding(finding.sourceId))}>{(items) =>
      items.length ? <ul>{items.map((item) => <li key={item.id}><Link to={item.href}
        state={worldReturnLinkState(readingHref(location, id))}>{item.label}</Link></li>)}</ul>
        : <p>אין הפניה מתועדת למודל מרחבי.</p>}
    </LoadEvidence>
  </Details>;
}

export function WorldSpatialOperationEvidence2029({ slug, model: suppliedModel }) {
  const id = `spatial-${slug}-operation`;
  const location = useLocation();
  return <div className="sod29-world-structured-research" data-structured-family="spatial">
    <Details id={id} label="מסלולי חישוב וראיות">
      <LoadEvidence read={() => suppliedModel !== undefined ? suppliedModel : import("../../lib/research/spatialFindingEvidence.js")
        .then(({ readPublicSpatialFindingEvidence }) => readPublicSpatialFindingEvidence(slug))}>{(model) =>
        model?.operations.length ? <>
          {model.sources?.length ? <div className="sod29-actions" aria-label="מקורות המודל">{model.sources.map((ref, index) =>
            <Link className="sod29-action" key={ref} to={worldChannelOccurrenceHref(ref, { via: "zvi" })}
              state={worldReturnLinkState(readingHref(location, id))}>מקור המודל{model.sources.length > 1 ? ` ${index + 1}` : ""}</Link>)}</div> : null}
          <p>{model.catalogCount} מסלולים בקטלוג{model.backedCount == null ? "" : ` · ${model.backedCount} מגובים`}
            {model.pendingCount ? ` · ${model.pendingCount} פתוחים לאימות` : ""}</p>
          <p>טרם תועד מניין של ראיות עצמאיות.</p>
          {model.operations.map((operation, index) => <Details key={index} id={`${id}-${index}`}
            label={<><bdi>{operation.expression} = <GemValue2029 value={operation.result}>{operation.result}</GemValue2029></bdi> · {operation.status === "documented"
              ? "מגובה" : operation.status === "pending" ? "ממתין לאימות" : "אימות המסלול לא צוין"}</>}>
            {operation.faceProduct ? <ul className="sod29-world-structured-steps">
              <li>{operation.faceProduct.count} פאות במבנה</li>
              <li>{operation.faceProduct.repetitionsPerPart} חזרות בכל פאה במודל</li>
              <li>״<GemExpression2029 phrase={operation.faceProduct.expression} value={operation.faceProduct.value}>{operation.faceProduct.expression}</GemExpression2029>״ · ערך הביטוי במודל <GemValue2029 value={operation.faceProduct.value} phrase={operation.faceProduct.expression}>{operation.faceProduct.value}</GemValue2029></li>
            </ul> : null}
            <LoadEvidence read={() => import("../../lib/research/spatialFindingEvidence.js")
              .then(({ readPublicSpatialOperationFindings }) => readPublicSpatialOperationFindings(model, index))}>{(items) =>
              items.length ? <ul>{items.map((item) => <li key={item.id}>{item.intermediate ? "שלב ביניים · " : null}<Link to={item.href}
                state={worldReturnLinkState(readingHref(location, `${id}-${index}`))}>{item.label}</Link></li>)}</ul>
                : <p>אין ממצא עם מקור ציבורי מדויק לפעולה הזאת.</p>}
            </LoadEvidence>
          </Details>)}
        </> : <p>לא נמצאו פרטי ראיות במודל הקנוני.</p>}
      </LoadEvidence>
    </Details>
  </div>;
}

function CompoundEvidence({ finding, evidence, id }) {
  const operations = [...evidence.formula.matchAll(/פעמים|[×*xX÷+−=]/g)];
  const operands = new Set(evidence.steps.map((step) => step.value));
  const visibleNumbers = evidence.verified ? [...new Set((evidence.formula.match(/\d+/g) || []).map(Number))]
    .filter((value) => Number.isSafeInteger(value) && value !== evidence.result && !operands.has(value)) : [];
  return <>
    <p className="sod29-world-structured-formula"><bdi>{evidence.formula}</bdi></p>
    <p>{evidence.verified ? "חישוב מורכב מאומת במנוע" : "נוסחה שמורה · אימות מלא טרם הוצג"}</p>
    {evidence.verified ? <NumberLink value={evidence.result} id={id} /> : null}
    <ol className="sod29-world-structured-steps">{evidence.steps.map((step, index) => <li key={index}>
      {step.kind === "gematria"
        ? <GematriaStep finding={finding} step={step} id={`${id}-operand-${index}`} allowTrace={evidence.verified} />
        : <ArithmeticStep finding={finding} expression={step.expression} value={evidence.verified ? step.value : null} id={`${id}-operand-${index}`} />}
    </li>)}</ol>
    {visibleNumbers.length ? <Details id={`${id}-numbers`} label="מספרים בנוסחה">
      <div className="sod29-actions">{visibleNumbers.map((value) => <NumberLink value={value} id={`${id}-numbers`} key={value} />)}</div>
    </Details> : null}
    {operations.map(([symbol], index) => <ArithmeticStep key={index} finding={finding}
      id={`${id}-operator-${index}`} label={`פעולה ${index + 1} · ${symbols[symbol]} ${symbol}`}
      expression={evidence.formula} value={evidence.verified && symbol === "=" ? evidence.result : null} />)}
    {evidence.operationSteps.map(({ expression, value }, index) => <ArithmeticStep key={index} finding={finding}
      id={`${id}-part-${index}`} label={<>אגף {index + 1} · <bdi>{expression}</bdi></>}
      expression={expression} value={evidence.verified ? value : null} />)}
    <RelatedModels finding={finding} id={`${id}-models`} />
    {evidence.originalFormula !== evidence.formula ? <p>הנוסח השמור במקור · <bdi>{evidence.originalFormula}</bdi></p> : null}
  </>;
}

const regularStep = (expression, value) => ({ expression, value, method: "רגיל" });

export function LetterTools({ expression, showDecomposition = false }) {
  const read = (tool) => () => import("../../lib/research/structuredFindingReaders.js")
    .then(({ readPublicLetterTool }) => readPublicLetterTool(tool, expression));
  return <>
    {showDecomposition && <Details label={`שיטת המפתח · ${expression}`}>
      <LoadEvidence read={read("maftech")}>{item => item ? <>
        <p>פירוק במנוע · {expression}</p>
        {[["רגיל",item.ragil],["מסתתר",item.misratar],["קדמי",item.kadmi]].map(([method,value])=>
          <p key={method}>{method} · <GemExpression2029 phrase={expression} method={method} value={value}/> · <GemValue2029 value={value}/></p>)}
        {item.interpretation.length>0 && <>
          <p>פרשנות האותיות לפי שיטת המפתח · השערה לעיון</p>
          <ul>{item.interpretation.map(({letter,meaning},index)=><li key={index}>{letter} · {meaning || "ללא פירוש רשום"}</li>)}</ul>
        </>}
      </> : <p>לא התקבל פירוק תקין לביטוי הזה.</p>}</LoadEvidence>
    </Details>}
    <Details label={`אנגרמות במאגר · ${expression}`}>
      <LoadEvidence read={read("anagram")}>{(items) => items?.length
        ? <ul>{items.map((item) => <li key={item.word}><Link to={numberPageHref(item.word)}><bdi>{item.word}</bdi></Link> · {item.type}</li>)}</ul>
        : <p>אין תוצאות ציבוריות במאגר האנגרמות לביטוי הזה.</p>}</LoadEvidence>
    </Details>
    {/^[א-תךםןףץ]{2,6}$/.test(expression) ? <Details label={`נוטריקון במקרא · ${expression}`}>
      <LoadEvidence read={read("notarikon")}>{(item) => {
        const matches = [...(item?.rasheiTevot || []).map((match) => ({ ...match, direction: "ראשי תיבות" })),
          ...(item?.sofeiTevot || []).map((match) => ({ ...match, direction: "סופי תיבות" }))];
        return matches.length ? <>
          <p>מוצגות {matches.length} מתוך {item.count} התאמות לפי קורא המקרא</p>
          <ul>{matches.map((match, index) => {
            const ref = /^(.+) (\d+):(\d+)$/.exec(match.ref || "");
            const href = ref && worldVerseLocation(verseIdentity({book:ref[1],chapter:ref[2],verse:ref[3]}));
            return <li key={index}>{match.direction} · {href ? <Link to={href}>{match.ref}</Link> : match.ref} · {match.text || match.words?.join(" ")}</li>;
          })}</ul></>
          : <p>אין תוצאות ציבוריות לנוטריקון הזה.</p>;
      }}</LoadEvidence>
    </Details> : null}
  </>;
}

function LetterEvidence({ finding, evidence, id }) {
  const location = useLocation();
  const expressions = evidence.expressions || [evidence.expression];
  return <>
    {evidence.kind === "anagram"
      ? <p><RoyalResearchMark>{expressions[0]} ↔ {expressions[1]}</RoyalResearchMark> · אותן אותיות בסדר שונה</p>
      : <p><RoyalResearchMark>{evidence.expression}</RoyalResearchMark> · אחרי נרמול סופיות{" "}
        <bdi>{evidence.forward}</bdi> ↔ <bdi>{evidence.backward}</bdi></p>}
    {expressions.map((expression, index) => <div key={expression}>
      <GematriaStep finding={finding} step={regularStep(expression, evidence.value)} id={`${id}-letter-${index}`} allowTrace />
      {HEBREW_SEQUENCE.test(expression) ? <LetterTools expression={expression} /> : null}
    </div>)}
    {evidence.kind === "anagram" ? <Details id={`${id}-occurrences`} label="הופעות המקור">
      <LoadEvidence read={() => import("../../lib/research/worldPublicFindingReader.js")
        .then(({ fetchPublicAnagramOccurrences }) => fetchPublicAnagramOccurrences(evidence))}>{(items) =>
        items.length > 0 ? <>
          <p>{items.length} הופעות מקור · עצמאות המקורות לא נקבעה</p>
          <ul>{items.map((item, index) => <li key={item.id}>
            <Link to={item.href} state={worldReturnLinkState(readingHref(location, `${id}-occurrences`))}>למקור {index + 1}</Link>
          </li>)}</ul>
        </> : <p>לא נמצאו הופעות נוספות בקורא הציבורי.</p>}
      </LoadEvidence>
    </Details> : null}
  </>;
}

function ScriptureEvidence({ finding, evidence, id }) {
  return <>
    <GematriaStep finding={finding} step={regularStep(evidence.expression, evidence.value)} id={`${id}-excerpt`} allowTrace />
    <Details id={`${id}-verse`} label="לקריאה בפסוק">
      <LoadEvidence read={() => import("../../lib/research/structuredFindingReaders.js")
        .then(({ readStructuredVerse }) => readStructuredVerse(evidence.expression))}>{(verse) =>
        verse ? <section aria-label={verse.displayRef} data-verse-identity={verse.verseIdentity}>
          <strong>{verse.displayRef}</strong><p dir="rtl">{verse.before}<mark>{verse.excerpt}</mark>{verse.after}</p>
          <p>ערך הפסוק השלם ברגיל · {verse.wholeValue ?? "אין נתון"}</p>
        </section> : <p>הקטע לא אותר במופע יחיד בקורא המקרא.</p>}
      </LoadEvidence>
    </Details>
  </>;
}

const LABELS = {
  compound: "נוסחה ושלבי החישוב", anagram: "אנגרמה וראיות", palindrome: "פלינדרום וקריאת האותיות", scripture: "קטע פסוק וחישובו",
};

export default function WorldStructuredFinding2029({ finding, anchor }) {
  const evidence = finding.structuredEvidence;
  if (!evidence) return null;
  const id = `${anchor}-structured`;
  return <div className="sod29-world-structured-research" data-structured-family={evidence.kind}>
    <Details id={id} label={LABELS[evidence.kind]}>
      {evidence.kind === "compound" ? <CompoundEvidence finding={finding} evidence={evidence} id={id} />
        : evidence.kind === "scripture" ? <ScriptureEvidence finding={finding} evidence={evidence} id={id} />
        : <LetterEvidence finding={finding} evidence={evidence} id={id} />}
      <div className="sod29-actions"><FindingSource finding={finding} id={id} /></div>
    </Details>
  </div>;
}
