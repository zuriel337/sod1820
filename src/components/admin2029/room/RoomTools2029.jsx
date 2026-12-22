// The room's own screens (/admin?tool=…): the restored intake queue, the work log as tasks and journal, the agents, a link
// builder, and the map of every tool of the old admin. All read-only; acting stays in the existing gates and pages.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ReadState, useAdminRead, when } from "../adminShared2029.jsx";
import { ageDays, taskStates } from "../../../lib/admin2029/adminRoom2029.js";
import { readQueue } from "./roomData2029.js";
import { MISSING, OLD_TOOLS, TOOL_STATES } from "./toolsMap2029.js";
import { ROOM_TOOLS } from "./CommandPalette2029.jsx";

export const SOURCE_LABELS = Object.freeze({
  comment: { label: "תגובות", to: "/community/comments" },
  research_contribution: { label: "תרומות מחקר", to: "/community/comments" },
  community_hint: { label: "רמזים מהקהילה", gate: "inbox" },
  contact: { label: "פניות מהאתר", gate: "inbox" },
  whatsapp: { label: "שיחות וואטסאפ", gate: "inbox" },
  els: { label: "צפנים לבדיקה", to: "/code" },
  research_object: { label: "מועמדים מחקריים", to: "/findings" },
  channel: { label: "ערוצים", to: "/broadcasts" },
  direct_message: { label: "הודעות אישיות", to: "/community" },
});
const sourceLabel = type => SOURCE_LABELS[type]?.label || type;
const n = value => Number(value || 0).toLocaleString("he-IL");

export default function RoomTools2029({ tool, source, agents, work, onBack, onTool, onGate }) {
  const current = ROOM_TOOLS.find(t => t.id === tool) || ROOM_TOOLS[0];
  const top = useRef(null);
  // A tool replaces the whole stage: bring its heading into view, otherwise a scrolled page stays at the bottom.
  useEffect(() => {
    top.current?.scrollIntoView?.({ block: "start" });
    top.current?.querySelector('.cr-tools-tabs [aria-pressed="true"]')?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  }, [current.id]);
  return <section ref={top} className="cr-tools" aria-labelledby="cr-tools-title" data-admin-tool={current.id}>
    <header className="cr-tools-head">
      <button type="button" className="r29-btn is-quiet" onClick={onBack} data-admin-tool-back="true">חזרה לחדר המפקדה</button>
      <h2 id="cr-tools-title">{current.label}</h2>
      <nav className="cr-tools-tabs" aria-label="כלי החדר">
        {ROOM_TOOLS.map(t => <button type="button" key={t.id} className="r29-chip" aria-pressed={t.id === current.id} onClick={() => onTool(t.id)}>{t.label}</button>)}
      </nav>
    </header>
    {current.id === "queue" ? <Queue initial={source} onGate={onGate} /> : null}
    {current.id === "journal" ? <Journal work={work} /> : null}
    {current.id === "agents" ? <Agents agents={agents} /> : null}
    {current.id === "utm" ? <Utm /> : null}
    {current.id === "map" ? <ToolMap onTool={onTool} onGate={onGate} /> : null}
  </section>;
}

