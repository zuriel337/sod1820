// "חדש בארמון": what opened, what is open, what is being prepared and what was renewed. It lives on the existing site map (/map), which the
// home already points to for "what is alive and what is on the way" (LAUNCH-03). Content updates stay in "עדכונים אחרונים" on the home page:
// here only products speak, and every word comes from their registration (productLifecycle2029.js).
import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import NavigationIcon2029 from "../experience2029/NavigationIcon2029.jsx";
import { ALL_PRODUCT_REGISTRATIONS } from "../../data/bookRegistrations2029.js";
import { useProducts2029 } from "../../lib/useProducts2029.js";
import { bilingualDateLabel } from "../../lib/relativeTime2029.js";
import ProductProgress2029 from "./ProductProgress2029.jsx";
import PalaceNewsRoom2029 from "./PalaceNewsRoom2029.jsx";
import "./palaceNews2029.css";

const VIEWS = [["all", "הכול"], ["news", "מה חדש"], ["open", "פתוח עכשיו"], ["preparing", "בהכנה"]];

function Name({ item, as: Tag = "h3" }) {
  return <Tag>{item.reachable && item.href ? <Link to={item.href}>{item.title}</Link> : item.title}</Tag>;
}

// `inside`: the page already shows the title (PalaceNewsRoom2029) while this file is on its way.
export function PalaceNewsView2029({ products, level = 2, inside = false }) {
  const [view, setView] = useState("all"), S = `h${level + 1}`, { news, open, preparing, shelves } = products;
  const halls = open.filter(item => item.tier === "hall"), growing = open.filter(item => item.stage === "open_growing"), made = [...growing, ...preparing], counts = { news: news.length, open: open.length, preparing: made.length };
  const groups = useMemo(() => made.reduce((map, item) => { const key = item.parent || ""; (map[key] ??= []).push(item); return map; }, {}), [made]); // eslint-disable-line react-hooks/exhaustive-deps
  const titleOf = id => products.products.find(item => item.id === id)?.title, shows = id => view === "all" || view === id;
  const parts = <>
    <div className="pn29-views" role="group" aria-label="מה להציג">{VIEWS.map(([id, label]) => <button type="button" key={id} aria-pressed={view === id} onClick={() => setView(id)}>{label}{counts[id] ? <small>{counts[id]}</small> : null}</button>)}</div>
    {shows("news") && <div className="pn29-part" data-wait={products.loading || undefined}><S>מה חדש</S>{news.length ? <ol className="pn29-thread">{news.map(item => <li key={`${item.id}-${item.on}-${item.kind}`} data-kind={item.kind}><time dateTime={item.on}>{bilingualDateLabel(item.on)}</time><div><Name item={{ ...item, reachable: true }} as="b" /> <em>{item.kind === "opened" ? "פתיחה" : "עדכון"}</em><p>{item.text}</p></div></li>)}</ol> : <p>עדיין אין פתיחה רשומה.</p>}</div>}
    {shows("open") && <div className="pn29-part"><S>פתוח עכשיו</S><ul className="pn29-halls">{halls.map(item => <li key={item.id}><span aria-hidden="true"><NavigationIcon2029 name={item.visual} /></span><div><Name item={item} as="b" /><p>{item.line}</p>
      {(shelves[item.id] || []).some(child => child.open) && <p className="pn29-inside">בפנים: {shelves[item.id].filter(child => child.open).map((child, i) => <React.Fragment key={child.id}>{i ? " · " : ""}<Link to={child.href}>{child.title}</Link></React.Fragment>)}</p>}</div></li>)}</ul></div>}
    {shows("preparing") && <div className="pn29-part"><S>בהכנה</S><div className="pn29-groups">{Object.entries(groups).map(([parent, items]) => <div className="pn29-group" key={parent || "own"} data-many={items.length > 1 || undefined}>{(parent || items.length === 1) && <p className="pn29-of">{parent ? titleOf(parent) : "בארמון"}</p>}
      <ul>{items.map(item => <li key={item.id}><Name item={item} as="b" /><p>{item.line}</p><ProductProgress2029 state={item} title={item.title} /></li>)}</ul></div>)}</div></div>}
  </>;
  return inside ? parts : <PalaceNewsRoom2029 level={level}>{parts}</PalaceNewsRoom2029>;
}

export default function PalaceNews2029() {
  return <PalaceNewsView2029 inside products={useProducts2029(ALL_PRODUCT_REGISTRATIONS, { books: true })} />;
}
