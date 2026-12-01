// ADMIN_CENTER_UNIFIED_337 (ZURIEL 1.12.2026) — מרכז הניהול: כניסה אחת דרך /admin, שלוש שכבות עומק.
// Front (תמונת מצב) → Gates (שערי ניהול) → Depth (עומק המערכת). The world, the Heichal, research and the personal area stay
// where they are; this page composes the existing admin readers and links to the existing owners (adminTree2029.js).
// Admin only, exactly like the Control Plane: wait for the verified account, then require isAdmin + principal.
import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import Sod2029Shell from "../components/experience2029/Sod2029Shell.jsx";
import NavigationIcon2029 from "../components/experience2029/NavigationIcon2029.jsx";
import { useAuth } from "../lib/AuthContext.jsx";
import { CAPABILITIES, DECISION_COUNT, DORMANT_COUNT, GATES, LAYERS, adminHref, gateById, readAdminLocation } from "../lib/admin2029/adminTree2029.js";
import { FRONT_READS, frontTiles, readAdminFront } from "../lib/admin2029/adminFront2029.js";
import "./adminCenter2029.css";

// Each gate is its own chunk, loaded when it is opened (Speed Law §1/§3).
const GATE_VIEWS = {
  analytics: lazy(() => import("../components/admin2029/AdminGateAnalytics2029.jsx")),
  mail: lazy(() => import("../components/admin2029/AdminGateMail2029.jsx")),
  users: lazy(() => import("../components/admin2029/AdminGateUsers2029.jsx")),
  inbox: lazy(() => import("../components/admin2029/AdminGateInbox2029.jsx")),
  content: lazy(() => import("../components/admin2029/AdminGateContent2029.jsx")),
  raziel: lazy(() => import("../components/admin2029/AdminGateRaziel2029.jsx")),
  health: lazy(() => import("../components/admin2029/AdminGateHealth2029.jsx")),
  settings: lazy(() => import("../components/admin2029/AdminGateSettings2029.jsx")),
};
const AdminDepth2029 = lazy(() => import("../components/admin2029/AdminDepth2029.jsx"));

// The existing readers, loaded with this page only (never with the public bundle).
async function loadFrontApi() {
  const [api, visits] = await Promise.all([import("../lib/supabaseApi2029.js"), import("../lib/visits.js")]);
  return {
    getRealtimeNow: api.getRealtimeNow, getAdminInbox: api.getAdminInbox, getRetention: api.getRetention,
    adminSuggestionsList: api.adminSuggestionsList, getEntriesDaily: visits.getEntriesDaily,
    getCommandCenter: visits.getCommandCenter, getSystemHealth: visits.getSystemHealth,
  };
}

const fmt = value => value == null ? "—" : Number(value).toLocaleString("he-IL");
const todayLabel = () => new Intl.DateTimeFormat("he-IL", { timeZone: "Asia/Jerusalem", weekday: "long", day: "numeric", month: "long" }).format(new Date());

// Operation Visibility Law: a fixed, visible strip with the real stage and the seconds that passed, also while scrolling.
export function ReadingStrip({ label, done = null, total = null }) {
  const started = useRef(Date.now());
  const [, tick] = useState(0);
  useEffect(() => { const id = setInterval(() => tick(v => v + 1), 1000); return () => clearInterval(id); }, []);
  const seconds = Math.floor((Date.now() - started.current) / 1000);
  return <div className="adm29-reading" role="status" aria-live="polite" data-admin-reading="true">
    <span className="adm29-reading-bar" aria-hidden="true" />
    <span>{label}{done != null && total ? ` · ${done}/${total} מקורות ענו` : ""} · {seconds} שניות</span>
  </div>;
}

export default function AdminCenter2029Page() {
  const auth = useAuth();
  return <AdminCenterBody key={`${auth.user?.id || "guest"}:${auth.isAdmin === true}:${auth.loading === true}`} auth={auth} />;
}

