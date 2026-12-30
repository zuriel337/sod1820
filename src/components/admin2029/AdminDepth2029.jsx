// Layer 3 — עומק המערכת: the one tree of every administration capability, by gate, with its owner and state, and the census
// findings. A filter shows only what is not yet connected or waits for a decision. Detailed technical data lives here, not in front.
import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CAPABILITIES, CENSUS_20261201, GATES, STATE } from "../../lib/admin2029/adminTree2029.js";
import { Fold, fmt } from "./adminShared2029.jsx";
import NavigationIcon2029 from "../experience2029/NavigationIcon2029.jsx";

const FILTERS = [["all", "הכול"], ["connected", "מחובר"], ["linked", "קישור"], ["dormant", "רדום"], ["decision", "החלטה"], ["missing", "חסר"]];

export default function AdminDepth2029({ onGate }) {
  const [filter, setFilter] = useState("all");
  const counts = useMemo(() => {
    const all = Object.values(CAPABILITIES).flat();
    return Object.fromEntries(FILTERS.map(([id]) => [id, id === "all" ? all.length : all.filter(row => row.state === id).length]));
  }, []);
  return <section className="adm29-gate" aria-labelledby="adm29-depth-title" data-admin-depth="true">
    <header className="adm29-gate-head"><h2 id="adm29-depth-title">עומק המערכת</h2><p>כל יכולת ניהול, לפי שער ומצב</p></header>
    <div className="adm29-depth-top">
      <div className="adm29-filter" role="group" aria-label="סינון לפי מצב">{FILTERS.map(([id, label]) => <button key={id} type="button" className="r29-chip" aria-pressed={filter === id} onClick={() => setFilter(id)} data-admin-depth-filter={id}>{label} · {counts[id]}</button>)}</div>
    </div>
    {GATES.map(gate => {
      const rows = (CAPABILITIES[gate.id] || []).filter(row => filter === "all" || row.state === filter);
      if (!rows.length) return null;
      const waits = rows.filter(row => row.state === "decision" || row.state === "missing").length;
      return <div key={gate.id} className="adm29-depth-gate" data-admin-depth-gate={gate.id} data-adm-family={gate.id}>
        <Fold id={`depth-${gate.id}`} key={filter} start={filter !== "all"} title={<><NavigationIcon2029 name={gate.icon} size={19} /><strong>{gate.label}</strong><span>{rows.length === 1 ? "יכולת אחת" : `${rows.length} יכולות`}{waits && filter === "all" ? `, ${waits} פתוחות` : ""}</span></>}>
          <div className="adm29-caps-list"><ul>{rows.map(row => <li key={row.id} data-state={row.state}>
            <span className={`adm29-state s-${row.state}`}>{STATE[row.state].label}</span>
            <span className="adm29-cap-label">{row.where ? <Link to={row.where}>{row.label}</Link> : row.label}</span>
            <code dir="ltr">{row.backend}</code>
          </li>)}</ul></div>
          <p className="adm29-note is-centred">בעל הסמכות: <bdi dir="ltr">{gate.owner}</bdi> · {gate.freeze}</p>
          <div className="adm29-row"><button type="button" className="r29-btn is-quiet" onClick={() => onGate(gate.id)}>לשער {gate.short}</button></div>
        </Fold>
      </div>;
    })}
    <div className="adm29-panel" data-admin-census="true">
      <h3>מפקד המנגנונים · {CENSUS_20261201.readAt}</h3>
      <div className="adm29-census">
        <span><b>{fmt(CENSUS_20261201.functions)}</b><small>פונקציות במסד</small></span>
        <span><b>{fmt(CENSUS_20261201.adminFunctions)}</b><small>admin_*</small></span>
        <span><b>{fmt(CENSUS_20261201.triggers)}</b><small>טריגרים</small></span>
        <span><b>{fmt(CENSUS_20261201.cronActive)}/{fmt(CENSUS_20261201.cronJobs)}</b><small>ריצות רקע</small></span>
        <span><b>{fmt(CENSUS_20261201.edgeFunctions)}</b><small>Edge Functions חיות</small></span>
        <span><b>{fmt(CENSUS_20261201.edgeFunctionsInRepo)}</b><small>במאגר</small></span>
      </div>
      <h4>ממצאים</h4>
      <ul className="adm29-rows">{CENSUS_20261201.findings.map(text => <li key={text}><span>{text}</span></li>)}</ul>
      <p className="adm29-note">בסיס: origin/main {CENSUS_20261201.base}. מרכז ניהול קודם (Legacy /admin, ‏51 לשוניות ב־8 קבוצות) שמור ב־Git בקומיט b0a752c66; ממנו נלקחו המבנה והשפה, לא הקוד.</p>
      <div className="adm29-row"><Link className="r29-btn is-quiet" to="/2029/control">חדר הבקרה הטכני: עקבות ריצה, וידאו ותעבורה</Link></div>
    </div>
  </section>;
}
