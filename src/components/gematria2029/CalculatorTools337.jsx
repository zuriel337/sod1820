import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../lib/AuthContext.jsx";
import NavigationIcon2029 from "../experience2029/NavigationIcon2029.jsx";
import CalculatorHall337 from "./CalculatorHall337.jsx";
import "./calculatorTools337.css";

// ZURIEL 25.12.2026: above the calculator, the tools of the hall and a way to write a חידוש.
// The hall tools use the calculator's one hand-off (same word, method and value, and the way back).
// Only laboratories the hall itself opens are listed; the list arrives after the calculator has drawn, into a row whose height is already held.
const TOOLS = [["gematria", "אותיות וחתכים", "letters"], ["gatam", "גת״ם", "shapes"], ["math", "מתמטיקה", "hash"],
  ["cross", "מעבדת ההצלבות", "combinations"], ["tanakh", "התנ״ך", "books"], ["methods", "16 שיטות", "spark"]];

export default function CalculatorTools337({ expression, methodKey, label, value, point }) {
  const auth = useAuth();
  const navigate = useNavigate();
  const [rooms, setRooms] = React.useState([]);
  const [note, setNote] = React.useState("");
  React.useEffect(() => {
    let alive = true;
    const load = () => import("../heichal/royal20/destinations.js").then(({ labOpen }) => alive && setRooms(TOOLS.filter(([id]) => labOpen(id))), () => {});
    const idle = window.requestIdleCallback ? window.requestIdleCallback(load, { timeout: 2000 }) : window.setTimeout(load, 600);
    return () => { alive = false; (window.cancelIdleCallback || window.clearTimeout)(idle); };
  }, []);
  const write = () => import("../../lib/community/communityShareHandoff.js").then(({ communityStartDraft }) => {
    const line = expression && value > 0 ? `${expression} = ${value} (${label}) ` : "";
    const result = communityStartDraft({ auth, line });
    if (result.ok) navigate("/community/chat"); else setNote(result.message);
  }, () => setNote("לא הצלחנו לפתוח את הכתיבה. אפשר לנסות שוב."));

  return <nav className="tools337bar" aria-label="כלי ההיכל וכתיבת חידוש">
    <div className="tools337row">
      <button type="button" className="write337" onClick={write}><NavigationIcon2029 name="edit" size={18}/><span>לכתוב חידוש</span></button>
      {rooms.map(([room, name, icon]) => <CalculatorHall337 key={room} room={room} tool={name} icon={icon}
        expression={expression} methodKey={methodKey} label={label} value={value} point={point}/>)}
    </div>
    {note && <p role="status">{note} <Link to="/community/chat">לקהילה ←</Link></p>}
  </nav>;
}
