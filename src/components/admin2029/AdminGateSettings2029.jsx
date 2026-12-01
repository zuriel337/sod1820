// Gate: הגדרות ותשתיות. Flags are read here and changed only by ZURIEL's explicit approval through the server (site_flags_lock_law;
// CLAUDE.md §0.4: "שינוי דגל" is a gated action) — this screen has no flag write. Connected services are reported by the state of
// their existing readers, not by a secret. The full census of mechanisms lives in the depth layer.
import React from "react";
import supabase from "../../lib/supabaseApi2029.js";
import { CENSUS_20261201 } from "../../lib/admin2029/adminTree2029.js";
import { ReadState, Stat, fmt, useAdminRead, when } from "./adminShared2029.jsx";

async function readFlags() {
  const { data, error } = await supabase.from("site_flags").select("key,enabled,mode,message,updated_at").order("key");
  if (error) throw error;
  return data || [];
}

const SERVICES = [
  ["Supabase", "מסד, אימות, אחסון ו־Edge Functions", "פעיל"],
  ["Vercel", "פריסה, דומיינים ו־Web Analytics", "פעיל · קורא ניתוח תנועה בשער האנליטיקס"],
  ["Google Analytics 4", "סנכרון יומי (ga4-daily-server-sync)", "פעיל · נבדק בשער האנליטיקס"],
  ["Google Search Console", "סנכרון יומי (gsc-daily-sync)", "פעיל · נבדק בשער האנליטיקס"],
  ["Resend", "דיוור, ברכה ותשובות", "פעיל · נבדק בספירת נמענים"],
  ["Anthropic", "רזיאל, ניתוחים ותמלול מטא־דאטה", "פעיל"],
  ["WhatsApp", "קליטת ערוצים ובוטים", "פעיל · חלק מהבוטים כבויים"],
  ["Meta / Facebook", "שיתוף ופרסום", "קיים · לא נבדק כאן"],
  ["Microsoft Clarity", "הקלטות ומפות חום", "לא מחובר"],
];

export default function AdminGateSettings2029() {
  const flags = useAdminRead(readFlags, []);
  return <div className="adm29-gate-body" data-admin-settings="true">
    <section className="adm29-panel" aria-label="דגלי האתר">
      <h3>דגלי האתר</h3>
      <ReadState state={flags} label="דגלי האתר">{rows => {
        const locks = rows.filter(r => r.key.startsWith("lock_")), features = rows.filter(r => !r.key.startsWith("lock_"));
        return <>
          <div className="adm29-stats"><Stat label="אזורים נעולים" value={fmt(locks.filter(r => r.enabled).length)} /><Stat label="אזורים פתוחים" value={fmt(locks.filter(r => !r.enabled).length)} /><Stat label="יכולות פעילות" value={fmt(features.filter(r => r.enabled).length)} /></div>
          <details><summary>נעילות אזורים ({locks.length})</summary><ul className="adm29-rows">{locks.map(r => <li key={r.key}><span><code dir="ltr">{r.key}</code><small>{r.mode === "anon" ? "לאורחים בלבד" : "לכולם"} · {when(r.updated_at)}</small></span><span className="sod29-chip">{r.enabled ? "נעול" : "פתוח"}</span></li>)}</ul></details>
          <details><summary>יכולות ({features.length})</summary><ul className="adm29-rows">{features.map(r => <li key={r.key}><span><code dir="ltr">{r.key}</code><small>{when(r.updated_at)}</small></span><span className="sod29-chip">{r.enabled ? "פעיל" : "כבוי"}</span></li>)}</ul></details>
        </>;
      }}</ReadState>
      <p className="adm29-note">שינוי דגל אינו נעשה מכאן: הוא מחייב את אישורך המפורש ונעשה בשרת בלבד.</p>
    </section>
    <section className="adm29-panel" aria-label="שירותים מחוברים">
      <h3>שירותים מחוברים</h3>
      <ul className="adm29-rows">{SERVICES.map(([name, role, state]) => <li key={name}><span>{name}<small>{role}</small></span><span className="sod29-chip">{state}</span></li>)}</ul>
    </section>
    <section className="adm29-panel" aria-label="מנגנונים">
      <h3>מנגנוני המערכת</h3>
      <div className="adm29-census">
        <span><b>{fmt(CENSUS_20261201.adminFunctions)}</b><small>פונקציות ניהול</small></span>
        <span><b>{fmt(CENSUS_20261201.functions)}</b><small>פונקציות במסד</small></span>
        <span><b>{fmt(CENSUS_20261201.triggers)}</b><small>טריגרים</small></span>
        <span><b>{fmt(CENSUS_20261201.cronActive)}/{fmt(CENSUS_20261201.cronJobs)}</b><small>ריצות רקע פעילות</small></span>
        <span><b>{fmt(CENSUS_20261201.edgeFunctions)}</b><small>Edge Functions</small></span>
      </div>
      <p className="adm29-note">צילום מ־{CENSUS_20261201.readAt}. הפירוט המלא, מה עובד ומה ממתין להחלטה, בשכבת העומק.</p>
    </section>
  </div>;
}
