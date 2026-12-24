// The 1,820 lights of the book: one for every time the Name is written in the Torah, in the order of the Torah.
// They rise out of the open book, become the number itself, and then stand as the tower: 26 in a course, 70 courses, none left over.
// Canvas 2D and plain arrays; nothing is downloaded but this file. Drawn only while something moves and the row is on the screen.
const TAU = Math.PI * 2, COURSE = 26, ROWS = 70;
export const BOOKS = ["בראשית", "שמות", "ויקרא", "במדבר", "דברים"];
// How many of the 1,820 are in each portion (walk.data.json, counted from the text; test/home-book-promo-2029.test.mjs keeps the two equal).
export const PORTIONS = "בראשית 36,נח 14,לך לך 30,וירא 26,חיי שרה 19,תולדות 14,ויצא 13,וישלח 1,וישב 11,מקץ 0,ויגש 0,ויחי 1|שמות 32,וארא 73,בא 60,בשלח 65,יתרו 33,משפטים 16,תרומה 1,תצוה 23,כי תשא 53,ויקהל 16,פקודי 26|ויקרא 59,צו 43,שמיני 29,תזריע 3,מצורע 15,אחרי מות 28,קדושים 27,אמור 77,בהר 8,בחוקותי 22|במדבר 25,נשא 36,בהעלותך 71,שלח 53,קרח 48,חקת 23,בלק 33,פנחס 41,מטות 48,מסעי 18|דברים 48,ואתחנן 88,עקב 93,ראה 85,שופטים 55,כי תצא 30,כי תבוא 74,ניצבים 34,וילך 19,האזינו 9,וזאת הברכה 15"
  .split("|").flatMap((book, b) => book.split(",").map(p => { const at = p.lastIndexOf(" "); return { name: p.slice(0, at), book: b, count: Number(p.slice(at + 1)) }; }));
export const LIGHTS = PORTIONS.flatMap((p, k) => Array.from({ length: p.count }, () => ({ portion: k, book: p.book })));
export const PER_BOOK = BOOKS.map((_, b) => LIGHTS.filter(l => l.book === b).length);

const TONES = {
  dark: { stones: ["#f7d58a", "#f0963a", "#e0564f", "#a06ff0", "#4f86ff"], low: .1, hot: "#fffbe9", ring: "#ffe2a0", glow: true },
  parchment: { stones: ["#a8701c", "#bd6426", "#a5412f", "#6b4d95", "#2a57ab"], low: .42, hot: "#fff3cf", ring: "#8a5c14", glow: false },
  light: { stones: ["#c2902a", "#d47c2c", "#c25741", "#6f55bb", "#2658cc"], low: .5, hot: "#fffdf4", ring: "#9a7220", glow: false },
};
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
const grain = i => (((i + 1) * 2654435761) >>> 0) / 4294967296;
const SHADES = 20;

