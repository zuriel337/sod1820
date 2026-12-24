// Structures of the book, taken apart. The method is that of the exploded-view skill; the bodies are built from the museum's data.
import React, { Suspense, lazy, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { loadTorahRoom } from "../../../src/components/books2029/royal/torahRoom2029.js";
import { detectWebGLSupport } from "../../../src/lib/spatial/gpuCapability.js";
import "../../../src/components/books2029/royal/royalMuseum2029.css";
import { Dock, Lights, to, useCalm } from "./frame.jsx";
import { createLab } from "./labScene.js";
import { DIVISIONS, book, cube, sapphire, shin, silence, tower, voices } from "./models.js";
const Source = lazy(() => import("../../../src/components/books2029/royal/RoyalSource2029.jsx"));
const he = n => Number(n).toLocaleString("he-IL");
const MODELS = [
  { id: "book", make: book, title: "הספר המפורק", short: "הספר", text: "שבע החטיבות של אהבת תורה, לפי העמודים בסריקה. על כל חטיבה מונח עמוד מתוכה.", tilt: .3 },
  { id: "cube", make: cube, title: "התורה בשלושה קולות", short: "שלושה קולות", text: "79,976 תיבות התורה כקובייה אחת, לפי החלוקה של המחבר.", more: "בסיכום הכללי נדפס 27,261 ללשון התורה ו־26,560 לשאר הדוברים. סכומי החומשים מזיזים 3 תיבות ביניהם, וההפרש עוד פתוח.", to: "lens=voices" },
  { id: "tower", make: tower, title: "מגדל השם", short: "המגדל", text: "1,820 פעמים השם, 26 בכל נדבך, נפרד לחמישה חומשים.", to: "lens=tower" },
  { id: "voices", make: voices, title: "עמוד הקולות", short: "42 פרשיות", text: "טבעת לכל פרשה מבראשית ועד מסעי. שטח הטבעת הוא מספר התיבות.", to: "lens=voices" },
  { id: "silence", make: silence, title: "הרי השתיקה", short: "השתיקה", text: "כמה אותיות עוברות בין שם לשם. ההר הגבוה הוא 17,120 אותיות, סיפור יוסף במצרים.", to: "lens=silence" },
  { id: "sapphire", make: sapphire, title: "לוח הספיר", short: "הספיר", text: "304,805 אותיות התורה, והשם מורם מעליהן כשכבה של זהב.", to: "lens=sapphire" },
  { id: "shin", make: shin, title: "עיר השי״ן", short: "השי״ן", text: "גובה כל בניין הוא מספר השי״נין הימניות בפרשה. במשפטים אפשר להרים את ה־200 שחסרות בדפוס.", to: "lens=proof&s=שׁ" },
];
export default function Models({ light, setLight, search }) {
  const asked = new URLSearchParams(search), [id, setId] = useState(() => (MODELS.some(m => m.id === asked.get("model")) ? asked.get("model") : "book")), model = MODELS.find(m => m.id === id), calm = useCalm(), host = useRef(null), lab = useRef(null), [apart, setApart] = useState(Number(asked.get("apart")) || 0), [parts, setParts] = useState([]), [pick, setPick] = useState(null), [leaf, setLeaf] = useState(null), [fault, setFault] = useState(() => !detectWebGLSupport()), first = useRef(apart);
  useEffect(() => {
    if (fault) return undefined; let on = true, one; setParts([]); setPick(null);
    try { one = createLab(host.current, { light, calm, make: model.make, room: loadTorahRoom(), tilt: model.tilt, onPick: p => on && setPick(p) }); } catch { setFault(true); return undefined; }
    lab.current = one; one.set(first.current); one.ready.then(list => on && list && setParts(list), () => on && setFault(true)); return () => { on = false; one.stop(); lab.current = null; };
  }, [id, light, calm, fault]); // eslint-disable-line
  useEffect(() => { lab.current?.pick(pick); }, [pick, parts]);
  const pull = v => { first.current = v; setApart(v); lab.current?.set(v); }, part = parts.find(p => p.id === pick), division = id === "book" && DIVISIONS.find(d => d.id === pick);
  return <div className="rg29 rw rm"><header className="rg-top"><h1><small>דוגמאות בתלת־ממד</small>{model.title}</h1><Lights light={light} setLight={setLight} /></header>
    <main className="rm-room"><div className="rm-pick" role="group" aria-label="איזה מבנה">{MODELS.map(m => <button key={m.id} type="button" aria-pressed={m.id === id} onClick={e => { pull(0); setId(m.id); e.currentTarget.scrollIntoView({ inline: "center", block: "nearest" }); }}>{m.short}</button>)}</div>
      <div className="rm-table">{fault ? <p className="rg-wait rw-flat">הדפדפן הזה לא פתח תלת־ממד.</p> : <div className="rw-view" ref={host} role="img" aria-label={`${model.title}. אפשר לסובב בגרירה.`} data-ready={parts.length ? 1 : 0} />}</div>
      <section className="rm-say"><label className="rm-pull"><span>שלם</span><input type="range" min="0" max="1" step=".01" value={apart} aria-label="כמה לפרק" onChange={e => pull(Number(e.target.value))} /><span>מפורק</span></label>
        <p aria-live="polite">{part ? <><b>{part.name}</b>{part.note && `, ${part.note}`}{part.books && `. ${part.books.map(([n, v]) => `${n} ${he(v)}`).join(", ")}`}</> : model.text}</p>
        <ul className="rm-parts">{parts.map(p => <li key={p.id}><button type="button" aria-pressed={pick === p.id} onClick={() => { setPick(pick === p.id ? null : p.id); if (apart < .4) pull(1); }}>{p.name}{p.note && <small>{p.note}</small>}</button></li>)}</ul>
        {model.more && <p className="rg-note">{model.more}</p>}
        <div className="rg-do">{division ? (division.lens ? <Link className="rg-main" to={to("museum", `lens=${division.lens}`)}>{division.see}</Link> : <button type="button" className="rg-main" onClick={() => setLeaf(division.page)}>{division.see}</button>) : model.to ? <Link className="rg-main" to={to("museum", model.to)}>להיכנס למחקר</Link> : <Link className="rg-main" to={to("museum")}>למוזיאון של אהבת תורה</Link>}</div></section></main>
    <Dock now="models" />{leaf && <div className="arb29 rm-leaf"><Suspense fallback={null}><Source page={leaf} onClose={() => setLeaf(null)} /></Suspense></div>}</div>;
}
