// ADMIN_CENTER_UNIFIED_337 (ZURIEL 1.12.2026) — מרכז הניהול: כניסה אחת דרך /admin, שלוש שכבות עומק.
// Front (תמונת מצב) → Gates (שערי ניהול) → Depth (עומק המערכת). The world, the Heichal, research and the personal area stay
// where they are; this page composes the existing admin readers and links to the existing owners (adminTree2029.js).
// Admin only, exactly like the Control Plane: wait for the verified account, then require isAdmin + principal.
//
// ADMIN_CENTER_DESIGN_337 (ZURIEL 1.12.2026): every family has its own identity (a glyph of the existing icon library and an
// existing Royal hue, adminTree2029.js GATES); gates keep the Royal family (royal2029.css).
// ADMIN_COMMAND_ROOM_337 (ZURIEL 22.12.2026): the front layer is the royal command room (components/admin2029/room), which replaced
// the throne/coins front of א׳ "היכל המלכות" (still in Git history). Actions are .r29-btn, choices .r29-chip.
import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import Sod2029Shell from "../components/experience2029/Sod2029Shell.jsx";
import NavigationIcon2029 from "../components/experience2029/NavigationIcon2029.jsx";
import { useAuth } from "../lib/AuthContext.jsx";
import { CAPABILITIES, DECISION_COUNT, DORMANT_COUNT, GATES, adminHref, gateById, readAdminLocation } from "../lib/admin2029/adminTree2029.js";
import { FRONT_READS, frontTiles, readAdminFront } from "../lib/admin2029/adminFront2029.js";
import { CLOSURE_BOARD } from "../lib/admin2029/closureBoard2029.js";
import { closureCounts } from "../lib/admin2029/closure2029.js";
import "../components/experience2029/royal2029.css";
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
// The command room (front layer, ADMIN_COMMAND_ROOM_337) is its own chunk as well.
const CommandRoom2029 = lazy(() => import("../components/admin2029/room/CommandRoom2029.jsx"));
const ROOM_TOOL = /^(journal|agents|utm|map)$/;

// The existing readers, loaded with this page only (never with the public bundle).
async function loadFrontApi() {
  const [api, visits, places, centre] = await Promise.all([import("../lib/supabaseApi2029.js"), import("../lib/visits.js"), import("../lib/admin2029/placeApprovals2029.js"), import("../lib/admin2029/decisionCentre2029.js")]);
  return {
    getRealtimeNow: api.getRealtimeNow, getAdminInbox: api.getAdminInbox, getRetention: api.getRetention,
    adminSuggestionsList: api.adminSuggestionsList, getEntriesDaily: visits.getEntriesDaily,
    getCommandCenter: visits.getCommandCenter, getSystemHealth: visits.getSystemHealth,
    readPlaceApprovals: () => places.readPlaceApprovals(api.default), readDesk: () => centre.readDesk(api.default),
  };
}

const fmt = value => value == null ? "—" : Number(value).toLocaleString("he-IL");
const familyOf = id => gateById(id) || GATES[0];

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

// The family medallion: the Royal .r29-medal holding the family's glyph, in the family hue.
function Medal({ family, size = 40, className = "" }) {
  const gate = familyOf(family);
  return <span className={`r29-medal adm29-medal ${className}`} style={{ "--r29-medal": `${size}px` }} data-adm-family={gate.id} aria-hidden="true">
    <NavigationIcon2029 name={gate.icon} size={Math.round(size * 0.52)} />
  </span>;
}

export default function AdminCenter2029Page() {
  const auth = useAuth();
  return <AdminCenterBody key={`${auth.user?.id || "guest"}:${auth.isAdmin === true}:${auth.loading === true}`} auth={auth} />;
}

