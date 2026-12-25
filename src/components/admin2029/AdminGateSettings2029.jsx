// Gate: הגדרות ותשתיות. Flags are read here and changed only by ZURIEL's explicit approval through the server (site_flags_lock_law;
// CLAUDE.md §0.4: "שינוי דגל" is a gated action) — this screen has no flag write. Connected services are reported by the state of
// their existing readers, not by a secret. The full census of mechanisms lives in the depth layer.
import React from "react";
import supabase from "../../lib/supabaseApi2029.js";
import { CENSUS_20261201 } from "../../lib/admin2029/adminTree2029.js";
import { CLOSURE_BOARD } from "../../lib/admin2029/closureBoard2029.js";
import { WORK_BUCKETS, boardSummary, freezeState, workClosure } from "../../lib/admin2029/closure2029.js";
import { getSystemHealth } from "../../lib/visits.js";
import { serviceEvidence } from "../../lib/admin2029/serviceEvidence2029.js";
import { publicReleaseLock } from "../../lib/closedAreas2029.js";
import { Fold, ReadState, Stat, fmt, useAdminRead, when } from "./adminShared2029.jsx";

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
  return <section className="adm29-panel" aria-label="עבודות פתוחות וסדר שחרור" data-admin-closure="true">
    <h3>עבודות פתוחות וסדר שחרור</h3>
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
            <span><bdi>{t.topic || t.taskKey}</bdi><small>{t.actor || "ללא בעלים"} · {when(t.at)}{t.topic ? <> · <bdi dir="ltr">{t.taskKey}</bdi></> : null}</small>{t.next ? <small>הבא: {t.next}</small> : <small>אין החלטה או צעד הבא</small>}</span>
            <span className="r29-badge">{WORK_BUCKETS.find(b => b.id === t.bucket)?.label || "מצב לא מזוהה"}{t.stale ? " · ישנה" : ""}</span></li>)}</ul>
        </details>
      </>;
    }}</ReadState>
    <h4>חבילות פתוחות לפי מצב ({CLOSURE_BOARD.prs.length})</h4>
    <div className="adm29-stats">{groups.map(g => <Stat key={g.cls} label={g.he} value={fmt(g.prs.length)} />)}</div>
    {groups.map(g => <details key={g.cls} data-admin-closure-class={g.cls}><summary>{g.he} ({g.prs.length}) · {g.action}</summary>
      <p className="adm29-note">{g.proof}</p>
      <ul className="adm29-rows">{g.prs.map(p => <li key={p.label}><span>{p.kind === "pr" ? <a href={`https://github.com/${CLOSURE_BOARD.repo}/pull/${p.number}`} target="_blank" rel="noopener noreferrer">#{p.number}</a> : "ענף"} {p.title || p.branch}
        <small dir="ltr">{p.branch} @ {p.head}</small><small>{CLOSURE_BOARD.stages?.[p.stage] || p.stage} · {(p.reasons || [])[0] || ""}</small>
        <small>מאחורי main ב־{fmt(p.attrs?.behind)} · ללא עדכון {fmt(p.attrs?.idleDays)} ימים (נתון, לא נטישה){p.owner ? ` · בעלים: ${p.owner.actor} / ${p.owner.taskKey}` : ""}</small></span></li>)}</ul>
    </details>)}
    <p className="adm29-note is-centred">משקף בלבד: ההכרעות נשארות ביומן ובאישור מפורש. צולם {when(CLOSURE_BOARD.readAt)}{CLOSURE_BOARD.worklogRead ? "" : ", בלי קריאת היומן, ולכן בעלות והשהיות אינן מוצגות בו"}.</p>
    <details><summary>פרטים מתקדמים: מקור הסיווג</summary><p className="adm29-note is-centred">משקף בלבד: הסיווג נעשה ב־<code dir="ltr">scripts/closure-gate-2029.mjs</code> מתוך GitHub, git והיומן; נקרא ב־{when(CLOSURE_BOARD.readAt)} (main {CLOSURE_BOARD.main}{CLOSURE_BOARD.production ? `, ייצור ${String(CLOSURE_BOARD.production.sha).slice(0, 9)}` : ""}){CLOSURE_BOARD.worklogRead ? "" : " · בצילום הזה היומן לא נקרא, ולכן בעלות והשהיות אינן מוצגות בו"}. הסמכות נשארת ביומן, ב־GitHub ובך: מכאן אין סגירה, מיזוג או מחיקה.</p></details>
  </section>;
}

