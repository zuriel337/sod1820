import React, { useEffect, useMemo, useRef, useState } from "react";
import { AUTHOR_SIEVES } from "../../../data/ahavatTorahMethods2029.js";
import { number, reference } from "./torahRoom2029.js";
import { runSieve, wordAt } from "./museumModel2029.js";

export default function RoyalSieve2029({ room, subject, detail, go, calm, onSource }) {
  const id = AUTHOR_SIEVES.find(item => item.id === detail)?.id || AUTHOR_SIEVES.find(item => item.subject === subject)?.id || "asah", [step, setStep] = useState(0), [width, setWidth] = useState(0), [near, setNear] = useState(null);
  const sieve = AUTHOR_SIEVES.find(item => item.id === id), run = useMemo(() => runSieve(room, sieve), [room, sieve]), canvas = useRef(null), grains = useRef([]);
  useEffect(() => { grains.current = []; setStep(0); setNear(null); }, [id]);
  useEffect(() => { const watch = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width))); watch.observe(canvas.current); return () => watch.disconnect(); }, []);
  const plan = useMemo(() => {
    if (!width) return null;
    const spelled = width > 700 || run.words.length < 40, size = run.words.length > 400 ? 15 : 19, cell = spelled ? [Math.max(38, size * 3.1), size * 1.5] : [width / Math.floor(width / 9), 9], across = Math.max(1, Math.floor(width / cell[0]));
    const levels = sieve.steps.length, dropped = Array.from({ length: levels }, (_, s) => run.words.filter(word => word.out === s && s)), kept = run.words.filter(word => !word.out);
    const rows = list => Math.ceil(list.length / across), open = 34, bands = []; let y = 6;
    const nets = []; for (let s = 1; s < levels; s++) { const h = Math.max(1, rows(dropped[s])) * cell[1]; bands[s] = y; y += h + 8; nets.push(y); y += open; }
    const tray = y, height = tray + rows(run.words) * cell[1] + 14;
    const spots = (list, top) => new Map(list.map((word, i) => { const row = Math.floor(i / across), inRow = Math.min(across, list.length - row * across); return [word, [width / 2 + (inRow / 2 - i % across - .5) * cell[0], top + (row + .5) * cell[1]]]; }));
    return { spelled, size, cell, nets, tray, height, at: Array.from({ length: levels }, (_, s) => { const gone = new Map(); for (let q = 1; q <= s; q++) spots(dropped[q], bands[q]).forEach((v, k) => gone.set(k, v)); const rest = run.words.filter(word => !word.out || word.out > s); spots(rest, tray).forEach((v, k) => gone.set(k, v)); return gone; }), kept };
  }, [run, sieve, width]);
  useEffect(() => {
    if (!plan) return undefined;
    const board = canvas.current, g = board.getContext("2d"), ratio = Math.min(devicePixelRatio || 1, 2), goal = plan.at[step], began = performance.now(); let frame;
    board.style.height = `${plan.height}px`; board.width = width * ratio; board.height = plan.height * ratio;
    const old = new Map(grains.current.map(item => [item.word, item])), list = run.words.map((word, i) => { const to = goal.get(word), was = old.get(word); return { word, x0: was?.x ?? to[0], y0: was?.y ?? -30 - (i % 9) * 14, to, wait: calm ? 0 : (i * 37 % 400) }; });
    const style = getComputedStyle(board), get = name => style.getPropertyValue(name).trim(), ink = get("--arb-ink"), soft = get("--arb-soft"), gold = get("--arb-fleck"), net = get("--arb-net");
    const paint = now => {
      let live = false; g.setTransform(ratio, 0, 0, ratio, 0, 0); g.clearRect(0, 0, width, plan.height); g.textAlign = "center"; g.textBaseline = "middle"; g.direction = "rtl";
      plan.nets.forEach((y, i) => { g.strokeStyle = net; g.globalAlpha = i < step ? 1 : .45; g.lineWidth = 1.5; g.beginPath(); for (let x = 0; x < width + 12; x += 12) { g.moveTo(x, y - 4); g.lineTo(x - 6, y + 4); g.moveTo(x - 12, y - 4); g.lineTo(x - 6, y + 4); } g.stroke(); g.globalAlpha = 1; });
      g.font = `600 ${plan.size}px Rubik,Arial,sans-serif`;
      for (const item of list) { const t = calm ? 1 : Math.max(0, Math.min(1, (now - began - item.wait) / 760)), e = t * t * (3 - 2 * t); if (t < 1) live = true; item.x = item.x0 + (item.to[0] - item.x0) * e; item.y = item.y0 + (item.to[1] - item.y0) * e; const out = item.word.out && item.word.out <= step; g.fillStyle = out ? soft : item.word === near ? gold : ink; if (plan.spelled) g.fillText(item.word.word, item.x, item.y); else { g.fillStyle = out ? soft : gold; g.beginPath(); g.arc(item.x, item.y, 3, 0, 7); g.fill(); } }
      if (live) frame = requestAnimationFrame(paint);
    };
    grains.current = list; frame = requestAnimationFrame(paint);
    return () => cancelAnimationFrame(frame);
  }, [plan, step, near, calm]); // eslint-disable-line react-hooks/exhaustive-deps
  const pick = event => { const box = canvas.current.getBoundingClientRect(), x = event.clientX - box.left, y = event.clientY - box.top; let best = null, far = 900; for (const item of grains.current) { const d = (item.x - x) ** 2 + (item.y - y) ** 2; if (d < far) { far = d; best = item.word; } } if (best) { setNear(best); go({ at: wordAt(room, best) }); } };
  const now = sieve.steps[step], count = run.counts[step], done = step === sieve.steps.length - 1;
  return <div className="arb29-sieve">
    <div className="arb29-switch" role="group" aria-label="איזו שיטה להפעיל">{AUTHOR_SIEVES.map(item => <button type="button" className="r29-btn" key={item.id} aria-pressed={item.id === id} onClick={() => go({ detail: item.id, ...(item.subject ? { subject: item.subject } : {}) })}>{item.title}</button>)}</div>
    <h3 className="arb29-display">{sieve.question}</h3><p className="arb29-lead">{sieve.claim}</p>
    <div className="arb29-sieve-now" aria-live="polite"><strong className="arb29-display">{number(count)}</strong><div><b>{now.title}</b><p>{now.text}{now.printed ? ` בספר: ${now.printed}, ${number(now.value)}.` : ""}{done ? " המניין שלו יוצא מן הטקסט במדויק." : ""}</p></div></div>
    <div className="arb29-actions"><button type="button" className="r29-btn is-primary" disabled={done} onClick={() => setStep(step + 1)}>{done ? "זה המניין שבספר" : `לנפות: ${sieve.steps[step + 1].title}`}</button><button type="button" className="r29-btn" disabled={!step} onClick={() => setStep(step - 1)}>שלב אחורה</button><button type="button" className="r29-btn" onClick={() => onSource(sieve.page)}>העמוד בספר</button></div>
    <canvas ref={canvas} className="arb29-sieve-board" role="img" aria-label={`${number(count)} תיבות נשארו אחרי השלב ״${now.title}״`} onClick={pick} />
    <details className="arb29-rows"><summary>מה יצא בכל שלב</summary><ul>{sieve.steps.slice(1).map((item, i) => { const out = run.words.filter(word => word.out === i + 1); return <li key={item.id}><b>{item.title}: {number(out.length)}</b> <span>{out.slice(0, 24).map(word => `${word.word} (${reference(room, word.verse)})`).join(" · ")}{out.length > 24 ? ` ועוד ${out.length - 24}` : ""}</span></li>; })}</ul></details>
  </div>;
}
