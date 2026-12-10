import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { analyze } from "../../lib/aiAnalysis.js";
import { emit } from "../../lib/events.js";
import { useAuth } from "../../lib/AuthContext.jsx";
import { methodMechanicalDefinition } from "../../lib/research/beitMidrashMethodDefinition.js";
import {
  DECODING_SCOPES, buildDecodingFacts, createDecodingMemo, decodableRows, decodingEngineLabel, decodingFailureNote, decodingMemoKey, decodingRequest,
} from "../../lib/research/directDecoding2029.js";
import { GemExpression2029, GemValue2029 } from "../experience2029/GemOperand2029.jsx";
import ElsOperationMeter2029 from "../experience2029/ElsOperationMeter2029.jsx";
import "./directDecoding2029.css";

// Direct decoding of ONE calculation (ZURIEL 8.12.2026, task 337 extension). The one place in the calculator where the model interprets the engine's result by an
// explicit click: the Interpreter (Claude), the Analyst (Gemini) and their comparison, a deep reading through the existing router, per-method focus or every permitted
// method with the crossings, "another angle", and a fresh run. It is NOT Raziel: the transport is aiAnalysis.analyze (the one canonical entry, kind=number), with no persona, no
// personal memory and no history; Raziel stays a separate companion behind its own button. Zero provider calls on render, selection change, account change or timers.
// Nothing is persisted: finished readings live in a reader-scoped memory that a different reader wipes (P1–P8 §ה), and a failure is never kept.
const decodingMemo = createDecodingMemo();
const DEPTH_NOTE = Object.freeze({ fast: "מהיר", deep: "עמוק" });

function EngineFacts({ expression, evidence }) {
  if (!evidence) return null;
  const { atlas = [], strongest = [], crossings = [], resonance = null, missing = [] } = evidence;
  const groups = crossings.filter((g) => g.method !== "רגיל" && g.matches?.length).slice(0, 4);
  const strong = strongest.filter((item) => Number(item?.n_methods) >= 2).slice(0, 2);
  if (!atlas.length && !groups.length && !strong.length && !resonance && !missing.length) return null;
  return <div className="sod29-decode-facts" data-decode-engine-facts>
    <h4>עובדות המנוע שנשלחו לפרשנות</h4>
    {atlas.length ? <section><b>ממצאים שנבדקו ואושרו</b><ul>{atlas.slice(0, 4).map((f, i) => <li key={`a${i}`}>{f.a_phrase} ↔ {f.b_phrase} <small>({f.method}{f.value ? " · " : ""}{f.value ? <GemValue2029 value={f.value} phrase={f.a_phrase} method={f.method} /> : null})</small></li>)}</ul></section> : null}
    {strong.length ? <section><b>זוגות שנפגשים בכמה שיטות</b><ul>{strong.map((item, i) => <li key={`s${i}`}>{expression} = {item.partner} <small>({item.methods_detail})</small></li>)}</ul></section> : null}
    {groups.length ? <section><b>הצלבות בין־שיטתיות</b><ul>{groups.map((g) => <li key={g.method}>{g.method} (<GemValue2029 value={g.value} phrase={expression} method={g.method} />) ↔ {g.matches.map((m) => m.phrase).join(" · ")} <small>ברגיל</small></li>)}</ul></section> : null}
    {resonance ? <p className="sod29-decode-metrics">מדדי מחקר: {resonance.n_connections ?? 0} חיבורים · {resonance.n_strong_nodes ?? 0} צמתים חזקים. מדד צפיפות של קשרים במאגר, לא ראיה ולא ציון.</p> : null}
    {missing.length ? <p className="sod29-decode-missing" role="status">לא נקראו: {missing.join(", ")}. הפרשנות נשענת על מה שכן נקרא.</p> : null}
  </div>;
}

