import React, { useCallback, useEffect, useRef, useState } from "react";
import { number } from "./torahRoom2029.js";
import { label } from "./museumModel2029.js";
import { createSapphire } from "./sapphireScene2029.js";

const ACROSS = 11, DOWN = 5;

export default function RoyalSapphire2029({ room, marks, at, go }) {
  const canvas = useRef(null), sea = useRef(null), scene = useRef(null), [spot, setSpot] = useState(null), [letter, setLetter] = useState(at), pending = useRef(0);
  useEffect(() => { setLetter(at); }, [at]);
  // The glass follows the pointer at once; the shared selection follows when it rests, so the other rooms are not redrawn on every pixel.
  const rest = value => { setLetter(value); clearTimeout(pending.current); pending.current = setTimeout(() => go({ at: value }), 260); };
  useEffect(() => () => clearTimeout(pending.current), []);
  const settle = useCallback(() => {
    const lens = sea.current?.querySelector(".arb29-lens"), place = scene.current?.place(letter);
    if (!lens || !place?.width) return;
    const r = lens.offsetWidth / 2;
    setSpot({ x: Math.max(r, Math.min(place.width - r, place.x)), y: Math.max(r * .6, Math.min(place.height - r * .6, place.y)) });
  }, [letter]);
  const latest = useRef(settle); latest.current = settle;
  useEffect(() => { scene.current = createSapphire(canvas.current, { room, marks, onPoint: () => latest.current() }); latest.current(); return () => scene.current.destroy(); }, [room]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { scene.current?.light(marks); }, [marks]);
  useEffect(settle, [settle, marks]);
  const point = event => { const box = canvas.current.getBoundingClientRect(); rest(scene.current.letterAt(event.clientX - box.left, event.clientY - box.top)); };
  const keys = event => { const by = { ArrowLeft: 1, ArrowRight: -1, ArrowDown: 22, ArrowUp: -22, PageDown: 1500, PageUp: -1500 }[event.key]; if (!by) return; event.preventDefault(); rest(Math.max(0, Math.min(room.letters.length - 1, letter + by))); };
  const start = Math.max(0, letter - ACROSS * 2 - 5), names = new Set(room.names.filter(n => n.at > start - 5 && n.at < start + ACROSS * DOWN).map(n => n.at + 1).concat(room.names.filter(n => n.at > start - 5 && n.at < start + ACROSS * DOWN).map(n => n.at + 3)));
  return <div className="arb29-sapphire-room">
    <p className="arb29-lead">כל נקודה היא אות אחת מ־{number(room.letters.length)} אותיות התורה, לפי הסדר. הזהב הוא {label(marks.subject)}, ב־{number(marks.at.length)} מקומות.</p>
    <div className="arb29-sea" ref={sea} tabIndex={0} role="group" aria-label="לוח כל אותיות התורה. מקשי החצים מזיזים את הזכוכית המגדלת" onKeyDown={keys}>
      <canvas ref={canvas} onPointerMove={point} onPointerDown={point} />
      <div className="arb29-lens" aria-hidden="true" style={spot ? { left: spot.x, top: spot.y } : { visibility: "hidden" }}>
        {Array.from({ length: DOWN }, (_, row) => <span key={row}>{Array.from({ length: ACROSS }, (_, column) => { const i = start + row * ACROSS + column, raw = room.letters[i]; if (!raw) return null; const glyph = names.has(i) ? "ד" : raw; return scene.current?.isLit(i) ? <mark key={i}>{glyph}</mark> : i === letter ? <b key={i}>{glyph}</b> : <React.Fragment key={i}>{glyph}</React.Fragment>; })}</span>)}
      </div>
    </div>
  </div>;
}
