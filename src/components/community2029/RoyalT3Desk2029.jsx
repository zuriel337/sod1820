// Royal Community tour v3 — the manager's desk (337, 24.12.2026). Manager view only; everything technical lives here and nowhere on the visitor's face.
// The group samples are loaded on demand, and are NOT opened to the public.
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AdminDesk from "./RoyalTourAdmin2029.jsx";
import { nf } from "./RoyalTourParts2029.jsx";

function Groups() {
  const [data, setData] = useState(null);
  useEffect(() => { let on = true; import("../../lib/community/communityGroupSamplesAdmin2029.json", { with: { type: "json" } }).then(m => on && setData(m.default)); return () => { on = false; }; }, []);
  if (!data) return <p className="rt-fine">טוען…</p>;
  return <section className="t3-groups" aria-label="קבוצות שטרם נפתחו">
    <h3>קבוצות שטרם נפתחו לציבור</h3>
    <p className="rt-fine">{data.note}</p>
    <ul>{data.groups.map(g => { const max = Math.max(...g.kinds.map(k => k[1])); return <li key={g.id} data-status={g.status}>
      <header><b>{g.label}</b><span>{g.status === "private" ? "סגורה" : "חיה בערוץ"}</span></header>
      <p className="t3-g-n"><b>{nf(g.total)}</b> הודעות · {nf(g.last30)} ב־30 הימים האחרונים · מ־{g.since}</p>
      <p>{g.about}</p>
      <ul className="t3-kinds">{g.kinds.map(([k, n]) => <li key={k}><span>{k}</span><i style={{ inlineSize: `${(100 * n) / max}%` }} /><b>{nf(n)}</b></li>)}</ul>
      <p className="rt-fine">{g.flag}</p>
      <ul className="t3-samples">{g.samples.map(s => <li key={s}>{s}</li>)}</ul>
    </li>; })}</ul>
  </section>;
}

export default function Desk({ look, onLookLinks = true }) {
  return <aside className="t3-desk" aria-label="תצוגת מנהל">
    <h2>תצוגת מנהל</h2>
    <Groups />
    <AdminDesk />
    {onLookLinks && <p className="t3-prev"><Link to="/community?view=tour2" className="rt-prev">סיור 2 להשוואה</Link> · <Link to="/community?view=tour" className="rt-prev">סיור 1</Link></p>}
  </aside>;
}
