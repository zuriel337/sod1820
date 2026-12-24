import React from "react";
import { Link } from "react-router-dom";
import { BRAND_APP_ICON_2029 } from "../lib/brandAssets2029.js";
import Opening2029 from "./experience2029/Opening2029.jsx";
import { PUBLIC_READING_RELEASE } from "../lib/publicReadingRelease2029.js";
import { useFeatureState } from "../lib/featureState.js";
export { useSiteFlag, resolveFeatureState, useFeatureState } from "../lib/featureState.js";

const DEFAULT_MSG = "🔒 האזור נעול זמנית לצורך שדרוגים · חוזרים בקרוב";

export function MaintenanceLock({ message, showLogin = false, alternatives = false, homeHref = "/" }) {
  return (
    <div className="mlock" role="status" aria-live="polite">
      <style>{`
        .mlock{min-height:72vh;display:flex;flex-direction:column;align-items:center;justify-content:center;
          text-align:center;padding:48px 22px;direction:rtl;
          font-family:Rubik,'Sod Rubik Fallback',Arial,sans-serif;}
        .mlock img{width:88px;height:88px;margin-bottom:22px;}
        .mlock h1{font-size:clamp(20px,5vw,28px);font-weight:700;margin:0 0 12px;color:var(--rf-gold,#ffdc99);line-height:1.4;}
        .mlock p{font-size:15.5px;line-height:1.8;max-width:470px;margin:0 auto;color:var(--rf-ink,#faf9f4);}
        .mlock .sub{font-size:14px;margin-top:18px;}
        .mlock a{color:var(--rf-gold,#ffdc99);font-weight:700;text-decoration:none;}
        .mlock a:hover{text-decoration:underline;}
        .mlock a.mlock-cta{display:inline-block;margin-top:20px;background:var(--rf-gold,#ffdc99);color:var(--rf-base,#080f20);
          font-size:15px;padding:11px 30px;border-radius:999px;}
      `}</style>
      <img src={BRAND_APP_ICON_2029.src} alt="סוד 1820" />
      <h1>{message || DEFAULT_MSG}</h1>
      {showLogin ? (
        <>
          <p>ההרשמה חינם ולוקחת חצי דקה — והיא פותחת גם שמירת מחקר, מועדפים והתראות על רמזים חדשים.</p>
          <Link className="mlock-cta" to="/login">✨ התחברות / הרשמה חינם</Link>
        </>
      ) : (
        <p>אנחנו משדרגים את המערכת כדי לשרת אתכם טוב יותר. האזור הזה יחזור לפעול בקרוב — תודה על הסבלנות.</p>
      )}
      {alternatives && !showLogin && (
        <div style={{display:"flex",gap:10,justifyContent:"center",flexWrap:"wrap",marginTop:20}}>
          <Link className="mlock-cta" to="/gematria">🧮 למחשבון הגימטריה</Link>
          <Link className="mlock-cta" to="/code">🔠 לדילוגי אותיות</Link>
        </div>
      )}
      <div className="sub"><Link to={homeHref}>← לעמוד הבית</Link></div>
    </div>
  );
}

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
    return <>
      <MaintenanceLock message={state.message} showLogin={state.showLogin} homeHref={homeHref} />
      {PUBLIC_READING_RELEASE && flag === "lock_heichal" ? <p className="sod29-section" dir="rtl"><Link to="/findings">לממצאים שפורסמו</Link></p> : null}
    </>;
  }
  return children;
}
