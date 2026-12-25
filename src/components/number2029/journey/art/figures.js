// Seven methods, each in the shape of its own rule. רגיל: a letter is as large as its value. מסתתר: letters stand at the height of their
// value and the stone is the step between neighbours. אתבש: the alphabet is one ribbon folded in half. אלבם: the alphabet is a wheel.
// מילוי: the rest of a letter's name hangs from it. קדמי (shown as משולש): a letter stands on all the letters before it. גדול: only a final letter grows.
import { sheet, loop, ease, clamp, lerp, text, glow, glyph, morph, ready, facetBar, bead, goldFill, HEX, TAU, rgba, wide, NIGHT } from "./letters.js";

const ABC = [..."אבגדהוזחטיכלמנסעפצקרשת"], FIN = { ך: "כ", ם: "מ", ן: "נ", ף: "פ", ץ: "צ" };
export const place = (c) => ABC.indexOf(FIN[c] || c);
export const partner = (k, c) => ABC[k === "אתבש" ? 21 - place(c) : (place(c) + 11) % 22];
const say = (n) => n.toLocaleString("en"), DOT = [0, 6.5];

function stroke(x, pts, c, w, dash) {
  x.save(); x.strokeStyle = c; x.lineWidth = w; x.lineCap = "round"; if (dash) x.setLineDash(dash);
  x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.stroke(); x.restore();
}
// Words stand in lines, right to left, in the arrangement that lets the letters be largest. size(rows) returns the largest unit that fits.
function arrange(words, size) {
  let best = null;
  for (let per = words.length; per >= 1; per--) {
    const rows = [];
    for (let i = 0; i < words.length; i += per) rows.push(words.slice(i, i + per));
    const z = size(rows);
    if (!best || z > best.z * 1.04 || (rows.length === best.rows.length && z >= best.z * 0.98)) best = { z, rows };
  }
  return best;
}
// A letter larger than the shared ones is cut at its own size, of gold or of a stone, so it stays sharp.
const LARGE = new Map();
function large(x, ch, stone, px, py, z, full, a = 1) {
  if (a <= 0) return;
  const d = Math.min(devicePixelRatio || 1, 2.5), q = Math.ceil((full * d) / 40) * 40;
  if (q <= 160) { glyph(x, ch, stone, px, py, z, { a }); return; }
  const id = ch + stone + q;
  if (!LARGE.has(id)) {
    const s = Math.ceil(q * 1.36), w = Math.ceil(q * wide(ch) + q * 0.36), board = () => { const c = document.createElement("canvas"); c.width = w; c.height = s; const o = c.getContext("2d"); o.font = `700 ${q}px Rubik`; o.textAlign = "center"; o.direction = "rtl"; o.lineJoin = "round"; return [c, o]; };
    const [c, o] = board(), [face, f] = board();
    o.lineWidth = q * (stone === "gold" ? 0.04 : 0.062); o.strokeStyle = NIGHT.deep; o.strokeText(ch, w / 2, s * 0.76);
    if (stone !== "gold") { o.lineWidth = q * 0.036; o.strokeStyle = goldFill(o, s * 0.2, s * 0.86); o.strokeText(ch, w / 2, s * 0.76); }
    f.fillText(ch, w / 2, s * 0.76); f.globalCompositeOperation = "source-in";
    if (stone === "gold") { f.fillStyle = goldFill(f, s * 0.2, s * 0.86); f.fillRect(0, 0, w, s); }
    else { const [slab, b] = board(), h = q * 0.34; b.translate(w / 2, s / 2); b.rotate(-0.42); for (let k = -3; k <= 3; k++) facetBar(b, stone, -s, s, k * h, h); f.drawImage(slab, 0, 0); }
    o.drawImage(face, 0, 0);
    if (LARGE.size > 24) LARGE.clear();
    LARGE.set(id, c);
  }
  const c = LARGE.get(id), k = z / q;
  x.save(); x.globalAlpha *= a; x.drawImage(c, px - (c.width * k) / 2, py - (c.height * k) / 2, c.width * k, c.height * k); x.restore();
}
const total = (x, G, n) => {
  if (n <= 0) return;
  stroke(x, [[G.W / 2 - 62, G.H - 52], [G.W / 2 + 62, G.H - 52]], rgba("#ffdf9a", 0.5), 2.4, [0, 6]);
  text(x, say(n), G.W / 2, G.H - 26, 32, { w: 700 });
};
const beat = (n) => Math.min(0.42, 3 / n);

