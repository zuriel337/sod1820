import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../lib/AuthContext.jsx";
import { getSiteFlags } from "../lib/supabase.js";
import { BRAND_APP_ICON_2029 } from "../lib/brandAssets2029.js";
import { PUBLIC_READING_RELEASE, publicReadingFeatureLock } from "../lib/publicReadingRelease2029.js";

// ===== מצב-יכולת קנוני (site_flags_lock_law v3) =====
// ONE CAPABILITY → ONE STATE → MANY PROJECTIONS.
// כל route / tile / feed / post-footer / locale צורך את אותו resolver. אין נוסחת blocked מקומית.
// mode ב-DB: 'all' = כולם חסומים (חוץ מאדמין) · 'anon' = משתמשים רשומים עוברים.

const DEFAULT_MSG = "🔒 האזור נעול זמנית לצורך שדרוגים · חוזרים בקרוב";
// Review-only capability switch. It is compiled into an isolated Preview only
// and never inferred from a URL, browser storage, identity or Production state.
const unlockedPreview = import.meta.env.VITE_UNLOCKED_2029_PREVIEW === "true";
// A restrictive ceiling for this isolated review, never a shared site_flags write.
// The existing resolver still owns roles/loading and every consumer sees one state.
const publicFramePreview = import.meta.env.VITE_PUBLIC_FRAME_PREVIEW === "true";
const previewAdminOnly = new Set(["lock_els", "lock_life_journey", "lock_raziel_site"]);
const LIFE_JOURNEY_PREVIEW_OPEN = import.meta.env?.VITE_LIFE_JOURNEY_PREVIEW_OPEN === "true";

function applyPreviewFeatureState(flag, state) {
  if (PUBLIC_READING_RELEASE || publicFramePreview || flag !== "lock_life_journey" || !LIFE_JOURNEY_PREVIEW_OPEN) return state;
  return resolveFeatureState(null);
}

