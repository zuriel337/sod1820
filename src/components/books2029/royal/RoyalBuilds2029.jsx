import React, { useEffect, useMemo, useRef, useState } from "react";
import { AHAVAT_BUILDS, AHAVAT_TEXT_CLAIMS } from "../../../data/ahavatTorahBuilds2029.js";
import { number } from "./torahRoom2029.js";
import { verseIndex } from "./museumModel2029.js";

const CHECK = { number: "זהות של מספרים", text: "נספר בטקסט" };
// 1,820 stones, always the same ones, rearranged into the shape each construction describes.
function layout(build, width) {
  const sets = build.parts.map((part, i) => {
    const n = part.value, dots = [];
    if (build.shape === "tower") for (let k = 0; k < n; k++) dots.push([k % 26, -Math.floor(k / 26) * .92]);
    else if (build.shape === "square") { const side = Math.sqrt(n); for (let k = 0; k < n; k++) dots.push([k % side, -Math.floor(k / side)]); }
    else if (build.shape === "triangle") { for (let row = 0, k = 0; k < n; row++) for (let q = 0; q <= row && k < n; q++, k++) dots.push([q - row / 2, row * .9]); }
    else if (build.shape === "pyramid") { for (let layer = 0; layer <= i; layer++) for (let row = 0; row <= layer; row++) for (let q = 0; q <= row; q++) dots.push([(q - row / 2) * .96, layer * 1.5 + (row - layer * .66) * .36]); }
    else for (let k = 0; k < n; k++) { const a = k * 2.399963, r = Math.sqrt(k + .5) * .58; dots.push([Math.cos(a) * r, Math.sin(a) * r]); }
    const xs = dots.map(d => d[0]), ys = dots.map(d => d[1]), left = Math.min(...xs), top = Math.min(...ys);
    return { part, dots: dots.map(([x, y]) => [x - left, y - top]), w: Math.max(...xs) - left + 1, h: Math.max(...ys) - top + 1 };
  });
  const gap = build.shape === "disc" ? 2.4 : 2.2, order = build.shape === "disc" ? [...sets].sort((a, b) => b.w - a.w) : sets;
  // The largest stone size at which the rows of shapes still fit the board.
  const fit = size => { const rows = [[]]; let x = 0; for (const set of order) { const w = Math.max(set.w, 62 / size) + gap; if (x + w > width / size && rows.at(-1).length) { rows.push([]); x = 0; } rows.at(-1).push([set, x, w]); x += w; } return { rows, high: rows.reduce((sum, row) => sum + Math.max(...row.map(([set]) => set.h)) * size + 46, 0) }; };
  const limit = Math.max(420, Math.min(620, width * 1.15)); let size = 15, plan = fit(size);
  while (size > 2.6 && (plan.high > limit || sets.some(set => set.w * size > width))) { size -= .2; plan = fit(size); }
  const spots = [], labels = []; let y = 10;
  for (const row of plan.rows) { const tall = Math.max(...row.map(([set]) => set.h)) * size, wide = row.reduce((sum, [, , w]) => sum + w, 0) * size; for (const [set, x, w] of row) { const start = width - (width - wide) / 2 - x * size, middle = start - w * size / 2, left = middle - set.w * size / 2, top = y + tall - set.h * size; set.dots.forEach(([dx, dy]) => spots.push([left + (dx + .5) * size, top + (dy + .5) * size, sets.indexOf(set)])); labels.push([middle, y + tall + 18, set.part]); } y += tall + 46; }
  return { spots, labels, size, height: y + 4 };
}

