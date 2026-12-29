import React from "react";
import { Link } from "react-router-dom";
import NavigationIcon2029 from "../experience2029/NavigationIcon2029.jsx";
import StepArrow2029 from "../experience2029/StepArrow2029.jsx";
import { RoomTitle } from "../experience2029/Sod2029Shell.jsx";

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

export default function CalculatorRoyalFront2029({ numberHref, numberLabel, onNumber, onDrawer }) {
  if (!ROYAL_NAME_PREVIEW) return null;
  if (onDrawer) return <header className="calcBar">
    <button className="cBack" aria-label={numberLabel} disabled={!onNumber} onClick={onNumber}><NavigationIcon2029 name="back" size={18}/></button>
    <RoomTitle help="calculator"><h1><Crown />מחשבון גימטריה מקצועי</h1></RoomTitle>
    <button className="cMode" onClick={onDrawer}>חלונית</button>
  </header>;
  return (
    <header className="sod29-calcpro-front" data-experience-capability="calculator-royal-front">
      <span className="sod29-calcpro-front-side">
        {numberHref ? <Link to={numberHref} className="sod29-calcpro-front-back" onClick={event => {
          if (!onNumber || event.defaultPrevented || event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
          event.preventDefault();
          onNumber();
        }}>{numberLabel} <StepArrow2029 to="next"/></Link> : null}
      </span>
      <p className="sod29-calcpro-front-name"><Crown />המחשבון המלכותי</p>
      <span className="sod29-calcpro-front-side" aria-hidden="true" />
    </header>
  );
}
