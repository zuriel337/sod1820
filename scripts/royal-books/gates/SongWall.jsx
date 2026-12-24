// 1 · The wall of song. Architecture whose masonry is text: the scribes call the layout of the Song at the Sea half-brick over whole brick.
import React, { useMemo, useRef } from "react";
import { clamp, data, FOOT, hallOf, LINES, mix, Names, printed, Printed, ShinBars, shutOff, smooth, usePassage } from "./kit.jsx";
function lay(gate, w, h) {
  const bricks = [], wide = w > 700;
  if (gate === "research") {
    const pw = Math.min(w * .94, 620, (h - 250) * .86), ph = pw * 1310 / 1020, left = (w - pw) / 2, top = Math.max(64, (h - 200 - ph) / 2), rows = LINES.length - 1;
    for (let r = 0; r < rows; r++) for (let c = 0; c < 2; c++) bricks.push({ page: true, x: left + c * pw / 2, y: top + LINES[r] * ph, w: pw / 2, h: (LINES[r + 1] - LINES[r]) * ph + .7, row: r, u: c, v: LINES[r], pw, ph });
    return { bricks, bh: ph / rows, page: { left, top, pw, ph } };
  }
  if (gate === "book") {
    const rows = Math.max(12, Math.round(h / (wide ? 74 : 58))), bh = h / rows, all = data.parashot.reduce((n, p) => n + p.letters, 0), per = all / 13.5; let row = 0, x = w, i = 0;
    for (let guard = 0; row < rows && guard < 200; guard++) { const p = data.parashot[i % 54], bw = p.letters / per * w * 1.16; bricks.push({ text: p.name, x: x - bw, y: 44 + (row - 1) * bh, w: bw, h: bh, row, tone: p.book, again: i >= 54 }); x -= bw; i++; if (x <= 0) { row++; x = w + (row % 2 ? w * .16 : 0); } }
    return { bricks, bh };
  }
  const bh = clamp(w / (wide ? 26 : 11), 35, 58), rows = Math.ceil(h / bh) + 1;
  for (let r = 0; r < rows; r++) {
    const line = data.song[r % 30], widths = line.length === 1 ? [1] : line.length === 2 ? [.455, .455] : [.2, .47, .2], gap = line.length < 2 ? 0 : (1 - widths.reduce((a, b) => a + b)) / (line.length - 1); let x = w;
    line.forEach((text, i) => { const bw = widths[i] * w; bricks.push({ text: printed(text), x: x - bw, y: 44 + (r - 1) * bh, w: bw, h: bh, row: r }); x -= bw + gap * w; });
  }
  return { bricks, bh };
}
export default function SongWall({ gate, light, open, setOpen, calm, w, h, onBook }) {
  const host = useRef(null), wall = useRef(null), far = useRef(null), { bricks, bh, page } = useMemo(() => lay(gate, w, h), [gate, w, h]);
  const R = page ? page.pw * .36 : Math.min(w * .37, 290), top = page ? page.top + page.ph * .1 : Math.max(92, h * .15), cx = w / 2, spring = top + R;
  const paint = p => {
    const near = gate === "hall" ? smooth(p, 0, .62) : 1, pass = gate === "hall" ? smooth(p, .5, 1) : p, el = wall.current; if (!el) return;
    [...el.children].forEach((node, i) => {
      const b = bricks[i]; if (!b) return; const mid = b.y + b.h / 2, late = page ? 0 : (1 - mid / h) * .45, q = smooth(pass * 1.45 - late), full = page && mid < top ? 0 : mid < spring ? Math.sqrt(Math.max(0, R * R - (spring - mid) ** 2)) : R, half = full * q;
      if (!half) { node.style.transform = ""; return; }
      const c = b.x + b.w / 2, side = Math.abs(c - cx) < b.w * .3 ? (b.row % 2 ? 1 : -1) : Math.sign(c - cx), edge = cx + side * half, inner = side > 0 ? b.x : b.x + b.w;
      const same = bricks.filter(o => o.row === b.row && (Math.abs(o.x + o.w / 2 - cx) < o.w * .3 ? (o.row % 2 ? 1 : -1) : Math.sign(o.x + o.w / 2 - cx)) === side).sort((a, z) => side * (a.x - z.x)), first = same[0], push = side * Math.max(0, side * (edge - (side > 0 ? first.x : first.x + first.w)));
      void inner; node.style.transform = `translate3d(${push.toFixed(1)}px,0,0)`;
    });
    host.current.style.setProperty("--p", pass.toFixed(3));
    if (gate === "hall") { const s = mix(.15, w > 700 ? .8 : .86, near ** 2.2); el.parentNode.style.transform = `scale(${s})`; el.parentNode.style.setProperty("--arch", 1 - near * .72); far.current.style.transform = `scale(${mix(1, 2.1, near ** 1.6)})`; } else el.parentNode.style.transform = "";
  };
  usePassage({ host, name: `song/${gate}`, open, setOpen, calm, paint, deps: [gate, w, h], drag: ({ dx, x, w: wide, dy, from }) => (gate === "hall" ? from.p - dy / 320 : from.p + (from.x > wide / 2 ? dx : -dx) / (wide * .42)) });
  const view = hallOf(light, w > 700), vp = gate === "hall" ? view.end : "50% 50%";
  return <div ref={host} className="rg-scene rg-wall" data-gate={gate}>
    {gate === "hall" && <div ref={far} className="rg-hall" style={{ transformOrigin: vp, backgroundImage: `url(${view.src})` }} />}
    <div className="rg-wall-set" style={{ transformOrigin: vp }}>
      <div {...shutOff(open)} className="rg-wall-inside" style={{ "--R": `${R}px`, top, width: R * 2 - 12, height: page ? page.ph * .9 : gate === "hall" ? undefined : Math.min(h * .64, h - FOOT - top - 6) }}>
        {gate === "book" ? <div className="rg-title"><b>אהבת תורה</b><span>פנחס זלמן הורוויץ, תרס״ה</span></div> : gate === "research" ? <div className="rg-found"><b>287</b><ShinBars /><Printed>כך נדפס: 87</Printed></div> : <Names onBook={onBook} />}
      </div>
      <div ref={wall} className="rg-bricks" aria-hidden="true">{bricks.map((b, i) => <span key={i} className={b.page ? "leaf" : "brick"} data-tone={b.tone} style={{ left: b.x, top: b.y, width: b.w, height: b.h, "--at": `${-(b.x * 1.3 + b.row * 97) % 640}px ${-(b.y * 1.7) % 640}px`, fontSize: b.page ? undefined : clamp(b.w / (b.text.length * .56), 13, bh * .5) }}>
        {b.page ? <i style={{ "--pw": `${b.pw}px`, "--ph": `${b.ph}px`, "--sx": `${-b.u * b.w}px`, "--sy": `${-b.v * b.ph}px` }} /> : <em>{gate === "hall" && !b.row ? "" : b.text}</em>}</span>)}</div>
      <div className="rg-spill" style={{ background: `radial-gradient(ellipse ${R * 2.1}px ${h * .62}px at 50% ${top + R * 1.5}px,var(--g-glow),transparent 72%)` }} />
    </div>
  </div>;
}