function AdminCenterBody({ auth }) {
  const { user, loading: authLoading, isAdmin } = auth;
  const principal = user?.id || null;
  const location = useLocation();
  const navigate = useNavigate();
  const { gate, layer } = readAdminLocation(location.search);
  const [front, setFront] = useState({ loading: true, data: null, done: 0 });
  const [refresh, setRefresh] = useState(0);
  const version = useRef(0);

  const load = useCallback(async () => {
    if (!principal || !isAdmin) return;
    const mine = ++version.current;
    setFront(current => ({ ...current, loading: true, done: 0 }));
    const api = await loadFrontApi();
    // Count the answers as they arrive, so the strip reports a real stage, not a guessed percent.
    const counted = Object.fromEntries(Object.entries(api).map(([name, read]) => [name, (...args) => Promise.resolve().then(() => read(...args)).finally(() => {
      if (version.current === mine) setFront(current => ({ ...current, done: current.done + 1 }));
    })]));
    const data = await readAdminFront(counted);
    if (version.current === mine) setFront({ loading: false, data, done: FRONT_READS.length });
  }, [principal, isAdmin]);

  useEffect(() => { if (!authLoading && isAdmin && principal) load(); return () => { version.current++; }; }, [authLoading, isAdmin, principal, load, refresh]);

  const tiles = useMemo(() => front.data ? frontTiles(front.data) : null, [front.data]);
  const go = useCallback(next => navigate(adminHref(next)), [navigate]);

  if (authLoading) return <main role="status" aria-label="אימות חשבון המנהל" dir="rtl" className="sod29-section" style={{ minHeight: "100vh" }}><p>מאמתים את חשבון המנהל…</p></main>;
  if (!isAdmin || !principal) return <Navigate replace to="/2029" />;

  const activeGate = gate ? gateById(gate) : null;
  const GateView = activeGate ? GATE_VIEWS[activeGate.id] : null;

  return <Sod2029Shell
    title="מרכז הניהול"
    eyebrow="SOD1820 · ADMIN"
    description="תמונת מצב יומית, שערי ניהול לפי תחום ועומק המערכת. העולם, ההיכל והמחקר נשארים במקומם."
    status="ADMIN · פרטי"
    surface="control"
    symbol={<NavigationIcon2029 name="tools" />}
    wide
  >
    <div className="adm29" dir="rtl" data-admin-center="true" data-admin-layer={layer} data-admin-gate={gate || ""}>
      {front.loading ? <ReadingStrip label="קורא את תמונת המצב" done={front.done} total={FRONT_READS.length} /> : null}

      <nav className="adm29-layers" aria-label="שכבות מרכז הניהול">
        {LAYERS.map(row => <button key={row.id} type="button" className="adm29-layer" aria-pressed={layer === row.id}
          onClick={() => go({ layer: row.id })} data-admin-layer-tab={row.id}>
          <strong>{row.label}</strong><small>{row.note}</small>
        </button>)}
      </nav>

      {layer === "front" ? <Front tiles={tiles} front={front} onGate={id => go({ gate: id })} onRefresh={() => setRefresh(v => v + 1)} /> : null}

      {layer === "gates" && !activeGate ? <GateGrid tiles={tiles} onGate={id => go({ gate: id })} /> : null}

      {layer === "gates" && activeGate ? <section className="adm29-gate" aria-labelledby="adm29-gate-title" data-admin-gate-open={activeGate.id}>
        <div className="adm29-gate-head">
          <button type="button" className="sod29-action" onClick={() => go({ layer: "gates" })} data-admin-back="true">→ כל השערים</button>
          <h2 id="adm29-gate-title"><span className="adm29-glyph" aria-hidden="true">{activeGate.icon}</span> {activeGate.label}</h2>
          <span className="sod29-chip" title="בעל הסמכות לתחום">{activeGate.owner}</span>
        </div>
        <Suspense fallback={<ReadingStrip label={`פותח את ${activeGate.label}`} />}>
          <GateView principal={principal} front={front.data} />
        </Suspense>
        <GateCapabilities gateId={activeGate.id} />
      </section> : null}

      {layer === "depth" ? <Suspense fallback={<ReadingStrip label="פותח את עומק המערכת" />}><AdminDepth2029 onGate={id => go({ gate: id })} /></Suspense> : null}
    </div>
  </Sod2029Shell>;
}

