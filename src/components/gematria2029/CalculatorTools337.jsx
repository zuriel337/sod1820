import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../lib/AuthContext.jsx";
import NavigationIcon2029 from "../experience2029/NavigationIcon2029.jsx";
import { useLeave337 } from "./calculatorLeave337.js";
import { numberExpressionFocusHref } from "../../lib/research/numberExpressionFocus.js";
import CalculatorHall337 from "./CalculatorHall337.jsx";
import "../experience2029/royal2029.css";
import "./calculatorTools337.css";

// ZURIEL 25.12.2026: above the calculator, the tools of the hall and a way to write a חידוש.
// "אותיות וחתכים" takes the calculator's one hand-off (same word, method and value). The other calculations open in the hall's
// laboratory of methods, which takes the word in its own address and stands it in every space of calculation. Only laboratories the hall itself opens are listed; the list arrives after the calculator has drawn, into a row whose height is already held.
// [room, name, icon, the space inside the laboratory of methods; none = the calculator's hand-off]
const TOOLS = [["cross", "מעבדת ההצלבות", "combinations", "cross"], ["gematria", "אותיות וחתכים", "letters"], ["gatam", "גת״ם", "shapes", "space"],
  ["math", "מתמטיקה", "hash", "math"], ["tanakh", "התנ״ך", "books", "chapters"], ["methods", "16 שיטות", "spark", "all"]];
const methodsHref = (expression, space) => "/heichal?" + new URLSearchParams({ lab: "methods", q: expression, ...(space !== "all" && { in: space }) });

// The one way to write a חידוש from the calculator: the community's own draft hand-off, with the word, value and method.
function useWrite337(expression, label, value) {
  const auth = useAuth();
  const navigate = useNavigate();
  const [note, setNote] = React.useState("");
  const write = () => import("../../lib/community/communityShareHandoff.js").then(({ communityStartDraft }) => {
    const line = expression && value > 0 ? `${expression} = ${value} (${label}) ` : "";
    const result = communityStartDraft({ auth, line });
    if (result.ok) navigate("/community/chat"); else setNote(result.message);
  }, () => setNote("לא הצלחנו לפתוח את הכתיבה. אפשר לנסות שוב."));
  return [write, note];
}

const note337 = note => note && <p role="status">{note} <Link to="/community/chat">לקהילה</Link></p>;

// ZURIEL 25.12.2026: in the quick calculator, one low row instead of a button on a line of its own. Each button is the
// existing mechanism: the full calculator, the community draft, the number page, the hall and the royal share sheet.
// What the Number window opens on. A number that was tapped stays that number for as long as its own expression stands in the
// calculator. Otherwise it is the word: with its value once the engine has settled, and by itself for a press before that,
// so a quick press never opens an empty window (the window asks the same engine).
export function windowSubject337({ expression, methodKey, value, arrival }) {
  if (!expression) return null;
  if (arrival?.target && arrival.expression === expression) return arrival.target;
  if (value > 0) return { type: "number", id: String(value), label: String(value), resultValue: value, expression, method: methodKey };
  return { type: "phrase", id: expression, label: expression, expression, method: methodKey };
}

export function CalculatorQuickRow337({ expression, methodKey, label, value, point, onFull, onShare, arrival }) {
  const [write, note] = useWrite337(expression, label, value);
  // ZURIEL 2.1.2027: one calculator on the whole site, so the row opens no second window. This button leads to the number's
  // own page with the calculator's word and method, and keeps the place to come back to.
  const leave = useLeave337(point, true);
  const subject = windowSubject337({ expression, methodKey, value, arrival });
  const number = Number(subject?.resultValue ?? subject?.id) || 0;
  const to = number > 0 ? numberExpressionFocusHref(number, { expression: subject.expression, method: subject.method }) : "";
  return <nav className="tools337bar is-quick" aria-label="פעולות המחשבון">
    <div className="quick337row">
      <button type="button" data-action-id="calculator.full" onClick={onFull} aria-label="מחשבון מלא"><NavigationIcon2029 name="expand" size={20}/><span>מלא</span></button>
      <button type="button" data-action-id="calculator.write" onClick={write}><NavigationIcon2029 name="edit" size={20}/><span>חידוש</span></button>
      <button type="button" data-action-id="calculator.numberpage" aria-label={"דף המספר" + (to ? " " + number : "")} onClick={event => leave(event, to)} disabled={!to}><NavigationIcon2029 name="number" size={20}/><span>דף המספר</span></button>
      <CalculatorHall337 quick room="gematria" tool="היכל" icon="heichal" expression={expression} methodKey={methodKey} label={label} value={value} point={point}/>
      <button type="button" data-action-id="calculator.send" aria-haspopup="dialog" onClick={onShare || undefined} disabled={!onShare}><NavigationIcon2029 name="share" size={20}/><span>שיתוף</span></button>
    </div>
    {note337(note)}
  </nav>;
}

export default function CalculatorTools337({ expression, methodKey, label, value, point }) {
  const [write, note] = useWrite337(expression, label, value);
  const [rooms, setRooms] = React.useState([]);
  React.useEffect(() => {
    let alive = true;
    const load = () => import("../heichal/royal20/destinations.js").then(({ labOpen }) => alive && setRooms(TOOLS.filter(([id]) => labOpen(id)).map(tool => tool[3] && !labOpen("methods") ? tool.slice(0, 3) : tool)), () => {});
    const idle = window.requestIdleCallback ? window.requestIdleCallback(load, { timeout: 2000 }) : window.setTimeout(load, 600);
    return () => { alive = false; (window.cancelIdleCallback || window.clearTimeout)(idle); };
  }, []);
  return <nav className="tools337bar" aria-label="כלי ההיכל וכתיבת חידוש">
    <div className="tools337row">
      <button type="button" data-action-id="calculator.write" onClick={write}><NavigationIcon2029 name="edit" size={18}/><span>לכתוב חידוש</span></button>
      {rooms.map(([room, name, icon, space]) => <CalculatorHall337 key={room} room={room} tool={name} icon={icon} href={space && expression ? methodsHref(expression, space) : ""}
        expression={expression} methodKey={methodKey} label={label} value={value} point={point}/>)}
    </div>
    {note337(note)}
  </nav>;
}
