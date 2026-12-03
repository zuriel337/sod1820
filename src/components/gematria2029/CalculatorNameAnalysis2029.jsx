import React, { useEffect, useRef, useState } from "react";
import { analyze } from "../../lib/aiAnalysis.js";
import { buildNameAnalysisFactPack } from "../../lib/research/nameAnalysisFactPack2029.js";
import { loadNameAnalysisEvidence } from "../../lib/research/nameAnalysisEvidence2029.js";
import { emit } from "../../lib/events.js";

// Name analysis in the Pro calculator: two explicit lenses over ONE bounded engine fact pack.
//   word    → kind=name_lab     "the name as a word" (existing, deployed contract: no claims about a person)
//   destiny → kind=name_destiny "character & destiny" as a traditional reading (ZURIEL/owner decision 3.12.2026)
// Material = the whole-name method values + the verified phrases that share the name's value (and each component's value).
// Zero provider calls on render, selection change or timers: every call is a click through the one entry point
// (aiAnalysis.analyze → ai-analyze). The name of a person is never copied to the style-learning log (persistAnalysis:false).
// Session memo is module-local (no new store). The fact builder computes nothing; per-word values are engine values.
const sessionMemo = new Map();
const LENSES = Object.freeze({
  word: Object.freeze({ kind: "name_lab", button: "ניתוח השם", busy: "מנתח את השם…", title: "ניתוח השם כמילה", note: "השם כמילה: מה משותף לביטויים ששווים לו, ומסר פרשני. לא קביעה על אדם." }),
  destiny: Object.freeze({ kind: "name_destiny", button: "אופי וייעוד", busy: "קורא את השם…", title: "אופי וייעוד", note: "קריאה מסורתית של השם (״שמא גרים״) — הזמנה למחשבה, לא ניבוי ולא קביעה על אדם." }),
});

export default function CalculatorNameAnalysis2029({ expression, selection = null, methods = [], surface = "calculator-pro-2029" }) {
  const [results, setResults] = useState({});
  const [busy, setBusy] = useState(null);
  const alive = useRef(true);
  const requestRef = useRef(0);
  const methodKey = selection?.methodKey || "";
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => {
    requestRef.current += 1;
    setBusy(null);
    setResults({ word: sessionMemo.get(`word|${expression}|${methodKey}`) || null, destiny: sessionMemo.get(`destiny|${expression}|${methodKey}`) || null });
  }, [expression, methodKey]);
  if (!expression || !methods.length) return null;

  const run = async (lens, again = false) => {
    if (busy) return;
    const memoKey = `${lens}|${expression}|${methodKey}`;
    if (!again && sessionMemo.has(memoKey)) { setResults((r) => ({ ...r, [lens]: sessionMemo.get(memoKey) })); return; }
    const id = ++requestRef.current;
    setBusy(lens);
    emit("calculator_2029", "name_analysis_requested", { props: { surface, lens, again } });
    let out = null;
    try {
      // Engine reads (per-word values + verified same-value phrases) happen only now, on the click.
      const evidence = await loadNameAnalysisEvidence({ expression, selection });
      const pack = buildNameAnalysisFactPack({ expression, methods, words: evidence.words, equals: evidence.equals });
      if (pack) {
        out = await analyze({ subject: pack.subject, kind: LENSES[lens].kind, engine: "claude", fast: true, again, facts: pack.facts, persistAnalysis: false });
      }
    } catch { out = null; }
    if (out && typeof out === "string") sessionMemo.set(memoKey, out);
    if (alive.current && id === requestRef.current) { setResults((r) => ({ ...r, [lens]: out || false })); setBusy(null); }
  };

  return <section className="sod29-calcpro-ai sod29-calcpro-name-ai" data-experience-capability="calculator-name-analysis" aria-label="ניתוח שם">
    <header>
      <b>ניתוח שם · רזיאל</b>
      <small>פרשנות על ערכי המנוע, לא תוצאת חישוב. רץ רק בלחיצה.</small>
    </header>
    <div className="sod29-calcpro-name-ai-actions">
      {Object.entries(LENSES).map(([lens, def]) => (
        <button key={lens} type="button" disabled={busy !== null} aria-busy={busy === lens} onClick={() => run(lens)}>
          {busy === lens ? def.busy : results[lens] ? `${def.button} ✓` : `✦ ${def.button}`}
        </button>
      ))}
    </div>
    {Object.entries(LENSES).map(([lens, def]) => {
      const value = results[lens];
      if (value === false) return <p key={lens} className="sod29-calcpro-ai-note" role="status">{def.title}: אין תשובה כרגע, או שהמכסה להיום הסתיימה. החישוב עצמו תקין.</p>;
      if (!value) return null;
      return <div key={lens} className="sod29-calcpro-name-ai-result">
        <b>{def.title}</b>
        <p className="sod29-calcpro-ai-answer" aria-live="polite">{value}</p>
        <footer>
          <span>{def.note}</span>
          <button type="button" disabled={busy !== null} onClick={() => run(lens, true)}>{busy === lens ? "מנתח…" : "זווית אחרת"}</button>
        </footer>
      </div>;
    })}
  </section>;
}
