// Gate: משתמשים וקהילה. Reads the existing admin_users_overview / admin_user_journey / admin_retention; roles are shown, never
// changed here (permissions are a ZURIEL gate, CLAUDE.md §0.4). Community moderation stays in the community surface.
import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getRetention, getUserJourney, getUsersOverview } from "../../lib/supabaseApi2029.js";
import { ReadState, Stat, fmt, useAdminRead, when } from "./adminShared2029.jsx";

const SORTS = [
  { id: "recent", label: "פעילות אחרונה" },
  { id: "new", label: "הרשמה" },
  { id: "active", label: "ימי פעילות" },
  { id: "ai", label: "עלות AI" },
];

export default function AdminGateUsers2029() {
  const users = useAdminRead(getUsersOverview, []);
  const retention = useAdminRead(() => getRetention(30), []);
  const [sort, setSort] = useState("recent");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(null);
  const list = Array.isArray(users.data) ? users.data : [];
  const stats = useMemo(() => {
    const now = Date.now(), d7 = now - 7 * 864e5, d30 = now - 30 * 864e5;
    const at = v => Date.parse(v || "") || 0;
    return {
      total: list.length,
      online: list.filter(u => u.online).length,
      new7: list.filter(u => at(u.registered) >= d7).length,
      new30: list.filter(u => at(u.registered) >= d30).length,
      active30: list.filter(u => at(u.last_seen) >= d30 || at(u.last_sign_in) >= d30).length,
      admins: list.filter(u => u.role === "admin").length,
    };
  }, [list]);
  const shown = useMemo(() => {
    const key = { recent: u => Date.parse(u.last_seen || u.last_sign_in || "") || 0, new: u => Date.parse(u.registered || "") || 0, active: u => Number(u.active_days) || 0, ai: u => Number(u.ai_cost) || 0 }[sort];
    return list.filter(u => !query || `${u.email || ""} ${u.role || ""} ${u.tier || ""}`.toLowerCase().includes(query.toLowerCase())).sort((a, b) => key(b) - key(a)).slice(0, 80);
  }, [list, sort, query]);

  return <div className="adm29-gate-body" data-admin-users="true">
    <section className="adm29-panel" aria-label="תמונת משתמשים">
      <h3>רשומים ופעילים</h3>
      <ReadState state={users} label="משתמשים">{() => <div className="adm29-stats">
        <Stat label="רשומים" value={fmt(stats.total)} /><Stat label="מחוברים עכשיו" value={fmt(stats.online)} />
        <Stat label="חדשים בשבוע" value={fmt(stats.new7)} /><Stat label="חדשים בחודש" value={fmt(stats.new30)} />
        <Stat label="פעילים בחודש" value={fmt(stats.active30)} /><Stat label="מנהלים" value={fmt(stats.admins)} />
      </div>}</ReadState>
      <ReadState state={retention} label="קוהורטות">{d => <details><summary>קוהורטות שבועיות (פעילים בשבוע האחרון)</summary>
        <ul className="adm29-rows">{(d.cohorts || []).slice(0, 12).map(row => <li key={row.week}><span>שבוע {row.week}</span><span className="adm29-num">{fmt(row.active)} / {fmt(row.size)}</span></li>)}</ul>
      </details>}</ReadState>
    </section>

    <section className="adm29-panel" aria-label="רשימת המשתמשים">
      <div className="adm29-panel-head">
        <h3>משתמשים</h3>
        <div className="adm29-seg" role="group" aria-label="מיון">{SORTS.map(s => <button key={s.id} type="button" className="r29-chip" aria-pressed={sort === s.id} onClick={() => setSort(s.id)}>{s.label}</button>)}</div>
      </div>
      <div className="adm29-form"><label>חיפוש<input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="מייל, תפקיד או מסלול" /></label></div>
      <ReadState state={users} label="משתמשים">{() => <ul className="adm29-rows">{shown.map(u => <li key={u.email || u.registered}>
        <span><bdi dir="ltr">{u.email || "—"}</bdi>{u.online ? " ●" : ""}
          <small>נרשם {when(u.registered)} · נראה {when(u.last_seen || u.last_sign_in)} · {fmt(u.active_days)} ימי פעילות{u.ai_calls ? ` · ${fmt(u.ai_calls)} קריאות AI` : ""}</small></span>
        <span className="adm29-row">{u.role === "admin" ? <span className="sod29-chip">מנהל</span> : null}{u.tier && u.tier !== "free" ? <span className="sod29-chip">{u.tier}</span> : null}
          <button type="button" className="r29-btn is-quiet" onClick={() => setOpen(open === u.email ? null : u.email)} aria-expanded={open === u.email}>מסע</button></span>
      </li>)}</ul>}</ReadState>
      {open ? <UserJourney email={open} /> : null}
    </section>

    <section className="adm29-panel" aria-label="קהילה">
      <h3>קהילה, כותבים ותורמים</h3>
      <p className="adm29-note">ניהול אורחים, דיווחים וכותבים נעשה במקומם, עם ההרשאות הקיימות. שינוי הרשאה או תפקיד אינו נעשה מכאן.</p>
      <div className="adm29-row"><Link className="r29-btn is-quiet" to="/community">הקהילה</Link><Link className="r29-btn is-quiet" to="/stats">סטטיסטיקה ציבורית</Link></div>
    </section>
  </div>;
}

function UserJourney({ email }) {
  const journey = useAdminRead(() => getUserJourney(email), [email]);
  return <div className="adm29-panel" data-admin-user-journey="true">
    <h3>מסע · <bdi dir="ltr">{email}</bdi></h3>
    <ReadState state={journey} label="מסע המשתמש">{d => {
      const rows = Array.isArray(d) ? d : Array.isArray(d?.events) ? d.events : Array.isArray(d?.activity) ? d.activity : [];
      return rows.length ? <ul className="adm29-rows">{rows.slice(0, 40).map((row, i) => <li key={i}><span>{row.kind || row.event || row.type || "פעולה"}<small><bdi>{row.path || row.detail || row.target || ""}</bdi></small></span><span className="adm29-note">{when(row.created_at || row.at || row.ts)}</span></li>)}</ul>
        : <pre className="adm29-note" dir="ltr" style={{ whiteSpace: "pre-wrap" }}>{JSON.stringify(d, null, 1).slice(0, 1800)}</pre>;
    }}</ReadState>
  </div>;
}
