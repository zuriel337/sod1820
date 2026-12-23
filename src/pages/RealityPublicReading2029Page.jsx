import React, { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import Sod2029Shell from "../components/experience2029/Sod2029Shell.jsx";
import PublicRealityRiver from "../components/research/RealityRiver2029.jsx";
import { PUBLIC_REALITY_STREAM_2029 } from "../lib/publicReadingRelease2029.js";
import { applySeo } from "../lib/seo.js";

// התמונות כבר במסך הראשון: הזרם נושא את הכותרת הגלויה שלו, ולכן כותרת הדף נשארת לקוראי מסך ולמנועי חיפוש בלבד.
const HIDDEN = { position: "absolute", inlineSize: 1, blockSize: 1, margin: 0, overflow: "hidden", clipPath: "inset(50%)", whiteSpace: "nowrap" };
const DOORS = { display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "0 24px", lineHeight: "44px" };

const RealityTreasury = React.lazy(() => import("../components/research/RealityTreasury2029.jsx"));

export default function RealityPublicReading2029Page() {
  const { search } = useLocation();
  const { title, description } = PUBLIC_REALITY_STREAM_2029;
  useEffect(() => {
    applySeo({ title, description, path: "/reality", noindex: Boolean(search), follow: true });
  }, [search, title, description]);
  return <Sod2029Shell surface="world" title={title} introVariant="none">
    <h1 style={HIDDEN}>{title}</h1>
    <nav aria-label="בעמוד הזה" style={DOORS}>
      <a href="#treasury">אוצר התיעודים מכל השנים</a>
      <Link to="/gallery">גלריות ומקורות</Link>
    </nav>
    <PublicRealityRiver />
    <React.Suspense fallback={null}><RealityTreasury /></React.Suspense>
  </Sod2029Shell>;
}
