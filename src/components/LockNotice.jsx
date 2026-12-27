import React from "react";
import { Link } from "react-router-dom";
import { BRAND_APP_ICON_2029 } from "../lib/brandAssets2029.js";

// The notice of a closed area. Loaded only when an area is closed (MaintenanceLock.jsx decides); an open page never pays for it.
const DEFAULT_MSG = "🔒 האזור נעול זמנית לצורך שדרוגים · חוזרים בקרוב";

export default function LockNotice({ message, showLogin = false, alternatives = false, homeHref = "/" }) {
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
