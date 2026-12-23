// What the six gate studies share: four gates, one passage from closed to open, and the real numbers. A study, not a product component.
import React, { useEffect, useLayoutEffect, useRef } from "react";
import word from "./art/word-40.webp";
import data from "./gates.data.json";
import nightTall from "../../../public/royal337/hall-tall.webp";
import nightWide from "../../../public/royal337/hall.webp";
import dayTall from "./art/hall-day-tall.webp";
import dayWide from "./art/hall-day-wide.webp";
export { data };
export const he = n => Number(n).toLocaleString("he-IL");
export const GATES = [
  { id: "section", short: "המדור", title: "שער הספרים והמקורות", to: "לשער המדור" },
  { id: "hall", short: "מן ההיכל", title: "שער הספרים מתוך ההיכל", to: "לשער שבתוך ההיכל" },
  { id: "book", short: "אהבת תורה", title: "שער אהבת תורה", to: "לשער אהבת תורה" },
  { id: "research", short: "אל המחקר", title: "מן הדף אל המחקר", to: "מן הדף אל המחקר" },
];
export const LIGHTS = [{ id: "dark", label: "לילה" }, { id: "parchment", label: "קלף" }, { id: "light", label: "יום" }];
export const CELL = { x: 375 / 1020, y: 1002 / 1310, w: 120 / 1020, h: 27 / 1310 }; // ״משפטים פ״ז״ on page 40
export const SHIN = { printed: 87, needed: 287, parasha: 17 };
// The Hall in the light it stands in: the approved night picture, and a daylight study of the same axis. `end` is where the eye arrives.
export const hallOf = (light, wide) => (light === "dark" ? { src: wide ? nightWide : nightTall, end: "50% 54%" } : { src: wide ? dayWide : dayTall, end: wide ? "50% 58%" : "50% 59.5%" });
// The printed lines of page 40, as cuts between them, in parts of its height.
export const LINES = [0, 66, 114, 143.5, 177, 208, 243.5, 274, 308, 340, 373, 405.5, 438.5, 469.5, 505, 536, 568, 601.5, 635, 668, 698.5, 732.5, 764, 799, 835, 870, 901, 935.5, 968, 998.5, 1031, 1063.5, 1097, 1131.5, 1161.5, 1195.5, 1229, 1310].map(y => y / 1310);
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, smooth = (v, a = 0, b = 1) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const printed = word => word.replace(/יהוה/g, "ידו״ד");
export const FOOT = 196, HEAD = 62; // the words below the gate and the title above it
export const seeded = (n = 7) => () => (n = (n * 16807) % 2147483647) / 2147483647;

