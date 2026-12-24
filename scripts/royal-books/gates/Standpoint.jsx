// 3 · The standpoint. The same points say two things; what you read depends on where you stand.
import React, { useEffect, useRef, useState } from "react";
import { board, CELL, clamp, data, FOOT, HEAD, hallOf, Names, picture, seeded, SHIN, smooth, tones, usePassage } from "./kit.jsx";
import ink from "../../../src/components/books2029/royal/walk/art/page-40-ink.webp";
const pages = data.books.reduce((n, b) => n + b.pages, 0);
// Where ink is, row by row: the points of a shape that keep every row equally full.
function rowsOf(draw, w, h, rows, per) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d", { willReadFrequently: true }); g.fillStyle = "#000"; draw(g, w, h);
  const px = g.getImageData(0, 0, w, h).data, out = [];
  const inked = []; for (let y = 0; y < h; y++) { const on = []; for (let x = 0; x < w; x++) if (px[(y * w + x) * 4 + 3] > 120) on.push(x); if (on.length > 3) inked.push([y, on]); }
  const usual = inked.map(r => r[1].length).sort((a, b) => a - b)[inked.length >> 1] || 0; while (inked.length > rows && inked.at(-1)[1].length < usual * .45) inked.pop(); while (inked.length > rows && inked[0][1].length < usual * .2) inked.shift(); // a round foot that overshoots the line is not a row of its own
  for (let r = 0; r < rows; r++) { const [y, on] = inked[Math.floor((r + .5) * inked.length / rows)], n = typeof per === "number" ? per : per[r]; out.push(Object.assign(Array.from({ length: n }, (_, i) => on[Math.floor((i + .5) * on.length / n)] / w), { y: (y + .5) / h })); }
  return out;
}
const word = (lines, weight = 900) => (g, w, h) => { g.textAlign = "center"; g.direction = "rtl"; const each = h / lines.length; lines.forEach((text, i) => { g.font = `${weight} 100px Rubik,Arial`; const m = g.measureText(text), tall = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, sy = each * (lines.length > 1 ? .9 : 1) / tall, sx = w / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight); g.save(); g.translate(w / 2 + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2 * sx, i * each + (each - tall * sy) / 2 + m.actualBoundingBoxAscent * sy); g.scale(sx, sy); g.fillText(text, 0, 0); g.restore(); }); };
const arch = (g, w, h) => { g.beginPath(); g.moveTo(0, h); g.lineTo(0, h * .42); g.arc(w / 2, h * .42, w / 2, Math.PI, 0); g.lineTo(w, h); g.lineTo(w * .8, h); g.lineTo(w * .8, h * .42); g.arc(w / 2, h * .42, w * .3, 0, Math.PI, true); g.lineTo(w * .2, h); g.fill(); };
async function build(gate) {
  await Promise.allSettled([document.fonts.load("900 100px Rubik,Arial", "ספרים"), document.fonts.load("600 20px Rubik,Arial", "אבג")]);
  const rnd = seeded(1820), pts = [], push = (row, rows, a, b, tone, extra) => pts.push({ y: extra?.yb ?? (row + .5) / rows, ya: extra?.ya, a, b, tone, hit: extra?.hit });
  const pair = (rowsA, rowsB, tone) => rowsA.forEach((as, r) => { const bs = [...rowsB[r]]; const order = bs.map((_, i) => i).sort(() => rnd() - .5); as.forEach((a, i) => push(r, rowsA.length, a, bs[order[i]], tone(r, order[i], i), { ya: as.y, yb: rowsB[r].y })); });
  if (gate === "book") { const tower = Array.from({ length: 70 }, () => Array.from({ length: 26 }, (_, i) => (i + .5) / 26)), cut = data.namesByBook.map((s => n => (s += n))(0)); pair(rowsOf(word(["אהבת", "תורה"]), 900, 1100, 70, 26), tower, (r, j) => cut.findIndex(c => r * 26 + (25 - j) < c)); return { pts, shapeA: [.94, 1.02], shapeB: [.4, 1.06] }; }
  if (gate === "research") {
    const im = await picture(ink), bars = [], each = 2; data.shin.forEach((n, i) => { const count = Math.round(n / each); for (let k = 0; k < count; k++) bars.push({ x: 1 - (i + .2 + (k % 3) * .28) / 54, y: 1 - (Math.floor(k / 3) + .5) / 99, tone: data.parashot[i].book, hit: i === SHIN.parasha ? 1 : 0 }); });
    const rows = 131, per = Array.from({ length: rows }, (_, r) => Math.floor(bars.length * (r + 1) / rows) - Math.floor(bars.length * r / rows)); bars.sort((a, b) => a.y - b.y || a.x - b.x);
    const page = rowsOf((g, w, h) => g.drawImage(im, 0, 0, w, h), 1020, 1310, rows, per); let k = 0; page.forEach((xs, r) => { const mine = bars.slice(k, k + xs.length).sort(() => rnd() - .5); k += xs.length; xs.forEach((x, i) => pts.push({ y: mine[i].y, ya: xs.y, a: x, b: mine[i].x, tone: mine[i].tone, hit: mine[i].hit })); });
    return { pts, shapeA: [.8, 1.03], shapeB: [.98, .98], fine: true };
  }
  const rows = 34, spines = Array.from({ length: rows }, () => []), gap = .018, unit = (1 - gap * 7) / pages; let x = 1; const marks = [];
  data.books.forEach((b, i) => { const wide = b.pages * unit; let k = 0; const per = Array.from({ length: rows }, (_, r) => Math.floor(b.pages * (r + 1) / rows) - Math.floor(b.pages * r / rows)); per.forEach((n, r) => { for (let j = 0; j < n; j++) spines[r].push({ x: x - wide * (j + .5) / n, i }); k += n; }); marks.push({ x: x - wide / 2, title: b.title, i }); x -= wide + gap; });
  const per = spines.map(s => s.length), from = rowsOf(word(["ספרים"]), 1200, 620, rows, per);
  if (gate === "hall") { pair(from, rowsOf(arch, 900, 1100, rows, per), (r, j) => spines[r][j]?.i ?? 0); return { pts, shapeA: [.8, .5], shapeB: [.98, 1.2] }; }
  pair(from, spines.map(s => s.map(v => v.x)), (r, j) => spines[r][j].i); return { pts, shapeA: [.96, .62], shapeB: [.96, .56], marks };
}
export default function Standpoint({ gate, light, open, setOpen, calm, w, h, onBook }) {
  const host = useRef(null), names = useRef(null), canvas = useRef(null), [made, setMade] = useState(null);
  useEffect(() => { let on = true; setMade(null); build(gate).then(v => on && setMade({ ...v, gate })); return () => { on = false; }; }, [gate]);
  const paint = (p, t, s) => {
    if (!canvas.current) return; const g = board(canvas.current, w, h); if (!made || made.gate !== gate) return;
    const get = tones(host.current), stones = [1, 2, 3, 4, 5].map(i => get(`stone-${i}`)), inkTone = get("ink"), gold = get("gold");
    const sway = calm ? 0 : Math.sin(t * .7) * .035 * (1 - smooth(Math.abs(p - .5) * 2, .86, 1) * .55) * (s.held ? 0 : p < .5 ? .7 : 0), a = clamp(p) * Math.PI / 2 + (p < .5 ? Math.abs(sway) : -Math.abs(sway)), cos = Math.cos(a), sin = Math.sin(a), q = smooth(p), bend = Math.sin(a * 2) * .34;
    const W = Math.min(w * .94, 760), room = h - HEAD - FOOT - 30, sa = made.shapeA, sb = made.shapeB, fc = made.marks ? 1 : Math.min(1, room / (W * Math.max(sa[1], sb[1]))), wa = W * sa[0] * fc, wb = W * sb[0] * fc, ta = sa[1] * W * fc, tb = made.marks ? Math.min(sb[1] * W, room - 150) : sb[1] * W * fc, tall = ta + (tb - ta) * q, cx = w / 2, cy = HEAD + 14 + room / 2 - (made.marks ? 84 * q : 0);
    const base = made.fine ? Math.max(1.5, wa / 330) : gate === "book" ? wa / 92 : wa / 84, grown = made.fine ? wb / 54 * .32 : gate === "book" ? wb / 26 * .72 : wb / 62, size = base + (grown - base) * q;
    for (const pt of made.pts) {
      const quiet = gate === "research" && !pt.hit ? 1 - smooth(p, .8, 1) * .5 : 1;
      const x3 = (pt.a - .5) * wa, z3 = (pt.b - .5) * wb, x = x3 * cos + z3 * sin, z = z3 * cos - x3 * sin, near = 1 / (1 + z / (W * 1.5) * bend * 1.6), y = ((pt.ya == null ? pt.y : pt.ya + (pt.y - pt.ya) * q) - .5) * tall, lit = clamp(.5 - z / W);
      const hue = q < .5 && !pt.hit ? inkTone : pt.hit && q > .4 ? gold : stones[(pt.tone ?? 0) % 5]; g.globalAlpha = clamp(1 - (1 - lit) * Math.sin(a * 2) * .85, .16, 1) * quiet; g.fillStyle = hue; const r = size * near;
      if (r < 2.2) g.fillRect(cx + x * near - r / 2, cy + y * near - r / 2, r, r); else { g.beginPath(); g.arc(cx + x * near, cy + y * near, r / 2, 0, 7); g.fill(); }
    }
    const said = smooth(p, .93, 1); g.globalAlpha = said; g.fillStyle = inkTone; g.textAlign = "center"; g.direction = "rtl";
    if (said > 0 && gate === "book") { g.font = "600 18px Rubik,Arial"; g.fillText("26", cx, cy - tall / 2 - 12); g.save(); g.translate(cx + wb / 2 + 22, cy); g.rotate(Math.PI / 2); g.fillText("70", 0, 0); g.restore(); }
    if (said > 0 && made.marks) { const foot = cy + tall / 2, step = Math.min(wb / 8, 76); g.strokeStyle = get("line"); g.lineWidth = 1.5; made.marks.forEach((m, i) => { const to = cx + (3.5 - i) * step; g.beginPath(); g.moveTo(cx + (m.x - .5) * wb, foot + 6); g.lineTo(to, foot + 26); g.stroke(); }); if (names.current) names.current.style.transform = `translate(${cx - step * 4}px,${foot + 30}px)`; if (names.current) names.current.style.width = `${step * 8}px`; }
    if (names.current) names.current.style.opacity = said;
    if (said > 0 && gate === "research") { const bx = cx + ((1 - (SHIN.parasha + .5) / 54) - .5) * wb, by = cy + tall / 2 - 87 / 594 * tall; g.strokeStyle = inkTone; g.lineWidth = 2.5; g.beginPath(); g.moveTo(bx - 13, by); g.lineTo(bx + 13, by); g.stroke(); g.font = "700 18px Rubik,Arial"; const note = "נדפס 87", wide = g.measureText(note).width + 16; g.fillStyle = get("ground"); g.fillRect(bx + 15, by - 15, wide, 30); g.fillStyle = inkTone; g.fillText(note, bx + 15 + wide / 2, by + 6); { const over = cy + tall / 2 - 287 / 594 * tall - 10, wide = g.measureText("287").width + 12; g.fillStyle = get("ground"); g.fillRect(bx - wide / 2, over - 17, wide, 22); g.fillStyle = inkTone; g.fillText("287", bx, over); } }
    if (gate === "research" && p < .02) { g.globalAlpha = calm ? .9 : .6 + .35 * Math.sin(t * 2.4); g.strokeStyle = gold; g.lineWidth = 2.5; g.strokeRect(cx - wa / 2 + CELL.x * wa - 5, cy - tall / 2 + CELL.y * tall - 4, CELL.w * wa + 10, CELL.h * tall + 8); }
    g.globalAlpha = 1; host.current.style.setProperty("--p", clamp(p).toFixed(3));
  };
  usePassage({ host, name: `stand/${gate}`, open, setOpen, calm, paint, alive: true, deps: [gate, w, h, made], drag: ({ dx, from, w: wide }) => from.p + (from.p < .5 ? Math.abs(dx) : -Math.abs(dx)) / (Math.min(wide, 760) * .62) });
  return <div ref={host} className="rg-scene rg-points" data-gate={gate}>{gate === "hall" && <div className="rg-hall" style={{ backgroundImage: `url(${hallOf(light, w > 700).src})` }} />}<canvas ref={canvas} style={{ width: w, height: h }} aria-hidden="true" />
    {gate === "section" && open && <ul ref={names} className="rg-columns">{data.books.map(b => <li key={b.slug}>{b.slug === "ahavat-torah" ? <button type="button" onClick={onBook}>{b.title}</button> : <span>{b.title}</span>}</li>)}</ul>}
    {gate === "hall" && open && <div ref={names} className="rg-arch-names" style={{ top: HEAD + 40, height: h - HEAD - FOOT - 40 }}><Names onBook={onBook} /></div>}</div>;
}
