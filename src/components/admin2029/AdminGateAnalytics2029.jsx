// Gate: אנליטיקס. Internal measurement first (traffic_intelligence_law: traffic_daily / human entrances), then the site actions and
// the external providers through the existing OperationalMetrics2029 (GA4 · Search Console · Vercel), then a door to the private search wall.
// The wall itself stays in the Control Plane only: test/search-log-2029.test.mjs allows exactly that one console to import it, because
// what visitors type is private. This gate links there and never imports or renders the wall.
// Every source is shown separately and in its own window; numbers from different providers are never added together.
import React, { Suspense, lazy, useMemo, useState } from "react";
import { getRealTraffic, getRealtimeNow, getRetention } from "../../lib/supabaseApi2029.js";
import { getEntriesDaily } from "../../lib/visits.js";
import { readResearchPulse, pulseUsable, PULSE_WINDOWS } from "../../lib/researchPulse2029.js";
import { trafficKindRows } from "../../lib/admin2029/trafficKinds2029.js";
import { presenceExtraRows } from "../../lib/admin2029/presenceExtras2029.js";
import { RANGES, daysToCover, israelDay, rangeBounds, sumRange } from "../../lib/admin2029/adminFront2029.js";
import { Bars, Fold, KeyRows, ReadState, Reading, Stat, fmt, pct, useAdminRead } from "./adminShared2029.jsx";

const OperationalMetrics2029 = lazy(() => import("../experience2029/OperationalMetrics2029.jsx"));

