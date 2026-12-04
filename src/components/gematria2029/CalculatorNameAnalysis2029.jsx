import React, { useEffect, useRef, useState } from "react";
import { analyze } from "../../lib/aiAnalysis.js";
import { buildNameAnalysisFactPack } from "../../lib/research/nameAnalysisFactPack2029.js";
import { loadNameAnalysisEvidence } from "../../lib/research/nameAnalysisEvidence2029.js";
import { emit } from "../../lib/events.js";
import "./calculatorNameAnalysis2029.css";

// Name analysis in the calculators (Pro and community): explicit lenses over ONE bounded engine fact pack.
//   word    → kind=name_lab     "the name as a word" (existing, deployed contract: no claims about a person)
//   destiny → kind=name_destiny "character & destiny" as a traditional reading (ZURIEL/owner decision 3.12.2026)
//   love / work → kind=name_domain: the same reading narrowed to ONE domain the visitor chooses (ZURIEL 4.12.2026).
//     Health, death, pregnancy/children, money sums, dates and marriage prediction stay closed, in the prompt AND on the server's output.
// Material = the whole-name method values + the verified phrases that share the name's value (and each component's value).
// Zero provider calls on render, selection change or timers: every call is a click through the one entry point
// (aiAnalysis.analyze → ai-analyze). The name of a person is never copied to the style-learning log (persistAnalysis:false).
// Session memo is module-local (no new store). The fact builder computes nothing; per-word values are engine values.
const sessionMemo = new Map();
const LENSES = Object.freeze({
  word: Object.freeze({ kind: "name_lab", button: "ניתוח השם", busy: "מנתח את השם…", title: "ניתוח השם כמילה", note: "השם כמילה: מה משותף לביטויים ששווים לו, ומסר פרשני. לא קביעה על אדם." }),
  destiny: Object.freeze({ kind: "name_destiny", button: "אופי וייעוד", busy: "קורא את השם…", title: "אופי וייעוד", note: "קריאה מסורתית של השם (״שמא גרים״) — הזמנה למחשבה, לא ניבוי ולא קביעה על אדם." }),
  love: Object.freeze({ kind: "name_domain", domain: "זוגיות", button: "זוגיות", busy: "קורא את השם…", title: "זוגיות", note: "קריאה סמלית של סגנון הקשר, מתוך הביטויים ששווים לשם. לא ניבוי נישואין, לא תאריכים ולא על אדם מסוים." }),
  work: Object.freeze({ kind: "name_domain", domain: "דרך ופרנסה", button: "דרך ופרנסה", busy: "קורא את השם…", title: "דרך ופרנסה", note: "קריאה סמלית של דרך ועשייה, מתוך הביטויים ששווים לשם. לא על כסף, לא תאריכים ולא קביעה על אדם." }),
});
export const NAME_ANALYSIS_LENSES = Object.freeze(Object.keys(LENSES));
const LABEL_LINE = /^([^—\n]{2,24}?)\s+—\s*(.*)$/u;

// The reading arrives as lines ("החוט המשותף — …"); show each label as a label, keep the text as written.
function Reading({ text }) {
  const lines = String(text || "").split("\n").map(line => line.trim()).filter(Boolean);
  return <div className="sod29-name-ai-answer" aria-live="polite">
    {lines.map((line, index) => {
      const m = LABEL_LINE.exec(line);
      return m ? <p key={index}><b>{m[1]}</b> {m[2]}</p> : <p key={index}>{line}</p>;
    })}
  </div>;
}

export default function CalculatorNameAnalysis2029({ expression, selection = null, methods = [], surface = "calculator-pro-2029", variant = "pro", lenses = NAME_ANALYSIS_LENSES }) {
  const [results, setResults] = useState({});
  const [busy, setBusy] = useState(null);
  const alive = useRef(true);
  const requestRef = useRef(0);
  const methodKey = selection?.methodKey || "";
  const keys = lenses.filter(key => LENSES[key]);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => {
    requestRef.current += 1;
    setBusy(null);
    setResults(Object.fromEntries(NAME_ANALYSIS_LENSES.map(key => [key, sessionMemo.get(`${key}|${expression}|${methodKey}`) || null])));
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
      const pack = buildNameAnalysisFactPack({ expression, methods, words: evidence.words, equals: evidence.equals, domain: LENSES[lens].domain || "" });
      if (pack) {
        out = await analyze({ subject: pack.subject, kind: LENSES[lens].kind, engine: "claude", fast: true, again, facts: pack.facts, persistAnalysis: false });
      }
    } catch { out = null; }
    if (out && typeof out === "string") sessionMemo.set(memoKey, out);
    if (alive.current && id === requestRef.current) { setResults((r) => ({ ...r, [lens]: out || false })); setBusy(null); }
  };

  const community = variant === "community";
  const button = (lens, def) => <button key={lens} type="button" className={community ? "sod29-community-calc-button" : undefined} disabled={busy !== null} aria-busy={busy === lens} onClick={() => run(lens)}>
    {busy === lens ? def.busy : results[lens] ? `${def.button} ✓` : `✦ ${def.button}`}
  </button>;
  return <section className={community ? "sod29-community-calc-panel sod29-community-calc-name-ai" : "sod29-calcpro-ai sod29-calcpro-name-ai"} data-experience-capability="calculator-name-analysis" aria-label="ניתוח שם">
    <header>
      <b>{community ? "מה השם אומר?" : "ניתוח שם · רזיאל"}</b>
      <small>{community ? "קריאה סמלית לפי הביטויים ששווים לשם. רצה רק בלחיצה." : "פרשנות על ערכי המנוע, לא תוצאת חישוב. רץ רק בלחיצה."}</small>
    </header>
    <div className="sod29-name-ai-actions">
      {keys.map(lens => button(lens, LENSES[lens]))}
    </div>
    {keys.map((lens) => {
      const def = LENSES[lens];
      const value = results[lens];
      if (value === false) return <p key={lens} className="sod29-name-ai-note" role="status">{def.title}: אין תשובה כרגע, או שהמכסה להיום הסתיימה. החישוב עצמו תקין.</p>;
      if (!value) return null;
      return <div key={lens} className="sod29-name-ai-result">
        <b>{def.title}</b>
        <Reading text={value} />
        <footer>
          <span>{def.note}</span>
          <button type="button" className={community ? "sod29-community-calc-text-button" : undefined} disabled={busy !== null} onClick={() => run(lens, true)}>{busy === lens ? "מנתח…" : "זווית אחרת"}</button>
        </footer>
      </div>;
    })}
    {community && keys.some(lens => results[lens]) ? <p className="sod29-name-ai-question">איזה מהביטויים האלה מדבר אליך?</p> : null}
  </section>;
}
