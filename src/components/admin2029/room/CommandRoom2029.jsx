// ADMIN_COMMAND_ROOM_337 (ZURIEL 22.12.2026) — the front layer of /admin, in the observation-room direction: the observatory
// (what needs the owner, the twelve domains in open space, time), then the day's figures, the river of the day, Raziel and the
// existing gates. It reads; approving, publishing, deleting, sending and permissions stay behind the existing gates.
import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate } from "react-router-dom";
import NavigationIcon2029 from "../../experience2029/NavigationIcon2029.jsx";
import { Reading } from "../adminShared2029.jsx";
import { DOMAINS, LEVELS, ROOM_GROUPS, ROOM_READS, buildRoom, readAdminRoom, showValue } from "../../../lib/admin2029/adminRoom2029.js";
import { GATES } from "../../../lib/admin2029/adminTree2029.js";
import { CLOSURE_BOARD } from "../../../lib/admin2029/closureBoard2029.js";
import { closureCounts } from "../../../lib/admin2029/closure2029.js";
import Observatory2029, { useBriefing, weightsOf } from "./Observatory2029.jsx";
import SourcePanel2029 from "./SourcePanel2029.jsx";
import { River, dayLabel } from "./RoomViz2029.jsx";
import { loadRoomApi } from "./roomData2029.js";
import PalacePulse2029 from "../../gauges2029/PalacePulse2029.jsx";
import "./commandRoom2029.css";

// Opened on demand only (Speed Law §3).
const CommandPalette2029 = lazy(() => import("./CommandPalette2029.jsx"));
const RoomTools2029 = lazy(() => import("./RoomTools2029.jsx"));
const Astrolabe2029 = lazy(() => import("./Astrolabe2029.jsx"));   // the second view of the same twelve domains

const PROMPTS = ["מה מצב האתר היום ומה הכי דחוף?", "מה ממתין לאישורי ובאיזה סדר?", "האם יש חריגה בתנועה או בעלויות?"];
const FACTS = ["now", "today", "yesterday", "searches", "contributions", "inbox", "approvals", "mail"];
const CLOSURE = closureCounts(CLOSURE_BOARD);
const n = value => value == null ? "—" : Number(value).toLocaleString("he-IL");
const clock = date => new Intl.DateTimeFormat("he-IL", { timeZone: "Asia/Jerusalem", hour: "2-digit", minute: "2-digit" }).format(date);

function IsraelClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const id = setInterval(() => setNow(new Date()), 15000); return () => clearInterval(id); }, []);
  return <time dateTime={now.toISOString()}>{new Intl.DateTimeFormat("he-IL", { timeZone: "Asia/Jerusalem", weekday: "long", day: "numeric", month: "long" }).format(now)} · {clock(now)}</time>;
}

// The drawer and the palette sit in the frame root, above the frame's bottom bar: inside the page content they stay under it.
const overlay = node => createPortal(<div className="r29 cr cr-overlay">{node}</div>, document.querySelector(".sod29-root") || document.body);

