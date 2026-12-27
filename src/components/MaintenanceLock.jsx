import React from "react";
import { Link } from "react-router-dom";
import Opening2029 from "./experience2029/Opening2029.jsx";
import { PUBLIC_READING_RELEASE } from "../lib/publicReadingRelease2029.js";
import { useFeatureState } from "../lib/featureState.js";
export { useSiteFlag, resolveFeatureState, useFeatureState } from "../lib/featureState.js";

const DEFAULT_MSG = "🔒 האזור נעול זמנית לצורך שדרוגים · חוזרים בקרוב";
const LockNotice = React.lazy(() => import("./LockNotice.jsx"));

// 🔒 טיזר-נעילה קומפקטי — לסקציות מוטמעות (עמוד הבית וכד'), לא מסך שלם.
export function LockTeaser({ message, showLogin = false }) {
  return (
    <div dir="rtl" style={{
      maxWidth: 560, margin: "18px auto", textAlign: "center",
      background: "linear-gradient(170deg, rgba(24,17,9,.92), rgba(10,7,3,.92))",
      border: "1px solid rgba(232,200,74,.45)", borderRadius: 18, padding: "26px 20px",
      fontFamily: "'Heebo','Assistant',system-ui,sans-serif",
    }}>
      <div style={{ fontSize: 17, fontWeight: 800, color: "#f0dc9a", lineHeight: 1.6 }}>{message || DEFAULT_MSG}</div>
      {showLogin && (
        <>
          <div style={{ marginTop: 8, fontSize: 13.5, color: "#cdbf9f", lineHeight: 1.8 }}>
            ההרשמה חינם ולוקחת חצי דקה — ופותחת את הזרם, שמירת מחקר והתראות על רמזים חדשים.
          </div>
          <Link to="/login" style={{
            display: "inline-block", marginTop: 14, background: "#e8c84a", color: "#1a0e00",
            fontWeight: 800, fontSize: 14.5, padding: "10px 26px", borderRadius: 999, textDecoration: "none",
          }}>✨ התחברות / הרשמה חינם</Link>
        </>
      )}
    </div>
  );
}

// עטיפה ברמת-הראוט. כל לוגיקת access מגיעה מה-resolver הקנוני — אין נוסחה מקומית.
export default function Locked({ flag, children, requireFlag = false, homeHref = "/", renderBlocked = null, allowAdminView = false }) {
  const state = useFeatureState(flag, { requireFlag, readPublic: flag === "lock_heichal" });
  if (state.loading) return <Opening2029 />;   // never a blank moment between the opening and the room
  if (state.blocked && !(allowAdminView && state.adminViewAllowed)) {
    if (renderBlocked) return renderBlocked(state);
    return <React.Suspense fallback={<Opening2029 />}>
      <LockNotice message={state.message} showLogin={state.showLogin} homeHref={homeHref} />
      {PUBLIC_READING_RELEASE && flag === "lock_heichal" ? <p className="sod29-section" dir="rtl"><Link to="/findings">לממצאים שפורסמו</Link></p> : null}
    </React.Suspense>;
  }
  return children;
}
