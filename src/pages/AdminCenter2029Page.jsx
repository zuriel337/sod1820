// ADMIN_CENTER_UNIFIED_337 (ZURIEL 1.12.2026) — מרכז הניהול: כניסה אחת דרך /admin, שלוש שכבות עומק.
// Front (תמונת מצב) → Gates (שערי ניהול) → Depth (עומק המערכת). The world, the Heichal, research and the personal area stay
// where they are; this page composes the existing admin readers and links to the existing owners (adminTree2029.js).
// Admin only, exactly like the Control Plane: wait for the verified account, then require isAdmin + principal.
//
// ADMIN_CENTER_DESIGN_337 (ZURIEL 1.12.2026, second pass): every family has its own identity (a glyph of the existing icon library and an
// existing Royal hue, adminTree2029.js GATES) and Raziel has a presence of his own. Two genuinely different alternatives over the same
// data and the same Royal family (royal2029.css): א׳ "היכל המלכות" (data-adm-look="hall") and ב׳ "לוח הפיקוד החי" (data-adm-look="live").
// Every action is .r29-btn, every choice .r29-chip, every pressable card .r29-card / .r29-hall — the page stylesheet lays out and tints only.
import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import Sod2029Shell from "../components/experience2029/Sod2029Shell.jsx";
import NavigationIcon2029 from "../components/experience2029/NavigationIcon2029.jsx";
import { useAuth } from "../lib/AuthContext.jsx";
import { CAPABILITIES, DECISION_COUNT, DORMANT_COUNT, GATES, LAYERS, adminHref, gateById, readAdminLocation } from "../lib/admin2029/adminTree2029.js";
import { FRONT_READS, frontTiles, readAdminFront } from "../lib/admin2029/adminFront2029.js";
import { adminLook } from "../lib/admin2029/adminLook2029.js";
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
const RAZIEL_PROMPTS = ["מה מצב האתר היום ומה הכי דחוף?", "מה ממתין לאישורי ובאיזה סדר?", "האם יש חריגה בתנועה או בעלויות?"];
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
  const [look] = useState(() => adminLook({ search: location.search }));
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
  const askRaziel = useCallback(prompt => navigate(`${adminHref({ gate: "raziel" })}${prompt ? `&q=${encodeURIComponent(prompt)}` : ""}`), [navigate]);

  if (authLoading) return <main role="status" aria-label="אימות חשבון המנהל" dir="rtl" className="sod29-section" style={{ minHeight: "100vh" }}><p>מאמתים את חשבון המנהל…</p></main>;
  if (!isAdmin || !principal) return <Navigate replace to="/2029" />;

  const activeGate = gate ? gateById(gate) : null;
  const GateView = activeGate ? GATE_VIEWS[activeGate.id] : null;
  const name = profile?.display_name || profile?.username || "";
  const shared = { tiles, front, onGate: id => go({ gate: id }), onRefresh: () => setRefresh(v => v + 1), onAsk: askRaziel, name };

  return <Sod2029Shell
    title="מרכז הניהול"
    eyebrow="SOD1820 · ADMIN"
    description="תמונת מצב יומית, שערי ניהול לפי תחום ועומק המערכת. העולם, ההיכל והמחקר נשארים במקומם."
    status="ADMIN · פרטי"
    surface="control"
    symbol={<NavigationIcon2029 name="kingdom" />}
    wide
  >
    <div className="adm29 r29" dir="rtl" data-admin-center="true" data-adm-look={look} data-admin-layer={layer} data-admin-gate={gate || ""}>
      {front.loading ? <ReadingStrip label="קורא את תמונת המצב" done={front.done} total={FRONT_READS.length} /> : null}

      <nav className="adm29-layers" aria-label="שכבות מרכז הניהול">
        {LAYERS.map(row => <button key={row.id} type="button" className="r29-chip adm29-layer" aria-pressed={layer === row.id}
          onClick={() => go({ layer: row.id })} data-admin-layer-tab={row.id}>
          <span className="adm29-layer-text"><strong>{row.label}</strong><small>{row.note}</small></span>
        </button>)}
      </nav>

      {layer === "front" ? (look === "live" ? <FrontLive {...shared} /> : <FrontHall {...shared} />) : null}

      {layer === "gates" && !activeGate ? <GateGrid look={look} tiles={tiles} onGate={id => go({ gate: id })} /> : null}

      {layer === "gates" && activeGate ? <section className="adm29-gate" aria-labelledby="adm29-gate-title" data-admin-gate-open={activeGate.id} data-adm-family={activeGate.id}>
        <header className="adm29-gate-head r29-hall" data-adm-family={activeGate.id}>
          <Medal family={activeGate.id} size={look === "live" ? 44 : 56} />
          <div className="adm29-gate-title">
            <span className="adm29-kicker">{activeGate.motto}</span>
            <h2 id="adm29-gate-title">{activeGate.label}</h2>
          </div>
          <div className="adm29-gate-actions">
            <span className="r29-badge" title="בעל הסמכות לתחום" dir="ltr">{activeGate.owner}</span>
            <button type="button" className="r29-btn is-quiet" onClick={() => go({ layer: "gates" })} data-admin-back="true">כל השערים</button>
          </div>
        </header>
        <FamilyStrip active={activeGate.id} onGate={id => go({ gate: id })} />
        <Suspense fallback={<ReadingStrip label={`פותח את ${activeGate.label}`} />}>
          <GateView principal={principal} front={front.data} />
        </Suspense>
        <GateCapabilities gateId={activeGate.id} />
      </section> : null}

      {layer === "depth" ? <Suspense fallback={<ReadingStrip label="פותח את עומק המערכת" />}><AdminDepth2029 onGate={id => go({ gate: id })} /></Suspense> : null}
    </div>
  </Sod2029Shell>;
}