export default function CommandRoom2029({ principal, name, front, frontTotal = 0, refreshKey, onRefresh, onGate, onAsk, tool, toolSource, onTool }) {
  const navigate = useNavigate();
  const [room, setRoom] = useState({ loading: true, data: null, done: 0 });
  const [panel, setPanel] = useState(null);
  const [palette, setPalette] = useState(false);
  const [focus, setFocus] = useState(null);
  const [view, setView] = useState("observatory");
  const queueRef = useRef(null);

  useEffect(() => {
    let alive = true;
    setRoom(current => ({ ...current, loading: true, done: 0 }));
    (async () => {
      let data;
      try {
        const api = await loadRoomApi();
        data = await readAdminRoom(api, () => { if (alive) setRoom(current => ({ ...current, done: current.done + 1 })); });
      } catch {
        data = await readAdminRoom({});   // every read then shows as "לא נקרא", never as zero
      }
      if (alive) setRoom({ loading: false, data, done: ROOM_READS.length });
    })();
    return () => { alive = false; };
  }, [principal, refreshKey]);

  // "/" opens every action (⌘K stays the site's own search).
  useEffect(() => {
    const key = event => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey || event.target?.closest?.("input,textarea,select,[contenteditable='true']")) return;
      event.preventDefault();
      setPalette(true);
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, []);

  const model = useMemo(() => buildRoom({ front: front.data, room: room.data, board: CLOSURE_BOARD }), [front.data, room.data]);
  const ready = Boolean(front.data && room.data);
  // A domain shows "…" until its own source has answered, so nothing is announced as unread while it is still being read.
  const visible = useMemo(() => {
    const fromRoom = new Set(["content", "raziel", "agents", "tasks", "journal", "costs"]);
    return Object.fromEntries(DOMAINS.map(d => [d.id, d.id === "releases" || (fromRoom.has(d.id) ? room.data : front.data) ? model.domains[d.id] : null]));
  }, [model, front.data, room.data]);

  const busy = front.loading || room.loading;
  const act = useCallback(action => {
    if (action.refresh) onRefresh();
    else if (action.tool) onTool(action.tool, action.source);
    else onGate(action.gate);
  }, [onRefresh, onTool, onGate]);
  const run = useCallback(action => {
    if (action.domain) setPanel(action.domain);
    else if (action.fact) setPanel(`fact:${action.fact}`);
    else if (action.to) navigate(action.to);
    else if (action.ask !== undefined) onAsk(action.ask);
    else act(action);
  }, [act, navigate, onAsk]);
  const focusQueue = () => { queueRef.current?.scrollIntoView({ block: "nearest" }); queueRef.current?.focus(); };
  const stops = useMemo(() => Object.entries(weightsOf(ready ? model.priorities : []))
    .filter(([, row]) => row.weight === "hot").sort((a, b) => b[1].item.score - a[1].item.score).map(([id]) => id), [model, ready]);
  const brief = useBriefing(stops, setFocus);
  // The direct path lists only what has been read: nothing is offered as waiting before its source answered.
  const waiting = useMemo(() => ready ? model.priorities : [], [model, ready]);
  const facts = useMemo(() => front.data ? FACTS.map(id => model.facts[id]) : [], [model, front.data]);
  const opened = !panel ? null : panel.startsWith("fact:") ? (front.data ? model.facts[panel.slice(5)] : null) : visible[panel];

  return <section className="cr" aria-labelledby="cr-title" data-admin-front="room" data-admin-attention={ready ? model.urgent : undefined}>
   <div className="cr-room">
    <header className="cr-bar">
      <div className="cr-bar-title">
        <h2 id="cr-title">חדר התצפית</h2>
        <span>{name ? `שלום, ${name} · ` : ""}<IsraelClock /> · נקרא ב־{model.readAt ? clock(new Date(model.readAt)) : "--:--"}</span>
      </div>
      <div className="cr-bar-actions">
        <button type="button" className="r29-btn is-gold" onClick={() => setPalette(true)} data-admin-palette="true" aria-keyshortcuts="/">כל הפעולות <kbd aria-hidden="true">/</kbd></button>
        <button type="button" className="r29-btn is-quiet" disabled={!stops.length} onClick={brief.running ? () => { brief.stop(); setFocus(null); } : brief.start} data-admin-brief="true">{brief.running ? "עצירת התדריך" : "תדריך"}</button>
        <button type="button" className="r29-btn is-quiet" onClick={() => onTool("queue")} data-admin-queue="true">תור</button>
        <button type="button" className="r29-btn is-quiet" onClick={() => onAsk("")} data-admin-ask-raziel="true">לשאול את רזיאל</button>
        <button type="button" className="r29-btn is-quiet" onClick={() => onGate("mail")}>קמפיין חדש</button>
        <button type="button" className="r29-btn is-quiet" aria-pressed={view === "astrolabe"} onClick={() => setView(v => v === "astrolabe" ? "observatory" : "astrolabe")} data-admin-view={view}>אסטרולבה</button>
        <button type="button" className="r29-btn is-quiet" onClick={onRefresh} disabled={busy} data-admin-refresh="true">{busy ? "קורא…" : "רענן"}</button>
      </div>
    </header>

    {tool ? <Suspense fallback={<Reading label="פותח את הכלי" />}>
      <RoomTools2029 key={`${tool}:${toolSource || ""}`} tool={tool} source={toolSource} agents={room.data?.agents?.ok ? room.data.agents.data : null}
        work={room.data?.work?.ok ? room.data.work.data : null} onBack={() => onTool(null)} onTool={onTool} onGate={onGate} />
    </Suspense> : <>
      <Observatory2029 domains={visible} priorities={model.priorities} urgent={model.urgent} ready={ready} river={model.river}
        focus={focus} onFocus={setFocus} onSource={setPanel} onAct={act} brief={brief} listRef={queueRef}
        astrolabe={view === "astrolabe" ? <Suspense fallback={<p className="cr-muted">פותח את האסטרולבה…</p>}>
          <Astrolabe2029 domains={visible} urgent={model.urgent} loading={!ready} onOpen={id => { brief.stop(); setPanel(id); }} onCore={focusQueue} />
        </Suspense> : null} />

      <div className="cr-horizon" aria-label="המספרים של היום">
        {FACTS.map(id => { const fact = model.facts[id]; return <button type="button" key={id} className="cr-fact" onClick={() => setPanel(`fact:${id}`)} disabled={!front.data} data-admin-tile={id}>
          <b className="cr-fact-value" dir="ltr">{front.data ? showValue(fact) : "…"}</b>
          <span>{fact.label}</span>
          <small>{id === "today" ? "עדיין נספר" : front.data ? fact.secondary || "" : "קורא"}</small>
        </button>; })}
      </div>

      <section className="cr-pulse" aria-labelledby="cr-pulse-title">
        <header className="cr-section-head">
          <h3 id="cr-pulse-title">דופק הארמון</h3>
          <Link className="r29-btn is-quiet" to="/stats" data-admin-stats="true">לסטטיסטיקה המלאה</Link>
        </header>
        <PalacePulse2029 />
      </section>

      <RiverOfTheDay rows={model.river} loading={!front.data} onSource={() => setPanel("traffic")} />

      <section className="cr-raziel" aria-label="רזיאל" data-admin-raziel-presence="oracle">
        <span className="r29-medal cr-medal cr-raziel-orb" aria-hidden="true"><NavigationIcon2029 name="raziel" size={30} /></span>
        <p><strong>רזיאל רואה את תמונת המצב ועונה עליה</strong><small>קורא, מנתח וממליץ. אינו משנה דבר.</small></p>
        <div className="cr-raziel-prompts">{PROMPTS.map(prompt => <button type="button" key={prompt} className="r29-chip" onClick={() => onAsk(prompt)}>{prompt}</button>)}</div>
      </section>

      <nav className="cr-gates" aria-labelledby="cr-gates-title">
        <h3 id="cr-gates-title">שערי הממלכה</h3>
        <ul>{GATES.map(gate => <li key={gate.id}>
          <button type="button" className="cr-gate" data-adm-family={gate.id} onClick={() => onGate(gate.id)} data-admin-gate-card={gate.id}>
            <span className="r29-medal cr-medal" aria-hidden="true"><NavigationIcon2029 name={gate.icon} size={22} /></span>
            <span>{gate.short}</span>
          </button>
        </li>)}</ul>
        <div className="cr-more">
          <button type="button" className="r29-btn is-quiet" onClick={() => onTool("map")}>כל הכלים, כולל הניהול הישן</button>
          <Link className="r29-btn is-quiet" to="/2029/control">חדר הבקרה הטכני</Link>
        </div>
        <p className="cr-closure cr-muted" data-admin-closure-line="true">סגירה לפני עבודה חדשה: <button type="button" className="cr-link" onClick={() => onGate("settings")}>
          {n(CLOSURE.ready)} מוכנות לאישור · {n(CLOSURE.replaced)} הוחלפו (מוכח) · {n(CLOSURE.review)} לבדיקת החלפה · {n(CLOSURE.decide)} ממתינות להחלטה</button></p>
      </nav>
    </>}
   </div>

    {/* Outside the measured room and out of the flow: the progress stays in view while scrolling and never moves the page. */}
    {busy ? <div className="cr-progress"><Reading label={`קורא את הממלכה · ${Math.min(front.done, frontTotal) + room.done}/${frontTotal + ROOM_READS.length} מקורות ענו`} /></div> : null}
    {opened ? overlay(<SourcePanel2029 domain={opened} onClose={() => setPanel(null)} onGate={onGate} onTool={onTool} />) : null}
    {palette ? overlay(<Suspense fallback={null}><CommandPalette2029 waiting={waiting} facts={facts} onClose={() => setPalette(false)} onRun={run} /></Suspense>) : null}
  </section>;
}