function Queue({ initial, onGate }) {
  const queue = useAdminRead(readQueue, []);
  const [source, setSource] = useState(initial || null);
  return <ReadState state={queue} label="קורא את תור הקליטה">{data => {
    const rows = source ? data.rows.filter(row => row.source_type === source) : data.rows;
    const bySource = [...data.bySource].sort((a, b) => b.n - a.n);
    const place = SOURCE_LABELS[source];
    return <>
      <div className="cr-queue-sources" role="group" aria-label="מקורות">
        <button type="button" className="cr-source-pick" aria-pressed={!source} onClick={() => setSource(null)}><b>{n(bySource.reduce((s, r) => s + r.n, 0))}</b><span>הכול</span></button>
        {bySource.map(row => <button type="button" key={row.source_type} className="cr-source-pick" aria-pressed={source === row.source_type} onClick={() => setSource(row.source_type)}>
          <b>{n(row.n)}</b><span>{sourceLabel(row.source_type)}</span>
          <small>{ageDays(row.oldest) != null ? `הוותיק: ${n(ageDays(row.oldest))} ימים` : ""}</small>
        </button>)}
      </div>
      {data.note ? <p className="cr-muted">{data.note}</p> : null}
      {place ? <p className="cr-queue-act">הטיפול נעשה {place.to ? <Link to={place.to}>בדף {place.label}</Link> : <button type="button" className="r29-btn is-quiet" onClick={() => onGate(place.gate)}>בשער {place.label}</button>} (המסך הזה קורא בלבד).</p> : null}
      <ul className="cr-list">{rows.slice(0, 80).map(row => <li key={row.attention_key}>
        <span className="cr-list-kind">{sourceLabel(row.source_type)}</span>
        <span className="cr-list-main"><bdi>{row.title || row.context_label || "ללא כותרת"}</bdi><small><bdi>{row.actor_name || "—"}</bdi> · {when(row.created_at)}</small></span>
        <span className="cr-list-age">{ageDays(row.created_at) != null ? `${n(ageDays(row.created_at))} ימים` : "—"}</span>
      </li>)}</ul>
    </>;
  }}</ReadState>;
}

const STATE_LABEL = { waiting: "ממתינה / חסומה", active: "בעבודה", closed: "נסגרה", other: "אחר" };
function Journal({ work }) {
  const [filter, setFilter] = useState("waiting");
  const states = useMemo(() => work ? taskStates(work) : null, [work]);
  if (!work) return <p className="cr-warn">יומן העבודה לא נקרא. אין להסיק מכך שאין משימות.</p>;
  const tasks = filter === "log" ? null : states.tasks.filter(t => filter === "all" || t.state === filter);
  const recent = [...work].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)).slice(0, 80);
  return <>
    <div className="cr-filters" role="group" aria-label="סינון">
      {[["waiting", `ממתינות (${states.waiting})`], ["active", `בעבודה (${states.active})`], ["closed", `נסגרו (${states.closed})`], ["all", "כל המשימות"], ["log", "היומן לפי זמן"]].map(([id, label]) =>
        <button type="button" key={id} className="r29-chip" aria-pressed={filter === id} onClick={() => setFilter(id)}>{label}</button>)}
    </div>
    <p className="cr-muted">המצב נגזר מהשורה האחרונה של כל משימה. היומן הוא תיעוד ותיאום ולא מקור אמת למוצר.</p>
    <ul className="cr-list">{(tasks || recent.map(r => ({ taskKey: r.task_key, actor: r.from_actor, at: r.created_at, status: r.status, topic: r.topic, state: null }))).slice(0, 80).map((t, i) => <li key={`${t.taskKey}-${i}`}>
      <span className="cr-list-kind" data-state={t.state || undefined}>{t.state ? STATE_LABEL[t.state] : <bdi>{t.actor}</bdi>}</span>
      <span className="cr-list-main"><bdi>{t.topic || t.taskKey}</bdi><small><bdi>{t.actor || "—"}</bdi> · {when(t.at)} · <bdi dir="ltr">{String(t.status || "").slice(0, 80)}</bdi></small></span>
    </li>)}</ul>
  </>;
}

function Agents({ agents }) {
  if (!agents) return <p className="cr-warn">רשימת הסוכנים לא נקראה.</p>;
  const rows = [...agents].sort((a, b) => (Number(b.cost_ils_30d) || 0) - (Number(a.cost_ils_30d) || 0) || (Number(b.calls_30d) || 0) - (Number(a.calls_30d) || 0));
  return <div className="cr-table-wrap"><table className="cr-table is-stack">
    <thead><tr><th scope="col">סוכן</th><th scope="col">תפקיד</th><th scope="col">קריאות 24ש׳</th><th scope="col">קריאות 30 יום</th><th scope="col">₪ 30 יום</th><th scope="col">פעילות אחרונה</th></tr></thead>
    <tbody>{rows.map(a => <tr key={a.agent}>
      <th scope="row"><bdi>{a.display_name || a.agent}</bdi></th><td className={a.role ? "cr-role" : "cr-role is-empty"}><bdi>{a.role || "—"}</bdi></td>
      <td dir="ltr" data-label="קריאות 24ש׳">{n(a.calls_1d)}</td><td dir="ltr" data-label="קריאות 30 יום">{n(a.calls_30d)}</td><td dir="ltr" data-label="₪ 30 יום">{n(a.cost_ils_30d)}</td><td data-label="פעילות אחרונה">{when(a.last_activity)}</td>
    </tr>)}</tbody>
  </table></div>;
}