// The families as a row of choices: every gate one tap away from any gate (both looks).
function FamilyStrip({ active = null, onGate, badges = {} }) {
  return <nav className="adm29-families" aria-label="תחומי הניהול">
    {GATES.map(row => <button key={row.id} type="button" className="r29-chip adm29-family-chip" data-adm-family={row.id} aria-pressed={active === row.id}
      onClick={() => onGate(row.id)} data-admin-family-chip={row.id}>
      <Medal family={row.id} size={28} />
      <span>{row.short}</span>
      {badges[row.id] ? <b className="r29-badge is-new adm29-chip-count">{fmt(badges[row.id])}</b> : null}
    </button>)}
  </nav>;
}

const badgesFrom = tiles => {
  const out = {};
  for (const tile of tiles || []) if (tile.attention && Number(tile.value) > 0) out[tile.gate] = (out[tile.gate] || 0) + Number(tile.value);
  return out;
};
const gateStat = (tiles, gateId) => {
  const byGate = { analytics: "today", mail: "mail", users: "registered", inbox: "approvals", health: "anomalies" };
  const tile = (tiles || []).find(row => row.id === byGate[gateId]);
  return tile ? `${tile.label} · ${fmt(tile.value)}` : null;
};

// ── א׳ · היכל המלכות ─────────────────────────────────────────────────────────────────────────────────────────────
function FrontHall({ tiles, front, onGate, onRefresh, onAsk, name }) {
  const attention = tiles ? tiles.filter(tile => tile.attention) : [];
  const unread = front.data ? FRONT_READS.filter(key => !front.data[key]?.ok) : [];
  return <section className="adm29-front" aria-label="תמונת מצב" data-admin-front="hall">
    <header className="adm29-throne r29-hall is-feature" data-adm-family="content">
      <span className="r29-medal adm29-crown" aria-hidden="true"><NavigationIcon2029 name="kingdom" size={34} /></span>
      <span className="adm29-kicker">{todayLabel()}</span>
      <h2 className="adm29-throne-title">{name ? `שלום, ${name}` : "תמונת מצב"}</h2>
      <span className="r29-rule adm29-ornament" aria-hidden="true">◆</span>
      {attention.length ? <p className="adm29-throne-line" data-admin-attention={attention.length}>
        דורש את תשומת לבך: {attention.map((tile, i) => <React.Fragment key={tile.id}>{i ? " · " : ""}<button type="button" className="adm29-inline" onClick={() => onGate(tile.gate)}>{tile.label} {fmt(tile.value)}</button></React.Fragment>)}
      </p> : front.data ? <p className="adm29-throne-line" data-admin-calm="true">אין כרגע דבר שממתין לך במקורות שנקראו.</p> : <p className="adm29-throne-line">קורא את מקורות היום…</p>}
      <div className="r29-btn-group adm29-throne-actions">
        <button type="button" className="r29-btn is-quiet" onClick={onRefresh} disabled={front.loading} data-admin-refresh="true">{front.loading ? "קורא…" : "רענן"}</button>
        <button type="button" className="r29-btn is-gold" onClick={() => onGate("mail")}>קמפיין חדש</button>
        <Link className="r29-btn is-quiet" to="/2029/control">חדר הבקרה הטכני</Link>
      </div>
    </header>

    <div className="adm29-coins">
      {(tiles || PLACEHOLDER).map(tile => <button type="button" key={tile.id} className={`r29-card adm29-cointile${tile.attention ? " is-open" : ""}`}
        data-adm-family={tile.gate} onClick={() => onGate(tile.gate)} data-admin-tile={tile.id}>
        <Medal family={tile.gate} size={34} />
        <span className="adm29-cointile-label">{tile.label}</span>
        <span className="adm29-tile-value" dir="ltr">{tiles ? fmt(tile.value) : "…"}</span>
        <span className="adm29-tile-note">{tiles ? tile.note : "קורא"}</span>
      </button>)}
    </div>
    {unread.length ? <p className="sod29-muted" data-admin-unread={unread.join(",")}>לא נקראו בקריאה הזו: {unread.length} מקורות. נתון שלא נקרא מוצג כ־"—" ולא כאפס.</p> : null}

    <RazielOracle onAsk={onAsk} />

    <h3 className="adm29-section-title"><span className="r29-rule" aria-hidden="true">◆</span>שערי הממלכה</h3>
    <GateGrid look="hall" tiles={tiles} onGate={onGate} />
  </section>;
}
const PLACEHOLDER = ["now", "today", "registered", "mail", "inbox", "approvals", "anomalies"].map((id, i) => ({ id, gate: ["analytics", "analytics", "users", "mail", "inbox", "inbox", "health"][i], label: "", note: "" }));