function RiverOfTheDay({ rows, loading, onSource }) {
  const [range, setRange] = useState(30);
  const [table, setTable] = useState(false);
  const shown = rows?.slice(-range) || null;
  return <section className="cr-flow" aria-labelledby="cr-flow-title">
    <header className="cr-section-head">
      <h3 id="cr-flow-title">נהר היום</h3>
      <div className="cr-filters" role="group" aria-label="טווח">
        {[14, 30, 40].map(days => <button type="button" key={days} className="r29-chip" aria-pressed={range === days} onClick={() => setRange(days)}>{days} ימים</button>)}
      </div>
      <button type="button" className="r29-btn is-quiet" aria-pressed={table} onClick={() => setTable(v => !v)}>{table ? "כגרף" : "כטבלה"}</button>
    </header>
    {loading ? <p className="cr-muted">קורא את התנועה…</p> : table && shown ? <div className="cr-table-wrap"><table className="cr-table">
      <thead><tr><th scope="col">יום</th><th scope="col">כניסות</th><th scope="col">מבקרים</th><th scope="col">צפיות</th><th scope="col">חיפושים</th></tr></thead>
      <tbody>{[...shown].reverse().map(row => <tr key={row.day}><th scope="row">{dayLabel(row.day)}{row.today ? " (היום)" : ""}</th>
        <td dir="ltr">{n(row.entrances)}</td><td dir="ltr">{n(row.visitors)}</td><td dir="ltr">{n(row.views)}</td><td dir="ltr">{n(row.searches)}</td></tr>)}</tbody>
    </table></div> : <River rows={shown} />}
    <p className="cr-muted">מקור: <bdi dir="ltr">admin_entries_daily → traffic_daily</bdi> · <button type="button" className="cr-link" onClick={onSource}>פירוט ומקור</button></p>
  </section>;
}
