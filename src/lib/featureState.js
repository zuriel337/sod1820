import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useAuth } from "./AuthContext.jsx";
import { getSiteFlags } from "./supabase.js";
import { liveLocks } from "./liveLocks2029.js";
import { PUBLIC_READING_RELEASE, publicReadingFeatureLock } from "./publicReadingRelease2029.js";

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

// Package 7. An area the release opens is open from the first frame; when a read that
// some consumer already makes comes back with that area's row closed, every projection closes together, with no build. An empty or failed read
// teaches nothing: the last known state stays.
const LIVE_LOCKS_STALE_MS = 60000;
const liveLockListeners = new Set();
export function learnSiteFlags(flags, now = Date.now()) {
  if (!flags || !Object.keys(flags).length) return;
  liveLocks.flags = flags; liveLocks.at = now;
  for (const listener of [...liveLockListeners]) listener();
}
// A tab that comes back after more than a minute asks again, once for all consumers. Navigation already asks.
function refreshStaleLocks() {
  if (document.visibilityState !== "visible" || !liveLocks.at || Date.now() - liveLocks.at < LIVE_LOCKS_STALE_MS) return;
  liveLocks.at = Date.now();
  getSiteFlags({ pendingScope: "tab-return" }).then(flags => learnSiteFlags(flags)).catch(() => {});
}
function subscribeLiveLocks(listener) {
  if (!liveLockListeners.size) document.addEventListener("visibilitychange", refreshStaleLocks);
  liveLockListeners.add(listener);
  return () => {
    liveLockListeners.delete(listener);
    if (!liveLockListeners.size) document.removeEventListener("visibilitychange", refreshStaleLocks);
  };
}

// What the public sees for one flag in the reading release, from its live row. The one rule for every projection and for the admin center:
// an area the release opens can be closed by its row; the Hall follows its row alone; the rest stays closed until its own package admits it on the server.
export function publicReleaseLock(flag, row = null) {
  const release = publicReadingFeatureLock(flag);
  if (!release.enabled) return row?.enabled === true ? { ...row, mode: row.mode || "all" } : release;
  if (flag === "lock_heichal" && typeof row?.enabled === "boolean") return { ...row, mode: "all" };
  return release;
}

// The whole live table for a surface that lists many areas, with closedAreaFlag (src/lib/closedAreas2029.js). No request of its own.
export const useLiveLocks = () => useSyncExternalStore(subscribeLiveLocks, () => PUBLIC_READING_RELEASE ? liveLocks.flags : null, () => null);

// hook בסיסי לשליפת דגל בודד. זהו reader בלבד; סמנטיקת-הגישה נפתרת ב-useFeatureState.
export function useSiteFlag(flag, { pendingScope = null, enabled = true } = {}) {
  const readKey = pendingScope === null ? null : `${pendingScope}\u0000${flag}`;
  const [st, setSt] = useState({ loading: true, lock: null, readKey, enabled });
  useEffect(() => {
    if (!enabled) { setSt({ loading: true, lock: null, readKey, enabled: false }); return; }
    let alive = true;
    setSt({ loading: true, lock: null, readKey, enabled: true });
    getSiteFlags({ pendingScope })
      .then(f => { learnSiteFlags(f); if (alive) setSt({ loading: false, lock: f[flag] || null, readKey, enabled: true }); })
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
  // Package 7: that is the first answer. A live row that closes the area closes it for the public everywhere at once; the administrator keeps the bypass.
  const liveTable = useLiveLocks();
  const openToEveryone = PUBLIC_READING_RELEASE && publicReadingFeatureLock(flag).enabled === false;
  const live = openToEveryone ? liveTable?.[flag] || null : null;
  const liveHeichal = PUBLIC_READING_RELEASE && flag === "lock_heichal" && (isAdmin || readPublic);
  const { loading, lock } = useSiteFlag(flag, { pendingScope, enabled: active && (!PUBLIC_READING_RELEASE || isAdmin || liveHeichal) && !openToEveryone });
  return useMemo(() => {
    if (openToEveryone) {
      return {
        flag,
        loading: false,
        lock: live,
        ...applyPreviewFeatureState(flag, resolveFeatureState(publicReleaseLock(flag, live), { user, isAdmin, requireFlag: false })),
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
  }, [flag, loading, authLoading, lock, user, isAdmin, requireFlag, openToEveryone, liveHeichal, live]);
}