// Raziel's own presence: the oracle (א׳) — a violet hall with a living halo around his medallion.
function RazielOracle({ onAsk }) {
  return <section className="adm29-oracle r29-hall is-feature" data-adm-family="raziel" aria-label="רזיאל" data-admin-raziel-presence="oracle">
    <span className="adm29-oracle-orb" aria-hidden="true"><span className="adm29-halo" /><Medal family="raziel" size={64} /></span>
    <div className="adm29-oracle-text">
      <span className="adm29-kicker">רזיאל · התבונה של הממלכה</span>
      <strong>רואה את תמונת המצב ועונה עליה</strong>
      <small>קורא, מנתח וממליץ. אינו משנה דבר.</small>
    </div>
    <div className="adm29-oracle-prompts">{RAZIEL_PROMPTS.map(p => <button key={p} type="button" className="r29-chip" data-adm-family="raziel" onClick={() => onAsk(p)}>{p}</button>)}</div>
    <button type="button" className="r29-btn is-primary adm29-oracle-ask" onClick={() => onAsk("")} data-admin-ask-raziel="true">לשאול את רזיאל</button>
  </section>;
}

// ── ב׳ · לוח הפיקוד החי ──────────────────────────────────────────────────────────────────────────────────────────
function FrontLive({ tiles, front, onGate, onRefresh, onAsk, name }) {
  const byId = Object.fromEntries((tiles || []).map(tile => [tile.id, tile]));
  const unread = front.data ? FRONT_READS.filter(key => !front.data[key]?.ok) : [];
  const readAt = front.data?.readAt ? new Date(front.data.readAt).toLocaleTimeString("he-IL", { timeZone: "Asia/Jerusalem", hour: "2-digit", minute: "2-digit" }) : null;
  const today = byId.today;
  const series = today?.series || [];
  const max = Math.max(1, ...series.map(row => row.value || 0));
  return <section className="adm29-front adm29-live" aria-label="תמונת מצב" data-admin-front="live">
    <header className="adm29-livehead">
      <div>
        <span className="adm29-kicker">{todayLabel()}</span>
        <h2>{name ? `שלום, ${name}` : "תמונת מצב"}</h2>
      </div>
      <span className="adm29-pulse" data-adm-family="analytics"><i aria-hidden="true" />{front.loading ? "קורא…" : readAt ? `חי · נקרא ב־${readAt}` : "חי"}</span>
      <button type="button" className="r29-btn is-quiet" onClick={onRefresh} disabled={front.loading} data-admin-refresh="true">{front.loading ? "קורא…" : "רענן"}</button>
    </header>

    <FamilyStrip onGate={onGate} badges={badgesFrom(tiles)} />

    <div className="adm29-bento">
      <button type="button" className="r29-card adm29-bento-hero" data-adm-family="analytics" onClick={() => onGate("analytics")} data-admin-tile="today">
        <span className="adm29-bento-top"><Medal family="analytics" size={36} /><span>{today?.label || "כניסות היום"}</span>
          {/* No percent change: today is partial and yesterday is whole, so a delta would mislead. */}
          <b className="r29-badge adm29-partial">היום · עד עכשיו</b></span>
        <span className="adm29-tile-value adm29-hero-value" dir="ltr">{tiles ? fmt(today?.value) : "…"}</span>
        <span className="adm29-tile-note">{tiles ? today?.note : "קורא"}</span>
        <span className="adm29-spark" aria-hidden="true">{series.map(row => <i key={row.day} className={row.day === series.at(-1)?.day ? "is-today" : ""} style={{ blockSize: `${Math.max(4, Math.round(((row.value || 0) / max) * 100))}%` }} />)}</span>
      </button>
      {["now", "approvals", "inbox", "mail", "registered", "anomalies"].map(id => {
        const tile = byId[id] || PLACEHOLDER.find(row => row.id === id);
        return <button type="button" key={id} className={`r29-card adm29-bento-card${tile.attention ? " is-open" : ""}`} data-adm-family={tile.gate}
          onClick={() => onGate(tile.gate)} data-admin-tile={id}>
          <span className="adm29-bento-top"><Medal family={tile.gate} size={30} /><span>{tile.label || "…"}</span>{id === "now" ? <i className="adm29-ping" aria-hidden="true" /> : null}</span>
          <span className="adm29-tile-value" dir="ltr">{tiles ? fmt(tile.value) : "…"}</span>
          <span className="adm29-tile-note">{tiles ? tile.note : "קורא"}</span>
        </button>;
      })}
      <RazielDock onAsk={onAsk} />
    </div>
    {unread.length ? <p className="sod29-muted" data-admin-unread={unread.join(",")}>לא נקראו בקריאה הזו: {unread.length} מקורות. נתון שלא נקרא מוצג כ־"—" ולא כאפס.</p> : null}

    <h3 className="adm29-section-title">שערי ניהול</h3>
    <GateGrid look="live" tiles={tiles} onGate={onGate} />
  </section>;
}