export function MaintenanceLock({ message, showLogin = false, alternatives = false, homeHref = "/" }) {
  return (
    <div className="mlock" role="status" aria-live="polite">
      <style>{`
        .mlock{min-height:72vh;display:flex;flex-direction:column;align-items:center;justify-content:center;
          text-align:center;padding:48px 22px;direction:rtl;
          font-family:'Heebo','Assistant',system-ui,sans-serif;}
        .mlock img{width:88px;height:88px;border-radius:20px;margin-bottom:22px;
          box-shadow:0 12px 36px rgba(0,0,0,.5);}
        .mlock h1{font-size:clamp(20px,5vw,28px);font-weight:800;margin:0 0 12px;color:#f0dc9a;line-height:1.4;}
        .mlock p{font-size:15.5px;line-height:1.95;max-width:470px;margin:0 auto;color:#cdbf9f;}
        .mlock .sub{font-size:13.5px;margin-top:18px;}
        .mlock a{color:#e8c84a;font-weight:800;text-decoration:none;}
        .mlock a:hover{text-decoration:underline;}
        .mlock a.mlock-cta{display:inline-block;margin-top:20px;background:#e8c84a;color:#1a0e00;
          font-weight:800;font-size:15px;padding:11px 30px;border-radius:999px;}
        .mlock a.mlock-cta:hover{text-decoration:none;filter:brightness(1.06);}
        @media (prefers-color-scheme:light){
          .mlock h1{color:#6d4e0b;} .mlock p{color:#33260a;} .mlock a{color:#8a5a0a;}
          .mlock a.mlock-cta{background:#8a5a0a;color:#fff;}
        }
        :root[data-theme="light"] .mlock h1{color:#6d4e0b;}
        :root[data-theme-2029="light"] .mlock h1{color:#6d4e0b;}
        :root[data-theme-2029="parchment"] .mlock h1{color:#6d4e0b;}
        :root[data-theme="light"] .mlock p{color:#33260a;}
        :root[data-theme-2029="light"] .mlock p{color:#33260a;}
        :root[data-theme-2029="parchment"] .mlock p{color:#33260a;}
        :root[data-theme="light"] .mlock a{color:#8a5a0a;}
        :root[data-theme-2029="light"] .mlock a{color:#8a5a0a;}
        :root[data-theme-2029="parchment"] .mlock a{color:#8a5a0a;}
        :root[data-theme="light"] .mlock a.mlock-cta{background:#8a5a0a;color:#fff;}
        :root[data-theme-2029="light"] .mlock a.mlock-cta{background:#8a5a0a;color:#fff;}
        :root[data-theme-2029="parchment"] .mlock a.mlock-cta{background:#8a5a0a;color:#fff;}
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

// hook בסיסי לשליפת דגל בודד. זהו reader בלבד; סמנטיקת-הגישה נפתרת ב-useFeatureState.
export function useSiteFlag(flag, { pendingScope = null, enabled = true } = {}) {
  const readKey = pendingScope === null ? null : `${pendingScope}\u0000${flag}`;
  const [st, setSt] = useState({ loading: true, lock: null, readKey, enabled });
  useEffect(() => {
    if (!enabled) { setSt({ loading: true, lock: null, readKey, enabled: false }); return; }
    let alive = true;
    setSt({ loading: true, lock: null, readKey, enabled: true });
    getSiteFlags({ pendingScope })
      .then(f => { if (alive) setSt({ loading: false, lock: f[flag] || null, readKey, enabled: true }); })
      .catch(() => { if (alive) setSt({ loading: false, lock: null, readKey, enabled: true }); });
    return () => { alive = false; };
  }, [flag, pendingScope, enabled]);
  return st.enabled !== enabled || (readKey !== null && st.readKey !== readKey) ? { loading: true, lock: null } : st;
}

// pure resolver — מקור יחיד לכל נוסחת availability/access.
// שפה/locale אינה פרמטר בכוונה: לפי content_translation_law v2 היא Projection בלבד.
export function resolveFeatureState(lock, {
  user = null,
  isAdmin = false,
  requireFlag = false,
  previewBypass = false,
  adminOnly = false,
} = {}) {
  // A Preview restriction can narrow access, including a broad review bypass;
  // it can never grant access or replace an explicit shared lock.
  if (adminOnly && !isAdmin) return {
    enabled: true, mode: "all", blocked: true, allowed: false,
    adminBypass: false, registeredBypass: false, previewBypass: false,
    publicState: "closed", viewerState: "closed", message: lock?.message || DEFAULT_MSG,
    showLogin: false, status: "building",
  };
  if (previewBypass) {
    return {
      enabled: !!lock?.enabled,
      mode: lock?.mode || "all",
      blocked: false,
      allowed: true,
      adminBypass: false,
      registeredBypass: false,
      previewBypass: true,
      publicState: "preview_only",
      viewerState: "preview_bypass",
      message: lock?.message || DEFAULT_MSG,
      showLogin: false,
      status: "active",
    };
  }
  // A named launch gate must exist explicitly before it can open, including to
  // admins. The server capability gate also denies unknown flags.
  if (!lock && requireFlag) {
    return {
      enabled: true, mode: "all", blocked: true, allowed: false,
      adminBypass: false, registeredBypass: false,
      publicState: "closed", viewerState: "closed",
      message: DEFAULT_MSG, showLogin: false, status: "building",
    };
  }
  const enabled = !!lock?.enabled;
  const mode = lock?.mode || "all";
  const adminBypass = !!isAdmin;
  const registeredBypass = enabled && mode === "anon" && !!user;
  const blocked = enabled && !adminBypass && !registeredBypass;
  const publicState = !enabled ? "open" : mode === "anon" ? "registered_only" : "closed";
  const viewerState = adminBypass && enabled ? "admin_bypass" : registeredBypass ? "registered_bypass" : publicState;

  return {
    enabled,
    mode,
    blocked,
    allowed: !blocked,
    adminBypass,
    registeredBypass,
    publicState,
    viewerState,
    message: lock?.message || DEFAULT_MSG,
    showLogin: blocked && mode === "anon",
    // semantic status for cards/nav; translated copy is downstream, not truth here.
    status: !enabled ? "active" : mode === "anon" ? "registered_only" : "building",
  };
}

// canonical hook for every feature-controlled surface.
export function useFeatureState(flag, { requireFlag = false, active = true, readPublic = false } = {}) {
  const { user, isAdmin, loading: authLoading } = useAuth();
  // Shared public policy only; the canonical resolver below still decides access.
  // A principal or Router navigation change starts a fresh read, even at one URL.
  // Compile-time separation keeps the Legacy read behavior unchanged.
  const pendingScope = typeof __SOD_2029_BUILD__ !== "undefined" && __SOD_2029_BUILD__
    ? JSON.stringify([user?.id || "anon", typeof window !== "undefined" ? [window.location.pathname, window.location.search, window.location.hash, window.history.state?.key || "initial"] : []])
    : null;
  // In the public reading release a flag that the release opens to everyone (lock_world, lock_number, lock_gematria, lock_books, lock_els) is open
  // to everyone: a visitor, a member and the administrator alike, and it does not wait for sign-in or for a flag read. The public ceiling is the floor
  // for every viewer. Before, the administrator's state for these areas came from the shared flag table: a new read on every navigation (the read scope
  // includes the history key), "locked" while it was in flight, and closed for good when the flag row did not come back, because requireFlag fails
  // closed even for the administrator. So the one person who can open everything could see Books and the Number page locked while a visitor saw them open.
  const openToEveryone = PUBLIC_READING_RELEASE && publicReadingFeatureLock(flag).enabled === false;
  const liveHeichal = PUBLIC_READING_RELEASE && flag === "lock_heichal" && (isAdmin || readPublic);
  const { loading, lock } = useSiteFlag(flag, { pendingScope, enabled: active && (!PUBLIC_READING_RELEASE || isAdmin || liveHeichal) && !openToEveryone });
  return useMemo(() => {
    if (openToEveryone) {
      return {
        flag,
        loading: false,
        lock: null,
        ...applyPreviewFeatureState(flag, resolveFeatureState(publicReadingFeatureLock(flag), { user: null, isAdmin: false, requireFlag: false })),
        adminViewAllowed: false,
      };
    }
    const publicCeiling = PUBLIC_READING_RELEASE && !isAdmin && !liveHeichal;
    const pendingAdmission = PUBLIC_READING_RELEASE && (authLoading || (!publicCeiling && loading));
    // lock_heichal is an explicit public switch. Even a signed-in member
    // needs enabled=false; the registered-only mode never opens this workspace.
    const liveLock = liveHeichal && typeof lock?.enabled === "boolean" ? { ...lock, mode: "all" } : null;
    const resolved = resolveFeatureState(pendingAdmission ? null : liveHeichal ? liveLock : publicCeiling ? publicReadingFeatureLock(flag) : lock, {
      user: publicCeiling ? null : user,
      isAdmin: !pendingAdmission && !authLoading && isAdmin,
      requireFlag: pendingAdmission || liveHeichal || requireFlag,
      previewBypass: !PUBLIC_READING_RELEASE && unlockedPreview && !(publicFramePreview && previewAdminOnly.has(flag)),
      adminOnly: !PUBLIC_READING_RELEASE && publicFramePreview && previewAdminOnly.has(flag),
    });
    return {
      flag,
      loading: publicCeiling ? authLoading : loading || authLoading,
      lock,
      ...applyPreviewFeatureState(flag, resolved),
      // Admin uses the same canonical resolver and existing server checks.
      // Unknown required capabilities stay closed; no screen-only bypass.
      adminViewAllowed: false,
    };
  }, [flag, loading, authLoading, lock, user, isAdmin, requireFlag, openToEveryone, liveHeichal]);
}

// עטיפה ברמת-הראוט. כל לוגיקת access מגיעה מה-resolver הקנוני — אין נוסחה מקומית.
export default function Locked({ flag, children, requireFlag = false, homeHref = "/", renderBlocked = null, allowAdminView = false }) {
  const state = useFeatureState(flag, { requireFlag, readPublic: flag === "lock_heichal" });
  if (state.loading) return null;
  if (state.blocked && !(allowAdminView && state.adminViewAllowed)) {
    if (renderBlocked) return renderBlocked(state);
    return <>
      <MaintenanceLock message={state.message} showLogin={state.showLogin} homeHref={homeHref} />
      {PUBLIC_READING_RELEASE && flag === "lock_heichal" ? <p className="sod29-section" dir="rtl"><Link to="/findings">לממצאים שפורסמו</Link></p> : null}
    </>;
  }
  return children;
}
