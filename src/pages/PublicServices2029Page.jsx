import NavigationIcon2029 from "../components/experience2029/NavigationIcon2029.jsx";
import { publicMapLinks2029 } from "../lib/publicMap2029.js";
import React, { lazy, Suspense, useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Sod2029Shell, { RoomTitle } from "../components/experience2029/Sod2029Shell.jsx";
import PrivacyPage from "./PrivacyPage.jsx";
import AccessibilityStatementPage from "./AccessibilityStatementPage.jsx";
import UnsubscribePage from "./UnsubscribePage.jsx";
import NotFoundPage from "./NotFound2029Page.jsx";
import WaitingLine from "../components/WaitingLine.jsx";
import { NewsletterSignup2029 } from "../components/StayUpdatedCTA.jsx";
import { applySeo } from "../lib/seo.js";
import "./auth2029.css";
import { PUBLIC_LAUNCH_READ_ONLY_PREVIEW } from "../lib/publicLaunch2029.js";
import Locked from "../components/MaintenanceLock.jsx";
import { SpatialPreviewContext } from "../components/experience2029/SpatialPreviewContext2029.js";
import { PUBLIC_READING_PRODUCTION_ARTIFACT } from "../lib/publicReadingRelease2029.js";
import PalaceNewsRoom2029 from "../components/products2029/PalaceNewsRoom2029.jsx";

// What is new, open and in preparation (LAUNCH-03; the living product, ZURIEL 24.12.2026). Loaded with the site map only.
const PalaceNews2029 = lazy(() => import("../components/products2029/PalaceNews2029.jsx"));
// The title of the page is painted first, at the speed of a page without news; the news takes the place that is kept for it right after.
function NewsAfterTitle() {
  const [now, setNow] = useState(false), wait = <WaitingLine as="div" style={{ minHeight: "100vh" }}>טוען את חדשות הארמון…</WaitingLine>;
  useEffect(() => { let later; const frame = requestAnimationFrame(() => { later = setTimeout(() => setNow(true)); }); return () => { cancelAnimationFrame(frame); clearTimeout(later); }; }, []);
  return now ? <Suspense fallback={wait}><PalaceNews2029 /></Suspense> : wait;
}
const icons = { map: "map", "number-search": "number", privacy: "privacy", accessibility: "settings", unsubscribe: "mail", updates: "mail" };
const LABELS = { "launch-closed": "האזור ייפתח בהמשך", privacy: "פרטיות", accessibility: "הצהרת נגישות", unsubscribe: "הסרה מהדיוור", updates: "עדכונים במייל", map: "מפת האתר", "number-search": "מספר או ביטוי", "not-found": "העמוד לא נמצא" };
function NumberEntry() {
  const [term, setTerm] = useState(""); const navigate = useNavigate();
  return <section className="sod29-section sod29-auth-card"><h1>מספר או ביטוי</h1><p>המספרים, הביטויים והמקורות במנוע הקיים. חיפוש אינו פרסום ציבורי.</p>
    <form className="sod29-actions" onSubmit={e => { e.preventDefault(); if (term.trim()) navigate(`/number/${encodeURIComponent(term.trim())}`); }}>
      <label>מה מחפשים? <input required maxLength={500} value={term} onChange={e => setTerm(e.target.value)} placeholder="למשל 1820 או בראשית" /></label>
      <button type="submit" className="sod29-action">פתיחה</button>
    </form></section>;
}
export default function PublicServices2029Page({ kind }) {
  useEffect(() => {
    if (["privacy", "accessibility", "unsubscribe", "not-found"].includes(kind)) return;
    applySeo({ title: LABELS[kind], path: kind === "number-search" ? "/number" : `/${kind}`, noindex: kind === "updates" });
  }, [kind]);
  const { pathname } = useLocation();
  const SpatialPreview = React.useContext(SpatialPreviewContext);
  if (SpatialPreview && kind === "not-found" && pathname === "/spatial-gematria") {
    return <Locked flag="lock_world" homeHref="/2029"><SpatialPreview /></Locked>;
  }
  return <Sod2029Shell surface="community" symbol={<NavigationIcon2029 name={icons[kind] || "help"} />} title={LABELS[kind]} introVariant="none" pageOwnsEmblem={kind === "unsubscribe"}>
    {PUBLIC_LAUNCH_READ_ONLY_PREVIEW && !PUBLIC_READING_PRODUCTION_ARTIFACT && (kind === "updates" || kind === "unsubscribe") ? <section className="sod29-section"><h1>{LABELS[kind]}</h1><p>פעולות הדיוור אינן פעילות בגרסה זו. קישורי ההסרה הקיימים באתר הוותיק נשארים ללא שינוי.</p><Link to="/privacy">פרטיות ויצירת קשר</Link></section> : <>
    {kind === "launch-closed" ? <section className="sod29-section"><h1>האזור ייפתח בהמשך</h1><p>גרסת הקריאה הציבורית כוללת בית, עולם, פוסטים, מספרים, ביטויים, מחשבון וגלריות. פעולות חשבון, כתיבה ומודלים עדיין אינן פעילות.</p><Link to="/">חזרה לבית</Link></section> : kind === "privacy" ? <PrivacyPage /> : kind === "accessibility" ? <AccessibilityStatementPage /> : kind === "unsubscribe" ? <UnsubscribePage /> : kind === "number-search" ? <NumberEntry />
      : kind === "not-found" ? <NotFoundPage /> : kind === "updates" ? <>
        <h1>עדכונים במייל</h1><NewsletterSignup2029 /><p>להסרה: השתמשו בקישור האישי שבתחתית המייל שקיבלתם. <Link to="/unsubscribe">עזרה בהסרה</Link> · <Link to="/privacy">פרטיות ויצירת קשר</Link></p>
      </> : <section className="sod29-section"><RoomTitle help="map"><h1>מפת האתר</h1></RoomTitle>
        <PalaceNewsRoom2029><NewsAfterTitle /></PalaceNewsRoom2029>
        <h2>כל דפי האתר</h2><nav aria-label="דפי האתר" className="sod29-actions">
        {publicMapLinks2029(PUBLIC_READING_PRODUCTION_ARTIFACT).map(([href, label]) => <Link key={href} className="sod29-action" to={href}>{label}</Link>)}
      </nav></section>}</>}
  </Sod2029Shell>;
}
