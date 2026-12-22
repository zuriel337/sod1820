// ADMIN_COMMAND_ROOM_337 (ZURIEL 22.12.2026) — חדר המפקדה המלכותי: the front layer of /admin. One open stage over the twelve
// domains: what needs the owner first (explainable order), the astrolabe of the realm, the live pulse, every domain's number
// leading to its source, the river of the day, Raziel and the existing gates. It reads; approving, publishing, deleting,
// sending and permissions stay behind the existing gates.
import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate } from "react-router-dom";
import NavigationIcon2029 from "../../experience2029/NavigationIcon2029.jsx";
import { Reading } from "../adminShared2029.jsx";
import { DOMAINS, LEVELS, ROOM_GROUPS, ROOM_READS, buildRoom, readAdminRoom, showValue } from "../../../lib/admin2029/adminRoom2029.js";
import { GATES, gateById } from "../../../lib/admin2029/adminTree2029.js";
import { CLOSURE_BOARD } from "../../../lib/admin2029/closureBoard2029.js";
import Astrolabe2029 from "./Astrolabe2029.jsx";
import SourcePanel2029 from "./SourcePanel2029.jsx";
import { DomainViz, Level, River, Spark, dayLabel } from "./RoomViz2029.jsx";
import { loadRoomApi } from "./roomData2029.js";
import "./commandRoom2029.css";

// Opened on demand only (Speed Law §3).
const CommandPalette2029 = lazy(() => import("./CommandPalette2029.jsx"));
const RoomTools2029 = lazy(() => import("./RoomTools2029.jsx"));

const PROMPTS = ["מה מצב האתר היום ומה הכי דחוף?", "מה ממתין לאישורי ובאיזה סדר?", "האם יש חריגה בתנועה או בעלויות?"];
const TOP = 6;
const FACTS = ["today", "yesterday", "inbox", "approvals", "mail", "searches"];
const n = value => value == null ? "—" : Number(value).toLocaleString("he-IL");
const clock = date => new Intl.DateTimeFormat("he-IL", { timeZone: "Asia/Jerusalem", hour: "2-digit", minute: "2-digit" }).format(date);

function IsraelClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const id = setInterval(() => setNow(new Date()), 15000); return () => clearInterval(id); }, []);
  return <time dateTime={now.toISOString()}>{new Intl.DateTimeFormat("he-IL", { timeZone: "Asia/Jerusalem", weekday: "long", day: "numeric", month: "long" }).format(now)} · {clock(now)}</time>;
}

const actionLabel = action => action.refresh ? "רענון" : action.tool === "queue" ? "לתור" : action.tool === "journal" ? "ליומן" : `לשער ${gateById(action.gate)?.short || ""}`;

// The drawer and the palette sit in the frame root, above the frame's bottom bar: inside the page content they stay under it.
const overlay = node => createPortal(<div className="r29 cr cr-overlay">{node}</div>, document.querySelector(".sod29-root") || document.body);

