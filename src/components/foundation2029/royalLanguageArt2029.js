// OWNER PREVIEW ONLY · the two rooms' own art, on canvas. The sky is the journeys studio's dome (sky.js), the tower is the Books walk's tower (models.js) in plain 2D, without three.js.
import { CODE, TAU, clamp, ease, hues, valueOf } from "./royalLanguageKit2029.js";

const rgba = (h, a) => `rgba(${[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join()},${a})`;
const rnd = n => { const q = Math.sin(n * 91.7 + 3.1) * 43758.5453; return q - Math.floor(q); };
const mix = (h, to, k) => `rgb(${[1, 3, 5].map((i, n) => Math.round(parseInt(h.slice(i, i + 2), 16) * (1 - k) + to[n] * k)).join()})`;
function sheet(canvas) {
  const x = canvas.getContext("2d"), S = { x, W: 0, H: 0, fit() { const W = canvas.clientWidth, H = canvas.clientHeight, d = Math.min(devicePixelRatio || 1, 2); if (!W || !H) return false; S.W = W; S.H = H; canvas.width = W * d; canvas.height = H * d; x.setTransform(d, 0, 0, d, 0, 0); return true; } };
  return S;
}
// A frame loop that sleeps when nothing moves.
function loop(step) { let raf = 0, t0 = performance.now(), dead = false; const run = n => { raf = 0; if (!dead && step((n - t0) / 1000)) wake(); }; const wake = () => { if (!raf && !dead) raf = requestAnimationFrame(run); }; return { wake, restart() { t0 = performance.now(); wake(); }, stop() { dead = true; cancelAnimationFrame(raf); } }; }
function words(x, s, px, py, size, o = {}) { x.font = `${o.w || 600} ${size}px Rubik`; x.textAlign = o.a || "center"; x.textBaseline = "middle"; x.direction = "rtl"; x.lineJoin = "round"; if (o.max) { const m = x.measureText(s).width; if (m > o.max) x.font = `${o.w || 600} ${size *= o.max / m}px Rubik`; } x.lineWidth = o.halo ?? size * .3; x.strokeStyle = o.veil; if (x.lineWidth && o.veil) x.strokeText(s, px, py); x.fillStyle = o.c; x.fillText(s, px, py); }

