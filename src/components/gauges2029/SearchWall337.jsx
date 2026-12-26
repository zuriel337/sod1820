// The living search wall (337, 26.12.2026): what people search now in the calculator, in the cipher, in verses, expressions and number pages, also when one person did.
// A search is an inscription of light: it is bright when it is new and it fades with the day. No name, no exact hour, and no sign that two searches came from the same person.
// Popularity and meaning are not here: the most researched and the numbers that are awake in reality stand in their own places.
import React, { useState } from "react";
import { Link } from "react-router-dom";
import NavigationIcon2029 from "../experience2029/NavigationIcon2029.jsx";
import { GemExpression2029, GemValue2029 } from "../experience2029/GemOperand2029.jsx";
import { useGaugeFacts } from "./useGaugeFacts2029.js";
import { he } from "./gaugeModels2029.js";
import { WALL_FILTERS, WALL_ICONS, WALL_NEW, WALL_WHEN } from "./awake2029.js";
import "./royalGauges2029.css";
import "./searchWall337.css";

const Inscription = ({ r }) => { const icon = r.source === "cipher" ? "cipher" : WALL_ICONS[r.kind], figure = r.value === null ? null : <bdi>{he(r.value)}</bdi>;
  return <span className="sw337-word" data-when={r.when} data-kind={r.kind}><NavigationIcon2029 name={icon} size={16} />
    {r.kind === "number" ? <Link to={`/number/${r.value}`}>{figure}</Link>
      : r.term ? <><GemExpression2029 phrase={r.term} value={r.value} />{figure ? <GemValue2029 value={r.value} phrase={r.term}>{figure}</GemValue2029> : null}</>
        : <><em>{WALL_NEW}</em><GemValue2029 value={r.value}>{figure}</GemValue2029></>}</span>; };

export const WALL_TERMS = "כל חיפוש ציבורי עולה לקיר, גם כשרק אדם אחד חיפש. בלי שם ובלי שעה מדויקת. פסוק מזוהה וביטוי שפורסם באתר מוצגים במלואם. כל דבר אחר מוצג כ״חישוב חדש״, עם הערך בלבד. מחקר פרטי אינו מגיע לכאן.";
export const WallSample = () => <small className="sw337-sample">לדוגמה, לא חיפושים אמיתיים</small>;

export function SearchWall337({ wall }) {
  const [kind, setKind] = useState("all"), rows = wall.rows.filter(WALL_FILTERS.find(f => f[0] === kind)[2]);
  return <div className="rg29 sw337">
    {wall.sample ? <WallSample /> : null}
    <div className="sw337-kinds" role="group" aria-label="מה חיפשו">{WALL_FILTERS.map(([id, name]) => <button key={id} type="button" aria-pressed={kind === id} onClick={() => setKind(id)}>{name}</button>)}</div>
    {rows.length ? null : <p className="sw337-terms" role="status">אין כאן חיפושים ציבוריים ביממה האחרונה.</p>}
    {Object.entries(WALL_WHEN).map(([when, name]) => { const list = rows.filter(r => r.when === when); return list.length ? <div key={when} className="sw337-hour" data-when={when}><h3>{name}</h3><p>{list.map((r, i) => <Inscription key={i} r={r} />)}</p></div> : null; })}
    <p className="sw337-terms">{WALL_TERMS}</p>
  </div>;
}
/** One quiet line for a room: the newest inscriptions of its own source first, and the way to the whole wall. */
export default function SearchWallLine337({ screen, source = null, readers }) {
  const { facts } = useGaugeFacts(screen, { readers }), wall = facts?.wall, rows = wall?.rows.filter(r => !source || r.source === source).slice(0, 5);
  if (!rows?.length) return null;
  return <div className="rg29 sw337-line"><Link to="/stats#wall" className="sw337-door"><b>קיר החיפושים</b>{wall.sample ? <small>לדוגמה</small> : null}</Link><p>{rows.map((r, i) => <Inscription key={i} r={r} />)}</p></div>;
}