/** Points that fill the written number, exactly as many as there are lights, from right to left. */
function numberPoints(width, tall, text) {
  const k = 3, c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true });
  let size = tall; g.font = `800 ${size}px Rubik,Arial,sans-serif`; size = Math.min(size, size * width / g.measureText(text).width);
  c.width = Math.ceil(width * k); c.height = Math.ceil(size * 1.3 * k); g.font = `800 ${size * k}px Rubik,Arial,sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.direction = "ltr"; g.fillText(text, c.width / 2, c.height * .52);
  const ink = g.getImageData(0, 0, c.width, c.height).data, at = d => { const out = []; for (let y = d / 2, r = 0; y < c.height; y += d * .866, r++) for (let x = (r % 2 ? d : d / 2); x < c.width; x += d) if (ink[((y | 0) * c.width + (x | 0)) * 4 + 3] > 130) out.push([x, y]); return out; };
  let low = 2, high = size * k * .2; for (let n = 0; n < 16; n++) { const d = (low + high) / 2; if (at(d).length >= LIGHTS.length) low = d; else high = d; }
  const all = at(low), extra = all.length - LIGHTS.length, kept = extra > 0 ? all.filter((_, i) => Math.floor((i + 1) * extra / all.length) === Math.floor(i * extra / all.length)) : all;
  return { step: low / k, high: c.height / k, points: kept.map(([x, y]) => [x / k - width / 2, y / k - c.height / k / 2]).sort((a, b) => b[0] - a[0] + (a[1] - b[1]) * .04) };
}

export function createLights(canvas, { light = "dark", calm = false, stage = 0, onSettled, onPick } = {}) {
  const g = canvas.getContext("2d"), n = LIGHTS.length, tone = TONES[light] || TONES.dark, base = tone.stones.map(rgb), hot = rgb(tone.hot);
  const styles = base.flatMap(c => Array.from({ length: SHADES }, (_, s) => { const v = s / (SHADES - 1), lit = mix(tone.low, 1, Math.min(1, v * 1.25)), white = Math.max(0, v - .7) * (tone.glow ? 1.9 : 1.1); return `rgb(${c.map((q, i) => Math.round(mix(q * lit, hot[i], white))).join(",")})`; }));
  const deep = base.map(c => `rgb(${c.map((q, i) => Math.round(mix(q * (tone.glow ? .16 : .34), [10, 14, 44][i], .3))).join(",")})`);
  const sparks = base.map(c => { const s = document.createElement("canvas"), h = s.getContext("2d"); s.width = s.height = 48; const r = h.createRadialGradient(24, 24, 0, 24, 24, 24); const stops = tone.glow ? [[0, hot, 1], [.18, c, .95], [.42, c, .26], [1, c, 0]] : [[0, hot, .9], [.2, c, 1], [.6, c, 1], [.74, c, 0]]; for (const [at, q, o] of stops) r.addColorStop(at, `rgba(${q},${o})`); h.fillStyle = r; h.fillRect(0, 0, 48, 48); return s; });
  const x = new Float32Array(n), y = new Float32Array(n), solid = new Float32Array(n), shown = new Float32Array(n), from = [0, 1, 2, 3].map(() => new Float32Array(n)), wait = new Float32Array(n);
  let W = 0, H = 0, cx = 0, foot = 0, tall = 0, radius = 0, rise = 0, digits = null, now = stage, clock = 0, since = 0, long = 1, turn = -.5, spin = 0, apart = 0, apartTo = 0, chosen = -1, book = -1, settled = true, seen = true, frame = 0, last = 0, drag = null, rest = 0, lit = 0;
  const course = i => Math.floor(i / COURSE), angleOf = i => (i % COURSE + (course(i) % 2) * .5) / COURSE * TAU + turn;
  const radiusAt = c => radius * (1 - c * .0021), topOf = (c, b) => foot - rise * (c + 1) - b * apart * rise * 3.1;
  function goal(i, out) {
    if (now === 0) { out[0] = cx + (grain(i) - .5) * radius * 2.6; out[1] = foot - 4 - grain(i + n) * 10; out[2] = 0; out[3] = 0; return; }
    if (now === 1) { const p = digits.points[i]; out[0] = cx + p[0]; out[1] = H * .37 + p[1]; out[2] = 0; out[3] = 1; return; }
    const c = course(i), a = angleOf(i), r = radiusAt(c); out[0] = cx + Math.cos(a) * r; out[1] = topOf(c, LIGHTS[i].book) + rise / 2 + Math.sin(a) * r * .2; out[2] = 1; out[3] = 1;
  }
  const spot = [0, 0, 0, 0];
  function place() {
    let still = true;
    for (let i = 0; i < n; i++) {
      goal(i, spot); const p = settled ? 1 : clamp((since - wait[i]) / long); if (p < 1) still = false;
      const k = ease(p), arc = Math.sin(Math.PI * k), side = grain(i * 3 + 7) - .5;
      if (now === 0) { x[i] = mix(from[0][i], spot[0], k); y[i] = mix(from[1][i], spot[1], k * k); }
      else { x[i] = mix(from[0][i], spot[0], k) + arc * side * W * (now === 1 ? .5 : .34); y[i] = mix(from[1][i], spot[1], k) - arc * H * (now === 1 ? .1 : .06) * (1 + side); }
      solid[i] = mix(from[2][i], spot[2], clamp(p * 1.6 - .6)); shown[i] = mix(from[3][i], spot[3], clamp(p * 5));
    }
    if (!settled && still) { settled = true; rest = 0; onSettled?.(now); }
  }
  const stoneAt = (i, a, c, t) => { const r = radiusAt(c), h = TAU / COURSE * .474, x1 = cx + Math.cos(a - h) * r, x2 = cx + Math.cos(a + h) * r, y1 = Math.sin(a - h) * r * .2, y2 = Math.sin(a + h) * r * .2; g.beginPath(); g.moveTo(x1, t + y1); g.lineTo(x2, t + y2); g.lineTo(x2, t + y2 + rise * .89); g.lineTo(x1, t + y1 + rise * .89); g.fill(); };
  function stones(front) {
    for (let i = 0; i < n; i++) {
      if (solid[i] < .98) continue; const a = angleOf(i), s = Math.sin(a); if (front ? s < -.08 : s >= -.08) continue;
      const c = course(i), b = LIGHTS[i].book, warm = Math.exp(-c / 13) * .22, quiet = book >= 0 && b !== book ? .62 : 1, key = Math.max(0, Math.cos(a - Math.PI * .34)), rim = Math.max(0, Math.cos(a - Math.PI * .97));
      // Cut stones, not bricks: the key light falls off round the tower, and each stone in its turn catches it.
      const spark = Math.pow(Math.max(0, Math.sin(clock * (.5 + grain(i + 3) * .8) + grain(i * 7) * TAU)), 26) * .5;
      let v = front ? (.1 + .6 * key * key + .24 * rim * rim + warm + (grain(i) - .5) * .3 * (.35 + key) + spark * (.3 + key)) * quiet : .06; if (b === book) v += .2;
      if (i === chosen) continue; g.fillStyle = styles[b * SHADES + clamp(Math.round(v * (SHADES - 1)), 0, SHADES - 1)]; stoneAt(i, a, c, topOf(c, b));
    }
  }
  const tops = [];
  function core() {
    tops.length = 0;
    // The dark inside of the tower, up to the last course that already stands.
    let up = 0; for (let c = 0; c < ROWS; c++) { let all = true; for (let i = c * COURSE; i < (c + 1) * COURSE; i++) if (solid[i] < .98) { all = false; break; } if (!all) break; up = c + 1; }
    let start = 0; for (let b = 0; b < 5; b++) { const end = start + Math.round(PER_BOOK[b] / COURSE), stop = Math.min(up, end); if (stop > start) { const r1 = radiusAt(start) * .95, r2 = radiusAt(stop) * .95, low = topOf(start, b) + rise, high = topOf(stop - 1, b); g.fillStyle = deep[b]; g.beginPath(); g.moveTo(cx - r1, low); g.lineTo(cx - r2, high); g.ellipse(cx, high, r2, r2 * .2, 0, Math.PI, 0, true); g.lineTo(cx + r1, low); g.ellipse(cx, low, r1, r1 * .2, 0, 0, Math.PI); g.fill(); tops.push([stop === end, high, r2 / .95]); } start = end; }
  }
  // A gold band closes each of the five books, and light stands in the open top.
  function crown() {
    g.lineWidth = Math.max(1.4, rise * .42); g.strokeStyle = tone.ring; tops.forEach(([whole, high, r], i) => { if (!whole) return; g.beginPath(); g.ellipse(cx, high - rise * .1, r * 1.012, r * .2024, 0, 0, Math.PI); g.stroke(); if (i === tops.length - 1 && tops.length === 5) { g.beginPath(); g.ellipse(cx, high - rise * .1, r * 1.012, r * .2024, 0, Math.PI, TAU); g.stroke(); } });
    if (tops.length < 5 || !tops[4][0]) { lit = 0; return; } lit = calm ? 1 : Math.min(1, lit + .02); const [, high, r] = tops[4], up = Math.min(high, H * .3), warm = tone.glow ? [255, 205, 122] : [255, 196, 92];
    if (tone.glow) g.globalCompositeOperation = "lighter";
    // Soft sides: the same light seven times, each a little narrower.
    for (let k = 0; k < 7; k++) { const w = .34 + k * .1, beam = g.createLinearGradient(0, high, 0, high - up * (1 - k * .06)); beam.addColorStop(0, `rgba(${warm},${(tone.glow ? .1 : .13) * lit})`); beam.addColorStop(.45, `rgba(${warm},${.035 * lit})`); beam.addColorStop(1, `rgba(${warm},0)`); g.fillStyle = beam; g.beginPath(); g.moveTo(cx - r * w, high); g.lineTo(cx - r * w * 1.7, high - up); g.lineTo(cx + r * w * 1.7, high - up); g.lineTo(cx + r * w, high); g.ellipse(cx, high, r * w, r * w * .2, 0, 0, Math.PI); g.fill(); }
    const well = g.createRadialGradient(cx, high, 0, cx, high, r * .9); well.addColorStop(0, `rgba(${hot},${.95 * lit})`); well.addColorStop(.4, `rgba(${warm},${.8 * lit})`); well.addColorStop(1, `rgba(${warm},0)`); g.save(); g.translate(0, high * .8); g.scale(1, .2); g.fillStyle = well; g.fillRect(cx - r, high - r, r * 2, r * 2); g.restore(); g.globalCompositeOperation = "source-over";
  }
  function draw() {
    g.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0); g.clearRect(0, 0, W, H); place();
    if (now >= 2) { stones(false); core(); stones(true); crown(); }
    const many = digits.step, wide = clamp(many * (tone.glow ? 2.7 : 1.5), 4, 14); if (tone.glow) g.globalCompositeOperation = "lighter";
    for (let i = 0; i < n; i++) {
      const s = solid[i]; if (s >= .98 || shown[i] < .02) continue; const pulse = now === 1 && settled && !calm ? .8 + .2 * Math.sin(clock * 1.7 + grain(i) * 20) : 1, d = wide * (1 - s * .4);
      g.globalAlpha = shown[i] * pulse * (1 - s * .5); g.drawImage(sparks[LIGHTS[i].book], x[i] - d / 2, y[i] - d / 2, d, d);
    }
    g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
    if (chosen >= 0 && now >= 2 && solid[chosen] > .98) {
      const a = angleOf(chosen), c = course(chosen), t = topOf(c, LIGHTS[chosen].book), px = cx + Math.cos(a) * radiusAt(c), py = t + rise / 2 + Math.sin(a) * radiusAt(c) * .2, r = 34; if (Math.sin(a) > -.08) {
        const halo = g.createRadialGradient(px, py, 0, px, py, r); halo.addColorStop(0, `rgba(${hot},.95)`); halo.addColorStop(.25, `rgba(${hot},.4)`); halo.addColorStop(1, `rgba(${hot},0)`); g.fillStyle = halo; g.fillRect(px - r, py - r, r * 2, r * 2); g.fillStyle = tone.hot; g.save(); g.shadowColor = tone.hot; g.shadowBlur = 12; stoneAt(chosen, a, c, t - 1); g.restore(); }
    }
  }
  function step(time) {
    frame = 0; const dt = Math.min(.05, (time - last) / 1000 || 0); last = time; clock += dt; since += dt; rest += dt; let more = !settled;
    if (Math.abs(apartTo - apart) > .002) { apart += (apartTo - apart) * Math.min(1, dt * 4); more = true; } else apart = apartTo;
    if (now >= 2 && !drag) { if (Math.abs(spin) > .01) { turn += spin * dt; spin *= Math.pow(.12, dt); more = true; } else if (!calm && chosen < 0 && rest < 14) { turn += dt * .16; more = true; } }
    if (now === 1 && !calm && rest < 14) more = true;
    draw(); if (more || drag) ask();
  }
  const ask = () => { if (!frame && seen && !document.hidden) { if (!last || performance.now() - last > 200) last = performance.now(); frame = requestAnimationFrame(step); } };
  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; const sharp = Math.min(window.devicePixelRatio || 1, 2); W = w; H = h; canvas.width = Math.round(w * sharp); canvas.height = Math.round(h * sharp);
    cx = w / 2; foot = h * .86; tall = h * .665; rise = tall / ROWS; radius = Math.min(tall * .215, w * .22); digits = numberPoints(Math.min(w * .9, 620), h * .4, "1,820"); if (settled) place(); ask();
  }
  function to(next, quick) {
    if (next === now && !quick) return; if (!W) size(); for (let i = 0; i < n; i++) { from[0][i] = x[i]; from[1][i] = y[i]; from[2][i] = solid[i]; from[3][i] = shown[i]; }
    // Out of the closed book every light starts from the gutter.
    if (now === 0) for (let i = 0; i < n; i++) { from[0][i] = cx + (grain(i) - .5) * radius * 2.6; from[1][i] = foot - 2; from[3][i] = 0; }
    // The lid opens first; only then does anything leave the book.
    const lid = now === 0 && !calm ? (next === 1 ? .25 : 1.05) : 0;
    now = next; since = 0; last = 0; chosen = -1; book = -1; apartTo = 0; settled = Boolean(calm || quick); long = next === 1 ? 1.15 : next === 2 ? .8 : .7;
    for (let i = 0; i < n; i++) wait[i] = lid + (next === 1 ? .5 + grain(i) * 1.25 : next === 2 ? course(i) / ROWS * 1.9 + grain(i) * .25 : grain(i) * .3);
    ask(); if (settled) onSettled?.(now);
  }
  const local = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  function pick([px, py]) {
    let best = -1, near = 26 ** 2; for (let i = 0; i < n; i++) { const a = angleOf(i); if (Math.sin(a) < 0) continue; const c = course(i), r = radiusAt(c), dx = cx + Math.cos(a) * r - px, dy = (topOf(c, LIGHTS[i].book) + rise / 2 + Math.sin(a) * r * .2 - py) * 2, d = dx * dx + dy * dy; if (d < near) { near = d; best = i; } } return best;
  }
  const down = e => { if (now < 2) return; const p = local(e); drag = { x: p[0], p, far: 0, turn, t: performance.now() }; canvas.setPointerCapture?.(e.pointerId); ask(); };
  const move = e => { if (!drag) return; const p = local(e), dx = p[0] - drag.x; drag.far = Math.max(drag.far, Math.abs(dx)); const next = drag.turn - dx / radius * .8; spin = (next - turn) * 30; turn = next; ask(); };
  const up = e => { const d = drag; drag = null; rest = 0; if (!d) return; if (d.far < 7) { spin = 0; const i = pick(local(e)); if (i >= 0) { chosen = i; onPick?.(i); } } spin = clamp(spin, -5, 5); ask(); }, off = () => { drag = null; };
  for (const [name, f] of [["pointerdown", down], ["pointermove", move], ["pointerup", up], ["pointercancel", off]]) canvas.addEventListener(name, f);
  const wake = () => { last = 0; ask(); }, watch = new ResizeObserver(size), eye = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) { rest = 0; wake(); } }); watch.observe(canvas); eye.observe(canvas); document.addEventListener("visibilitychange", wake); size();
  return { to, stones: n,
    /** One of the five books: its part of the tower is lifted free and lit; -1 closes the tower again. */
    book(b) { book = b; apartTo = b >= 0 ? 1 : 0; chosen = -1; rest = 0; wake(); },
    choose(i) { chosen = i; if (i >= 0 && !drag) { const want = Math.PI / 2, a = angleOf(i); if (Math.sin(a) < .3) turn += want - a; } wake(); },
    stop() { cancelAnimationFrame(frame); frame = -1; watch.disconnect(); eye.disconnect(); document.removeEventListener("visibilitychange", wake); for (const [name, f] of [["pointerdown", down], ["pointermove", move], ["pointerup", up], ["pointercancel", off]]) canvas.removeEventListener(name, f); } };
}
