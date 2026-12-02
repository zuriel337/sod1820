import React, { lazy, Suspense, useId } from "react";
import { Link } from "react-router-dom";
import { NOW_SOURCE_LOGOS } from "../../lib/nowPublications2029.js";
import { useApproach2029 } from "./useApproach2029.js";
import "./latestCipherRow2029.css";

const LatestCipherRow = lazy(() => import("./LatestCipherRow2029.jsx"));
const unifiedWorkspace = import.meta.env.VITE_ELS_UNIFIED_WORKSPACE === "true" || import.meta.env.VITE_ELS_MATRIX_FIRST_REVIEW === "true";

export default function LatestCipherRowSlot2029({ layoutReady = true, library = false, showLogo = false, exclude = null }) {
  const heading = useId();
  const [ref, approached] = useApproach2029(true, { layoutReady });
  return <section ref={ref} className="cipher-latest r29 r29-hall" aria-labelledby={heading} data-latest-ciphers="">
    <header className="cipher-latest-head">
      <h2 id={heading}>{showLogo ? <img className="h29-sec-logo" src={NOW_SOURCE_LOGOS.els.src} width="28" height="28" alt="" loading="lazy" decoding="async" /> : null}{unifiedWorkspace ? "הצפנים האחרונים" : "הצפנים האחרונים שנוספו"}</h2>
      {library ? null : <div className="cipher-latest-links">
        <Link to="/codes">לספריית הצפנים <span aria-hidden="true">←</span></Link>
        {showLogo ? <Link to="/2029/posts?category=צפונות בתורה">למאמרי הצופן</Link> : null}
      </div>}
    </header>
    <div className="cipher-latest-body">
      {approached ? <Suspense fallback={null}><LatestCipherRow compact={unifiedWorkspace} exclude={exclude} /></Suspense> : null}
    </div>
  </section>;
}
