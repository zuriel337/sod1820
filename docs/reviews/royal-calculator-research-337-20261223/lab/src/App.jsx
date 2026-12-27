import { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useState } from "react";
import { DESIGN_V2_PALETTES } from "../../../../../src/lib/paletteTokens2029.js";
import { Line, Discovery } from "./rooms/Line.jsx";
import { Loom } from "./rooms/Loom.jsx";
import { Leaf } from "./rooms/Leaf.jsx";
import { Whole } from "./rooms/Whole.jsx";
import { ExpressionButton, takenAt } from "./ui.jsx";
const Body = lazy(() => import("./rooms/Body.jsx"));

const ROOMS = [
  { id: "whole", name: "השילוב המומלץ" },
  { id: "line", name: "הקו" },
  { id: "knot", name: "הקשר" },
  { id: "body", name: "הגוף" },
  { id: "leaf", name: "הדף" },
];
const ABOUT = {
  whole: "הקו הוא הבית. משם פותחים עומק אחד בכל פעם, והמילה נשארת במקומה.",
  line: "המילה עצמה היא המחשבון. מכל אות יורד חוט, ואורכו הוא חלקה במספר.",
  knot: "שני ביטויים, וחוט אחד לכל מספר ששניהם מגיעים אליו.",
  body: "המספר כנפח. מסובבים את המילה, חותכים אותה ורואים כמה כל חלק שוקל.",
  leaf: "המילה באמצע הדף. סביבה האותיות, הביטויים ששווים לה והחומר שבמאגר.",
};
const SAMPLES = ["משיח", "אהבה", "שלום עולם", "ביאת המשיח", "דעת", "אור הגאולה"];
const PAIRS = [["אהבה", "אחד"], ["משיח", "נחש"], ["ביאת המשיח", "צירוף מקרים"], ["שלום", "אמת"]];
const PALETTES = [["dark", "לילה"], ["light", "בהיר"], ["parchment", "קלף"]];
const roomOf = () => { const id = window.location.hash.slice(1); return ROOMS.some((r) => r.id === id) ? id : "whole"; };
const systemPalette = () => { const t = document.documentElement.dataset.theme; return t === "light" ? "light" : t === "dark" ? "dark" : window.matchMedia?.("(prefers-color-scheme: light)").matches ? "light" : "dark"; };

export default function App({ restored }) {
  const [room, setRoom] = useState(roomOf);
  const [expression, setExpression] = useState(restored.expression ?? "משיח");
  const [other, setOther] = useState(restored.other ?? "נחש");
  const [method, setMethod] = useState(restored.method ?? "רגיל");
  const [cut, setCut] = useState(null);
  const [trail, setTrail] = useState([]);
  const [palette, setPalette] = useState(() => restored.palette ?? systemPalette());
  useEffect(() => { const f = () => setRoom(roomOf()); window.addEventListener("hashchange", f); return () => window.removeEventListener("hashchange", f); }, []);
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.palette = palette;
    const p = DESIGN_V2_PALETTES?.[palette] || {};
    if (p.page && palette !== "dark") root.style.setProperty("--page", p.page); else root.style.removeProperty("--page");
  }, [palette]);
  useEffect(() => { window.claude?.hot?.snapshot?.(() => ({ expression, other, method, palette })); }, [expression, other, method, palette]);
  const pick = useCallback((t) => { setCut(null); setExpression(t); }, []);
  const shared = { expression, onExpression: pick, method, onMethod: setMethod, cut, onCut: setCut, other, onOther: setOther, trail, onTrail: setTrail };
  return (
    <>
      <header className="bar">
        <nav aria-label="ההצעות">{ROOMS.map((r) => <a key={r.id} href={`#${r.id}`} aria-current={room === r.id ? "page" : undefined}>{r.name}</a>)}</nav>
      </header>
      <main id={`room-${room}`} data-room={room}>
        <h1 className="sr">{ROOMS.find((r) => r.id === room).name}</h1>
        {room === "whole" ? <Whole {...shared} /> : null}
        {room === "line" ? <><Line {...shared} /><Discovery expression={expression} method={method} onExpression={pick} /></> : null}
        {room === "knot" ? <Loom {...shared} /> : null}
        {room === "body" ? <><Plain expression={expression} onExpression={pick} /><Suspense fallback={<div className="hold" role="status"><p className="wait">הגוף נטען</p></div>}><Body {...shared} /></Suspense></> : null}
        {room === "leaf" ? <Leaf {...shared} /> : null}
        <p className="samples"><span>לנסות</span>{room === "knot"
          ? PAIRS.filter(([a]) => a !== expression).map(([a, b]) => <button key={a} type="button" className="expr" onClick={() => { pick(a); setOther(b); }}>{a} ו{b}</button>)
          : SAMPLES.filter((s) => s !== expression).slice(0, 5).map((s) => <ExpressionButton key={s} text={s} onPick={pick} />)}</p>
      </main>
      <footer>
        <div className="palettes" role="radiogroup" aria-label="צבעי התצוגה">{PALETTES.map(([id, name]) => <button key={id} type="button" role="radio" aria-checked={palette === id} onClick={() => setPalette(id)}>{name}</button>)}</div>
        <p>{ABOUT[room]}</p><p>פריוויו מחקרי. הערכים מגיעים ממנוע החישוב הקיים. הקשרים הם צילום של המאגר הציבורי מ־{takenAt}.</p></footer>
    </>
  );
}
function Plain({ expression, onExpression }) {
  return <label className="plain"><span className="sr">ביטוי</span><input id="body-expression" value={expression} onChange={(e) => onExpression(e.target.value)} maxLength={60} autoComplete="off" spellCheck={false} placeholder="כתבו מילה" /></label>;
}
