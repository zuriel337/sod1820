// 5 · The standing book. Paper engineering: the book is opened, and what it says stands up from the fold.
import React, { useRef } from "react";
import { clamp, data, FOOT, mix, SHIN, shutOff, smooth, usePassage } from "./kit.jsx";
import lid from "./art/cover-lid.webp";
import paper from "../../../src/components/books2029/royal/walk/art/paper.webp";
import ink from "../../../src/components/books2029/royal/walk/art/page-40-ink.webp";
const Paper = ({ id }) => <pattern id={id} width="624" height="848" patternUnits="userSpaceOnUse"><image href={paper} width="624" height="848" /></pattern>;
function layers(gate, bw, bd) {
  if (gate === "hall") return Array.from({ length: 5 }, (_, i) => { const w = bw * (1 - i * .035), h = bw * (.8 + i * .012), hole = w * (.37 - i * .032), top = h * .13; return { at: bd * (.94 - i * .185), w, h, node: <path fillRule="evenodd" d={`M0 ${h}V${h * .3}Q${w * .02} ${h * .06} ${w / 2} 0Q${w * .98} ${h * .06} ${w} ${h * .3}V${h}ZM${w / 2 - hole} ${h + 1}V${top + hole}A${hole} ${hole} 0 0 1 ${w / 2 + hole} ${top + hole}V${h + 1}Z`} /> }; }).concat({ at: bd * .1, w: bw * .3, h: bw * .4, node: (() => { const all = data.books.reduce((n, b) => n + b.pages + 46, 0); let x = bw * .3; return data.books.map((b, i) => { const wide = (b.pages + 46) / all * bw * .3, tall = bw * (.36 + (i * 5 % 4) * .012); x -= wide; return <rect key={b.slug} data-tone={i % 5} x={x + .6} y={bw * .4 - tall} width={wide - 1.2} height={tall} />; }); })(), shelf: true });
  if (gate === "book") {
    const cell = bw * .62 / 26, step = cell * .54; let below = 0;
    return data.namesByBook.map((n, i) => { below += n / 26; const total = 70 * step + cell * 2, w = bw * .74 - i * cell * .8, h = Math.min(total, (below + 1.2) * step), left = (w - 26 * cell) / 2; let d = `M0 ${h}V${cell}L${cell} 0H${w - cell}L${w} ${cell}V${h}Z`; for (let k = 0; k < n; k++) { const all = data.namesByBook.slice(0, i).reduce((a, b) => a + b, 0) + k, r = Math.floor(all / 26), c = all % 26, x = left + (25 - c) * cell + cell * .24, y = h - (r + 1) * step + step * .2; d += `M${x.toFixed(1)} ${y.toFixed(1)}h${(cell * .52).toFixed(1)}v${(step * .56).toFixed(1)}h${(-cell * .52).toFixed(1)}Z`; } return { at: bd * (.9 - i * .17), w, h, tone: i, node: <path fillRule="evenodd" d={d} />, crown: i === 4 ? { h: bw * .15, w: w - cell * 2 } : null }; });
  }
  if (gate === "research") {
    const top = Math.max(...data.shin), k = bw * .6 / top;
    return [0, 1, 2, 3, 4].map(b => { const list = data.parashot.map((p, i) => [p, i]).filter(([p]) => p.book === b), w = bw * .9, h = bw * .62, one = w / 12, x0 = (w - list.length * one) / 2; return { at: bd * (.24 + b * .17), w, h, tone: b, node: <>{list.map(([p, i], j) => { const x = w - x0 - (j + 1) * one, tall = data.shin[i] * k, hit = i === SHIN.parasha; return <g key={p.name}><rect x={x + one * .1} y={h - tall} width={one * .8} height={tall} className={hit ? "hit" : undefined} />{hit && <><path className="was" d={`M${x - 3} ${h - SHIN.printed * k}h${one + 6}`} /><text x={x + one / 2} y={h - tall - 8}>287</text><text className="then" x={x + one / 2} y={h - SHIN.printed * k - 5}>87</text></>}</g>; })}</> }; });
  }
  const sum = data.books.reduce((n, b) => n + b.pages, 0), all = bw * .92, gap = 5, unit = (all - gap * 7) / (sum + 8 * 46); let x = (bw + all) / 2;
  return data.books.map((b, i) => { const w = (b.pages + 46) * unit, h = bw * (.66 + (i * 5 % 4) * .035), left = x - w; x -= w + gap; return { at: bd * (i % 2 ? .46 : .6), w, h, left, spine: b.title, tone: i % 5, node: <path d={`M0 ${h}V6Q${w / 2} -4 ${w} 6V${h}Z`} /> }; });
}
export default function PaperPalace({ gate, light, open, setOpen, calm, w, h, onBook }) {
  const host = useRef(null), world = useRef(null), cover = useRef(null), stands = useRef([]), shades = useRef([]);
  const bw = Math.min(w * .77, (h - 240) * (gate === "book" ? .54 : .74), 560), bd = bw * (gate === "research" ? 1.02 : .74), list = layers(gate, bw, bd), flat = gate === "research";
  const paint = p => {
    if (!world.current) return; const q = smooth(p, 0, .8); world.current.style.transform = `translate(${(w - bw) / 2}px,${mix(flat ? h * .1 : h * .21, Math.min(h * .47, h - FOOT - bd * .72), q)}px) rotateX(${mix(flat ? 8 : 34, 63, q)}deg)`;
    if (cover.current) cover.current.style.transform = `rotateX(${(smooth(p, 0, .72) * 104).toFixed(2)}deg)`;
    list.forEach((l, i) => { const a = clamp(flat ? p * 1.7 - i * .09 - .22 : (p - .4) * 2.4 - (l.spine ? (i * 3 % 8) * .055 : i * .07)) /* nothing rises before the cover has made room */, up = 1 - (1 - a) ** 3; const n = stands.current[i], sh = shades.current[i]; if (n) { n.style.transform = `translateZ(${.4 + i * .1}px) rotateX(${(-90 * up).toFixed(2)}deg) scaleY(${mix(Math.min(1, l.at * .94 / l.h), 1, up).toFixed(3)})`; n.style.opacity = flat ? clamp(a * 6) : 1; } if (sh) { sh.style.opacity = up * .55; sh.style.transform = `scaleY(${.2 + up * .8})`; } });
    host.current.style.setProperty("--p", clamp(p).toFixed(3));
  };
  usePassage({ host, name: `paper/${gate}`, open, setOpen, calm, paint, deps: [gate, w, h], drag: ({ dy, from, h: tall }) => from.p - dy / (tall * .42) });
  return <div ref={host} className="rg-scene rg-paper" data-gate={gate}><div className="rg-table" /><div ref={world} {...shutOff(open)} className="rg-world" style={{ width: bw, height: bd }}>
    <div className="rg-under" /><div className="rg-page" style={{ backgroundImage: `url(${paper})` }}>{flat && <i style={{ "--ink": `url(${ink})` }} />}</div><div className="rg-edge" style={{ width: bw }} />
    {list.map((l, i) => <div key={`s${i}`} ref={n => { shades.current[i] = n; }} className="rg-cast" style={{ width: l.w, left: l.left ?? (bw - l.w) / 2, top: l.at - 4, height: l.h * .22 }} />)}
    {list.map((l, i) => <div key={i} ref={n => { stands.current[i] = n; }} className="rg-stand" data-tone={l.tone} data-shelf={l.shelf} style={{ width: l.w, height: l.h, left: l.left ?? (bw - l.w) / 2, top: l.at - l.h, "--i": i }}>
      {<svg width={l.w} height={l.h} overflow="visible"><defs><Paper id={`pp-${gate}-${i}`} /></defs><g fill={`url(#pp-${gate}-${i})`}>{l.node}</g><g className="tint">{l.node}</g></svg>}
      {l.crown && <b className="rg-crown" style={{ width: l.crown.w, height: l.crown.h, bottom: l.h, left: (l.w - l.crown.w) / 2, fontSize: l.crown.h * .74 }}>אהבת תורה</b>}
      {l.spine && (l.spine === "אהבת תורה" ? <button type="button" onClick={onBook}><span>{l.spine}</span></button> : <span>{l.spine}</span>)}</div>)}
    {!flat && <div ref={cover} className="rg-lid"><div style={{ backgroundImage: `url(${lid})` }}><b style={{ fontSize: bw * (gate === "book" ? .108 : .135) }}>{gate === "book" ? "אהבת תורה" : gate === "hall" ? "היכל" : "ספרים"}</b></div><u style={{ backgroundImage: `url(${paper})` }} /></div>}
  </div></div>;
}