// The areas the site itself shows as open or closed. For these the row is only half the answer: the public release may still hold an area closed
// (publicReleaseLock, the one rule every screen follows). test/live-locks-337.test.mjs keeps this list equal to the flags the screens ask for.
export const PROJECTED_LOCKS = new Set(["lock_world", "lock_number", "lock_gematria", "lock_books", "lock_els", "lock_heichal", "lock_raziel_site", "lock_life_journey", "lock_context_actions", "lock_context_tools"]);
export function lockStateText(row) {
  const table = row.enabled ? "נעול" : "פתוח";
  if (!PROJECTED_LOCKS.has(row.key)) return table;
  const live = publicReleaseLock(row.key, row).enabled === true;
  return live === (row.enabled === true) ? table : "פתוח בטבלה · סגור באתר";
}

// What each switch opens or closes, in words. A switch with no name here is shown by its own key, never hidden.
const FLAG_NAMES = {
  lock_world: "העולם", lock_number: "דף המספר", lock_gematria: "הגימטריה", lock_books: "הספרים", lock_els: "הצופן", lock_heichal: "ההיכל", lock_raziel_site: "רזיאל באתר",
  lock_raziel_voice: "רזיאל הקולי", lock_life_journey: "מסע החיים", lock_context_actions: "פעולות לפי הקשר", lock_context_tools: "כלים לפי הקשר", lock_convergence_tree: "עץ ההתכנסויות",
  lock_cross: "הצלבה", lock_cross_channel_companion: "ליווי בין ערוצים", lock_forum: "הפורום", lock_galleries: "הגלריות", lock_guided_spatial: "סיור מרחבי מודרך", lock_name_reading: "קריאת השם",
  lock_number_reading: "קריאת המספר", lock_post_listen: "האזנה לפוסט", lock_private_research_corpus: "מאגר המחקר הפרטי", lock_proactive_research_pulse: "דופק מחקר יזום", lock_reality: "זרם המציאות",
  lock_research: "המחקר", lock_research_audio_brief: "תקציר קולי למחקר", lock_research_to_media: "ממחקר למדיה", fx_analytics: "מדידת האתר", fx_home_convergences: "התכנסויות בדף הבית",
  fx_now_feed: "פיד ״עכשיו״", fx_number_dossier: "תיק המספר", fx_number_journey: "מסע במספר", fx_number_lookup_page: "דף חיפוש מספר", home_featured_discovery: "תגלית מובחרת בדף הבית",
};
export const flagName = key => FLAG_NAMES[key] || key;
// The name of a background job is a technical detail: the sentence itself (ran, failed, when) stays in front.
const plain = text => String(text || "").replace(/המשימה [a-z0-9]+(?:-[a-z0-9]+)+/g, "משימה אחת").replace(/ ?\([a-z0-9]+(?:-[a-z0-9]+)+\)/g, "").replace(/[a-z0-9]+(?:-[a-z0-9]+)+: /g, "");

async function readFlags() {
  const { data, error } = await supabase.from("site_flags").select("key,enabled,mode,message,updated_at").order("key");
  if (error) throw error;
  return data || [];
}