// ─── the dome. Every ring is a method, every star is an expression at its real value; turning to a number brings its stars onto one line ───
export const SKY_METHODS = ["גדול", "רגיל", "מילוי", "ריבוע", "קדמי", "מסתתר", "אתבש"];
export function skyStars(phrases) {
  const stars = [], count = {};
  for (const p of phrases) for (const m of SKY_METHODS) { const v = valueOf(p, m); if (!v || v > 4500 || (m === "גדול" && v === valueOf(p, "רגיל"))) continue; stars.push({ p, m, v, i: SKY_METHODS.indexOf(m) }); (count[v] ??= new Set()).add(p); }
  stars.forEach(s => { s.n = count[s.v].size; });
  return { stars, stops: Object.keys(count).map(Number).filter(v => count[v].size > 1).sort((a, b) => a - b), count };
}
export function createSky(canvas, { theme, royal, calm, phrases, onTurn }) {
  const S = sheet(canvas), { x } = S, { stars } = skyStars(phrases), H = hues(theme), dark = theme === "dark", K = TAU / 3100;
  const C = dark ? { ink: "#fff0cc", weak: "#d9bd86", gold: "#e6b35c", veil: "rgba(8,6,28,.86)", num: "#ffdf9c" } : { ink: "#14213d", weak: "#5d4a22", gold: "#a8690c", veil: theme === "light" ? "rgba(236,242,255,.9)" : "rgba(247,233,206,.9)", num: "#7a4a08" };
  let at = 0, to = 0, cx = 0, cy = 0, R0 = 0, R1 = 0, lit = 0, drag = null, moved = 0;
  const lay = () => { if (!S.fit()) return false; cx = S.W / 2; cy = S.H; R0 = Math.min(S.H * .95, S.W * (S.W < 560 ? 1.04 : .52)); R1 = R0 * .42; return true; };
  const rad = i => R0 - (R0 - R1) * i / (SKY_METHODS.length - 1), ang = v => -Math.PI / 2 - (v - at) * K;
  const star = (px, py, r, h, a) => {
    x.save(); x.translate(px, py); x.globalAlpha = a;
    if (royal) { const g = x.createRadialGradient(0, 0, 0, 0, 0, r * 3.4); g.addColorStop(0, rgba(h, dark ? .55 : .34)); g.addColorStop(.35, rgba(h, .16)); g.addColorStop(1, rgba(h, 0)); x.fillStyle = g; x.fillRect(-r * 3.4, -r * 3.4, r * 6.8, r * 6.8);
      for (const [turn, l] of [[0, 1], [Math.PI / 4, .5]]) { x.save(); x.rotate(turn); for (let i = 0; i < 4; i++) { x.rotate(Math.PI / 2); const q = x.createLinearGradient(0, 0, 0, -r * 2.1 * l); q.addColorStop(0, dark ? "rgba(255,250,232,1)" : h); q.addColorStop(1, rgba(h, 0)); x.fillStyle = q; x.beginPath(); x.moveTo(-r * .24 * l, 0); x.lineTo(0, -r * 2.1 * l); x.lineTo(r * .24 * l, 0); x.fill(); } x.restore(); } }
    x.fillStyle = royal && dark ? "#fffcf0" : h; x.beginPath(); x.arc(0, 0, r * (royal ? .36 : .7), 0, TAU); x.fill(); x.restore();
  };
  const L = loop(t => {
    const near = Math.abs(to - at); at = calm ? to : near < .4 ? to : at + (to - at) * (drag ? .5 : .085); const on = Math.abs(at - to) < .6 && !drag; lit = calm ? Number(on) : clamp(lit + (on ? .035 : -.12), 0, 1);
    const { W } = S, goal = Math.round(to), hits = stars.filter(s => s.v === goal), beam = ease(lit) * (hits.length ? 1 : 0); x.clearRect(0, 0, W, S.H);
    if (royal && dark) for (let i = 0; i < 170; i++) { const a = Math.PI + rnd(i) * Math.PI, r = R0 * (.3 + rnd(i + 300) * .86); x.fillStyle = `rgba(255,240,210,${.1 + rnd(i + 600) * .34})`; x.fillRect(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 1.2, 1.2); }
    SKY_METHODS.forEach((m, i) => { const r = rad(i), h = H[CODE[m]], q = x.createLinearGradient(cx - r, 0, cx + r, 0); q.addColorStop(0, rgba(h, .05)); q.addColorStop(.5, rgba(h, .78)); q.addColorStop(1, rgba(h, .05)); x.lineWidth = 1.3; x.strokeStyle = royal ? q : rgba(h, .5); x.beginPath(); x.arc(cx, cy, r, Math.PI, 0); x.stroke(); });
    x.fillStyle = rgba(C.gold, .24 + .3 * beam); x.fillRect(cx - .7, cy - R0 - 8, 1.4, R0 - R1 * .5);
    if (beam && royal) { const b = x.createLinearGradient(cx - 30, 0, cx + 30, 0); b.addColorStop(0, "rgba(255,196,96,0)"); b.addColorStop(.5, `rgba(255,206,120,${(dark ? .42 : .55) * beam})`); b.addColorStop(1, "rgba(255,196,96,0)"); x.fillStyle = b; x.fillRect(cx - 30, cy - R0 - 8, 60, R0 - R1 * .5); }
    const rd = R1 * .74; for (let v = Math.ceil((at - 900) / 50) * 50; v <= at + 900; v += 50) { if (v < 0) continue; const a = ang(v); if (a < -Math.PI - .05 || a > .05) continue; const big = v % 250 === 0, f = 1 - Math.abs(a + Math.PI / 2) / 1.7; x.globalAlpha = clamp(f, 0, 1); x.fillStyle = C.gold; x.beginPath(); x.arc(cx + Math.cos(a) * rd, cy + Math.sin(a) * rd, big ? 3 : 1.6, 0, TAU); x.fill(); if (big && R1 > 190 && Math.abs(v - at) > 120 && f > .42) words(x, String(v), cx + Math.cos(a) * (rd - 18), cy + Math.sin(a) * (rd - 18), 14, { w: 500, c: C.weak, halo: 0 }); } x.globalAlpha = 1;
    stars.forEach(s => { const a = ang(s.v); if (a < -Math.PI || a > 0) return; const r = rad(s.i), hit = s.v === goal && on, f = clamp(1.15 - Math.abs(a + Math.PI / 2) / 1.5, 0, 1), e = calm ? 1 : ease((t - .1 - rnd(s.v) * .6) / .5); if (e > 0) star(cx + Math.cos(a) * r, cy + Math.sin(a) * r, (hit ? 6.4 + 2 * lit : 3.1 + Math.min(2, s.n * .7)) * e, H[CODE[s.m]], (hit ? 1 : .8) * f); });
    if (lit > .3) { const half = W / 2 - 26; SKY_METHODS.forEach((m, i) => { const row = hits.filter(s => s.i === i); if (!row.length) return; const y = cy - rad(i); x.globalAlpha = (lit - .3) / .7; row.slice(0, 2).forEach((s, q) => { const right = (i + q) % 2 === 0; words(x, q && row.length > 2 ? `${s.p} ועוד ${row.length - 2}` : s.p, cx + (right ? 20 : -20), y, W < 520 ? 16 : 19, { a: right ? "left" : "right", max: half, c: C.ink, veil: C.veil }); }); }); x.globalAlpha = 1; }
    const fs = Math.min(R1 * .42, 74); if (royal) { const rr = R1 * .72, g = x.createRadialGradient(cx, cy, 0, cx, cy, rr); g.addColorStop(0, `rgba(230,165,68,${.34 + .26 * beam})`); g.addColorStop(1, "rgba(230,165,68,0)"); x.fillStyle = g; x.fillRect(cx - rr, cy - rr, rr * 2, rr); }
    words(x, String(Math.round(at)), cx, cy - R1 * .27, fs, { c: C.num, veil: C.veil, halo: fs * .08 });
    return !calm && (drag || t < 1.4 || Math.abs(at - to) > .01 || (lit < 1 && on));
  });
  const turn = v => { to = v; if (calm) at = v; onTurn(Math.round(v)); L.wake(); };
  const down = e => { drag = { x: e.clientX, v: to }; moved = 0; canvas.setPointerCapture(e.pointerId); };
  const go = e => { if (!drag) return; const d = e.clientX - drag.x; moved = Math.max(moved, Math.abs(d)); if (moved > 5) turn(clamp(drag.v + d / (R0 * .72 * K), 0, 4500)); };
  const { stops } = skyStars(phrases), up = () => { if (!drag) return; drag = null; if (moved > 5) { const n = stops.reduce((a, b) => (Math.abs(b - to) < Math.abs(a - to) ? b : a), stops[0]); turn(Math.abs(n - to) < 45 ? n : Math.round(to)); } };
  canvas.addEventListener("pointerdown", down); canvas.addEventListener("pointermove", go); canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up);
  const ro = new ResizeObserver(() => { if (lay()) L.wake(); }); ro.observe(canvas); lay();
  let first = true;
  return { turn(v) { if (first && !calm) { at = Math.max(0, v - 420); L.restart(); } first = false; to = v; if (calm) at = v; L.wake(); }, stop() { L.stop(); ro.disconnect(); canvas.removeEventListener("pointerdown", down); canvas.removeEventListener("pointermove", go); canvas.removeEventListener("pointerup", up); canvas.removeEventListener("pointercancel", up); } };
}