export default function DirectDecoding2029({
  expression, methodKey, methodLabel, resultValue, rows = [], method = null, onRaziel = null, surface = "calculator-pro-2029", embedded = false, subjectNote = null,
}) {
  const { user } = useAuth();
  const reader = user?.id || "guest";
  const guest = !user?.id;
  const memo = useMemo(() => decodingMemo.forReader(reader), [reader]);
  const subject = `${expression}::${methodKey}`;
  const [scope, setScope] = useState("method");
  const [busy, setBusy] = useState(null);
  const [results, setResults] = useState({});
  const [failure, setFailure] = useState(null);
  const requestRef = useRef(0);

  // A new subject or a different reader invalidates everything in flight and on screen: a late answer of the previous one is never shown.
  useEffect(() => {
    requestRef.current += 1;
    setBusy(null); setResults({}); setFailure(null);
  }, [subject, reader]);
  useEffect(() => () => { requestRef.current += 1; }, []);

  const labels = useMemo(() => new Map((Array.isArray(rows) ? rows : []).map((row) => [row.methodKey, row.publicLabel || row.label || row.displayLabel || row.methodKey])), [rows]);
  const definition = useMemo(() => methodMechanicalDefinition({}, method || {}, labels), [method, labels]);
  const decodableCount = useMemo(() => decodableRows(rows).length, [rows]);

  const run = useCallback(async ({ engine, depth: wanted = "fast", again = false, fresh = false }) => {
    if (busy) return;
    const depth = engine === "gemini" ? "fast" : wanted; // a deep Gemini call would spend the deep quota for no gain: Gemini is always the fast lane
    const key = decodingMemoKey({ expression, methodKey, scope, engine, depth });
    if (!again && !fresh) {
      const known = memo.get(key);
      if (known) { setResults((current) => ({ ...current, [engine]: known })); setFailure(null); return; } // a result already on file is not a new request: no quota
    }
    const id = ++requestRef.current;
    setBusy(engine); setFailure(null);
    emit("calculator_2029", "ai_analysis_requested", { props: { surface: "professional", method: methodKey, kind: `${engine}_${depth}`, channel: scope, reason: again ? "again" : fresh ? "fresh" : "first" } });
    let outcome = null, evidence = null;
    try {
      const { loadDecodingEvidence } = await import("../../lib/research/directDecodingEvidence2029.js");
      evidence = await loadDecodingEvidence({ expression, methodKey, resultValue, rows, scope });
      if (id !== requestRef.current || !memo.current()) return;
      const facts = buildDecodingFacts({ expression, methodKey, methodLabel, resultValue, scope, depth, rows, definition, ...evidence });
      outcome = await analyze(decodingRequest({ expression, methodLabel, resultValue, engine, depth, again, facts }));
    } catch { outcome = { ok: false, error: "unavailable" }; }
    if (id !== requestRef.current || !memo.current()) return; // another subject, another reader, or unmounted: nothing is shown, nothing is kept
    const text = outcome?.ok && typeof outcome.analysis === "string" ? outcome.analysis.trim() : "";
    import("../../lib/calculatorOutcome2029.js").then((m) => m.recordAiResult(Boolean(text), "no_answer"), () => {});
    setBusy(null);
    if (!text) { setFailure({ engine, note: decodingFailureNote(outcome?.error, { guest, engine }) }); return; }
    const value = { text, engine, depth: depth === "deep" && engine === "claude" ? "deep" : "fast", scope, evidence };
    memo.remember(key, value);
    setResults((current) => ({ ...current, [engine]: value }));
  }, [busy, expression, methodKey, methodLabel, resultValue, rows, scope, definition, memo, guest]);

  const shown = ["claude", "gemini"].filter((engine) => results[engine]);
  const hasResult = shown.length > 0;
  const missingEngine = ["claude", "gemini"].find((engine) => !results[engine]);

  return <section className={`sod29-decode${embedded ? " is-embedded" : ""}`} data-experience-capability="direct-decoding" data-decoding-surface={surface} aria-label="פענוח ישיר" aria-busy={busy ? "true" : "false"} dir="rtl">
    <ElsOperationMeter2029 phase={busy ? `${decodingEngineLabel(busy)} מפענח את ${methodLabel} על ${expression}` : null} />
    <header>
      <b>פענוח ישיר · {methodLabel}</b>
      <small>פרשנות, לא תוצאת חישוב. רץ רק בלחיצה. אינו רזיאל: בלי שיחה, בלי זיכרון אישי ובלי היסטוריה.</small>
      {subjectNote?.text ? <small className="sod29-decode-subject" data-decoding-subject={subjectNote.kind}>{subjectNote.text}</small> : null}
    </header>

    <div className="sod29-decode-scope" role="group" aria-label="היקף הפענוח">
      {DECODING_SCOPES.map((item) => <button key={item.key} type="button" className="r29-btn is-quiet is-dense" aria-pressed={scope === item.key} title={item.hint}
        disabled={Boolean(busy) || (item.key === "all" && decodableCount < 2)}
        onClick={() => { setScope(item.key); setResults({}); setFailure(null); }}>{item.label}</button>)}
    </div>

    {!hasResult ? <>
      <p className="sod29-decode-disclosure">בלחיצה יישלחו לספק הבינה המלאכותית: הביטוי, השיטה והערכים המאומתים שמוצגים כאן. פרשנות סמלית בלבד, לא קביעה על אדם. לשם של אדם יש «ניתוח שם» נפרד.</p>
      <div className="sod29-decode-actions">
        <button type="button" className="r29-btn is-quiet is-dense is-claude" disabled={Boolean(busy)} onClick={() => run({ engine: "claude" })} title="עומק, חום ופרשנות נאמנה">{busy === "claude" ? "מפענח…" : `${decodingEngineLabel("claude")} · Claude`}</button>
        <button type="button" className="r29-btn is-quiet is-dense is-gemini" disabled={Boolean(busy)} onClick={() => run({ engine: "gemini" })} title="זווית אנליטית מהירה, מבט משלים">{busy === "gemini" ? "מפענח…" : `${decodingEngineLabel("gemini")} · Gemini`}</button>
        <button type="button" className="r29-btn is-quiet is-dense is-deep" disabled={Boolean(busy)} onClick={() => run({ engine: "claude", depth: "deep" })} title="פענוח ארוך ומעמיק דרך מנגנון הניתוב הקיים (נספר במכסת העומק)">🔬 פענוח עמוק</button>
      </div>
    </> : null}

    {shown.map((engine) => {
      const item = results[engine];
      return <article key={engine} className={`sod29-decode-result is-${engine}`} data-decoding-engine={engine} aria-live="polite">
        <h4>{decodingEngineLabel(engine)} · {engine === "claude" ? "Claude" : "Gemini"} · {DEPTH_NOTE[item.depth]} · {item.scope === "all" ? "כל השיטות" : "שיטה אחת"}</h4>
        {item.text.split(/\n+/).map((line, index) => line.trim() ? <p key={index}>{line.trim()}</p> : null)}
        <EngineFacts expression={expression} evidence={item.evidence} />
        <div className="sod29-decode-actions is-after">
          <button type="button" className="r29-btn is-quiet is-dense" disabled={Boolean(busy)} onClick={() => run({ engine, depth: item.depth, again: true })} title="קריאה חדשה בזווית אחרת. נספרת במכסה.">{busy === engine ? "מפענח…" : "זווית אחרת"}</button>
          <button type="button" className="r29-btn is-quiet is-dense" disabled={Boolean(busy)} onClick={() => run({ engine, depth: item.depth, fresh: true })} title="הרצה טרייה של אותו פענוח. נספרת במכסה.">פענוח חדש</button>
        </div>
      </article>;
    })}

    {hasResult ? <div className="sod29-decode-actions is-after">
      {missingEngine ? <button type="button" className="r29-btn is-quiet is-dense" disabled={Boolean(busy)} onClick={() => run({ engine: missingEngine })}>{busy === missingEngine ? "משווה…" : `השווה מול ${decodingEngineLabel(missingEngine)} · ${missingEngine === "gemini" ? "Gemini" : "Claude"}`}</button> : null}
      {results.claude?.depth !== "deep" ? <button type="button" className="r29-btn is-quiet is-dense" disabled={Boolean(busy)} onClick={() => run({ engine: "claude", depth: "deep" })} title="פענוח ארוך ומעמיק דרך מנגנון הניתוב הקיים (נספר במכסת העומק)">🔬 {results.claude ? "העמק" : "פענוח עמוק"}</button> : null}
    </div> : null}

    {failure ? <p className="sod29-decode-note" role="status" data-decoding-failure>{failure.note}</p> : null}
    {hasResult ? <p className="sod29-decode-foot">כל הפרשנויות נשענות על אותם נתוני גימטריה מהמנוע; ההבדל הוא באופן ההסבר בלבד. הערכים בטקסט הם של המנוע, לא של המודל.</p> : null}
    {typeof onRaziel === "function" ? <p className="sod29-decode-raziel"><button type="button" className="r29-btn is-quiet is-dense" onClick={onRaziel} disabled={Boolean(busy)}>✦ להמשך שיחה ומחקר: שאל את רזיאל</button></p> : null}
  </section>;
}
