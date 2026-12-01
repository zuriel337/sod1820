// Gate: הגדרות ותשתיות. Flags are read here and changed only by ZURIEL's explicit approval through the server (site_flags_lock_law;
// CLAUDE.md §0.4: "שינוי דגל" is a gated action) — this screen has no flag write. Connected services are reported by the state of
// their existing readers, not by a secret. The full census of mechanisms lives in the depth layer.
import React from "react";
import supabase from "../../lib/supabaseApi2029.js";
import { CENSUS_20261201 } from "../../lib/admin2029/adminTree2029.js";
import { CLOSURE_BOARD } from "../../lib/admin2029/closureBoard2029.js";
import { WORK_BUCKETS, boardSummary, freezeState, workClosure } from "../../lib/admin2029/closure2029.js";
import { ReadState, Stat, fmt, useAdminRead, when } from "./adminShared2029.jsx";

// Open work from the existing admin-only reader of the work log (get_work_log_current checks role=admin in its body); columns and
// rows are limited on the server. Read only: no status, archive or supersede write from this screen.
async function readWork() {
  const since = new Date(Date.now() - 30 * 864e5).toISOString();
  const { data, error } = await supabase.rpc("get_work_log_current").select("task_key,from_actor,created_at,status,topic,open_threads")
    .gte("created_at", since).order("created_at", { ascending: false }).limit(600);
  if (error) throw error;
  return data || [];
}

function ClosurePanel() {
  const work = useAdminRead(readWork, []);
  const groups = boardSummary(CLOSURE_BOARD);
  return <section className="adm29-panel" aria-label="סגירה וסדר שחרור" data-admin-closure="true">
    <h3>סגירה וסדר שחרור</h3>
    <ReadState state={work} label="יומן העבודה">{rows => {
      const freeze = freezeState(rows), w = workClosure(rows);
      return <>
        {freeze.active ? <p className="adm29-warn" data-admin-closure-freeze="true">פתיחת עבודות חדשות שאינן חיוניות מוקפאת מ־{when(freeze.since)}, עד שיוכרעו מנגנון הסגירה וסדר השחרור.</p> : null}
        <div className="adm29-stats">
          {WORK_BUCKETS.filter(b => b.id !== "closed").map(b => <Stat key={b.id} label={b.label} value={fmt(w.counts[b.id])} />)}
          <Stat label="ללא בעלים או החלטה" value={fmt(w.counts.noDecision)} /><Stat label="ללא תנועה 7 ימים" value={fmt(w.counts.stale)} />
        </div>
        <details><summary>עבודות פתוחות לפי משימה ({w.open.length})</summary>
          <ul className="adm29-rows">{w.open.slice(0, 60).map(t => <li key={t.taskKey} data-admin-closure-task={t.bucket}>
            <span><code dir="ltr">{t.taskKey}</code><small>{t.actor || "ללא בעלים"} · {when(t.at)} · {t.topic}</small>{t.next ? <small>הבא: {t.next}</small> : <small>אין החלטה או צעד הבא</small>}</span>
            <span className="r29-badge">{WORK_BUCKETS.find(b => b.id === t.bucket)?.label || "מצב לא מזוהה"}{t.stale ? " · ישנה" : ""}</span></li>)}</ul>
        </details>
      </>;
    }}</ReadState>
    <h4>עבודה פתוחה לפי סיווג ({CLOSURE_BOARD.prs.length})</h4>
    <div className="adm29-stats">{groups.map(g => <Stat key={g.cls} label={g.he} value={fmt(g.prs.length)} hint={g.release} />)}</div>
    {groups.map(g => <details key={g.cls} data-admin-closure-class={g.cls}><summary>{g.he} ({g.prs.length}) · {g.action}</summary>
      <p className="adm29-note">{g.proof}</p>
      <ul className="adm29-rows">{g.prs.map(p => <li key={p.label}><span>{p.kind === "pr" ? <a href={`https://github.com/${CLOSURE_BOARD.repo}/pull/${p.number}`} target="_blank" rel="noopener noreferrer">#{p.number}</a> : "ענף"} {p.title || p.branch}
        <small dir="ltr">{p.branch} @ {p.head}</small><small>{CLOSURE_BOARD.stages?.[p.stage] || p.stage} · {(p.reasons || [])[0] || ""}</small>
        <small>מאחורי main ב־{fmt(p.attrs?.behind)} · ללא עדכון {fmt(p.attrs?.idleDays)} ימים (נתון, לא נטישה){p.owner ? ` · בעלים: ${p.owner.actor} / ${p.owner.taskKey}` : ""}</small></span></li>)}</ul>
    </details>)}
    <p className="adm29-note">משקף בלבד: הסיווג נעשה ב־<code dir="ltr">scripts/closure-gate-2029.mjs</code> מתוך GitHub, git והיומן; נקרא ב־{when(CLOSURE_BOARD.readAt)} (main {CLOSURE_BOARD.main}{CLOSURE_BOARD.production ? `, ייצור ${String(CLOSURE_BOARD.production.sha).slice(0, 9)}` : ""}){CLOSURE_BOARD.worklogRead ? "" : " · בצילום הזה היומן לא נקרא, ולכן בעלות והשהיות אינן מוצגות בו"}. הסמכות נשארת ביומן, ב־GitHub ובך: מכאן אין סגירה, מיזוג או מחיקה.</p>
  </section>;
}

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
    <ClosurePanel />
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
