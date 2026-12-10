import React, { useSyncExternalStore } from "react";
import { useAuth } from "../../lib/AuthContext.jsx";
import { accessAllows, resolveCalculatorAccess } from "../../lib/research/calculatorEligibility2029.js";
import { STEP_KIND_LABEL, canReturn, stepText } from "../../lib/research/calculatorResearchTrail2029.js";
import { getTrailSnapshot, requestTrailAction, subscribeTrail } from "../../lib/research/calculatorTrailStore2029.js";
import PremiumGate2029, { PremiumTestBadge2029 } from "./PremiumGate2029.jsx";
import "./calculatorResearchPath2029.css";

// The research path inside the canonical "כאן" panel (ZURIEL 10.12.2026, task 337). It shows the ORIGINAL expression, the methods that were opened, their products, the numbers
// reached and the path of calculations; the reader can go back to ANY step, return to the previous calculation, or continue with Raziel with the context kept. It only READS
// the calculator's path (the pure model in calculatorResearchTrail2029.js) and ASKS the calculator page to restore a step: the restore is done by the page's own handlers,
// so nothing here is a second calculation, store or research system. The panel opens for the administrator only while it is tested (the frame's own lock).
export default function CalculatorResearchPath2029() {
  const { isAdmin, loading: authLoading } = useAuth();
  const trail = useSyncExternalStore(subscribeTrail, getTrailSnapshot, getTrailSnapshot);
  const access = resolveCalculatorAccess("research_path", { isAdmin, authLoading });
  if (!accessAllows(access)) return <PremiumGate2029 access={access} compact />;
  if (!trail.steps.length) return <section className="sod29-cpath" data-calculator-path="empty"><h4>מסלול החקירה</h4><p className="sod29-cpath-note">המסלול יתחיל עם החישוב הראשון במחשבון.</p></section>;
  const numbers = [...new Set(trail.steps.map((step) => step.value).filter((value) => value != null))];
  return <section className="sod29-cpath" data-calculator-path="ready" aria-label="מסלול החקירה במחשבון">
    <header><h4>מסלול החקירה <PremiumTestBadge2029 access={access} /></h4><p className="sod29-cpath-origin"><small>הביטוי המקורי</small><b dir="rtl">{trail.origin}</b></p></header>
    <ol className="sod29-cpath-steps">
      {trail.steps.map((step) => <li key={step.id} aria-current={step.id === trail.headId ? "step" : undefined} className={step.id === trail.headId ? "is-head" : ""}>
        <button type="button" className="r29-btn is-quiet" onClick={() => requestTrailAction("restore", step.id)} aria-label={`חזור לשלב: ${STEP_KIND_LABEL[step.kind]} · ${stepText(step)}`}>
          <small>{STEP_KIND_LABEL[step.kind]}</small><span dir="rtl">{stepText(step)}</span>{step.value != null ? <b dir="ltr">{step.value}</b> : null}
        </button>
      </li>)}
    </ol>
    {numbers.length ? <p className="sod29-cpath-numbers"><small>המספרים שהגעת אליהם</small>{numbers.map((value) => <b key={value} dir="ltr">{value}</b>)}</p> : null}
    <div className="sod29-cpath-actions">
      {canReturn(trail) ? <button type="button" className="r29-btn is-quiet" onClick={() => requestTrailAction("return")}>↶ חזרה לחישוב הקודם</button> : null}
      <button type="button" className="r29-btn is-primary" onClick={() => requestTrailAction("raziel")}>✦ המשך מחקר עם רזיאל</button>
    </div>
    <p className="sod29-cpath-note">רזיאל מקבל את אותו הקשר: הביטוי המקורי, השיטות שנפתחו, התוצרים והמספרים. הפרשנות נפרדת ומסומנת ככזו.</p>
  </section>;
}
