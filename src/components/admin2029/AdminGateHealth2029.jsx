// Gate: בריאות האתר. The calm summary on top (admin_system_health), the existing maintenance queue and speed centre below, and the
// full technical depth (egress, video map, root traces) stays in the existing Control Plane at /2029/control (architecture freeze:
// one home for runtime observability, linked, not copied). Speed follows the existing speed map and Speed Law thresholds as read.
import React, { Suspense, lazy } from "react";
import { Link } from "react-router-dom";
import { getSystemHealth } from "../../lib/visits.js";
import { anomalies } from "../../lib/admin2029/adminFront2029.js";
import { ReadState, Reading, Stat, fmt, useAdminRead, when } from "./adminShared2029.jsx";

const MaintenanceAttention2029 = lazy(() => import("../experience2029/MaintenanceAttention2029.jsx"));
const OperationalMetrics2029 = lazy(() => import("../experience2029/OperationalMetrics2029.jsx"));
const mib = v => v == null || !Number.isFinite(Number(v)) ? "—" : `${(Number(v) / 1048576).toLocaleString("he-IL", { maximumFractionDigits: 1 })} MiB`;

export default function AdminGateHealth2029({ principal }) {
  const health = useAdminRead(getSystemHealth, []);
  return <div className="adm29-gate-body" data-admin-health="true">
    <section className="adm29-panel" aria-label="מצב המערכת">
      <div className="adm29-panel-head"><h3>מצב המערכת</h3><Link className="r29-btn is-quiet" to="/2029/control">חדר הבקרה הטכני</Link></div>
      <ReadState state={health} label="מצב המערכת">{d => {
        const list = anomalies(d) || [];
        const jobs = Array.isArray(d.cron) ? d.cron : [];
        return <>
          <p className="adm29-note">דגימה: {when(d.generated_at)}</p>
          {list.length ? <ul className="adm29-rows" data-admin-anomalies={list.length}>{list.map(a => <li key={a.id}><span>{a.label}</span><span className="sod29-chip">דורש בדיקה</span></li>)}</ul>
            : <p className="adm29-ok">לא נמצאה חריגה בקריאה הזו. זה מצב הדגימה, לא הבטחה.</p>}
          <div className="adm29-stats">
            <Stat label="AI · 7 ימים" value={d.usage?.ai_cost_usd_7d == null ? "—" : `$${Number(d.usage.ai_cost_usd_7d).toFixed(2)}`} />
            <Stat label="חיבורי מסד" value={`${fmt(d.db?.connections)} / ${fmt(d.db?.max_connections)}`} />
            <Stat label="התראות אבטחה פתוחות" value={fmt(d.security?.unacked)} />
            <Stat label="ריצות רקע בדגימה" value={fmt(jobs.length)} />
            <Stat label="תעבורה החוצה · אחרונה" value={mib(d.usage?.storage_egress_observed_latest?.storage_get_bytes)} />
          </div>
          {jobs.length ? <details><summary>ריצות רקע</summary><ul className="adm29-rows">{jobs.map(j => <li key={j.job_name}><span>{j.job_name}<small>אחרונה {when(j.last_run_at)}</small></span><span className="adm29-row"><span className="sod29-chip">{j.active ? "פעיל" : "כבוי"}</span><span className="sod29-chip">{j.last_status || "—"}</span></span></li>)}</ul></details> : null}
        </>;
      }}</ReadState>
      <p className="adm29-note">ב־Supabase מוגדרות 38 ריצות רקע, 30 מהן פעילות (מפקד 1.12.2026). גיבויים מנוהלים אצל הספק, ואין להם קורא בממשק.</p>
    </section>
    <Suspense fallback={<Reading label="פותח תחזוקה והמלצות" />}><MaintenanceAttention2029 /></Suspense>
    <Suspense fallback={<Reading label="פותח את מרכז המהירות" />}><OperationalMetrics2029 principal={principal} /></Suspense>
  </div>;
}