const UTM_FIELDS = [["url", "כתובת היעד", "https://sod1820.co.il/"], ["source", "מקור (utm_source)", "whatsapp"], ["medium", "אמצעי (utm_medium)", "community"], ["campaign", "קמפיין (utm_campaign)", ""], ["content", "וריאנט (utm_content)", ""]];
export function buildUtm(values) {
  let url;
  try { url = new URL(values.url || "https://sod1820.co.il/"); } catch { return null; }
  if (!/^https?:$/.test(url.protocol)) return null;
  for (const [key] of UTM_FIELDS) if (key !== "url" && values[key]?.trim()) url.searchParams.set(`utm_${key}`, values[key].trim());
  return url.toString();
}
function Utm() {
  const [values, setValues] = useState(Object.fromEntries(UTM_FIELDS.map(([key, , start]) => [key, start])));
  const [copied, setCopied] = useState(false);
  const link = buildUtm(values);
  return <div className="cr-utm">
    {UTM_FIELDS.map(([key, label]) => <label key={key}><span>{label}</span>
      <input className="r29-input" dir="ltr" value={values[key]} onChange={event => { setCopied(false); setValues(v => ({ ...v, [key]: event.target.value })); }} /></label>)}
    <p className="cr-utm-link" dir="ltr">{link || "כתובת לא תקינה"}</p>
    <button type="button" className="r29-btn is-gold" disabled={!link} onClick={() => navigator.clipboard?.writeText(link).then(() => setCopied(true), () => setCopied(false))}>{copied ? "הועתק" : "העתקת הקישור"}</button>
    <p className="cr-muted">הקישור נבנה בדפדפן בלבד ולא נשמר.</p>
  </div>;
}

function ToolMap({ onTool, onGate }) {
  const [state, setState] = useState("all");
  const counts = Object.fromEntries(Object.keys(TOOL_STATES).map(key => [key, OLD_TOOLS.filter(t => t.status === key).length]));
  const rows = OLD_TOOLS.filter(t => state === "all" || t.status === state);
  const open = home => home.tool ? onTool(home.tool) : onGate(home.gate);
  return <>
    <div className="cr-filters" role="group" aria-label="מצב הכלי">
      <button type="button" className="r29-chip" aria-pressed={state === "all"} onClick={() => setState("all")}>הכול ({OLD_TOOLS.length})</button>
      {Object.entries(TOOL_STATES).map(([key, s]) => <button type="button" key={key} className="r29-chip" aria-pressed={state === key} onClick={() => setState(key)}>{s.label} ({counts[key]})</button>)}
    </div>
    <ul className="cr-list cr-map">{rows.map(t => <li key={t.key}>
      <span className="cr-list-kind" data-tone={TOOL_STATES[t.status].tone}>{TOOL_STATES[t.status].label}</span>
      <span className="cr-list-main">
        <bdi>{t.label}</bdi>
        <small><bdi dir="ltr">{t.backend}</bdi>{t.note ? ` · ${t.note}` : ""}</small>
      </span>
      {t.home ? t.home.to ? <Link className="r29-btn is-quiet" to={t.home.to}>פתיחה</Link>
        : <button type="button" className="r29-btn is-quiet" onClick={() => open(t.home)}>פתיחה</button> : <span aria-hidden="true" />}
    </li>)}</ul>
    <h3 className="cr-tools-sub">חסר באמת (להכרעה, לא נבנה דבר)</h3>
    <ul className="cr-list">{MISSING.map(row => <li key={row.label}><span className="cr-list-kind" data-tone="gate">להכרעה</span><span className="cr-list-main"><bdi>{row.label}</bdi><small>{row.note}</small></span></li>)}</ul>
  </>;
}
