// חדר התצפית (ZURIEL 22.12.2026) — the front of /admin as one open space: what needs the owner stands as a short path beside a
// constellation of the twelve domains. A domain keeps its place for good (the press target never moves); urgency changes its
// light and size. Daily series flow underneath, a time line looks back over 30 days, and choosing a domain opens it in place,
// with its full source one press away. Reads only.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { DOMAINS, LEVELS, ROOM_GROUPS, showValue, usd } from "../../../lib/admin2029/adminRoom2029.js";
import { useThemePreset } from "../../../lib/themePreset2029.js";
import { gateById } from "../../../lib/admin2029/adminTree2029.js";
import { Level, dayLabel } from "./RoomViz2029.jsx";
import { createSky } from "./observatorySky2029.js";

export const SHOWN_PRIORITIES = 4;
const DAYS = 30;
const WIDE = 900;   // same width at which the stage puts the words beside the constellation
const BRIEF_MS = 6000;
// The word that follows a priority's number on its light.
const TAG = { security: "התראות", places: "לאישור", cron: "כשל ריצה", capacity: "ג׳יגה", contact: "פניות", hints: "רמזים", definitions: "הגדרות", contributions: "תרומות",
  recommendations: "המלצות", ready: "מוכנות", decide: "להחלטה", snapshot: "ימים מהצילום", tasks: "ממתינות", cost: "עלות היום", traffic: "אתמול", content: "ימים ללא פרסום", raziel: "משוב שלילי" };
const n = value => value == null ? "—" : Number(value).toLocaleString("he-IL");
const longDay = iso => new Intl.DateTimeFormat("he-IL", { weekday: "short", day: "numeric", month: "long" }).format(new Date(`${iso}T12:00:00`));
export const actionLabel = action => action.refresh ? "רענון" : action.gate === "inbox" ? "לקריאה ולהכרעה" : action.tool === "journal" ? "ליומן"
  : action.tool === "agents" ? "לסוכנים" : `לשער ${gateById(action.gate)?.short || ""}`;

// Urgent stands out, waiting is marked, calm recedes. The same threshold as the count in the model (buildRoom).
export function weightsOf(priorities) {
  const out = {};
  for (const item of priorities) {
    if (!item.domain || item.level === "calm") continue;
    const weight = item.level === "critical" || item.score >= 45 ? "hot" : item.score >= 30 ? "warm" : null;
    if (weight && (!out[item.domain] || item.score > out[item.domain].item.score)) out[item.domain] = { weight, item };
  }
  return out;
}

// A guided round over what is urgent. It never moves by itself under reduced motion, and any choice of the reader stops it.
export function useBriefing(stops, onFocus) {
  const [at, setAt] = useState(null);
  const manual = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const running = at != null && at < stops.length;
  useEffect(() => {
    if (at == null) return undefined;
    if (at >= stops.length) { setAt(null); onFocus(null); return undefined; }
    onFocus(stops[at]);
    if (manual) return undefined;
    const id = setTimeout(() => setAt(at + 1), BRIEF_MS);
    return () => clearTimeout(id);
  }, [at, stops.join(","), manual, onFocus]);   // eslint-disable-line react-hooks/exhaustive-deps
  return { running, at, total: stops.length, manual,
    start: () => setAt(0), next: () => setAt(value => value == null ? null : value + 1), stop: () => setAt(null) };
}