const FIGURE = {
  רגיל: {
    lay(s, W, H) {
      const w = W > 560 ? W * 0.76 : W - 24, h = H - 98, words = byWord(s);
      const cell = (g, k) => Math.max(Math.sqrt(g.v) * k * wide(g.c), String(g.v).length * 9) + 9, tall = (r, k) => Math.max(...r.flat().map((g) => Math.sqrt(g.v))) * k * 0.66 + 34;
      const fits = (rows, k) => rows.every((r) => r.reduce((a, l) => a + l.reduce((b, g) => b + cell(g, k), 0), 0) + (r.length - 1) * 16 <= w) && rows.reduce((a, r) => a + tall(r, k), 0) <= h;
      const most = (Math.min(W * 0.62, H * 0.66)) / Math.sqrt(Math.max(...s.groups.map((g) => g.v)));
      const { z: k, rows } = arrange(words, (r) => { let a = 0, b = most; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (fits(r, m)) a = m; else b = m; } return a; });
      const P = [];
      let y = (h - rows.reduce((a, r) => a + tall(r, k), 0)) / 2 + 6;
      for (const r of rows) {
        const t = tall(r, k);
        let e = W / 2 + (r.reduce((a, l) => a + l.reduce((b, g) => b + cell(g, k), 0), 0) + (r.length - 1) * 16) / 2;
        for (const l of r) { for (const g of l) { const c = cell(g, k); P[s.groups.indexOf(g)] = { x: e - c / 2, y: y + t - 30, z: Math.max(13, Math.sqrt(g.v) * k) }; e -= c; } e -= 16; }
        y += t;
      }
      const same = Math.min(56, ...rows.map((r) => (w / (r.flat().length + r.length)) * 1.2));
      return { P, w, same, wait: 0.35 };
    },
    end: (s) => 0.35 + s.groups.length * beat(s.groups.length) + 0.9,
    paint(x, s, G, t, hit) {
      const { W, H, P, w } = G, n = s.groups.length, b = beat(n), u = Math.min(w, 420) / s.total;
      glow(x, W / 2, H * 0.42, Math.min(W, H) * 0.62, HEX.ragil, 0.15);
      let e = W / 2 + (u * s.total) / 2, sum = 0;
      s.groups.forEach((g, i) => {
        const p = P[i], k = ease(clamp((t - G.wait - i * b) / 0.7, 0, 1)), z = lerp(G.same, p.z, k), len = g.v * u;
        large(x, g.c, "gold", p.x, p.y - z * 0.352, z, p.z);
        x.globalAlpha = k; text(x, say(g.v), p.x, p.y + 15, 16, { w: 600 }); x.globalAlpha = 1;
        if (k > 0) facetBar(x, "ragil", e - len * k + (len > 5 ? 1.2 : 0.4), e - (len > 5 ? 1.2 : 0.4), H - 72, 14);
        e -= len; sum += g.v * k;
        hit(p.x, p.y - p.z * 0.3, Math.max(24, p.z * 0.42), g.c, `הערך שלה הוא ${say(g.v)}, מתוך ${say(s.total)}`);
      });
      total(x, G, Math.round(sum));
    },
  },
  מסתתר: {
    lay(s, W, H) {
      const n = s.groups.length, w = W > 560 ? W * 0.76 : W - 16, col = Math.min(w / (n + (s.words.length - 1) * 0.5), 104), roomy = col >= 74;
      const z = clamp(col * 0.62, 17, 54), top = z / 2 + 12, floor = H - (roomy ? 98 : col < 27 ? 112 : 106), most = Math.max(...s.groups.map((g) => g.base));
      let e = W / 2 + (col * (n + (s.words.length - 1) * 0.5)) / 2, last = 0;
      const P = s.groups.map((g) => { if (g.w !== last) { e -= col * 0.5; last = g.w; } const p = { x: e - col / 2, y: floor - (g.base / most) * (floor - top) }; e -= col; return p; });
      return { P, z, col, roomy, floor, wait: 0.9 };
    },
    end: (s) => 0.9 + s.gaps.length * beat(s.gaps.length || 1) + 0.7,
    paint(x, s, G, t, hit) {
      const { W, H, P, z, col, roomy, floor } = G, b = beat(s.gaps.length || 1), up = ease(clamp(t / 0.9, 0, 1)), y = (p) => lerp(floor, p.y, up), thick = clamp(col * 0.24, 7, 22);
      glow(x, W / 2, H * 0.42, Math.min(W, H) * 0.62, HEX.mist, 0.16);
      let sum = 0;
      s.gaps.forEach((g, i) => {
        const k = ease(clamp((t - G.wait - i * b) / 0.55, 0, 1));
        if (k <= 0) return;
        const A = P[g.a], B = P[g.b], mx = (A.x + B.x) / 2, end = lerp(A.y, B.y, k), lo = Math.max(A.y, end), hi = Math.min(A.y, end), v = Math.round(g.v * k);
        const r = z * 0.42;
        stroke(x, [[A.x - r, A.y], [mx, A.y]], rgba("#ffdf9a", 0.55 * k), 1.4); stroke(x, [[mx, B.y], [B.x + r, B.y]], rgba("#ffdf9a", 0.55 * k), 1.4);
        x.save(); x.translate(mx, hi); x.rotate(Math.PI / 2); facetBar(x, "mist", 0, Math.max(3, lo - hi), -thick / 2, thick); x.restore();
        x.globalAlpha = k;
        if (!roomy) { stroke(x, [[mx, Math.max(A.y, B.y) + 8], [mx, floor + z / 2 + 4]], rgba(HEX.mist, 0.35), 1.2, [0, 5]); text(x, say(v), mx, floor + z / 2 + (col < 27 && i % 2 ? 29 : 13), 14, { w: 600, c: "#e3c4ff" }); }
        else if (Math.abs(A.y - B.y) > 44) text(x, say(v), mx - thick / 2 - 27, (A.y + B.y) / 2, 23, { w: 600, c: "#e3c4ff" });
        else text(x, say(v), mx, Math.max(A.y, B.y) + 24, 23, { w: 600, c: "#e3c4ff" });
        x.globalAlpha = 1;
        sum += g.v * k;
        const a = s.groups[g.a], c = s.groups[g.b];
        hit(mx, (A.y + B.y) / 2, Math.max(22, col * 0.3), `${a.c} מול ${c.c}`, `${Math.max(a.base, c.base)} פחות ${Math.min(a.base, c.base)}, ההפרש הוא ${say(g.v)}`, Math.abs(A.y - B.y) / 2);
      });
      s.groups.forEach((g, i) => { glyph(x, g.c, "gold", P[i].x, y(P[i]), z); hit(P[i].x, P[i].y, Math.max(22, z * 0.45), g.c, `עומדת בגובה ${say(g.base)}`); });
      total(x, G, Math.round(sum));
    },
  },
};

