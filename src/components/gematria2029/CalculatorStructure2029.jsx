import React, { useEffect, useRef, useState } from "react";
import { analyze } from "../../lib/aiAnalysis.js";
import { useAuth } from "../../lib/AuthContext.jsx";
import { CLIENT_GEMATRIA_METHODS } from "../../lib/research/gematriaCalculationContract.js";
import { sumAt, wordTriangle } from "../../../supabase/functions/_shared/wordTriangle.js";
import { RoyalHeading } from "./RoyalMethods2029.jsx";
import "./calculatorStructure2029.css";

// The words of a long phrase as a triangle. The shape and the values are shown without any AI call; a reading is written only on a press, by the same
// server path, allowance and truth filter as the number page's reading (the server computes every value again with the engine).
// ZURIEL 26.12.2026: published before the server that writes the reading; the buttons open when ai-analyze answers a structure request.
const READING_LIVE = false;
const regular = CLIENT_GEMATRIA_METHODS.find((item) => item.key === "רגיל");
const readOnly = import.meta.env?.VITE_PUBLIC_LAUNCH_READ_ONLY_PREVIEW === "true";
const sessionMemo = new Map();
const fmt = (value) => value.toLocaleString("en-US");
const paragraphs = (value) => String(value).split(/\n+/).map((line) => line.trim()).filter(Boolean);
const MISS = Object.freeze({
  quota: "הניתוחים להיום נוצלו. ניתוח חדש יתאפשר מחר.",
  availability: "ניתוח המבנה סגור כרגע.",
  truncated: "הניתוח לא הושלם, ולכן לא נוצל ניתוח. אפשר לנסות שוב.",
  service_budget_day: "מכסת הניתוחים של האתר להיום נוצלה. אפשר לנסות שוב מחר.",
});

export default function CalculatorStructure2029({ words, canonical = null, locked = false }) {
  const { user } = useAuth();
  const phrase = words.join(" ");
  const shape = wordTriangle(words.length);
  const values = words.map((word) => regular.fn(word));
  const total = values.reduce((sum, v) => sum + v, 0);
  // The engine's own result for the whole phrase confirms the word values; without it nothing is sent.
  const verified = canonical === total;
  const [state, setState] = useState({ key: "", busy: "", text: "", miss: "" });
  const [seconds, setSeconds] = useState(0);
  const current = useRef(phrase);
  current.current = phrase;
  const done = (mode) => sessionMemo.get(`${mode}|${phrase}`) || "";
  useEffect(() => {
    if (!state.busy) { setSeconds(0); return undefined; }
    const started = Date.now();
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 1000);
    return () => clearInterval(timer);
  }, [state.busy]);
  if (!shape) return null;

  const run = async (mode, again = false) => {
    if (state.busy || !verified || locked || readOnly) return;
    if (!again && done(mode)) { setState({ key: phrase, busy: "", text: done(mode), miss: "" }); return; }
    setState({ key: phrase, busy: mode, text: "", miss: "" });
    const onText = (text) => setState((old) => (old.key === phrase ? { ...old, text } : old));
    const raw = await analyze({ kind: "number", again, numberReading: { subject: phrase.slice(0, 180), phrase, mode, onText } });
    const answer = raw?.ok && typeof raw.analysis === "string" ? raw.analysis : "";
    if (answer) sessionMemo.set(`${mode}|${phrase}`, answer);
    setState((old) => (old.key === phrase
      ? { key: phrase, busy: "", text: answer || old.text, miss: answer ? "" : MISS[raw?.error] || "אין תשובה כרגע. אפשר לנסות שוב." } : old));
  };

  const shown = state.key === phrase ? state : { busy: "", text: "", miss: "" };
  const sides = new Set(shape.sides);
  return (
    <section className="wordTriangle337" aria-label="מבנה המילים" data-experience-capability="calculator-word-structure">
      <div className="wordTriangle337-shape" role="img" aria-label={`${words.length} מילים במשולש של ${shape.rows.length} שורות`}>
        {shape.rows.map((row) => <div key={row[0]}>
          {row.map((i) => <span key={i} data-side={sides.has(i) || undefined}><bdi>{words[i]}</bdi><b>{fmt(values[i])}</b></span>)}
        </div>)}
      </div>
      <p className="wordTriangle337-sums">
        <span data-side>בצלעות <b>{fmt(sumAt(values, shape.sides))}</b></span>
        <span>בשאר <b>{fmt(sumAt(values, shape.inner))}</b></span>
        <span>ביחד <b>{fmt(total)}</b></span>
        <small>לפי חישוב רגיל</small>
      </p>
      {canonical != null && !verified ? <p role="status">לא ניתן לאמת את ערכי המילים כעת.</p> : null}
      {READING_LIVE ? <div className="wordTriangle337-actions">
        <button type="button" disabled={!!shown.busy || !verified || locked || readOnly} onClick={() => run("regular")}>
          <RoyalHeading label={shown.busy === "regular" ? "מנתח…" : "ניתוח המבנה"} />
        </button>
        {user?.id ? <button type="button" disabled={!!shown.busy || !verified || locked || readOnly} onClick={() => run("deep")}>
          {shown.busy === "deep" ? "מעמיק…" : "ניתוח עמוק"}
        </button> : null}
      </div> : null}
      {shown.busy ? <p role="status">{shown.text ? "כותב את הניתוח" : "קורא את המבנה"} · {seconds} שניות</p> : null}
      {shown.text ? <div className="wordTriangle337-reading" aria-live="polite">
        <small>פרשנות, לא תוצאת חישוב</small>
        {paragraphs(shown.text).map((line, index) => <p key={index}>{line}</p>)}
        {!shown.busy ? <button type="button" onClick={() => run("regular", true)}>זווית אחרת</button> : null}
      </div> : null}
      {shown.miss ? <p role="status">{shown.miss}</p> : null}
    </section>
  );
}
