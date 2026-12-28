// Direction 3, the avenue of gates: scrolling walks inward. Every gate is a documented day; its material stands in the opening, at eye level. Without motion the same days stand one under the other.
import React, { useEffect, useRef, useState } from "react";
import { DayWorks, Title, reducedMotion } from "./HallParts2029.jsx";
import "./hallGates2029.css";

const DEPTH = 1500;
const Arch = () => <svg className="rh-arch" viewBox="0 0 1200 900" preserveAspectRatio="none" aria-hidden="true">
  <defs><radialGradient id="rh-arch-glow" gradientUnits="userSpaceOnUse" cx="600" cy="480" r="1500"><stop offset=".28" /><stop offset=".62" /><stop offset="1" /></radialGradient></defs>
  <path className="rh-arch-wall" fillRule="evenodd" d="M-2600-2200H3800V2600H-2600ZM150 900V430C150 190 350 40 600 40S1050 190 1050 430V900Z" />
  <path className="rh-arch-floor" d="M150 900H1050M150 900V880M1050 900V880" /><path className="rh-arch-edge" d="M150 900V430C150 190 350 40 600 40S1050 190 1050 430V900" /><path className="rh-arch-inner" d="M176 900V436C176 210 362 66 600 66S1024 210 1024 436V900" /></svg>;
export default function HallGates2029({ model }) {
  const days = model.days.filter((day) => day.items.some((item) => item.kind !== "gematria" && (item.picture || item.words || item.headline))).slice(0, 9);
  const [flat] = useState(reducedMotion), walk = useRef(null), lane = useRef(null), [at, setAt] = useState(0);
  useEffect(() => {
    if (flat) return undefined; let frame = 0;
    const draw = () => { frame = 0; const node = walk.current; if (!node || !lane.current) return; const span = node.offsetHeight - window.innerHeight, part = Math.max(0, Math.min(1, -node.getBoundingClientRect().top / span)), z = part * days.length * DEPTH;
      lane.current.style.transform = `translateZ(${z}px)`;
      for (const [index, gate] of [...lane.current.children].entries()) { const near = z - index * DEPTH; gate.style.opacity = String(near > 60 ? Math.max(0, 1 - (near - 60) / 420) : Math.max(0, Math.min(1, (near + DEPTH * 2.9) / (DEPTH * .9)))); gate.style.setProperty("--near", String(Math.max(0, Math.min(1, (near + DEPTH * .95) / 500, 1 - (near - 40) / 170)))); gate.style.visibility = near > 480 || near < -DEPTH * 2.9 ? "hidden" : "visible"; }
      setAt(Math.round(z / DEPTH)); };
    const ask = () => { frame ||= requestAnimationFrame(draw); }; draw(); window.addEventListener("scroll", ask, { passive: true }); window.addEventListener("resize", ask);
    return () => { window.removeEventListener("scroll", ask); window.removeEventListener("resize", ask); cancelAnimationFrame(frame); };
  }, [days.length, flat]);
  const enter = (index) => { const node = walk.current, span = node.offsetHeight - window.innerHeight; window.scrollTo({ top: window.scrollY + node.getBoundingClientRect().top + span * index / days.length, behavior: "smooth" }); };
  const gate = (day, index) => <section key={day.date} className="rh-gate" style={flat ? undefined : { transform: `translateZ(${-index * DEPTH}px)` }} inert={!flat && index !== at ? true : undefined}><Arch /><div className="rh-gate-open"><DayWorks day={day} discoveries={model.discoveries} shown={2} eager={index < 2} /></div></section>;
  if (flat) return <div className="rh-gates" data-flat><header className="rh-gate-name"><Title model={model} /></header>{days.map(gate)}</div>;
  return <div className="rh-gates" ref={walk} style={{ height: `${(days.length + 1) * 92}vh` }}>
    <div className="rh-gates-stage"><div className="rh-gates-end" aria-hidden="true" /><div className="rh-gates-lane" ref={lane}>
      <section className="rh-gate rh-gate-first"><Arch /><div className="rh-gate-open rh-gate-name"><Title model={model} /></div></section>
      {days.map((day, index) => gate(day, index + 1))}
    </div>
    <nav className="rh-gates-steps" aria-label="שערים"><button data-action-id="gates.previous" type="button" onClick={() => enter(Math.max(0, at - 1))} disabled={!at}>שער אחורה</button><button data-action-id="gates.enter" type="button" onClick={() => enter(Math.min(days.length, at + 1))} disabled={at >= days.length}>{at ? "לשער הבא" : "להיכנס"}</button></nav></div>
  </div>;
}