export default function RoyalBuilds2029({ room, detail, go, calm, onSource }) {
  const id = AHAVAT_BUILDS.some(item => item.id === detail) ? detail : "squares", [width, setWidth] = useState(0), [tint, setTint] = useState(0), canvas = useRef(null), stones = useRef(null);
  const build = AHAVAT_BUILDS.find(item => item.id === id), plan = useMemo(() => (width ? layout(build, width) : null), [build, width]);
  useEffect(() => { const watch = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width))); watch.observe(canvas.current); const theme = new MutationObserver(() => setTint(n => n + 1)); theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme-2029"] }); return () => { watch.disconnect(); theme.disconnect(); }; }, []);
  useEffect(() => {
    if (!plan) return undefined;
    const board = canvas.current, g = board.getContext("2d"), ratio = Math.min(devicePixelRatio || 1, 2), style = getComputedStyle(board), get = name => style.getPropertyValue(name).trim(), tones = [1, 2, 3, 4, 5].map(n => get(`--arb-stone-${n}`)), began = performance.now();
    board.style.height = `${plan.height}px`; board.width = width * ratio; board.height = plan.height * ratio;
    const old = stones.current, list = plan.spots.map(([x, y, group], i) => ({ x0: old?.[i]?.x ?? width / 2 + Math.cos(i) * 40, y0: old?.[i]?.y ?? plan.height / 2 + Math.sin(i) * 40, x: x, y: y, to: [x, y], group, wait: (i * 61 % 420) })); let frame;
    const paint = now => {
      g.setTransform(ratio, 0, 0, ratio, 0, 0); g.clearRect(0, 0, width, plan.height); let live = false; const r = plan.size * .43;
      for (const stone of list) { const t = calm ? 1 : Math.max(0, Math.min(1, (now - began - stone.wait) / 900)), e = 1 - (1 - t) ** 3; if (t < 1) live = true; stone.x = stone.x0 + (stone.to[0] - stone.x0) * e; stone.y = stone.y0 + (stone.to[1] - stone.y0) * e; g.fillStyle = tones[stone.group % 5]; g.fillRect(stone.x - r, stone.y - r, r * 2, r * 2); }
      g.direction = "rtl"; g.textAlign = "center"; for (const [x, y, part] of plan.labels) { g.fillStyle = get("--arb-ink"); g.font = "600 15px Rubik,Arial"; g.fillText(number(part.value), x, y); if (part.label !== "1820") { g.fillStyle = get("--arb-soft"); g.font = "13px Rubik,Arial"; g.fillText(part.label, x, y + 16); } }
      if (live) frame = requestAnimationFrame(paint);
    };
    stones.current = list; frame = requestAnimationFrame(paint); return () => cancelAnimationFrame(frame);
  }, [plan, tint, calm]); // eslint-disable-line react-hooks/exhaustive-deps
  const open = item => go({ detail: item.id, ...(item.at ? { at: room.starts[verseIndex(room, item.at)] } : {}) });
  return <div className="arb29-builds">
    <p className="arb29-lead">המחבר מעמיד על 1,820 עשרות בניינים. אלה אותן 1,820 אבנים בכל פעם, והן מסתדרות לפי הבניין שבחרתם.</p>
    <div className="arb29-build-list" role="group" aria-label="בניינים">{AHAVAT_BUILDS.map(item => <button type="button" className="r29-btn" key={item.id} aria-pressed={item.id === id} onClick={() => open(item)}>{item.title}</button>)}</div>
    <div className="arb29-build-now" aria-live="polite"><h3 className="arb29-display">{build.title}</h3><p>{build.text}</p><p><b>{CHECK[build.check]}.</b> {build.proof}</p>{build.control && <p className="arb29-note"><b>מבחן ביקורת.</b> {build.control}</p>}</div>
    <canvas ref={canvas} role="img" aria-label={`1,820 אבנים: ${build.parts.map(part => `${part.label} ${part.value}`).join(", ")}`} />
    <div className="arb29-actions"><button type="button" className="r29-btn" onClick={() => onSource(build.page)}>הבניין בספר</button></div>
    <h3>עוד טענות של המחבר שנבדקו בטקסט</h3>
    <ul className="arb29-claims">{AHAVAT_TEXT_CLAIMS.map(item => <li key={item.id}><button type="button" onClick={() => go({ at: room.starts[verseIndex(room, item.at)] })}>{item.title}</button><p>{item.text}</p></li>)}</ul>
  </div>;
}