// One passage: 0 closed, 1 open. A spring carries it, a hand may take it at any moment, and stillness is respected.
export const shutOff = open => (open ? {} : { inert: true }); // what stands behind a closed gate is not reached by keyboard or by a screen reader
const known = new Set(); // the first opening takes its time; after that the way is known
export function usePassage({ host, name, open, setOpen, calm, paint, drag, alive = false, deps = [] }) {
  const s = useRef({ p: open ? 1 : 0, v: 0, held: false, t: 0, dirty: true, x: .5, y: .5 }).current, draw = useRef(paint), pull = useRef(drag);
  draw.current = paint; pull.current = drag; s.open = open; s.calm = calm; s.key = name;
  useLayoutEffect(() => { s.dirty = true; });
  useLayoutEffect(() => { s.p = s.open ? 1 : 0; s.v = 0; s.dirty = true; draw.current(s.p, s.t, s); }, deps); // eslint-disable-line
  useEffect(() => {
    let frame, last = performance.now(); const el = host.current;
    const tick = now => {
      if (!host.current) return; // the scene has left between two frames
      const dt = Math.min(.05, (now - last) / 1000), goal = s.open ? 1 : 0; last = now; let moving = s.held;
      if (!s.held && s.p !== goal) { moving = true; if (s.calm) { s.p = goal; s.v = 0; } else { const [k, c] = known.has(s.key) ? [46, 13.4] : [17, 8.2]; s.v += (k * (goal - s.p) - c * s.v) * dt; s.p += s.v * dt; if (Math.abs(goal - s.p) < 8e-4 && Math.abs(s.v) < 4e-3) { s.p = goal; s.v = 0; if (goal) known.add(s.key); } } }
      if (!s.calm) s.t += dt;
      if (el) el.dataset.rest = moving ? 0 : 1;
      if (moving || s.dirty || (alive && !s.calm)) { s.dirty = false; draw.current(s.p, s.t, s); }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    let from = null;
    const at = e => { const b = el.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top, b.width, b.height]; };
    const down = e => { if (e.target.closest("button,a,input")) return; const [x, y] = at(e); from = { x, y, p: s.p, far: 0, id: e.pointerId }; s.x = x; s.y = y; s.dirty = true; el.setPointerCapture?.(e.pointerId); };
    const move = e => {
      const [x, y, w, h] = at(e); if (!from) { if (e.pointerType === "mouse" && pull.current.hover) { s.x = x; s.y = y; s.dirty = true; } return; }
      const dx = x - from.x, dy = y - from.y; from.far = Math.max(from.far, Math.hypot(dx, dy)); s.x = x; s.y = y;
      if (from.far > 6) { s.held = true; const next = pull.current({ dx, dy, x, y, w, h, from, s }); if (next != null) { s.p = clamp(next); s.v = 0; } s.dirty = true; }
    };
    const up = () => { if (!from) return; const { p, far, x, y } = from; from = null; s.held = false; if (far > 6) setOpen(p < .5 ? s.p > .28 : s.p > .72); else if (!pull.current.tap?.(x, y, s)) setOpen(!s.open); s.dirty = true; };
    el.addEventListener("pointerdown", down); el.addEventListener("pointermove", move); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
    return () => { cancelAnimationFrame(frame); el.removeEventListener("pointerdown", down); el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up); };
  }, []); // eslint-disable-line
  return s;
}
// A canvas in real pixels, and the colours of the light it stands in.
export function board(canvas, w, h) {
  const r = Math.min(2, window.devicePixelRatio || 1); if (canvas.width !== Math.round(w * r) || canvas.height !== Math.round(h * r)) { canvas.width = Math.round(w * r); canvas.height = Math.round(h * r); }
  const g = canvas.getContext("2d"); g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h); return g;
}
export const tones = el => { const css = getComputedStyle(el); return name => css.getPropertyValue(`--g-${name}`).trim(); };
const kept = new Map();
export const picture = src => { if (!kept.has(src)) kept.set(src, new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = src; })); return kept.get(src); };

// The names behind a gate: words in the open, no boxes. Ahavat Torah leads on; the rest say what they are.
export function Names({ className = "", onBook, style }) {
  return <ul className={`rg-names ${className}`} style={style}>{data.books.map(b => <li key={b.slug} style={{ "--pages": b.pages }}>{b.slug === "ahavat-torah" ? <button type="button" onClick={onBook}>{b.title}</button> : <span>{b.title}</span>}</li>)}</ul>;
}
// The word and the number as the press left them, always shown as a scan.
export const Printed = ({ children }) => <figure className="rg-printed"><i role="img" aria-label="צילום מעמוד 40 בסריקה: משפטים פ״ז" style={{ "--ink": `url(${word})` }} /><figcaption>{children}</figcaption></figure>;
// The shin of page 40 through the 54 portions; one bar is wrong in the print and right in the sums.
export function ShinBars({ grow = 1 }) {
  const top = Math.max(...data.shin), w = 540, h = 200;
  return <svg className="rg-shin" viewBox={`0 0 ${w} ${h}`} role="img" aria-label="מניין השי״ן בכל אחת מ־54 הפרשיות. בפרשת משפטים נדפס 87, והתורה וסכומי המחבר נותנים 287.">
    {data.shin.map((n, i) => { const x = w - (i + 1) * 10 + 1.5, tall = n / top * h * grow; return <rect key={i} x={x} y={h - tall} width="7" height={tall} className={i === SHIN.parasha ? "hit" : `b${data.parashot[i].book}`} />; })}
    <path className="was" d={`M${w - 18 * 10 - 5} ${h - SHIN.printed / top * h}h17`} />
  </svg>;
}