export default function CommandRoom2029({ principal, name, front, frontTotal = 0, refreshKey, onRefresh, onGate, onAsk, tool, toolSource, onTool }) {
  const navigate = useNavigate();
  const [room, setRoom] = useState({ loading: true, data: null, done: 0 });
  const [panel, setPanel] = useState(null);
  const [palette, setPalette] = useState(false);
  const [allPriorities, setAllPriorities] = useState(false);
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
    else if (action.to) navigate(action.to);
    else if (action.ask !== undefined) onAsk(action.ask);
    else act(action);
  }, [act, navigate, onAsk]);
  const focusQueue = () => { queueRef.current?.scrollIntoView({ block: "nearest" }); queueRef.current?.focus(); };
  const traffic = visible.traffic;
  const opened = !panel ? null : panel.startsWith("fact:") ? (front.data ? model.facts[panel.slice(5)] : null) : visible[panel];

  return <section className="cr" aria-labelledby="cr-title" data-admin-front="room" data-admin-attention={ready ? model.urgent : undefined}>
   <div className="cr-room">
    <header className="cr-bar">
      <div className="cr-bar-title">
        <h2 id="cr-title">חדר המפקדה</h2>
        <span>{name ? `שלום, ${name} · ` : ""}<IsraelClock /> · נקרא ב־{model.readAt ? clock(new Date(model.readAt)) : "--:--"}</span>
      </div>
      <div className="cr-bar-actions">
        <button type="button" className="r29-btn is-gold" onClick={() => setPalette(true)} data-admin-palette="true" aria-keyshortcuts="/">כל הפעולות <kbd aria-hidden="true">/</kbd></button>
        <button type="button" className="r29-btn is-quiet" onClick={() => onTool("queue")} data-admin-queue="true">תור</button>
        <button type="button" className="r29-btn is-quiet" onClick={() => onAsk("")} data-admin-ask-raziel="true">רזיאל</button>
        <button type="button" className="r29-btn is-quiet" onClick={() => onGate("mail")}>קמפיין</button>
        <button type="button" className="r29-btn is-quiet" onClick={onRefresh} disabled={busy} data-admin-refresh="true">{busy ? "קורא…" : "רענון"}</button>
      </div>
    </header>

    {tool ? <Suspense fallback={<Reading label="פותח את הכלי" />}>
      <RoomTools2029 key={`${tool}:${toolSource || ""}`} tool={tool} source={toolSource} agents={room.data?.agents?.ok ? room.data.agents.data : null}
        work={room.data?.work?.ok ? room.data.work.data : null} onBack={() => onTool(null)} onTool={onTool} onGate={onGate} />
    </Suspense> : <>
      <div className="cr-stage">
        <section className="cr-priorities" aria-labelledby="cr-priorities-title" ref={queueRef} tabIndex={-1}>
          <h3 id="cr-priorities-title">דורש את תשומת לבך</h3>
          {!ready ? <ol aria-label="מסדר את העדיפויות">
            {/* The same row geometry as the answered list, so nothing below moves when it lands. */}
            {Array.from({ length: TOP }, (_, index) => <li key={index} className="cr-prio is-pending" aria-hidden="true">
              <span className="cr-prio-rank">{index + 1}</span><span className="cr-prio-main"><i /><i /><i /></span><span className="cr-prio-go" />
            </li>)}
          </ol> : model.priorities.length ? <ol>
            {(allPriorities ? model.priorities : model.priorities.slice(0, TOP)).map((item, index) => <li key={item.id} className={`cr-prio is-${item.level}`} data-admin-priority={item.id}>
              <span className="cr-prio-rank" aria-hidden="true">{index + 1}</span>
              <button type="button" className="cr-prio-main" onClick={() => item.domain ? setPanel(item.domain) : onRefresh()}>
                <Level level={item.level} />
                <span className="cr-prio-title">{item.title}</span>
                {item.why ? <span className="cr-prio-why">{item.why}</span> : null}
              </button>
              <button type="button" className="r29-btn is-quiet cr-prio-go" onClick={() => act(item.action)}>{actionLabel(item.action)}</button>
            </li>)}
          </ol> : <p className="cr-calm" data-admin-calm="true">אין כרגע דבר שממתין לך במקורות שנקראו.</p>}
          {ready && model.priorities.length > TOP ? <button type="button" className="r29-btn is-quiet" aria-expanded={allPriorities} onClick={() => setAllPriorities(v => !v)}>
            {allPriorities ? "פחות" : `עוד ${n(model.priorities.length - TOP)}`}</button> : !ready ? <span className="cr-prio-more" aria-hidden="true" /> : null}
          <p className="cr-rule-note">הסדר לפי סוג הנזק: אבטחה ותקלות, אחר כך משאבים ועלויות, אנשים שמחכים (ככל שמחכים יותר, עולים), שחרורים ומשימות, ואז תחזוקה.</p>
        </section>

        <Astrolabe2029 domains={visible} urgent={model.urgent} loading={!ready} onOpen={setPanel} onCore={focusQueue} />

        <section className="cr-pulse" aria-labelledby="cr-pulse-title">
          <h3 id="cr-pulse-title">הדופק</h3>
          <button type="button" className="cr-now" onClick={() => setPanel("traffic")} disabled={!traffic}
            aria-label={`באתר עכשיו: ${traffic ? showValue(traffic) : "קורא"}. פתיחת המקור`}>
            <b dir="ltr">{traffic ? showValue(traffic) : "…"}</b>
            <span><i className="cr-live" aria-hidden="true" />באתר עכשיו</span>
          </button>
          <div className="cr-pulse-facts">
            {FACTS.map(id => { const fact = model.facts[id]; return <button type="button" key={id} className="cr-fact" onClick={() => setPanel(`fact:${id}`)} disabled={!front.data} data-admin-tile={id}>
              <span>{fact.label}</span>
              <b className="cr-fact-value" dir="ltr">{front.data ? showValue(fact) : "…"}</b>
              <small>{id === "today" ? "עדיין נספר" : front.data ? fact.secondary || "" : "קורא"}</small>
            </button>; })}
          </div>
          {traffic?.series ? <div className="cr-pulse-spark"><Spark series={traffic.series} width={320} height={64} /><span>כניסות, 30 יום</span></div> : null}
        </section>
      </div>

      <div className="cr-sky" aria-label="תחומי הממלכה">
        {ROOM_GROUPS.map(group => <section key={group.id} className="cr-group" aria-labelledby={`cr-group-${group.id}`}>
          <h3 id={`cr-group-${group.id}`}>{group.label}</h3>
          <ul>{group.domains.map(id => {
            const domain = visible[id], meta = DOMAINS.find(d => d.id === id);
            const level = domain?.level || "unknown";
            return <li key={id} data-admin-domain={id} data-level={level}>
              <button type="button" className="cr-domain" onClick={() => setPanel(id)} disabled={!domain}>
                <span className="cr-domain-head">
                  <NavigationIcon2029 name={meta.icon} size={18} />
                  <span className="cr-domain-name">{meta.label}</span>
                  {domain ? <Level level={level} /> : <span className="cr-level">קורא</span>}
                </span>
                <span className="cr-domain-figure"><b dir="ltr">{domain ? showValue(domain) : "…"}</b><small>{domain?.unit}</small></span>
                <span className="cr-domain-note">{domain?.secondary}</span>
                <span className="cr-domain-viz">{domain ? <DomainViz domain={domain} /> : null}</span>
              </button>
            </li>;
          })}</ul>
        </section>)}
      </div>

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
      </nav>
    </>}
   </div>

    {/* Outside the measured room and out of the flow: the progress stays in view while scrolling and never moves the page. */}
    {busy ? <div className="cr-progress"><Reading label={`קורא את הממלכה · ${Math.min(front.done, frontTotal) + room.done}/${frontTotal + ROOM_READS.length} מקורות ענו`} /></div> : null}
    {opened ? overlay(<SourcePanel2029 domain={opened} onClose={() => setPanel(null)} onGate={onGate} onTool={onTool} />) : null}
    {palette ? overlay(<Suspense fallback={null}><CommandPalette2029 onClose={() => setPalette(false)} onRun={run} /></Suspense>) : null}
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