// The letters of the expression, each above the letter it became.
function results(s, W, top, H) {
  const w = W > 560 ? W * 0.76 : W - 16, words = byWord(s), h = H - 62 - top;
  const { z, rows } = arrange(words, (r) => Math.min(...r.map((q) => w / units(q) / 0.98), h / r.length / 2.2, 52)), P = [], cell = Math.min(z * 1.5, ...rows.map((r) => w / units(r)));
  let y = top + (h - rows.length * z * 2.2) / 2;
  for (const r of rows) {
    let e = W / 2 + (cell * units(r)) / 2;
    for (const l of r) { for (const g of l) { P[s.groups.indexOf(g)] = { x: e - cell / 2, y }; e -= cell; } e -= cell * 0.5; }
    y += z * 2.2;
  }
  return { P, z, cell };
}
function turned(x, s, G, t, hit, k) {
  const n = s.groups.length, b = beat(n), stone = s.m.s;
  let sum = 0;
  s.groups.forEach((g, i) => {
    const p = G.R.P[i], z = G.R.z, q = clamp((t - G.wait - i * b) / 0.6, 0, 1), dim = G.focus == null || G.focus === i ? 1 : 0.35;
    x.save(); x.globalAlpha = dim;
    glyph(x, g.from, "gold", p.x, p.y + z * 0.33, z * 0.62);
    if (q > 0) {
      const y = lerp(p.y + z * 0.33, p.y + z * 1.14, ease(q));
      x.drawImage(...fit(morph(g.from, g.c, q, stone), p.x, y, lerp(z * 0.62, z, ease(q))));
      x.globalAlpha = dim * clamp(q * 2 - 1, 0, 1);
      text(x, say(g.v), p.x, p.y + z * 1.93, clamp(z * 0.42, 13, 21), { w: 600, max: G.R.cell - 1 });
    }
    x.restore();
    sum += g.v * ease(q);
    hit(p.x, p.y + z, Math.max(22, G.R.cell * 0.48), `${g.from} הופכת ל${g.c}`, `הערך החדש הוא ${say(g.v)}`, z * 0.6, i);
  });
  total(x, G, Math.round(sum));
}
const fit = (img, px, py, size) => { const k = size / 104; return [img, px - (img.width * k) / 2, py - (img.height * k) / 2, img.width * k, img.height * k]; };
const byWord = (s) => s.words.map((_, w) => s.groups.filter((g) => g.w === w));
const units = (r, own = () => 1) => r.reduce((a, l) => a + l.reduce((b, g) => b + own(g), 0), 0) + (r.length - 1) * 0.5;
// Places for every letter of the rows, right to left. down(row) is the height a row takes.
function spread(s, rows, cell, W, top, down, own = () => 1) {
  const P = []; let y = top;
  for (const r of rows) {
    let e = W / 2 + (cell * units(r, own)) / 2;
    for (const l of r) { for (const g of l) { const c = cell * own(g); P[s.groups.indexOf(g)] = { x: e - c / 2, y }; e -= c; } e -= cell * 0.5; }
    y += down(r);
  }
  return P;
}