export default function AdminGateAnalytics2029({ principal }) {
  const today = israelDay();
  const [range, setRange] = useState("today");
  const [custom, setCustom] = useState({ from: "", to: "" });
  const bounds = rangeBounds(range, today, custom);
  const coverDays = Math.max(40, daysToCover(bounds.from, today));
  const days = useAdminRead(() => getEntriesDaily(coverDays), [coverDays]);
  const now = useAdminRead(() => getRealtimeNow(5), []);
  const sourceDays = range === "today" || range === "yesterday" ? 1 : range === "week" ? 7 : Math.min(90, daysToCover(bounds.from, today));
  const traffic = useAdminRead(() => getRealTraffic(sourceDays), [sourceDays]);
  const retention = useAdminRead(() => getRetention(30), []);
  const pulse = useAdminRead(() => readResearchPulse(168).then(d => pulseUsable(d) ? d : null), []);
  const [providers, setProviders] = useState(false);
  const summary = useMemo(() => days.data ? sumRange(days.data, bounds) : null, [days.data, bounds.from, bounds.to]); // eslint-disable-line react-hooks/exhaustive-deps
  const chart = useMemo(() => days.data ? sumRange(days.data, { from: range === "custom" ? bounds.from : rangeBounds("month", today).from, to: bounds.to }).rows : [], [days.data, range, bounds.from, bounds.to, today]);

  return <div className="adm29-gate-body" data-admin-analytics="true">
    <section className="adm29-panel" aria-label="עכשיו">
      <div className="adm29-panel-head"><h3>באתר עכשיו</h3><span className="adm29-note">מסונן בוטים · 5 דקות</span></div>
      <ReadState state={now} label="מבקרים עכשיו">{d => <>
        <div className="adm29-stats"><Stat label="מבקרים עכשיו" value={fmt(d.now_visitors)} /><Stat label="צפיות ב־5 דקות" value={fmt(d.now_views)} /><Stat label="בחצי השעה" value={fmt(d.last30_visitors)} /></div>
        <div className="adm29-stats" data-admin-presence-extras="true">{presenceExtraRows(d).map(r => <Stat key={r.id} label={r.label} value={fmt(r.value)} hint={r.hint} />)}</div>
        <KeyRows rows={d.top_paths} limit={5} empty="אין דפים פעילים ברגע זה." />
      </>}</ReadState>
    </section>

    <section className="adm29-panel" aria-label="כניסות לפי טווח">
      <div className="adm29-panel-head">
        <h3>כניסות אנושיות</h3>
        <div className="adm29-seg" role="group" aria-label="טווח">{RANGES.map(row => <button key={row.id} type="button" className="r29-chip" aria-pressed={range === row.id} onClick={() => setRange(row.id)} data-admin-range={row.id}>{row.label}</button>)}</div>
      </div>
      {range === "custom" ? <div className="adm29-row adm29-form">
        <label>מתאריך<input type="date" value={custom.from} max={today} onChange={e => setCustom(c => ({ ...c, from: e.target.value }))} /></label>
        <label>עד תאריך<input type="date" value={custom.to} max={today} onChange={e => setCustom(c => ({ ...c, to: e.target.value }))} /></label>
      </div> : null}
      <ReadState state={days} label="כניסות יומיות">{() => summary ? <>
        <div className="adm29-stats" data-admin-range-summary={range}>
          <Stat label="כניסות" value={fmt(summary.totals.entrances)} />
          <Stat label="מבקרים" value={fmt(summary.totals.visitors)} />
          <Stat label="צפיות" value={fmt(summary.totals.views)} />
          <Stat label="מעורבים" value={fmt(summary.totals.engaged)} />
          <Stat label="נטישה" value={pct(summary.bounceRate)} />
          <Stat label="חיפושים" value={fmt(summary.totals.searches)} />
        </div>
        <Bars rows={chart} valueKey="entrances" highlight={today} />
        <p className="adm29-note">{bounds.from === bounds.to ? bounds.from : `${bounds.from} עד ${bounds.to}`} · {summary.days === 1 ? "יום אחד" : `${summary.days} ימים`} עם נתונים. רק כניסות של אנשים. היום חלקי עד הרענון הבא.</p>
      </> : null}</ReadState>
    </section>

    <section className="adm29-panel" aria-label="סוגי תנועה" data-admin-traffic-kinds="true">
      <div className="adm29-panel-head"><h3>סוגי תנועה: כל סוג בנפרד</h3><span className="adm29-note">לא מסכמים בין השורות</span></div>
      <ReadState state={pulse} label="סוגי תנועה">{d => <ul className="adm29-kinds">
        {trafficKindRows({ entrances: summary?.totals.entrances, rangeLabel: bounds.from === bounds.to ? bounds.from : `${bounds.from} עד ${bounds.to}`,
          pulse: d, pulseLabel: PULSE_WINDOWS.find(w => w[0] === 168)[1], botVisitors: traffic.data?.bot_visitors, botDays: sourceDays }).map(row =>
          <li key={row.id} data-traffic-kind={row.id}>
            <b>{row.label}</b>{" "}
            {row.value != null ? <><span dir="ltr">{fmt(row.value)}</span> <span className="adm29-note">{row.unit}{row.window ? ` · ${row.window}` : ""}</span></> : <span className="adm29-note">נמדדת אצל {row.source}</span>}
            <span className="adm29-note"> {row.means}{row.extra ? ` ${row.extra}.` : ""}</span>
          </li>)}
      </ul>}</ReadState>
      <Fold id="traffic-sources" title="פרטים מתקדמים: מאיפה נקרא כל מספר"><p className="adm29-note is-centred"><bdi dir="ltr">traffic_daily · admin_real_traffic · crawl_daily · Traffic Intelligence</bdi></p></Fold>
    </section>

    <div className="adm29-grid2">
      <section className="adm29-panel" aria-label="מקורות תנועה">
        <div className="adm29-panel-head"><h3>מקורות תנועה</h3><span className="adm29-note">{sourceDays === 1 ? "יום אחד" : `${sourceDays} ימים`} · מסונן בוטים</span></div>
        <ReadState state={traffic} label="מקורות תנועה">{d => <>
          <div className="adm29-stats"><Stat label="מבקרים אמיתיים" value={fmt(d.total_real_visitors)} /><Stat label="ביקורים" value={fmt(d.total_real_visits)} /><Stat label="בוטים שסוננו" value={fmt(d.bot_visitors)} /></div>
          <KeyRows rows={d.sources} limit={8} />
        </>}</ReadState>
      </section>
      <section className="adm29-panel" aria-label="חוזרים">
        <div className="adm29-panel-head"><h3>חוזרים ורשומים פעילים</h3><span className="adm29-note">30 ימים</span></div>
        <ReadState state={retention} label="חוזרים">{d => {
          const daily = Array.isArray(d.returning_daily) ? d.returning_daily : [];
          const ret = daily.reduce((s, r) => s + (Number(r.ret) || 0), 0), fresh = daily.reduce((s, r) => s + (Number(r.new) || 0), 0);
          return <>
            <div className="adm29-stats"><Stat label="חוזרים" value={fmt(ret)} /><Stat label="חדשים" value={fmt(fresh)} /><Stat label="רשומים פעילים ביום" value={fmt(d.reg_active_1d)} /><Stat label="בשבוע" value={fmt(d.reg_active_7d)} /><Stat label="בחודש" value={fmt(d.reg_active_30d)} /></div>
            <p className="adm29-note">שימור שבועי של רשומים: {fmt(d.reg_retained_7d)} מתוך {fmt(d.reg_eligible_7d)}.</p>
          </>;
        }}</ReadState>
      </section>
    </div>

    <section className="adm29-panel" aria-label="פעולות באתר ומקורות חיצוניים">
      <div className="adm29-panel-head">
        <h3>פעולות באתר, גוגל ו־Vercel</h3>
        <button type="button" className="r29-btn is-quiet" aria-expanded={providers} onClick={() => setProviders(v => !v)} data-admin-providers="true">{providers ? "סגירה" : "פתח"}</button>
      </div>
      <p className="adm29-note is-centred">מחשבון, צפנים, שמירות, מעקבים, זמן שהייה והקלקות מהמדידה הפנימית; GA4, Search Console ו־Vercel כל אחד בחלון שלו. Microsoft Clarity אינו מחובר לפרויקט.</p>
      {providers ? <Suspense fallback={<Reading label="פותח את המדידה" />}><OperationalMetrics2029 principal={principal} providersOpen /></Suspense> : null}
    </section>

    <section className="adm29-panel" aria-label="חיפושים">
      <div className="adm29-panel-head">
        <h3>חיפושי גולשים</h3>
        <a className="r29-btn is-quiet" href="/2029/control" data-admin-search-wall="true">קיר החיפושים במסוף הבקרה</a>
      </div>
      <p className="adm29-note is-centred">מה שגולשים הקלידו הוא פרטי ונשאר במסוף הבקרה בלבד.</p>
    </section>
  </div>;
}