function Front({ tiles, front, onGate, onRefresh }) {
  const attention = tiles ? tiles.filter(tile => tile.attention) : [];
  const unread = front.data ? FRONT_READS.filter(key => !front.data[key]?.ok) : [];
  return <section className="adm29-front" aria-label="תמונת מצב">
    <div className="adm29-hello">
      <div><div className="adm29-kicker">{todayLabel()}</div><h2>תמונת מצב</h2></div>
      <button type="button" className="sod29-action" onClick={onRefresh} disabled={front.loading} data-admin-refresh="true">{front.loading ? "קורא…" : "רענן"}</button>
    </div>
    {attention.length ? <div className="adm29-attention" role="note" data-admin-attention={attention.length}>
      <strong>דורש את תשומת לבך</strong>
      {attention.map(tile => <button type="button" key={tile.id} className="adm29-pill" onClick={() => onGate(tile.gate)}>{tile.label}: {fmt(tile.value)}</button>)}
    </div> : front.data ? <p className="adm29-calm" data-admin-calm="true">אין כרגע דבר שממתין לך במקורות שנקראו.</p> : null}
    <div className="adm29-tiles">
      {(tiles || FRONT_PLACEHOLDER).map(tile => <button type="button" key={tile.id} className={`adm29-tile${tile.attention ? " is-attention" : ""}`}
        onClick={() => onGate(tile.gate)} data-admin-tile={tile.id}>
        <span className="adm29-tile-label">{tile.label}</span>
        <span className="adm29-tile-value" dir="ltr">{tiles ? fmt(tile.value) : "…"}</span>
        <span className="adm29-tile-note">{tiles ? tile.note : "קורא"}</span>
      </button>)}
    </div>
    {unread.length ? <p className="sod29-muted" data-admin-unread={unread.join(",")}>לא נקראו בקריאה הזו: {unread.length} מקורות. נתון שלא נקרא מוצג כ־"—" ולא כאפס.</p> : null}
    <div className="adm29-quick">
      <button type="button" className="adm29-quick-raziel" onClick={() => onGate("raziel")} data-admin-ask-raziel="true">
        <span aria-hidden="true">✦</span> לשאול את רזיאל על מצב האתר
      </button>
      <button type="button" className="sod29-action" onClick={() => onGate("mail")}>קמפיין חדש</button>
      <button type="button" className="sod29-action" onClick={() => onGate("inbox")}>הודעות</button>
      <Link className="sod29-action" to="/2029/control">חדר הבקרה הטכני</Link>
    </div>
    <h3 className="adm29-subhead">שערי ניהול</h3>
    <GateGrid tiles={tiles} onGate={onGate} compact />
  </section>;
}
const FRONT_PLACEHOLDER = ["now", "today", "registered", "mail", "inbox", "approvals", "anomalies"].map(id => ({ id, gate: "analytics", label: "", note: "" }));

function GateGrid({ tiles, onGate, compact = false }) {
  const badge = id => {
    const map = { inbox: ["inbox", "approvals"], health: ["anomalies"], mail: [], analytics: [], users: [] };
    const ids = map[id] || [];
    const total = (tiles || []).filter(tile => ids.includes(tile.id) && tile.attention).reduce((sum, tile) => sum + (Number(tile.value) || 0), 0);
    return total || null;
  };
  return <div className={`adm29-gates${compact ? " compact" : ""}`} role="list">
    {GATES.map(row => {
      const caps = CAPABILITIES[row.id] || [];
      const live = caps.filter(cap => cap.state === "connected" || cap.state === "linked").length;
      const count = badge(row.id);
      return <button type="button" role="listitem" key={row.id} className="adm29-gate-card" onClick={() => onGate(row.id)} data-admin-gate-card={row.id}>
        <span className="adm29-glyph" aria-hidden="true">{row.icon}</span>
        <span className="adm29-gate-name">{row.label}</span>
        {count ? <span className="adm29-badge" aria-label={`${count} ממתינים`}>{count}</span> : null}
        {!compact ? <span className="adm29-gate-meta">{live} מתוך {caps.length} יכולות פעילות</span> : null}
      </button>;
    })}
  </div>;
}

// The deep layer of every gate: what exists, what is connected here, what was built and not connected, what waits for a decision.
function GateCapabilities({ gateId }) {
  const rows = CAPABILITIES[gateId] || [];
  return <details className="adm29-caps" data-admin-gate-capabilities={gateId}>
    <summary>כל היכולות בתחום ({rows.length}) · מה מחובר, מה רדום ומה ממתין להחלטה</summary>
    <ul>{rows.map(row => <li key={row.id} data-state={row.state}>
      <span className={`adm29-state s-${row.state}`}>{STATE_SHORT[row.state]}</span>
      <span className="adm29-cap-label">{row.where ? <Link to={row.where}>{row.label}</Link> : row.label}</span>
      <code dir="ltr">{row.backend}</code>
    </li>)}</ul>
    <p className="sod29-muted">ברחבי המרכז: {DORMANT_COUNT} יכולות נבנו וטרם חוברו ל־2029, {DECISION_COUNT} ממתינות להחלטה. הפירוט בשכבת העומק.</p>
  </details>;
}
const STATE_SHORT = { connected: "מחובר", linked: "קישור", dormant: "רדום", decision: "החלטה", missing: "חסר" };