FIGURE.מילוי = {
  lay(s, W, H) {
    const w = W > 560 ? W * 0.76 : W - 16, h = H - 74, tall = (r) => 1.72 + (Math.max(...r.flat().map((g) => g.parts.length)) - 1) * 1.02;
    const { z, rows } = arrange(byWord(s), (r) => Math.min(...r.map((q) => w / units(q) / 0.98), h / r.reduce((a, q) => a + tall(q), 0), 62));
    const cell = Math.min(z * 1.62, ...rows.map((r) => w / units(r))), all = rows.reduce((a, r) => a + tall(r) * z, 0);
    return { z, cell, P: spread(s, rows, cell, W, 6 + (h - all) / 2, (r) => tall(r) * z), wait: 0.3 };
  },
  end: (s) => 0.3 + s.groups.length * beat(s.groups.length) + 1.5,
  paint(x, s, G, t, hit) {
    const { W, H, P, z, cell } = G, b = beat(s.groups.length); let sum = 0;
    glow(x, W / 2, H * 0.42, Math.min(W, H) * 0.62, HEX.miluy, 0.13);
    s.groups.forEach((g, i) => {
      const p = P[i], n = g.parts.length, y = (j) => p.y + z * (0.5 + j * 1.02);
      let v = 0;
      // Each letter of the name comes down out of the one above it.
      for (let j = n - 1; j >= 0; j--) {
        const k = j ? ease(clamp((t - G.wait - i * b - (j - 1) * 0.36) / 0.5, 0, 1)) : 1;
        v += g.parts[j].v * k;
        if (k <= 0) continue;
        if (j) stroke(x, [[p.x, lerp(y(j - 1), y(j), k) - z * 0.6], [p.x, lerp(y(j - 1), y(j), k) - z * 0.42]], rgba(HEX.miluy, 0.9 * k), clamp(z * 0.05, 1.6, 2.6), [0, 5]);
        glyph(x, j ? g.parts[j].c : g.c, j ? "miluy" : "gold", p.x, lerp(y(Math.max(0, j - 1)), y(j), k), z * 0.86, { a: Math.min(1, k * 2) });
      }
      text(x, say(Math.round(v)), p.x, y(n - 1) + z * 0.83, clamp(z * 0.4, 13, 21), { w: 600, max: cell - 1 });
      sum += v;
      hit(p.x, (y(0) + y(n - 1)) / 2, Math.max(22, cell * 0.48), `${g.c} נפתחת ל${g.text}`, `${g.parts.map((q) => q.v).join(" ועוד ")} הם ${say(g.v)}`, (y(n - 1) - y(0)) / 2);
    });
    total(x, G, Math.round(sum));
  },
};
FIGURE.קדמי = {
  lay(s, W, H) {
    const w = W > 560 ? W * 0.76 : W - 16, all = units(byWord(s)), cell = Math.min(w / all, 92), tight = cell < 44, floor = H - (tight ? 104 : 88), z = clamp(cell * 0.62, 18, 46);
    return { cell, tight, floor, z, step: (floor - z - 12) / 21, P: spread(s, [byWord(s)], cell, W, 0, () => 0), wait: 0.2 };
  },
  end: () => 3,
  paint(x, s, G, t, hit) {
    const { W, H, P, z, cell, tight, floor, step } = G, up = 22 * clamp((t - G.wait) / 2.3, 0, 1), open = G.focus == null ? null : s.groups[G.focus]; let sum = 0;
    glow(x, W / 2, H * 0.45, Math.min(W, H) * 0.62, HEX.mesh, 0.13);
    x.save(); if (open) x.globalAlpha = 0.07;
    stroke(x, [[P[0].x + cell / 2, floor + 5], [P.at(-1).x - cell / 2, floor + 5]], rgba("#ffdf9a", 0.6), 2.2, DOT);
    // All the towers rise together from א; each stops at its own letter.
    s.groups.forEach((g, i) => {
      const n = g.parts.length, now = Math.min(n, Math.floor(up)), px = P[i].x;
      let v = 0;
      g.parts.forEach((q, j) => { if (j >= now) return; v += q.v; if (j < n - 1) text(x, q.c, px, floor - step * (j + 0.5), clamp(step * 1.12, 11, 19), { w: 600, c: "#5fdcff", halo: 0 }); });
      const k = ease(clamp((up - n + 1) / 1.4, 0, 1));
      if (k > 0) glyph(x, g.c, "gold", px, floor - step * (n - 1) - z * 0.5 - (1 - k) * 16, z, { a: k });
      if (v) text(x, say(v), px, floor + (tight && i % 2 ? 35 : 19), tight ? 13.5 : 17, { w: 600 });
      sum += v;
      hit(px, floor - (step * (n - 1)) / 2 - z / 2, Math.max(tight ? 12 : 22, cell * 0.5), g.c, n > 1 ? `${n} אותיות, מא׳ ועד אליה, הן ${say(g.v)}` : `היא האות הראשונה, ולכן נשארת ${g.v}`, (step * (n - 1)) / 2 + z / 2, i);
    });
    x.restore();
    // One tower, opened to reading size.
    if (open) {
      const n = open.parts.length, per = n > 15 ? 6 : n > 8 ? 5 : 4, rows = Math.ceil(n / per), c = Math.min((Math.min(W, 460) - 28) / per, (H - 84) / rows / 1.12, 74), top = (H - 62 - rows * c * 1.12) / 2;
      open.parts.forEach((q, j) => {
        const row = Math.floor(j / per), many = Math.min(per, n - row * per), px = W / 2 + ((many - 1) / 2 - (j % per)) * c, py = top + (row + 0.38) * c * 1.12;
        glyph(x, q.c, j === n - 1 ? "gold" : "mesh", px, py, c * 0.62); text(x, say(q.v), px, py + c * 0.5, clamp(c * 0.27, 13, 17), { w: 600 });
      });
      sum = open.v;
    }
    total(x, G, Math.round(sum));
  },
};
FIGURE.גדול = {
  lay(s, W, H) {
    const w = W > 560 ? W * 0.76 : W - 20, h = H - 82, grew = (g) => g.v > g.base, own = (g) => (grew(g) ? 2.15 : 1), tall = (r) => (r.flat().some(grew) ? 3.05 : 1.75);
    const { z, rows } = arrange(byWord(s), (r) => Math.min(...r.map((q) => w / units(q, own) / 0.86), h / r.reduce((a, q) => a + tall(q), 0), 74));
    const cell = Math.min(z * 1.15, ...rows.map((r) => w / units(r, own))), all = rows.reduce((a, r) => a + tall(r) * z, 0);
    const P = spread(s, rows, cell, W, 4 + (h - all) / 2, (r) => tall(r) * z, own);
    rows.forEach((r) => r.flat().forEach((g) => { P[s.groups.indexOf(g)].y += (tall(r) - 0.92) * z; }));
    return { z, cell, P, wait: 0.5 };
  },
  end: () => 2.3,
  paint(x, s, G, t, hit) {
    const { W, H, P, z, cell } = G, k = ease(clamp((t - G.wait) / 1.6, 0, 1)); let sum = 0;
    s.groups.forEach((g, i) => { if (g.v > g.base) glow(x, P[i].x, P[i].y - z * 0.7, z * 1.9, HEX.gadol, 0.3 * k); });
    // The letters keep one base line; the final one grows from it.
    s.groups.forEach((g, i) => {
      const p = P[i], grew = g.v > g.base, q = grew ? lerp(z, z * 2.3, k) : z, py = p.y - q * 0.354, v = lerp(g.base, g.v, k), low = z * 0.38 + (/[ךןףץ]/.test(g.c) ? q * 0.2 : 0);
      large(x, g.c, "gold", p.x, py, q, z * 2.3, grew ? clamp(1.6 - k * 2.4, 0, 1) : 1);
      if (grew) large(x, g.c, "gadol", p.x, py, q, z * 2.3, clamp(k * 2.4 - 0.2, 0, 1));
      text(x, say(Math.round(v)), p.x, p.y + low, clamp(z * (grew ? 0.42 : 0.34), 13, 27), { w: 600, max: cell * (grew ? 2.1 : 1) - 1 });
      sum += v;
      hit(p.x, p.y - q * 0.3, Math.max(20, q * 0.45), g.c, grew ? `בסוף מילה היא ${say(g.v)} במקום ${say(g.base)}` : `נשארת ${say(g.v)}`);
    });
    total(x, G, Math.round(sum));
  },
};
// How far each pair of the alphabet is lit: by the letters already read, or by the one the reader touched.
function lit(s, G, t) {
  const on = new Map(), b = beat(s.groups.length);
  s.groups.forEach((g, i) => {
    if (G.focus != null && G.focus !== i) return;
    const q = ease(clamp((t - G.wait + 0.2 - i * b) / 0.45, 0, 1)), id = Math.min(place(g.from), place(g.c));
    if (q > 0) on.set(id, Math.max(on.get(id) || 0, q));
  });
  return on;
}