export default function AdminGateSettings2029() {
  const flags = useAdminRead(readFlags, []);
  const health = useAdminRead(getSystemHealth, []);
  return <div className="adm29-gate-body" data-admin-settings="true">
    <section className="adm29-panel" aria-label="דגלי האתר">
      <h3>מה פתוח ומה נעול באתר</h3>
      <ReadState state={flags} label="דגלי האתר">{rows => {
        const locks = rows.filter(r => r.key.startsWith("lock_")), features = rows.filter(r => !r.key.startsWith("lock_"));
        return <>
          <div className="adm29-stats"><Stat label="אזורים נעולים" value={fmt(locks.filter(r => r.enabled).length)} /><Stat label="אזורים פתוחים" value={fmt(locks.filter(r => !r.enabled).length)} /><Stat label="יכולות פעילות" value={fmt(features.filter(r => r.enabled).length)} /></div>
          {[...new Set(locks.map(lockStateText))].sort((a, b) => a === "פתוח" ? -1 : b === "פתוח" ? 1 : a.localeCompare(b, "he")).map(state => { const names = locks.filter(r => lockStateText(r) === state);
            return <p key={state} className="adm29-names" data-admin-locks={state}><strong>{state} ({fmt(names.length)})</strong>{names.map(r => <span key={r.key}>{flagName(r.key)}{r.mode === "anon" ? " (לאורחים)" : ""}</span>)}</p>; })}
          <details><summary>מתי כל אזור השתנה ({locks.length})</summary><ul className="adm29-rows">{locks.map(r => <li key={r.key}><span><bdi>{flagName(r.key)}</bdi><small>{r.mode === "anon" ? "לאורחים בלבד" : "לכולם"} · {when(r.updated_at)}</small></span><span className="sod29-chip">{lockStateText(r)}</span></li>)}</ul></details>
          <details><summary>היכולות ({features.length})</summary><ul className="adm29-rows">{features.map(r => <li key={r.key}><span><bdi>{flagName(r.key)}</bdi><small>{when(r.updated_at)}</small></span><span className="sod29-chip">{r.enabled ? "פעיל" : "כבוי"}</span></li>)}</ul></details>
          <details><summary>פרטים מתקדמים: שמות הדגלים</summary><ul className="adm29-rows">{rows.map(r => <li key={r.key}><span>{flagName(r.key)}</span><code dir="ltr">{r.key}</code></li>)}</ul></details>
        </>;
      }}</ReadState>
      <p className="adm29-note is-centred">פתיחה או נעילה אינן נעשות מכאן: הן מחייבות אישור מפורש ונעשות בשרת בלבד.</p>
    </section>
    <section className="adm29-panel" aria-label="שירותים מחוברים">
      <h3>שירותים מחוברים</h3>
      <ReadState state={health} label="מצב השירותים">{d => <ul className="adm29-rows" data-admin-services="measured">{(serviceEvidence(d, when) || []).map(s => <li key={s.name} data-measured={s.measured}><span>{s.name}<small>{plain(s.role)}</small><small>{plain(s.text)}</small></span><span className="sod29-chip">{s.measured ? "נמדד" : "לא נבדק כאן"}</span></li>)}</ul>}</ReadState>
      <p className="adm29-note is-centred">«נמדד» אומר שנמצאה ראיה לריצה או לשימוש, לא שההודעות הגיעו.</p>
    </section>
    <ClosurePanel />
    <div className="adm29-quiet"><Fold id="mechanisms" title="פרטים מתקדמים: מנגנוני המערכת והמשימות של השירותים">
      <ReadState state={health} label="משימות השירותים">{d => <ul className="adm29-rows">{(serviceEvidence(d, when) || []).map(s => <li key={s.name}><span>{s.name}<small>{s.role}</small><small>{s.text}</small></span></li>)}</ul>}</ReadState>
      <div className="adm29-census">
        <span><b>{fmt(CENSUS_20261201.adminFunctions)}</b><small>פונקציות ניהול</small></span>
        <span><b>{fmt(CENSUS_20261201.functions)}</b><small>פונקציות במסד</small></span>
        <span><b>{fmt(CENSUS_20261201.triggers)}</b><small>טריגרים</small></span>
        <span><b>{fmt(CENSUS_20261201.cronActive)}/{fmt(CENSUS_20261201.cronJobs)}</b><small>ריצות רקע פעילות</small></span>
        <span><b>{fmt(CENSUS_20261201.edgeFunctions)}</b><small>Edge Functions</small></span>
      </div>
      <p className="adm29-note is-centred">צילום מ־{CENSUS_20261201.readAt}. הפירוט המלא, מה עובד ומה ממתין להחלטה, בעומק המערכת.</p>
    </Fold></div>
  </div>;
}
