import React, { useEffect, useMemo, useRef, useState } from "react";
import { number, reference, verseAt } from "./torahRoom2029.js";
import { bookOf, label, nearest, parashaAt } from "./museumModel2029.js";

const PACE = 3000, TONES = [261.63, 293.66, 329.63, 392, 440];

export function silencesOf(marks, limit = 4) {
  const gaps = [];
  for (let i = 1; i < marks.at.length; i++) gaps.push({ i, from: marks.at[i - 1], to: marks.at[i], letters: marks.at[i] - marks.at[i - 1] - (marks.kind === "name" ? 4 : marks.kind === "word" ? marks.subject.length : 1) });
  return gaps.sort((a, b) => b.letters - a.letters).slice(0, limit);
}

export default function RoyalSilence2029({ room, marks, at, go }) {
  const canvas = useRef(null), head = useRef(at), sound = useRef(null), [playing, setPlaying] = useState(false), [width, setWidth] = useState(0), [tint, setTint] = useState(0);
  const all = room.letters.length, longest = useMemo(() => silencesOf(marks), [marks]);
  useEffect(() => { const watch = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width))); watch.observe(canvas.current); const theme = new MutationObserver(() => setTint(n => n + 1)); theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme-2029"] }); return () => { watch.disconnect(); theme.disconnect(); }; }, []);
  const wave = useMemo(() => {
    if (!width) return null;
    const columns = new Float32Array(width); let m = 0, before = 0;
    for (let x = 0; x < width; x++) {
      const stop = Math.floor((x + 1) / width * all); let top = 0;
      while (m < marks.at.length && marks.at[m] < stop) { top = Math.max(top, marks.at[m] - before); before = marks.at[m]; m++; }
      columns[x] = Math.max(top, stop - before);
    }
    return columns;
  }, [marks, width, all]);
  const paint = letter => {
    const board = canvas.current; if (!board || !wave) return;
    const g = board.getContext("2d"), ratio = Math.min(devicePixelRatio || 1, 2), h = board.clientHeight, style = getComputedStyle(board), get = name => style.getPropertyValue(name).trim();
    if (board.width !== width * ratio || board.height !== Math.round(h * ratio)) { board.width = width * ratio; board.height = Math.round(h * ratio); }
    g.setTransform(ratio, 0, 0, ratio, 0, 0); g.clearRect(0, 0, width, h);
    const ground = h - 30, tall = ground - 74, peak = longest[0]?.letters || 1, X = value => width - value / all * width, Y = value => ground - Math.min(1, value / peak) ** .62 * tall;
    const sky = g.createLinearGradient(0, ground - tall, 0, ground); sky.addColorStop(0, get("--arb-hush-high")); sky.addColorStop(1, get("--arb-hush-low"));
    g.beginPath(); g.moveTo(width, ground); for (let x = 0; x < width; x++) g.lineTo(width - x, Y(wave[x])); g.lineTo(0, ground); g.closePath(); g.fillStyle = sky; g.fill();
    g.fillStyle = get("--arb-fleck"); const thick = marks.at.length > 6000 ? .12 : 1; for (let i = 0; i < marks.at.length; i += marks.at.length > 6000 ? 7 : 1) g.fillRect(X(marks.at[i]), ground, thick, 9);
    g.direction = "rtl"; g.textAlign = "center"; g.fillStyle = get("--arb-soft"); g.font = "15px Rubik,Arial";
    room.census.chapters.forEach((_, b) => { const from = room.starts[room.refs.findIndex(ref => ref[0] === b)], to = b < 4 ? room.starts[room.refs.findIndex(ref => ref[0] === b + 1)] : all; g.fillText(["בראשית", "שמות", "ויקרא", "במדבר", "דברים"][b], X((from + to) / 2), h - 3); if (b) g.fillRect(X(from), ground, 1, 14); });
    const spoken = []; longest.slice(0, width < 620 ? 1 : 3).forEach(gap => { const x = Math.max(80, Math.min(width - 80, X(gap.to))), y = Y(gap.letters) - 12; if (spoken.some(old => Math.abs(old - x) < 170)) return; spoken.push(x); g.fillStyle = get("--arb-ink"); g.font = "600 17px Rubik,Arial"; g.fillText(`${number(gap.letters)} אותיות`, x, y - 20); g.fillStyle = get("--arb-soft"); g.font = "15px Rubik,Arial"; g.fillText(room.parashot[parashaAt(room, gap.to)].name, x, y - 1); });
    g.fillStyle = get("--arb-ink"); g.fillRect(X(letter) - 1, 40, 2, ground - 30); g.beginPath(); g.arc(X(letter), 38, 6, 0, 7); g.fill();
  };
  const draw = useRef(paint); draw.current = paint;
  useEffect(() => { if (!playing) { head.current = at; paint(at); } }, [wave, at, playing, tint]); // eslint-disable-line react-hooks/exhaustive-deps

  const stop = () => { const live = sound.current; if (!live) return; sound.current = null; cancelAnimationFrame(live.frame); live.context.close().catch(() => {}); setPlaying(false); };
  const play = () => {
    const Context = window.AudioContext || window.webkitAudioContext; if (!Context) return;
    const context = new Context(), out = context.createGain(); out.gain.value = .5; out.connect(context.destination);
    const start = head.current >= all - PACE ? 0 : head.current, live = sound.current = { context, frame: 0 }; let next = marks.at.findIndex(value => value >= start), rung = -1; setPlaying(true);
    const ring = value => { const now = context.currentTime; if (now - rung < .045) return; rung = now; const tone = context.createOscillator(), air = context.createGain(); tone.type = "sine"; tone.frequency.value = TONES[bookOf(room, value)] * 2; air.gain.setValueAtTime(.0001, now); air.gain.exponentialRampToValueAtTime(.2, now + .008); air.gain.exponentialRampToValueAtTime(.0001, now + .9); tone.connect(air).connect(out); tone.start(now); tone.stop(now + .95); };
    const step = () => { if (sound.current !== live) return; head.current = Math.min(all - 1, start + context.currentTime * PACE); while (next >= 0 && next < marks.at.length && marks.at[next] <= head.current) ring(marks.at[next++]); draw.current(head.current); if (head.current >= all - 1) stop(); else live.frame = requestAnimationFrame(step); };
    live.frame = requestAnimationFrame(step);
  };
  useEffect(() => stop, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { stop(); }, [marks]); // eslint-disable-line react-hooks/exhaustive-deps
  const pick = event => { const box = canvas.current.getBoundingClientRect(), letter = Math.max(0, Math.min(all - 1, Math.round((1 - (event.clientX - box.left) / box.width) * all))); stop(); go({ at: marks.at[Math.max(0, nearest(marks, letter))] ?? letter }); };
  const top = longest[0];
  return <div className="arb29-silence">
    {top && <p className="arb29-lead">ההר הגבוה הוא {number(top.letters)} אותיות רצופות שבהן {label(marks.subject)} אינו נאמר: מ{reference(room, verseAt(room, top.from))} עד {reference(room, verseAt(room, top.to))}. הגובה מוצג בשורש, כדי שגם השתיקות הקצרות ייראו.</p>}
    <canvas ref={canvas} role="img" aria-label={`המרחק בין מופע למופע של ${label(marks.subject)} לאורך התורה`} onClick={pick} />
    <div className="arb29-actions"><button type="button" className="r29-btn is-primary" onClick={() => { if (playing) { const letter = head.current; stop(); go({ at: Math.round(letter) }); } else play(); }}>{playing ? "לעצור כאן" : "להאזין מכאן"}</button>
      <span>צליל אחד לכל מופע, גובה אחר לכל חומש. התורה כולה נשמעת במאה שניות.</span></div>
    <ul className="arb29-links">{longest.map(gap => <li key={gap.i}><button type="button" onClick={() => { stop(); go({ at: gap.to }); }}><b>{number(gap.letters)}</b> אותיות, עד {reference(room, verseAt(room, gap.to))}</button></li>)}</ul>
  </div>;
}