export default function Observatory2029({ domains, priorities, urgent, ready, river, focus, onFocus, onSource, onAct, brief, listRef, astrolabe }) {
  const preset = useThemePreset();
  const headRef = useRef(null), stageRef = useRef(null), canvasRef = useRef(null), skyRef = useRef(null), returnRef = useRef(null);
  const [all, setAll] = useState(false);
  const days = useMemo(() => river ? river.slice(-DAYS) : null, [river]);
  const [back, setBack] = useState(0);   // days before today
  const at = days ? Math.max(0, days.length - 1 - (astrolabe ? 0 : back)) : 0;
  const day = days?.[at]?.day || null;
  const past = back > 0 && Boolean(day) && !astrolabe;   // the astrolabe shows now, so it has no time line
  const weights = useMemo(() => ready ? weightsOf(priorities) : {}, [priorities, ready]);
  const historyAt = (domain, iso) => domain?.history?.rows.find(row => row.day === iso)?.value ?? null;

  useEffect(() => {
    const sky = createSky(canvasRef.current, stageRef.current);
    skyRef.current = sky;
    return () => { sky.destroy(); skyRef.current = null; };
  }, []);
  useEffect(() => {
    // After the frame has written the preset's tokens.
    const id = requestAnimationFrame(() => skyRef.current?.theme(preset === "dark"));
    return () => cancelAnimationFrame(id);
  }, [preset]);
  useEffect(() => {
    const byDay = rows => new Map((rows || []).map(row => [row.day, row.value]));
    const ribbon = (values, hue, amp, main = false) => {
      const max = Math.sqrt(Math.max(1e-9, ...values));
      return { hue, amp, main, n: values.map(v => Math.sqrt(Math.max(0, v)) / max) };
    };
    const journal = byDay(domains.journal?.history?.rows), cost = byDay(domains.costs?.history?.rows);
    const focused = focus ? domains[focus] : null;
    const ring = focused?.history?.rows.slice(-DAYS) || null;
    skyRef.current?.set({
      focus, day: at, visitors: domains.traffic?.value || 0,
      ribbons: days ? [
        ribbon(days.map(row => cost.get(row.day) || 0), "violet", 0.07),
        ribbon(days.map(row => journal.get(row.day) || 0), "azure", 0.1),
        ribbon(days.map(row => row.entrances || 0), "teal", 0.15, true),
      ] : [],
      ring, ringAt: ring && day ? ring.findIndex(row => row.day === day) : -1, ringFromMin: focus === "resources",
      orbs: DOMAINS.map(meta => {
        const domain = domains[meta.id];
        const level = domain?.level || "unknown";
        return { id: meta.id, group: meta.group, level, dim: past && historyAt(domain, day) == null,
          weight: level === "unknown" ? "unknown" : past ? "calm" : weights[meta.id]?.weight || "calm" };
      }),
    });
  }, [domains, days, at, day, past, focus, weights, all, Boolean(astrolabe)]);   // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!focus) return undefined;
    const key = event => { if (event.key === "Escape" && !event.defaultPrevented && !document.querySelector(".cr-overlay")) { brief.stop(); onFocus(null); returnRef.current?.focus({ preventScroll: true }); } };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [focus, brief, onFocus]);

  // Beside the constellation a domain opens in place; on a narrow stage the words would be off screen, so its source sheet opens.
  const narrow = () => (stageRef.current?.clientWidth || WIDE) < WIDE;
  const open = (id, from) => { brief.stop(); if (narrow()) { onFocus(null); onSource(id); return; } returnRef.current = from || null; onFocus(id); };
  useEffect(() => { if (brief.running && narrow()) headRef.current?.scrollIntoView({ block: "start" }); }, [brief.running]);   // eslint-disable-line react-hooks/exhaustive-deps
  const close = () => { brief.stop(); onFocus(null); returnRef.current?.focus({ preventScroll: true }); };

  const focused = focus ? domains[focus] : null;
  const focusItem = focus ? priorities.find(item => item.domain === focus && item.level !== "calm") : null;
  const list = all ? priorities : priorities.slice(0, SHOWN_PRIORITIES);

  return <div className={`cr-obs${focus ? " has-focus" : ""}${all ? " is-all" : ""}`} ref={stageRef} data-admin-observatory="true">
    <canvas className="cr-sky-canvas" ref={canvasRef} aria-hidden="true" />

    <div className="cr-obs-head" ref={headRef}>
      {focus ? <section className="cr-focus" aria-live="polite" aria-labelledby="cr-focus-title" data-admin-focus={focus}>
        {!focused ? <p className="cr-muted">קורא…</p> : <>
          <Level level={focused.level} />
          <p className="cr-focus-value" dir="ltr">{past ? (historyAt(focused, day) == null ? "—" : focus === "costs" ? usd(historyAt(focused, day)) : n(historyAt(focused, day))) : showValue(focused)}</p>
          <h3 id="cr-focus-title">{focused.label} · {past ? `${focused.history?.unit || "אין היסטוריה"} · ${dayLabel(day)}` : focused.unit}</h3>
          <p className="cr-focus-why">{focusItem ? [focusItem.title, focusItem.why].filter(Boolean).join(" · ") : focused.why || focused.secondary}</p>
          <dl className="cr-focus-facts">{focused.details.slice(0, 4).map(row => <div key={row.label}><dt>{row.label}</dt><dd>{row.value}</dd></div>)}</dl>
          <p className="cr-focus-src">מקור: <bdi dir="ltr">{focused.source.reader}</bdi> · {focused.history ? `הטבעת: ${focused.history.unit}` : "אין היסטוריה יומית"}</p>
          <div className="cr-focus-actions">
            <button type="button" className="r29-btn is-gold" onClick={() => onSource(focus)} data-admin-focus-source="true">פירוט ומקור מלא</button>
            {focusItem ? <button type="button" className="r29-btn is-quiet" onClick={() => onAct(focusItem.action)}>{actionLabel(focusItem.action)}</button> : null}
            {brief.running && brief.manual ? <button type="button" className="r29-btn is-quiet" onClick={brief.next}>הבא בתדריך</button> : null}
            <button type="button" className="r29-btn is-quiet" onClick={close} data-admin-focus-close="true">חזרה</button>
          </div>
          {brief.running ? <p className="cr-brief" role="status">תדריך {brief.at + 1} מתוך {brief.total}</p> : null}
        </>}
      </section> : <section className="cr-lede" aria-labelledby="cr-priorities-title">
        <h3 id="cr-priorities-title" ref={listRef} tabIndex={-1}>
          <b dir="ltr">{ready ? urgent : "…"}</b>
          <span>{!ready ? "מסדר את העדיפויות" : urgent === 1 ? "דבר דורש אותך" : urgent ? "דברים דורשים אותך" : "אין דבר דחוף"}</span>
        </h3>
        {!ready ? <ol className="cr-path" aria-hidden="true">{Array.from({ length: SHOWN_PRIORITIES }, (_, index) => <li key={index} className="is-pending"><i /><i /></li>)}</ol>
          : priorities.length ? <ol className="cr-path">{list.map(item => <li key={item.id} className={`is-${item.level}`} data-admin-priority={item.id}>
            <button type="button" className="cr-path-main" onClick={event => item.domain ? open(item.domain, event.currentTarget) : onAct(item.action)}>
              <span className="cr-path-title">{item.title}</span>
              <span className="cr-path-why">{LEVELS[item.level].label}{item.why ? ` · ${item.why}` : ""}</span>
            </button>
            <button type="button" className="cr-path-go" onClick={() => onAct(item.action)}>{actionLabel(item.action)}</button>
          </li>)}</ol> : <p className="cr-calm" data-admin-calm="true">אין כרגע דבר שממתין לך במקורות שנקראו.</p>}
        {ready && priorities.length > SHOWN_PRIORITIES ? <button type="button" className="cr-path-more" aria-expanded={all} onClick={() => setAll(value => !value)}>
          {all ? "פחות" : `עוד ${n(priorities.length - SHOWN_PRIORITIES)} שממתינים`}</button> : null}
        {all ? <p className="cr-rule-note">הסדר לפי סוג הנזק: אבטחה ותקלות, אחר כך משאבים ועלויות, אנשים שמחכים (ככל שמחכים יותר, עולים), שחרורים ומשימות, ואז תחזוקה.</p> : null}
      </section>}
    </div>

    <div className="cr-field">
      {astrolabe || ROOM_GROUPS.map(group => <section key={group.id} className={`cr-constellation is-${group.id}`} aria-labelledby={`cr-group-${group.id}`}>
        <h3 id={`cr-group-${group.id}`}>{group.label}</h3>
        <ul>{group.domains.map(id => {
          const meta = DOMAINS.find(row => row.id === id), domain = domains[id];
          const level = domain?.level || "unknown";
          const hot = past ? null : weights[id];
          const value = !domain ? "…" : past ? (historyAt(domain, day) == null ? "—" : id === "costs" ? usd(historyAt(domain, day)) : n(historyAt(domain, day)))
            : hot && hot.item.count != null ? typeof hot.item.count === "number" ? n(hot.item.count) : hot.item.count : showValue(domain);
          const word = hot ? TAG[hot.item.id.split(":")[0]] : null;
          return <li key={id} className={`cr-at-${id}`} data-admin-domain={id} data-level={level}>
            <button type="button" className={`cr-orb is-${past ? "calm" : hot?.weight || (level === "unknown" ? "unknown" : "calm")}${past && historyAt(domain, day) == null ? " is-dim" : ""}`}
              aria-pressed={focus === id} disabled={!domain} onClick={event => open(id, event.currentTarget)}
              aria-label={`${meta.label}: ${past ? `${value}, ביום ${dayLabel(day)}` : hot ? `${hot.item.title}, ${LEVELS[hot.item.level].label}` : `${value} ${domain?.unit || ""}, ${LEVELS[level].label}`}`}>
              <span className="cr-orb-slot" data-orb-slot={id} aria-hidden="true" />
              <span className="cr-orb-value" dir="ltr" aria-hidden="true">{value}</span>
              <span className="cr-orb-name" aria-hidden="true">{word ? `${word} · ${meta.label}` : meta.label}</span>
            </button>
          </li>;
        })}</ul>
      </section>)}
    </div>

    <div className="cr-time">
      {astrolabe ? <p className="cr-time-read">האסטרולבה מציגה את עכשיו. לחזרה בזמן עוברים לתצפית.</p> : days ? <>
        <p className="cr-time-read">
          <strong>{past ? longDay(day) : "היום · עדיין נספר"}</strong>
          <span><b dir="ltr">{n(days[at].entrances)}</b> כניסות</span>
          <span><b dir="ltr">{n(days[at].visitors)}</b> מבקרים</span>
          <span><b dir="ltr">{n(days[at].searches)}</b> חיפושים</span>
          {past ? <button type="button" className="cr-path-more" onClick={() => setBack(0)}>חזרה להיום</button> : <span className="cr-time-hint">גוררים לאחור לראות יום אחר</span>}
        </p>
        <input type="range" min="0" max={days.length - 1} step="1" value={at} dir="ltr" aria-label="מכונת הזמן: בחירת יום"
          aria-valuetext={`${longDay(day)}, ${n(days[at].entrances)} כניסות`} onChange={event => { brief.stop(); setBack(days.length - 1 - Number(event.target.value)); }} data-admin-timeline="true" />
        <p className="cr-time-key" aria-hidden="true"><span className="is-teal">כניסות</span><span className="is-azure">יומן</span><span className="is-violet">עלות AI</span></p>
      </> : <p className="cr-time-read">{ready ? "התנועה לא נקראה: אין קו זמן." : "קורא את ימי התנועה…"}</p>}
      {past ? <p className="cr-past-note" role="status">תמונת עבר. סדר העדיפויות הוא תמיד של עכשיו.</p> : null}
    </div>
  </div>;
}
