import React from "react";
import { hebrewWords, wordTriangle } from "../../../supabase/functions/_shared/wordTriangle.js";
import "./calculatorStructuresArea337.css";

// Speed Law: the gate to the hall and the triangle load only below the board, when the calculator has drawn.
const CalculatorGateway337 = React.lazy(() => import("./CalculatorGateway337.jsx"));
const CalculatorStructure2029 = React.lazy(() => import("./CalculatorStructure2029.jsx"));

// ZURIEL 26.12.2026: under the calculator, the gate to the research hall, and the verses that stand as a triangle.
// Each verse here has a number of words that stands as a triangle.
export const VERSES = Object.freeze([
  ["שמע ישראל", "שמע ישראל יהוה אלהינו יהוה אחד"],
  ["ואהבת", "ואהבת את יהוה אלהיך בכל לבבך ובכל נפשך ובכל מאדך"],
  ["ברכת כהנים", "יברכך יהוה וישמרך יאר יהוה פניו אליך ויחנך ישא יהוה פניו אליך וישם לך שלום"],
]);

export default function CalculatorStructuresArea337({ expression, methodKey, label, value, point, onNumber, open, onOpen, onVerse, canonical, locked, hebrew }) {
  const words = hebrew ? hebrewWords(expression) : null;
  const triangle = words && wordTriangle(words.length);
  return <section className="structures337 r29" aria-labelledby="structures337-title">
    <React.Suspense fallback={<p className="structures337wait" role="status" id="structures337-title">פותח את שערי ההיכל…</p>}>
      <CalculatorGateway337 expression={expression} methodKey={methodKey} label={label} value={value} point={point} onNumber={onNumber} />
    </React.Suspense>
    <div className="verses337" role="group" aria-label="פסוקים שעומדים כמשולש">
      <span>פסוק שעומד כמשולש:</span>
      {VERSES.map(([name, verse]) => <button type="button" className="r29-btn is-quiet" key={name} aria-pressed={expression === verse} onClick={() => onVerse(verse)}>{name}</button>)}
    </div>
    {triangle && <button type="button" className="r29-btn is-quiet toggle337" aria-expanded={!!open} onClick={() => onOpen(!open)}>
      {words.length} מילים במשולש {open ? "⌃" : "⌄"}</button>}
    {triangle && open && <React.Suspense fallback={<p role="status">פותח את המבנה…</p>}>
      <CalculatorStructure2029 words={words} canonical={canonical} locked={locked} /></React.Suspense>}
  </section>;
}
