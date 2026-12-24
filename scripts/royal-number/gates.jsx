// Three ways into a number, shown side by side as examples. Each is built from the number: its stones, its places in the Torah, or a door of stone.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { createSapphire } from "../../src/components/books2029/royal/sapphireScene2029.js";
import { printed, reference, verseAt } from "../../src/components/books2029/royal/torahRoom2029.js";
import { factorText, he, marksOf } from "./value.js";
import { Tower } from "./stations.jsx";

export const GATES = [["stones", "שער האבנים"], ["sapphire", "שער הספיר"], ["door", "שער האבן"]];

/* A: the tower builds itself, one stone for every unit of the number. */
function Stones({ n, calm, run }) {
  return <div className="rn-gate-stones"><Tower key={`${n}:${run}`} n={n} rings={0} arranged={false} calm={calm} chosen={null} /></div>;
}

/* B: the whole Torah as one board; the number's places light up. */
function Sapphire({ n, room, places }) {
  const canvas = useRef(null), [at, setAt] = useState(null);
  const marks = useMemo(() => (places.length ? marksOf(room, places, `ערך ${n}`) : null), [room, places, n]);
  useEffect(() => { if (!marks) return undefined; setAt(null); const s = createSapphire(canvas.current, { room, marks }); canvas.current.onpointerdown = e => { const b = canvas.current.getBoundingClientRect(), letter = s.letterAt(e.clientX - b.left, e.clientY - b.top); let best = places[0]; for (const p of places) if (Math.abs(p.at - letter) < Math.abs(best.at - letter)) best = p; setAt(best); }; return () => s.destroy(); }, [marks, room, places]);
  if (!marks) return <p className="rn-none">אין בתורה תיבה או פסוק שנושאים את {he(n)}, ולכן אין לשער הזה מה להאיר. שני השערים האחרים פתוחים.</p>;
  return <div className="rn-gate-board"><p className="rn-said" aria-live="polite">{at ? <>{reference(room, verseAt(room, at.at))} · <mark>{at.word ? printed(at.word) : "פסוק שלם"}</mark></> : <>{he(places.length)} מקומות בתורה מאירים. נוגעים בזהב.</>}</p><canvas ref={canvas} role="img" aria-label={`לוח כל אותיות התורה, ובו ${he(places.length)} מקומות של ${he(n)}`} /></div>;
}

/* C: two doors of coursed stone, the number cut across the seam; they open on the number's own stations. The stone is the walk's own masonry. */
function Door({ n, calm, stations, onEnter }) {
  const [open, setOpen] = useState(false), [stone, setStone] = useState(null);
  useEffect(() => { setOpen(false); }, [n]);
  useEffect(() => { let on = true; import("../../src/components/books2029/royal/walk/matter.js").then(({ masonry, canvasOf }) => { if (!on) return; const grain = canvasOf(256, 256, (g, w, h) => { let r = 17; const roll = () => (r = (r * 16807) % 2147483647) / 2147483647; g.fillStyle = "#ddd"; g.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { const v = 120 + roll() * 135 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(roll() * w, roll() * h, 2, 2); } }); setStone(masonry(grain, 7, 23).toDataURL("image/jpeg", .86)); }); return () => { on = false; }; }, []);
  return <div className="rn-door" data-open={open || undefined} data-calm={calm || undefined} style={stone ? { "--stone": `url(${stone})` } : undefined}>
    <div className="rn-arch">
      <div className="rn-behind" inert={!open || undefined}>
        <p className="rn-behind-n">{he(n)}</p><p>{factorText(n)}</p>
        <div className="rn-choose">{stations.map(s => <button key={s.id} type="button" className="r29-btn" onClick={() => onEnter(s.id)}>{s.name}</button>)}</div>
      </div>
      <button type="button" className="rn-leaf rn-leaf-a" onClick={() => setOpen(true)} tabIndex={open ? -1 : 0} aria-label={`לפתוח את השער של ${he(n)}`}><span aria-hidden="true">{he(n)}</span></button>
      <button type="button" className="rn-leaf rn-leaf-b" onClick={() => setOpen(true)} tabIndex={-1} aria-hidden="true"><span>{he(n)}</span></button>
    </div>
    <button type="button" className="r29-btn" onClick={() => setOpen(!open)}>{open ? "לסגור את השער" : "לפתוח את השער"}</button>
  </div>;
}

export default function Gate({ kind, n, room, places, calm, stations, onEnter }) {
  const [run, setRun] = useState(0);
  return <section className="rn-gate" aria-label={GATES.find(g => g[0] === kind)[1]}>
    <h1 className="arb29-display"><span>{he(n)}</span></h1>
    {kind === "stones" && <Stones n={n} calm={calm} run={run} />}
    {kind === "sapphire" && room && <Sapphire n={n} room={room} places={places} />}
    {kind === "door" && <Door n={n} calm={calm} stations={stations} onEnter={onEnter} />}
    {kind !== "door" && <div className="rn-choose rn-gate-go">
      <button type="button" className="r29-btn is-primary" onClick={() => onEnter(stations[0].id)}>להיכנס למסע</button>
      {kind === "stones" && !calm && <button type="button" className="r29-btn" onClick={() => setRun(run + 1)}>לבנות שוב</button>}
    </div>}
  </section>;
}