function AdminCenterBody({ auth }) {
  const { user, loading: authLoading, isAdmin, profile } = auth;
  const principal = user?.id || null;
  const location = useLocation();
  const navigate = useNavigate();
  const { gate, layer } = readAdminLocation(location.search);
  const [front, setFront] = useState({ loading: true, data: null, done: 0 });
  const [refresh, setRefresh] = useState(0);
  const version = useRef(0), decided = useRef(false);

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
  // A decision was made inside a gate: the room's figures are read again on the way out, so no old number is left standing. Until that reading arrives, the
  // decision centre's own figure (it reads its sources again after every decision) is the one the navigation and the gates show.
  const [waiting, setWaiting] = useState(null);
  useEffect(() => { setWaiting(null); }, [front.data]);
  useEffect(() => { if (gate !== "inbox" && decided.current) { decided.current = false; setRefresh(v => v + 1); } }, [gate, layer]);
  const badges = useMemo(() => badgesFrom(tiles, waiting), [tiles, waiting]);
  const go = useCallback(next => navigate(adminHref(next)), [navigate]);
  const askRaziel = useCallback(prompt => navigate(`${adminHref({ gate: "raziel" })}${prompt ? `&q=${encodeURIComponent(prompt)}` : ""}`), [navigate]);
  const openTool = useCallback(next => navigate(next ? `/admin?tool=${next}` : "/admin"), [navigate]);

  if (authLoading) return <main role="status" aria-label="אימות חשבון המנהל" dir="rtl" className="sod29-section" style={{ minHeight: "100vh" }}><p>מאמתים את חשבון המנהל…</p></main>;
  if (!isAdmin || !principal) return <Navigate replace to="/2029" />;

  const activeGate = gate ? gateById(gate) : null;
  const GateView = activeGate ? GATE_VIEWS[activeGate.id] : null;
  const name = profile?.display_name || profile?.username || "";
  const query = new URLSearchParams(location.search);
  // The former intake queue lives inside the one decision centre; its saved addresses keep working.
  if (layer === "front" && query.get("tool") === "queue") return <Navigate replace to={`${adminHref({ gate: "inbox" })}&type=sources${query.get("source") ? `&source=${encodeURIComponent(query.get("source"))}` : ""}`} />;
  const tool = layer === "front" && ROOM_TOOL.test(query.get("tool") || "") ? query.get("tool") : null;

  return <Sod2029Shell
    title="מרכז הניהול"
    eyebrow="סוד 1820 · ADMIN"
    description="תמונת מצב יומית, שערי ניהול לפי תחום ועומק המערכת. העולם, ההיכל והמחקר נשארים במקומם."
    status="ADMIN · פרטי"
    surface="control"
    symbol={<NavigationIcon2029 name="kingdom" />}
    introVariant="none"
    pageOwnsEmblem
    wide
  >
    <div className="adm29 r29" dir="rtl" data-admin-center="true" data-adm-look="hall" data-admin-layer={layer} data-admin-gate={gate || ""}>
      <h1 className="adm29-page-name">מרכז הניהול</h1>
      {front.loading && layer !== "front" ? <ReadingStrip label="קורא את תמונת המצב" done={front.done} total={FRONT_READS.length} /> : null}

      <CentreWay layer={layer} gate={activeGate?.id || null} badges={badges} onLayer={id => go({ layer: id })} onGate={id => go({ gate: id })} />

      {layer === "front" ? <Suspense fallback={<ReadingStrip label="פותח את חדר המפקדה" />}>
        <CommandRoom2029 principal={principal} name={name} front={front} frontTotal={FRONT_READS.length} refreshKey={refresh} onRefresh={() => setRefresh(v => v + 1)}
          onGate={(id, type) => navigate(`${adminHref({ gate: id })}${type ? `&type=${type}` : ""}`)} onAsk={askRaziel} tool={tool} onTool={openTool} />
      </Suspense> : null}

      {layer === "gates" && !activeGate ? <GateGrid tiles={tiles} waiting={waiting} badges={badges} onGate={id => go({ gate: id })} /> : null}

      {layer === "gates" && activeGate ? <section className="adm29-gate" aria-labelledby="adm29-gate-title" data-admin-gate-open={activeGate.id} data-adm-family={activeGate.id}>
        <header className="adm29-gate-head">
          <h2 id="adm29-gate-title">{activeGate.label}</h2>
          <p>{activeGate.motto}</p>
        </header>
        <Suspense fallback={<ReadingStrip label={`פותח את ${activeGate.label}`} />}>
          <GateView principal={principal} front={front.data} onChanged={() => { decided.current = true; }} onTotal={setWaiting} />
        </Suspense>
        <GateCapabilities gateId={activeGate.id} owner={activeGate.owner} />
      </section> : null}

      {layer === "depth" ? <Suspense fallback={<ReadingStrip label="פותח את עומק המערכת" />}><AdminDepth2029 onGate={id => go({ gate: id })} /></Suspense> : null}
    </div>
  </Sod2029Shell>;
}

// ONE way through the whole centre, the same on every screen: the command room, the eight gates and the depth, each one tap away. On a phone the row scrolls
// sideways and keeps the open place in view; there is no second row of layers and no title card above the work.
function CentreWay({ layer, gate, badges, onLayer, onGate }) {
  const row = useRef(null);
  useEffect(() => {
    const strip = row.current, active = strip?.querySelector('[aria-current="page"]');
    if (active) strip.scrollLeft += active.getBoundingClientRect().left + active.offsetWidth / 2 - strip.getBoundingClientRect().left - strip.clientWidth / 2;
  }, [layer, gate]);
  const place = (id, label, icon, here, press, extra) => <li key={id}><button type="button" className="adm29-way-place" aria-current={here ? "page" : undefined} onClick={press} {...extra}>
    <NavigationIcon2029 name={icon} size={20} /><span>{label || ({ front: "חדר המפקדה", gates: "כל השערים", depth: "עומק המערכת" })[id]}</span>{badges[id] ? <b aria-label={`${badges[id]} ממתינים`}>{fmt(badges[id])}</b> : null}</button></li>;
  return <nav className="adm29-way" aria-label="מרכז הניהול"><ul ref={row}>
    {place("front", null, "kingdom", layer === "front", () => onLayer("front"), { "data-admin-layer-tab": "front" })}
    {GATES.map(one => place(one.id, one.short, one.icon, gate === one.id, () => onGate(one.id), { "data-admin-family-chip": one.id, "data-adm-family": one.id }))}
    {place("gates", null, "layers", layer === "gates" && !gate, () => onLayer("gates"), { "data-admin-layer-tab": "gates" })}
    {place("depth", null, "depth", layer === "depth", () => onLayer("depth"), { "data-admin-layer-tab": "depth" })}
  </ul></nav>;
}

