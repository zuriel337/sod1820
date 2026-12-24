// 4 · The light. Cinema with one actor: a flame in the hand. Nothing is shown before it is lit.
import React, { useRef } from "react";
import { CELL, clamp, hallOf, mix, Names, Printed, ShinBars, shutOff, smooth, usePassage } from "./kit.jsx";
import tallGate from "../../../src/components/books2029/royal/walk/art/gate-tall.webp";
import wideGate from "../../../src/components/books2029/royal/walk/art/gate-wide.webp";
import cover from "../../../src/components/books2029/royal/walk/art/cover.webp";
import paper from "../../../src/components/books2029/royal/walk/art/paper.webp";
import ink from "../../../src/components/books2029/royal/walk/art/page-40-ink.webp";
const LAMP = { dark: "נר", parchment: "מנורת שמן", light: "קרן שמש" };
const still = Object.assign(() => null, { hover: true, tap: () => true });
export default function LampLight({ gate, light, open, setOpen, calm, w, h, onBook, blend }) {
  const host = useRef(null), at = useRef({ x: null, y: null }), wide = w / h > .9, gateArt = wide ? wideGate : tallGate, view = hallOf(light, wide), end = [w / 2, h * parseFloat(view.end.split(" ")[1]) / 100], doorH = h * (light === "dark" ? .15 : .19);
  const bw = Math.min(w * .8, (h - 270) * .74, 520), sheet = gate === "research" ? Math.min(w * .9, (h - 250) * .78, 620) : bw;
  const paint = (p, t, s) => {
    const el = host.current, a = at.current, idle = s.x === .5 && s.y === .5, mid = (h - 186) / 2 + 26, rest = { section: [w / 2, h * .42, w * .1, h * .05], hall: [end[0], end[1] - doorH * .3, Math.min(w * .08, 40), h * .02], book: [w / 2, mid + bw * .36, bw * .2, bw * .03], research: [w / 2 + (CELL.x + CELL.w / 2 - .5) * sheet, mid + (CELL.y + CELL.h / 2 - .5) * sheet * 1310 / 1020 - 4, 9, 5] }[gate], gx = idle ? rest[0] + (calm ? 0 : Math.sin(t * .5) * rest[2]) : s.x, gy = idle ? rest[1] + (calm ? 0 : Math.cos(t * .37) * rest[3]) : s.y;
    a.x = a.x == null || calm ? gx : mix(a.x, gx, .16); a.y = a.y == null || calm ? gy : mix(a.y, gy, .16);
    const flick = calm || light === "light" ? 1 : 1 + Math.sin(t * 9.1) * .012 + Math.sin(t * 23.7) * .009 + Math.sin(t * 3.1) * .014, first = Math.min(w, h, 620) * (gate === "research" ? .4 : light === "light" ? .5 : .46), far = Math.hypot(w, h) * 1.25, r = mix(first, far, smooth(p) ** 1.3) * flick;
    el.style.setProperty("--x", `${a.x.toFixed(1)}px`); el.style.setProperty("--y", `${a.y.toFixed(1)}px`); el.style.setProperty("--r", `${r.toFixed(1)}px`); el.style.setProperty("--p", clamp(p).toFixed(3));
    el.style.setProperty("--fx", `${(a.x - (w - bw) / 2).toFixed(0)}px`); el.style.setProperty("--fy", `${(a.y - ((h - 186) / 2 + 26 - bw * .675)).toFixed(0)}px`);
    el.style.setProperty("--go", gate === "section" ? mix(1, wide ? 3.1 : 2.75, smooth(p, .18, 1)) : gate === "hall" ? mix(1, 4.4, smooth(p, .05, .95) ** 1.7) : 1); el.style.setProperty("--come", mix(doorH / (h * .78), 1, smooth(p, .05, .95) ** 1.7)); el.style.setProperty("--arch", 1 - smooth(p, .45, .9)); el.style.setProperty("--turn", `${mix(0, 112, smooth(p, .08, 1))}deg`);
  };
  usePassage({ host, name: `lamp/${gate}`, open, setOpen, calm, paint, alive: true, deps: [gate, w, h, light], drag: still });
  const scene = lit => <div className={`rg-lamp-set ${lit ? "lit" : "dim"}`} aria-hidden="true">
    {gate === "section" && <div className="gate" style={{ backgroundImage: `url(${gateArt})` }} />}
    {gate === "hall" && <><div className="hall" style={{ backgroundImage: `url(${view.src})`, transformOrigin: view.end }} /><div className="gate come" style={{ backgroundImage: `url(${gateArt})`, transformOrigin: `50% ${end[1] / h * 100 + 2}%` }} /></>}
    {gate === "book" && <div className="codex" style={{ width: bw, height: bw * 1.35 }}><div className="leaf" style={{ backgroundImage: `url(${paper})` }}><i style={{ "--ink": `url(${ink})` }} /></div><div className="cover"><div style={{ backgroundImage: `url(${cover})` }} /><b>אהבת<br />תורה</b><u style={{ backgroundImage: `url(${paper})` }} /></div></div>}
    {gate === "research" && <div className="sheet" style={{ width: sheet, height: sheet * 1310 / 1020, "--sheet": `${sheet}px`, "--cx": `${CELL.x * 100}%`, "--cy": `${CELL.y * 100}%`, "--cw": `${CELL.w * 100}%`, "--ch": `${CELL.h * 100}%`, backgroundImage: `url(${paper})` }}><i style={{ "--ink": `url(${ink})` }} />{lit && <div className="water">{blend ? <div className="rg-fell"><b><i>ר</i>פ״ז</b><p>200 + 80 + 7 = 287</p></div> : <><b>287</b><ShinBars /></>}<Printed>כך נדפס: 87</Printed></div>}</div>}
  </div>;
  return <div ref={host} className="rg-scene rg-lamp" data-gate={gate}>{scene(false)}{scene(true)}<div className="rg-lamp-air" /><div className="rg-lamp-flame" aria-hidden="true"><span /></div>
    {gate === "section" && <div {...shutOff(open)} className="rg-lamp-names"><Names onBook={onBook} /></div>}<span className="rg-sr">{`האור: ${LAMP[light]}`}</span></div>;
}
