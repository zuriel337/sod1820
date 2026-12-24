// The Home's entrance to the river of hints, drawn as a waterfall (ZURIEL 24.12.2026): the crown and the medallion the river of hints itself opens with, and its water falling from them.
// It is one door and nothing else: no data, no river of its own. The water is the river's existing painter, which stops off screen and in reduced motion.
import React, { Suspense, lazy } from "react";
import { Link } from "react-router-dom";
import { useApproach2029 } from "./useApproach2029.js";
import "./homeFallGate2029.css";

export const HOME_FALL_PATH = "/reality#look=book&family=16&view=river";
const RiverWater2029 = lazy(() => import("../research/RiverWater2029.jsx"));

export default function HomeFallGate2029() {
  const [ref, near] = useApproach2029(true, { rootMargin: "0px" });
  return <Link ref={ref} className="hfg29" to={HOME_FALL_PATH} data-home-fall="">
    {near ? <Suspense fallback={null}><RiverWater2029 /></Suspense> : null}
    <i className="hfg29-crown" aria-hidden="true" />
    <strong className="hfg29-seat" data-river-stop="centre"><span>נהר הרמזים</span></strong>
    <i className="hfg29-fall" data-river-stop="fall" aria-hidden="true" />
    <span className="hfg29-words">משפחת 16 בתמונות, משנה לשנה</span>
  </Link>;
}
