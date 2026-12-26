// The living search wall (337, 26.12.2026): what people search now in the calculator, in the cipher, in verses, expressions and number pages, also when one person did.
// A search is an inscription of light: it is bright when it is new and it fades with the day. No name, no exact hour, and no sign that two searches came from the same person.
// Popularity and meaning are not here: the most researched and the numbers that are awake in reality stand in their own places.
import React, { useState } from "react";
import { Link } from "react-router-dom";
import NavigationIcon2029 from "../experience2029/NavigationIcon2029.jsx";
import { GemExpression2029, GemValue2029 } from "../experience2029/GemOperand2029.jsx";
import { useGaugeFacts } from "./useGaugeFacts2029.js";
import { he } from "./gaugeModels2029.js";
import { WALL_KINDS, WALL_WHEN } from "./awake2029.js";
import "./royalGauges2029.css";
import "./searchWall337.css";

const Inscription = ({ r, still = false }) => { const [name, icon] = WALL_KINDS[r.kind];
  const words = r.kind === "number" ? <Link to={`/number/${r.value}`}><bdi>{he(r.value)}</bdi></Link>
    : r.term ? (still ? <span>{r.term}</span> : r.value === null ? <Link to="/code">{r.term}</Link> : <><GemExpression2029 phrase={r.term} value={r.value} /><GemValue2029 value={r.value} phrase={r.term}><bdi>{he(r.value)}</bdi></GemValue2029></>)
      : r.value !== null ? <><em>ביטוי אישי</em>{still ? <bdi>{he(r.value)}</bdi> : <GemValue2029 value={r.value}><bdi>{he(r.value)}</bdi></GemValue2029>}</> : <em>חיפוש אישי</em>;
  return <span className="sw337-word" data-when={r.when} title={name}><NavigationIcon2029 name={icon} size={16} /><span className="sr-only">{name}: </span>{words}</span>; };

export const WALL_TERMS = "כל חיפוש ציבורי עולה לקיר, גם כשרק אדם אחד חיפש. בלי שם ובלי שעה מדויקת. ביטוי שאינו מוכר באתר עולה בלי המילים, רק עם הערך שלו. מי שבוחר במחקר פרטי אינו מופיע כאן.";
export const WallSample = () => <small className="sw337-sample">לדוגמה, לא חיפושים אמיתיים</small>;

export function SearchWall337({ wall }) {
  const [kind, setKind] = useState(null), rows = wall.rows.filter(r => !kind || r.kind === kind);
  return <div className="rg29 sw337">
    {wall.sample ? <WallSample /> : null}
    <div className="sw337-kinds" role="group" aria-label="איפה חיפשו">{[[null, "הכול"], ...Object.entries(WALL_KINDS).map(([k, [name]]) => [k, name])].map(([k, name]) => <button key={name} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>{name}</button>)}</div>
    {Object.entries(WALL_WHEN).map(([when, name]) => { const list = rows.filter(r => r.when === when); return list.length ? <div key={when} className="sw337-hour" data-when={when}><h3>{name}</h3><p>{list.map((r, i) => <Inscription key={i} r={r} />)}</p></div> : null; })}
    <p className="sw337-terms">{WALL_TERMS}</p>
  </div>;
}
/** One quiet line for a room: the newest inscriptions of its own kind first, and the way to the whole wall. */
export default function SearchWallLine337({ screen, kinds = null, readers }) {
  const { facts } = useGaugeFacts(screen, { readers }), wall = facts?.wall;
  if (!wall) return null;
  const rows = [...wall.rows.filter(r => !kinds || kinds.includes(r.kind))].filter(r => r.term || r.value !== null).slice(0, 5);
  return <div className="rg29 sw337-line"><Link to="/stats#wall" className="sw337-door"><b>קיר החיפושים</b>{wall.sample ? <small>לדוגמה</small> : null}</Link><p>{rows.map((r, i) => <Inscription key={i} r={r} />)}</p></div>;
}
