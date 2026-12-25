import React, { useEffect } from "react";
import { useLocation } from "react-router-dom";
import CanonicalProgress from "../components/CanonicalProgress.jsx";
import Sod2029Shell from "../components/experience2029/Sod2029Shell.jsx";
import { PUBLIC_REALITY_STREAM_2029 } from "../lib/publicReadingRelease2029.js";
import { applySeo } from "../lib/seo.js";

// הזרם המלא הוא אוצר התיעודים עצמו, מהיום אחורה. התמונות כבר במסך הראשון, ולכן כותרת הדף נשארת לקוראי מסך ולמנועי חיפוש בלבד.
const HIDDEN = { position: "absolute", inlineSize: 1, blockSize: 1, margin: 0, overflow: "hidden", clipPath: "inset(50%)", whiteSpace: "nowrap" };

const RealityTreasury = React.lazy(() => import("../components/research/RealityTreasury2029.jsx"));

export default function RealityPublicReading2029Page() {
  const { search } = useLocation();
  const { title, description } = PUBLIC_REALITY_STREAM_2029;
  useEffect(() => {
    applySeo({ title, description, path: "/reality", noindex: Boolean(search), follow: true });
  }, [search, title, description]);
  return <Sod2029Shell surface="world" title={title} introVariant="none">
    <h1 style={HIDDEN}>{title}</h1>
    <React.Suspense fallback={<CanonicalProgress compact title="פותח את זרם המציאות" />}><RealityTreasury page /></React.Suspense>
  </Sod2029Shell>;
}