FIGURE.אתבש = {
  lay(s, W, H) {
    const w = Math.min(W - 20, W > 560 ? W * 0.72 : 460), high = clamp(H * 0.3, 112, 170), y0 = high * 0.24, y1 = high * 0.86;
    return { w: w - (y1 - y0) / 2 + 12, y0, y1, right: W / 2 + w / 2, R: results(s, W, high + 6, H), wait: 1.5 };
  },
  end: (s) => 1.5 + s.groups.length * beat(s.groups.length) + 0.7,
  paint(x, s, G, t, hit) {
    const { W, H, w, y0, y1, right } = G, st = w / 11, r = (y1 - y0) / 2, arc = Math.PI * r, turn = right - w + st / 2, slide = (1 - ease(clamp(t / 1.35, 0, 1))) * (11 * st + arc);
    glow(x, W / 2, (y0 + y1) / 2, Math.min(W, H) * 0.5, HEX.atbash, 0.1);
    // A place on the ribbon: along the top, round the fold, and back underneath.
    const on = (d) => { if (d < 10 * st) return [right - st / 2 - d, y0]; const q = (d - 10 * st) / arc; return q < 1 ? [turn - Math.sin(q * Math.PI) * r * 0.72, (y0 + y1) / 2 - Math.cos(q * Math.PI) * r] : [turn + (d - 10 * st - arc), y1]; };
    const line = []; for (let d = -st * 0.4; d <= 20 * st + arc + st * 0.4; d += 4) { const [a, b] = on(d); const q = clamp((d - 10 * st) / arc, 0, 1), n = q * Math.PI; line.push([a + Math.sin(n) * 19 * 0.72, b + Math.cos(n) * 19]); }
    stroke(x, line, rgba("#ffdf9a", 0.42), 2.1, DOT);
    const pairs = lit(s, G, t), z = Math.min(st * 0.86, 30);
    ABC.forEach((c, i) => {
      const id = Math.min(i, 21 - i), q = pairs.get(id) || 0, d = (i < 11 ? i * st : 10 * st + arc + (i - 11) * st) - slide;
      if (d < -st * 0.5) return;
      const [a, b] = on(d);
      if (q > 0 && i < 11) stroke(x, [[a, y0 + 16], [a, lerp(y0 + 16, y1 - 16, q)]], rgba(HEX.atbash, 0.9), 2.4);
      glyph(x, c, "gold", a, b, z, { a: 0.5 * (1 - q) }); glyph(x, c, "atbash", a, b, z * lerp(1, 1.22, q), { a: q });
      if (t > 1.4) hit(a, b, Math.max(14, st * 0.5), c, `מולה עומדת ${ABC[21 - i]}`, 10);
    });
    turned(x, s, G, t, hit);
  },
};
FIGURE.אלבם = {
  lay(s, W, H) {
    const R = clamp(H * 0.235, 82, 130);
    return { cy: R + 17, r: R, R: results(s, W, R * 2 + 36, H), wait: 1.3 };
  },
  end: (s) => 1.3 + s.groups.length * beat(s.groups.length) + 0.7,
  paint(x, s, G, t, hit) {
    const { W, H, cy, r } = G, spin = (1 - ease(clamp(t / 1.2, 0, 1))) * 2.6;
    const at = (i, q = r) => { const a = -Math.PI / 2 - (i * TAU) / 22 + spin; return [W / 2 + Math.cos(a) * q, cy + Math.sin(a) * q]; };
    glow(x, W / 2, cy, r * 1.7, HEX.albam, 0.12);
    x.save(); x.strokeStyle = rgba("#ffdf9a", 0.3); x.lineWidth = 2; x.lineCap = "round"; x.setLineDash(DOT); x.beginPath(); x.arc(W / 2, cy, r - 17, 0, TAU); x.stroke(); x.restore();
    const pairs = lit(s, G, t), z = r * 0.245;
    s.groups.forEach((g) => { const i = place(g.from), q = pairs.get(Math.min(i, (i + 11) % 22)); if (q) { const [a, b] = at(i, r - 15), [c, d] = at(i + 11, r - 15); stroke(x, [[a, b], [lerp(a, c, q), lerp(b, d, q)]], rgba(HEX.albam, 0.85), 2.2); } });
    ABC.forEach((c, i) => {
      const q = pairs.get(Math.min(i, (i + 11) % 22)) || 0, [a, b] = at(i);
      glyph(x, c, "gold", a, b, z, { a: 0.52 * (1 - q) }); glyph(x, c, "albam", a, b, z * lerp(1, 1.3, q), { a: q });
      if (t > 1.2) hit(a, b, 14, c, `ממול עומדת ${ABC[(i + 11) % 22]}`);
    });
    bead(x, W / 2, cy, 5.5);
    turned(x, s, G, t, hit);
  },
};