const badgesFrom = (tiles, waiting = null) => {
  const out = {};
  for (const tile of tiles || []) if (tile.attention && Number(tile.value) > 0) out[tile.gate] = (out[tile.gate] || 0) + Number(tile.value);
  if (waiting != null) out.inbox = waiting;
  return out;
};
// Closure (ZURIEL 1.12.2026): open PRs that wait for a release decision or for closing, from the closure gate's snapshot.
const CLOSURE = closureCounts(CLOSURE_BOARD);
const gateStat = (tiles, gateId, waiting = null) => {
  if (gateId === "settings") return `מוכנות לאישור · ${fmt(CLOSURE.ready)}`;
  // One figure for the decision centre everywhere: what waits for a decision and what was not read yet, exactly as its badge and its own list say.
  if (gateId === "inbox" && waiting != null) return `מחכים לך · ${fmt(waiting)}`;
  if (gateId === "inbox") { const parts = (tiles || []).filter(row => row.gate === "inbox").map(row => row.value); return parts.length ? `מחכים לך · ${parts.some(value => value == null) ? "—" : fmt(parts.reduce((sum, value) => sum + Number(value), 0))}` : null; }
  const byGate = { analytics: "today", mail: "mail", users: "registered", health: "anomalies" };
  const tile = (tiles || []).find(row => row.id === byGate[gateId]);
  return tile ? `${tile.label} · ${fmt(tile.value)}` : null;
};

// ── The gates: halls ───────────────────────────────────────────────────────
function GateGrid({ tiles, waiting, badges, onGate }) {
  return <div className="adm29-gates is-hall" role="list">
    {GATES.map(row => {
      const caps = CAPABILITIES[row.id] || [];
      const live = caps.filter(cap => cap.state === "connected" || cap.state === "linked").length;
      const stat = gateStat(tiles, row.id, waiting);
      return <button type="button" role="listitem" key={row.id} className="adm29-gate-card"
        data-adm-family={row.id} onClick={() => onGate(row.id)} data-admin-gate-card={row.id}>
        <Medal family={row.id} size={52} />
        <span className="adm29-gate-text">
          <span className="adm29-gate-name">{row.label}</span>
          <span className="adm29-gate-motto">{row.motto}</span>
          {stat ? <span className="adm29-gate-stat">{stat}</span> : null}
        </span>
        {badges[row.id] ? <b className="r29-badge is-new adm29-gate-badge" aria-label={`${badges[row.id]} ממתינים`}>{fmt(badges[row.id])}</b> : null}
        <span className="adm29-gate-meta">{live}/{caps.length} יכולות</span>
      </button>;
    })}
  </div>;
}

// The deep layer of every gate: what exists, what is connected here, what was built and not connected, what waits for a decision.
function GateCapabilities({ gateId, owner }) {
  const rows = CAPABILITIES[gateId] || [];
  return <details className="adm29-caps" data-admin-gate-capabilities={gateId}>
    <summary>פרטים מתקדמים: כל היכולות בתחום ({rows.length}), המקורות והחוק</summary>
    <p className="adm29-note is-centred">בעל הסמכות לתחום: <bdi dir="ltr">{owner}</bdi></p>
    <ul>{rows.map(row => <li key={row.id} data-state={row.state}>
      <span className={`adm29-state s-${row.state}`}>{STATE_SHORT[row.state]}</span>
      <span className="adm29-cap-label">{row.where ? <Link to={row.where}>{row.label}</Link> : row.label}</span>
      <code dir="ltr">{row.backend}</code>
    </li>)}</ul>
    <p className="sod29-muted">ברחבי המרכז: {DORMANT_COUNT} יכולות נבנו וטרם חוברו ל־2029, {DECISION_COUNT} ממתינות להחלטה. הפירוט בשכבת העומק.</p>
  </details>;
}
const STATE_SHORT = { connected: "מחובר", linked: "קישור", dormant: "רדום", decision: "החלטה", missing: "חסר" };