// ─── the tower of the Name: 1,820 pieces, one for each time it comes in the Torah, 26 in every course ───
const TONES = { dark: ["#f3d7a2", "#e8a55c", "#e58a76", "#c09ce6", "#8eaaf9"], parchment: ["#96641c", "#b0602a", "#9c4432", "#6d5690", "#2f57a6"], light: ["#b98a2c", "#cf7d35", "#bd5a47", "#7058b4", "#2b56c4"] };
export const towerTones = theme => TONES[theme];
export function createTower(canvas, { theme, royal, calm, books, onSpots }) {
  const S = sheet(canvas), { x } = S, tone = TONES[theme], total = books.reduce((n, b) => n + b[1], 0), blocks = []; let i = 0;
  books.forEach(([, n], b) => { for (let k = 0; k < n; k++, i++) { const course = Math.floor(i / 26); blocks.push({ b, course, a: (i % 26 + (course % 2) * .5) / 26 * TAU }); } });
  const courses = Math.ceil(total / 26), starts = books.map((_, b) => Math.floor(books.slice(0, b).reduce((n, q) => n + q[1], 0) / 26));
  let spin = .4, vel = 0, apart = 0, want = 0, pick = -1, drag = null;
  const L = loop(() => {
    const { W, H } = S; if (!W) return false; apart = calm ? want : Math.abs(want - apart) < .002 ? want : apart + (want - apart) * .11; if (!drag) { spin += vel; vel *= .93; }
    x.clearRect(0, 0, W, H); const free = H * .19 * apart, top = 26, hh = (H - top - 46 - free) / courses, R = Math.min(W * .3, H * .235), tilt = .2, base = H - 40, lamp = -.75, spots = [];
    const ring = x.createRadialGradient(W / 2, base, 0, W / 2, base, R * 1.7); ring.addColorStop(0, theme === "dark" ? "rgba(255,190,100,.34)" : "rgba(120,72,16,.26)"); ring.addColorStop(1, "rgba(0,0,0,0)"); if (royal) { x.save(); x.translate(0, base * .74); x.scale(1, .26); x.fillStyle = ring; x.fillRect(0, base - R * 1.7, W, R * 3.4); x.restore(); }
    x.strokeStyle = theme === "dark" ? "#e4af55" : "#a8690c"; x.lineWidth = 1.3; x.beginPath(); x.ellipse(W / 2, base, R * 1.17, R * 1.17 * tilt, 0, 0, TAU); x.stroke();
    for (const q of blocks) { const lift = q.b * free / 4, r = R * (1 - q.course * .0036), a = q.a + spin, f = Math.sin(a); if (f < -.12) continue; const y = base - q.course * hh - lift, a0 = a - TAU / 52 * .9, a1 = a + TAU / 52 * .9, X0 = W / 2 + Math.cos(a0) * r, X1 = W / 2 + Math.cos(a1) * r, Y0 = y + Math.sin(a0) * r * tilt, Y1 = y + Math.sin(a1) * r * tilt, sun = royal ? clamp(.5 + .62 * Math.cos(a - Math.PI / 2 - lamp), .16, 1) : .86, dim = pick < 0 || pick === q.b ? 1 : .34;
      x.globalAlpha = dim; x.fillStyle = sun > .84 ? mix(tone[q.b], [255, 246, 220], (sun - .84) * 1.5) : mix(tone[q.b], theme === "dark" ? [10, 8, 34] : [60, 34, 14], Math.max(0, .84 - sun) * (theme === "dark" ? 1.15 : .72)); x.beginPath(); x.moveTo(X0, Y0); x.lineTo(X1, Y1); x.lineTo(X1, Y1 - hh * .84); x.lineTo(X0, Y0 - hh * .84); x.fill(); }
    x.globalAlpha = 1; books.forEach((_, b) => { const end = b < 4 ? starts[b + 1] : courses; spots.push({ y: base - (starts[b] + end) / 2 * hh - b * free / 4, x: W / 2 - R * 1.24 }); }); onSpots?.(spots);
    // The lid of the top course of every part, so an opened tower shows its thickness.
    books.forEach((_, b) => { if (b < 4 && apart < .05) return; const end = b < 4 ? starts[b + 1] : courses, r = R * (1 - end * .0036), y = base - end * hh - b * free / 4 + 1; x.globalAlpha = pick < 0 || pick === b ? 1 : .34; x.strokeStyle = mix(tone[b], theme === "dark" ? [10, 8, 34] : [60, 34, 14], .28); x.lineWidth = Math.max(3, R * .09); x.beginPath(); x.ellipse(W / 2, y, r * .95, r * .95 * tilt, 0, 0, TAU); x.stroke(); }); x.globalAlpha = 1;
    return !calm && (drag || Math.abs(vel) > .0004 || apart !== want);
  });
  const down = e => { drag = { x: e.clientX, spin }; canvas.setPointerCapture(e.pointerId); }, move = e => { if (!drag) return; const next = drag.spin - (e.clientX - drag.x) * .009; vel = next - spin; spin = next; L.wake(); }, up = () => { drag = null; if (calm) vel = 0; L.wake(); };
  canvas.addEventListener("pointerdown", down); canvas.addEventListener("pointermove", move); canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up);
  const ro = new ResizeObserver(() => { if (S.fit()) L.wake(); }); ro.observe(canvas); if (S.fit()) L.wake();
  return { set(o) { want = o.apart ? 1 : 0; pick = o.pick; if (o.apart && !calm) vel = .012; L.wake(); }, stop() { L.stop(); ro.disconnect(); canvas.removeEventListener("pointerdown", down); canvas.removeEventListener("pointermove", move); canvas.removeEventListener("pointerup", up); canvas.removeEventListener("pointercancel", up); } };
}