export async function create(host, { calm, onSay }) {
  await ready();
  const S = sheet(host), { c, x } = S;
  let cur = null, F = null, G = null, spots = [];
  const hit = (px, py, r, a, b, tall = 0, i = null) => spots.push({ px, py, r, a, b, tall, i });
  const lay = () => ({ ...F.lay(cur, S.W, S.H), W: S.W, H: S.H, focus: G?.focus ?? null });
  const L = loop(calm, (t) => {
    if (!cur || !G) return false;
    if (G.done) t = 99;
    x.clearRect(0, 0, G.W, G.H); spots = [];
    F.paint(x, cur, G, t, hit);
    if (t >= F.end(cur)) G.done = true;
    return !G.done;
  });
  const ro = new ResizeObserver(() => { if (S.fit() && cur) { const done = G?.done; G = lay(); G.done = done; L.wake(); } });
  ro.observe(host);
  c.addEventListener("click", (e) => {
    if (!G?.done) return;
    const near = spots.map((s) => ({ s, d: Math.hypot(e.offsetX - s.px, Math.max(0, Math.abs(e.offsetY - s.py) - s.tall)) })).filter(({ s, d }) => d <= s.r).sort((a, b) => a.d - b.d)[0]?.s;
    G.focus = near?.i != null && near.i !== G.focus ? near.i : null;
    if (near) onSay?.(near.a, near.b);
    L.wake();
  });
  return {
    show({ read }) {
      cur = read; F = FIGURE[read.k]; G = null;
      c.setAttribute("role", "img"); c.removeAttribute("aria-hidden");
      const parts = read.k === "מסתתר" ? read.gaps.map((g) => `${read.groups[g.a].c} מול ${read.groups[g.b].c} ${g.v}`) : read.groups.map((g) => (g.from ? `${g.from} הופכת ל${g.c} ${g.v}` : `${read.k === "מילוי" ? g.text : g.c} ${g.v}`));
      c.setAttribute("aria-label", `${read.phrase} ב${read.m.l}: ${parts.join(", ")}. יחד ${read.total}`);
      S.fit(); G = lay();
      L.restart();
    },
    destroy() { L.stop(); ro.disconnect(); host.replaceChildren(); },
  };
}
