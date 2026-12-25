import React, { useEffect, useRef, useState } from "react";
import { evaluateS4Capability } from "../../../lib/spatial/gpuCapability.js";
import { nearest } from "./museumModel2029.js";
import { number } from "./torahRoom2029.js";

const PLANS = [["tower", "מגדל"], ["rings", "פרשיות"], ["river", "לאורך התורה"]];
const NOTES = { tower: "26 אבנים בכל נדבך.", rings: "קומה לכל פרשה, ורוחבה כמספר המופעים.", river: "הגובה הוא המקום בתורה, אות אחר אות. היכן שאין אבנים, המילה אינה נאמרת." };

export default function RoyalHall2029({ room, marks, at, go, calm }) {
  const host = useRef(null), scene = useRef(null), move = useRef(go), [plan, setPlan] = useState("tower"), [inside, setInside] = useState(false);
  const [state, setState] = useState(() => (evaluateS4Capability().ok ? "opening" : "ask"));
  const index = Math.max(0, nearest(marks, at));
  move.current = go;
  useEffect(() => {
    if (state !== "opening" && state !== "ready") return undefined;
    let alive = true, made;
    import("./hallScene2029.js").then(({ createHall }) => {
      if (!alive) return;
      made = scene.current = createHall(host.current, { room, marks, plan, inside, selected: index, still: calm, onPick: i => move.current({ at: marks.at[i] }) });
      setState("ready");
    }).catch(() => { if (alive) setState("failed"); });
    return () => { alive = false; made?.destroy(); scene.current = null; };
  }, [room, marks, calm, state === "ask" || state === "failed"]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { scene.current?.select(index); }, [index, state]);
  useEffect(() => { scene.current?.view(plan, inside); }, [plan, inside, state]);
  if (state === "ask" || state === "failed") return <div className="arb29-ask"><p>{state === "ask" ? "החלל התלת־ממדי כבד למכשיר הזה. אפשר לפתוח אותו, או להישאר במגדל הרגיל שמציג את אותן אבנים." : "החלל התלת־ממדי לא נפתח בדפדפן הזה. המגדל הרגיל מציג את אותן אבנים."}</p>
    <button type="button" className="r29-btn" onClick={() => setState("opening")}>{state === "ask" ? "לפתוח בכל זאת" : "לנסות שוב"}</button><button type="button" className="r29-btn" onClick={() => go({ lens: "tower" })}>למגדל הרגיל</button></div>;
  return <div className="arb29-hall">
    <div className="arb29-hall-view" ref={host} role="img" aria-label={`${number(marks.at.length)} אבנים בחלל תלת־ממדי. את הבחירה אפשר לשנות גם בגולל שלמעלה`} aria-busy={state !== "ready"} />
    {state !== "ready" && <p className="arb29-wait" role="status">בונים את החלל…</p>}
    <div className="arb29-aside">
      <p>{NOTES[plan]}{marks.per > 1 ? ` כל אבן עומדת במקום ${marks.per} מופעים.` : ""} {inside ? "אתם עומדים בפנים, מול האבן שבחרתם." : "גוררים כדי להקיף, ולוחצים על אבן כדי לבחור."}</p>
      <div className="arb29-switch" role="group" aria-label="סידור האבנים">{PLANS.map(([id, title]) => <button type="button" className="r29-btn" key={id} aria-pressed={plan === id} onClick={() => setPlan(id)}>{title}</button>)}</div>
      <div className="arb29-switch" role="group" aria-label="מקום העמידה"><button type="button" className="r29-btn" aria-pressed={!inside} onClick={() => setInside(false)}>מבחוץ</button><button type="button" className="r29-btn" aria-pressed={inside} onClick={() => setInside(true)}>להיכנס פנימה</button></div>
    </div>
  </div>;
}