// ─── the river of numbers: the width of a stream is the number of hints of that year. Wiggle layout, as in the source ───
// A press anywhere on the river takes the closest stream, so a thin stream has a full target too.
export function riverPick(bands, x, y) {
  let best = null, far = 30;
  bands.forEach(b => { const n = b.edge.length - 1, t = clamp((x - b.at(0)) / (b.at(n) - b.at(0)) * n, 0, n), i = Math.min(n - 1, Math.floor(t)), k = (t - i) ** 2 * (3 - 2 * (t - i)), [a, c] = [0, 1].map(q => b.edge[i][q] + (b.edge[i + 1][q] - b.edge[i][q]) * k), d = y < a ? a - y : y > c ? y - c : -Math.min(9, c - a); if (d < far) { far = d; best = b.key; } });
  return best;
}
export function riverPaths(numbers, w, h, pad = 24) {
  const keys = Object.keys(numbers), n = numbers[keys[0]].length, sum = k => numbers[k].reduce((a, b) => a + b, 0), peak = k => numbers[k].indexOf(Math.max(...numbers[k]));
  const byPeak = [...keys].sort((a, b) => peak(a) - peak(b)), tops = [], lows = []; let ta = 0, tb = 0; byPeak.forEach(k => { if (ta < tb) { ta += sum(k); tops.push(k); } else { tb += sum(k); lows.push(k); } }); const order = [...lows.reverse(), ...tops];
  const y = []; let s = 0; // least movement of the streams between years
  for (let j = 0; j < n; j++) { if (j) { let s1 = 0, s2 = 0; order.forEach((k, i) => { const now = numbers[k][j], was = numbers[k][j - 1]; let s3 = (now - was) / 2; for (let q = 0; q < i; q++) s3 += numbers[order[q]][j] - numbers[order[q]][j - 1]; s1 += now; s2 += s3 * now; }); if (s1) s -= s2 / s1; } y.push(s); }
  const band = {}, run = [...y]; order.forEach(k => { band[k] = numbers[k].map((v, j) => { const a = run[j]; run[j] += v; return [a, run[j]]; }); });
  const lo = Math.min(...y), hi = Math.max(...run), X = j => pad + (w - pad * 2) * j / (n - 1), Y = v => h - 2 - (v - lo) / (hi - lo) * (h - 4);
  const curve = pts => pts.map((p, i) => { if (!i) return `${p[0]},${p[1]}`; const q = pts[i - 1], m = (q[0] + p[0]) / 2; return `C${m},${q[1]} ${m},${p[1]} ${p[0]},${p[1]}`; }).join("");
  return order.map(k => { const up = band[k].map(([, b], j) => [X(j), Y(b)]), down = band[k].map(([a], j) => [X(j), Y(a)]).reverse(), j = peak(k), [a, b] = band[k][j], tall = Y(a) - Y(b), s = Math.min(w < 700 ? 27 : 38, 13 + tall * .2), half = String(k).length * s * .31 + 5; return { key: k, d: `M${curve(up)}L${curve(down)}Z`, x: clamp(X(j), pad + half, w - pad - half), y: (Y(a) + Y(b)) / 2, tall, s, peak: j, at: X, edge: band[k].map(([p, q]) => [Y(q), Y(p)]) }; });
}
