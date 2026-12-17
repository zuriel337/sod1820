import React from "react";
import { Link } from "react-router-dom";

// The royal front of the calculator (337, 17.12.2026): crown, the shared name, and the way back to the number page.
// It sits in the page that already exists and adds no request: the link is built from the result the page already holds.
const ROYAL_NAME_PREVIEW = import.meta.env.VITE_ROYAL_FOUNDATION_PREVIEW === "true";

function Crown() {
  return (
    <svg viewBox="0 0 36 24" width="34" height="24" aria-hidden="true" focusable="false" fill="none">
      <path d="M3 4l8 8 7-10 7 10 8-8-4 15H7L3 4zM8 22h20" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

export default function CalculatorRoyalFront2029({ numberHref, numberLabel }) {
  if (!ROYAL_NAME_PREVIEW) return null;
  return (
    <header className="sod29-calcpro-front" data-experience-capability="calculator-royal-front">
      <span className="sod29-calcpro-front-side">
        {numberHref ? <Link to={numberHref} className="sod29-calcpro-front-back">{numberLabel} ←</Link> : null}
      </span>
      <p className="sod29-calcpro-front-name"><Crown />המחשבון המלכותי</p>
      <span className="sod29-calcpro-front-side" aria-hidden="true" />
    </header>
  );
}