// Raziel's own presence: the companion dock (ב׳) — his orb, a question line and three starting questions.
function RazielDock({ onAsk }) {
  const [q, setQ] = useState("");
  return <form className="adm29-dock r29-card is-open" data-adm-family="raziel" aria-label="רזיאל" data-admin-raziel-presence="dock" onSubmit={e => { e.preventDefault(); onAsk(q.trim()); }}>
    <span className="adm29-dock-orb" aria-hidden="true"><Medal family="raziel" size={44} /></span>
    <div className="adm29-dock-text"><strong>רזיאל</strong><small>שאלו על מצב האתר. קורא וממליץ בלבד.</small></div>
    <input className="r29-input adm29-dock-input" value={q} onChange={e => setQ(e.target.value)} placeholder="מה הכי דחוף היום?" aria-label="שאלה לרזיאל" />
    <button type="submit" className="r29-btn is-primary" data-admin-ask-raziel="true">שאל</button>
    <div className="adm29-dock-prompts">{RAZIEL_PROMPTS.map(p => <button key={p} type="button" className="r29-chip" data-adm-family="raziel" onClick={() => onAsk(p)}>{p}</button>)}</div>
  </form>;
}

// ── The gates (both looks; the look decides the composition) ───────────────────────────────────────────────────────
function GateGrid({ look, tiles, onGate }) {
  const badges = badgesFrom(tiles);
  return <div className={`adm29-gates is-${look}`} role="list">
    {GATES.map(row => {
      const caps = CAPABILITIES[row.id] || [];
      const live = caps.filter(cap => cap.state === "connected" || cap.state === "linked").length;
      const stat = gateStat(tiles, row.id);
      return <button type="button" role="listitem" key={row.id} className={look === "live" ? "r29-card adm29-gate-card" : "r29-hall adm29-gate-card"}
        data-adm-family={row.id} onClick={() => onGate(row.id)} data-admin-gate-card={row.id}>
        <Medal family={row.id} size={look === "live" ? 40 : 52} />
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
