import React, { lazy, Suspense, useId } from "react";
import { Link } from "react-router-dom";
import { useApproach2029 } from "./useApproach2029.js";
import "./latestCipherRow2029.css";

const LatestCipherRow = lazy(() => import("./LatestCipherRow2029.jsx"));
const unifiedWorkspace = import.meta.env.VITE_ELS_UNIFIED_WORKSPACE === "true" || import.meta.env.VITE_ELS_MATRIX_FIRST_REVIEW === "true";

export default function LatestCipherRowSlot2029({ layoutReady = true, library = false }) {
  const heading = useId();
  const [ref, approached] = useApproach2029(true, { layoutReady });
  return <section ref={ref} className="cipher-latest" aria-labelledby={heading} data-latest-ciphers="">
    <header className="cipher-latest-head">
      <h2 id={heading}>{unifiedWorkspace ? "הצפנים האחרונים" : "הצפנים האחרונים שנוספו"}</h2>
      {library ? null : <Link to="/codes">לספריית הצפנים <span aria-hidden="true">←</span></Link>}
    </header>
    <div className="cipher-latest-body">
      {approached ? <Suspense fallback={null}><LatestCipherRow compact={unifiedWorkspace} /></Suspense> : null}
    </div>
  </section>;
}
