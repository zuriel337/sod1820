// Gate: בריאות האתר. The calm summary on top (admin_system_health), the existing maintenance queue and speed centre below, and the
// full technical depth (egress, video map, root traces) stays in the existing Control Plane at /2029/control (architecture freeze:
// one home for runtime observability, linked, not copied). Speed follows the existing speed map and Speed Law thresholds as read.
import React, { Suspense, lazy } from "react";
import { Link } from "react-router-dom";
import { getSystemHealth } from "../../lib/visits.js";
import { anomalies } from "../../lib/admin2029/adminFront2029.js";
import { Fold, ReadState, Reading, Stat, fmt, useAdminRead, when } from "./adminShared2029.jsx";

const MaintenanceAttention2029 = lazy(() => import("../experience2029/MaintenanceAttention2029.jsx"));
const OperationalMetrics2029 = lazy(() => import("../experience2029/OperationalMetrics2029.jsx"));
const mib = v => v == null || !Number.isFinite(Number(v)) ? "—" : `${(Number(v) / 1048576).toLocaleString("he-IL", { maximumFractionDigits: 1 })} MiB`;

const RUN = { succeeded: "הצליחה", failed: "נכשלה", running: "רצה עכשיו", starting: "מתחילה" };

export default function AdminGateHealth2029({ principal }) {
  const health = useAdminRead(getSystemHealth, []);
  return <div className="adm29-gate-body" data-admin-health="true">
    <section className="adm29-panel" aria-label="מצב המערכת">
      <h3>מצב המערכת</h3>
      <ReadState state={health} label="מצב המערכת">{d => {
        const list = anomalies(d) || [];
        const jobs = Array.isArray(d.cron) ? d.cron : [];
        return <>
          {list.length ? <ul className="adm29-rows" data-admin-anomalies={list.length}>{list.map(a => <li key={a.id}><span>{a.label}</span><span className="sod29-chip">דורש בדיקה</span></li>)}</ul>
            : <p className="adm29-note is-centred">לא נמצאה חריגה.</p>}
          <div className="adm29-stats">
            <Stat label="עלות בינה, 7 ימים" value={d.usage?.ai_cost_usd_7d == null ? "—" : `$${Number(d.usage.ai_cost_usd_7d).toFixed(2)}`} />
            <Stat label="חיבורים פתוחים למסד" value={`${fmt(d.db?.connections)} / ${fmt(d.db?.max_connections)}`} />
            <Stat label="התראות אבטחה" value={fmt(d.security?.unacked)} />
            <Stat label="ריצות רקע פעילות" value={fmt(jobs.filter(j => j.active).length)} />
            <Stat label="הורדות מהאחסון" value={mib(d.usage?.storage_egress_observed_latest?.storage_get_bytes)} />
          </div>
          <p className="adm29-note is-centred">נמדד {when(d.generated_at)}. זה מצב הרגע, לא הבטחה.</p>
          {jobs.length ? <details><summary>ריצות הרקע אחת אחת ({fmt(jobs.length)})</summary><ul className="adm29-rows">{jobs.map(j => <li key={j.job_name}><span><bdi dir="ltr">{j.job_name}</bdi><small>אחרונה {when(j.last_run_at)}</small></span><span className="adm29-row"><span className="sod29-chip">{j.active ? "פעיל" : "כבוי"}</span><span className="sod29-chip">{RUN[j.last_status] || j.last_status || "—"}</span></span></li>)}</ul></details> : null}
        </>;
      }}</ReadState>
    </section>
    <section className="adm29-panel" aria-label="לאן ממשיכים">
      <div className="adm29-row"><Link className="r29-btn is-quiet" to="/admin?gate=inbox&type=recommendations">המלצות שמחכות להכרעה</Link><Link className="r29-btn is-quiet" to="/2029/control">חדר הבקרה הטכני</Link></div>
    </section>
    <div className="adm29-quiet">
      <Fold id="speed" title="מהירות, פעולות באתר ומדידת גולשים">{() => <Suspense fallback={<Reading label="פותח את מרכז המהירות" />}><OperationalMetrics2029 principal={principal} /></Suspense>}</Fold>
      <Fold id="maintenance" title="כל ההמלצות הפתוחות של הגלאים, לפי נושא">{() => <Suspense fallback={<Reading label="פותח תחזוקה והמלצות" />}><MaintenanceAttention2029 /></Suspense>}</Fold>
      <Fold id="backups" title="גיבויים"><p className="adm29-note is-centred">הגיבויים מנוהלים אצל ספק המסד. מצבם אינו נקרא במסך הזה.</p></Fold>
    </div>
  </div>;
}
