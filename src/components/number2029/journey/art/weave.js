// The weave. Every letter is a thread, as wide as its value allows, and all of them pass through one number.
import {
  NIGHT,
  bench,
  lines,
  units,
  opened,
  gapMarks,
  wide,
  glyph,
  travel,
  twoSides,
  stay,
  isTurn,
  upto,
  plate,
  text,
  wave,
  clamp,
  lerp,
  ease,
  rgba,
  HEX,
  glow,
  bead,
  TAU,
  put,
  morph,
} from "./letters.js";
function thread(x, a, b, w, h, k, o) {
  if (k <= 0) return;
  const n = 34,
    at = (q) => {
      const e = q * q * (3 - 2 * q),
        v = o.v;
      return [lerp(a.x, b.x, v ? e : lerp(e, q, 0.2)) + Math.sin(q * Math.PI * 2) * o.s, lerp(a.y, b.y, q)];
    };
  for (const [c, m] of [
    [rgba(NIGHT.deep, 0.9), w + 3],
    [rgba(h, 0.95), w],
    ["rgba(255,255,255,.35)", Math.max(0.5, w * 0.22)],
  ]) {
    x.strokeStyle = c;
    x.lineWidth = m;
    x.lineCap = "butt";
    x.lineJoin = "round";
    x.beginPath();
    for (let i = 0; i <= n * k; i++) {
      const p = at(i / n);
      i ? x.lineTo(...p) : x.moveTo(...p);
    }
    x.stroke();
  }
}
const spell = (U) =>
  U.fan || U.word || U.gaps.length
    ? U
    : {
        ...U,
        flat: true,
        list: U.list.flatMap((g, i) => [
          { ...g, of: i, p: 0 },
          ...(g.tail || g.from ? [] : g.more.map((m, j) => ({ c: m.c, v: m.v, w: g.w, stone: m.s, more: [], of: i, p: j + 1 }))),
        ]),
      };
function lay(sc, W, H) {
  const w = Math.min(W - 26, 880),
    off = (W - w) / 2,
    G = { cx: W / 2, cy: H * 0.5, r: Math.min(52, W * 0.125) },
    row = (U, y, up, max) => {
      if (U.fan || U.word) {
        const n = U.list.length,
          two = n > 3,
          P = U.list.map((_, i) => ({
            x: W / 2 + w * (0.5 - (i + 0.5) / n),
            y: y + (two ? (i % 2 ? (up ? -H * 0.05 : H * 0.085) : up ? H * 0.035 : -H * 0.02) : 0),
          })),
          z = U.word ? Math.min(22, W * 0.05) : 18,
          cell = (w / n) * (two ? 1.55 : 0.94);
        P.forEach((p) => (p.x = clamp(p.x, cell / 2 + 8, W - cell / 2 - 8)));
        return { U, P, z, fan: true, cell };
      }
      let q = lines(U, w, max, { h: max * 1.2, lead: 1.18, pad: U.flat ? 0.02 : 0.12 });
      if (q.z < 14) q = lines(U, w, max, { h: H * 0.27, lead: 1.18, pad: U.flat ? 0.02 : 0.12 });
      q.U = U;
      q.P.forEach((p) => {
        p.x += off;
        p.y = y + (up ? -1 : 1) * 0 + (p.row - (q.rows - 1) / 2) * q.z * 1.18;
      });
      return q;
    };
  const top = H * 0.15,
    bot = H * 0.84,
    z = Math.min(58, W * 0.13);
  if (isTurn(sc)) {
    const base = (U) => row({ ...U, list: U.list.map((g) => ({ ...g, c: g.from || g.c })), gaps: [] }, top, 1, z);
    G.B = { a: base(sc.B), b: row(spell(sc.B), bot, 0, z) };
    if (sc.A) G.A = { a: base(sc.A), b: row(spell(sc.A), bot, 0, z) };
  } else {
    if (sc.A) G.a = row(sc.A, top, 1, z);
    G.b = row(sc.B.fan || sc.B.s.k === "רגיל" ? sc.B : spell(sc.B), bot, 0, z);
  }
  return G;
}
const width = (v, T, W) => clamp(Math.sqrt(v / T) * W * 0.045, 1.5, 15);
function paint(x, G, t, { sc, W, H, hit }) {
  const T = sc.v || 1,
    gate = (i, n, up) => {
      const a = (n > 1 ? i / (n - 1) - 0.5 : 0) * 1.9;
      return { x: G.cx - Math.sin(a) * G.r * 0.86, y: G.cy + (up ? -1 : 1) * Math.cos(a) * G.r * 0.86 };
    };
  glow(x, G.cx, G.cy, G.r * 3.2, "#d08a35", 0.34);
  const tag = (q, i, k, U) => {
    const g = q.U.list[i],
      p = q.P[i];
    if (q.fan) {
      x.save();
      x.globalAlpha = k;
      text(x, g.c, p.x, p.y, q.z, { max: q.cell, c: g.stone === "gold" ? undefined : HEX[g.stone] });
      x.restore();
      if (k > 0.9) hit(p.x, p.y, 26, g.item ? sc.api.item({ phrase: g.item.phrase, k: g.item.k }) : sc.api.say(q.U, i));
      return;
    }
    glyph(x, g.c, g.stone, p.x, p.y, q.z, { a: k, k: g.p ? 0.86 : 1 });
    if (k > 0.9) hit(p.x, p.y, q.z * 0.6, sc.api.say(U || q.U, g.of ?? i));
  };
  let n;
  if (isTurn(sc)) {
    const { U, at, u } = stay(sc, t),
      L = sc.A && U === sc.A ? G.A : G.B,
      m = L.b.U.list.length,
      A = L.a.P,
      N = U.list.length;
    U.list.forEach((g, i) =>
      thread(x, { x: A[i].x, y: A[i].y + L.a.z * 0.42 }, gate(i, N, 1), width(g.base, T, W), g.from ? HEX[g.stone] : HEX.ragil, 1, { s: 0 }),
    );
    L.b.U.list.forEach((g, j) => {
      const i = g.of ?? j,
        k = clamp(at(i) * 1.25 - (g.p || 0) * 0.06, 0, 1);
      thread(
        x,
        gate(j, m, 0),
        { x: L.b.P[j].x, y: L.b.P[j].y - L.b.z * 0.45 },
        width(g.v || g.base, T, W),
        g.stone === "gold" ? HEX.ragil : HEX[g.stone],
        k,
        { s: 0 },
      );
    });
    L.a.U.list.forEach((g, i) => {
      glyph(x, g.c, "gold", A[i].x, A[i].y, L.a.z);
      hit(A[i].x, A[i].y, L.a.z * 0.6, sc.api.say(U, i));
    });
    L.b.U.list.forEach((g, j) => tag(L.b, j, clamp(at(g.of ?? j) * 3 - 2 - (g.p || 0) * 0.1, 0, 1) * (U.gaps.length ? 0.9 : 1), U));
    if (U.gaps.length) gapMarks(x, U, L.b.P, L.b.z * 0.92, at, hit, sc.api);
    n = t >= 1 ? sc.v : t <= 0 ? sc.fromV : upto(U, at);
  } else {
    const { ga, gb, go } = twoSides(sc, t);
    if (G.a)
      G.a.U.list.forEach((g, i) => {
        const p = G.a.P[i],
          b = gate(i, G.a.U.list.length, 1);
        thread(
          x,
          { x: p.x, y: p.y + G.a.z * 0.42 },
          b,
          width(g.v, T, W),
          g.stone === "gold" ? HEX.ragil : HEX[g.stone],
          go ? Math.max(0.02, ga(i)) : 1,
          { s: 0 },
        );
        tag(G.a, i, 1);
      });
    G.b.U.list.forEach((g, i) => {
      const p = G.b.P[i],
        k = gb(i);
      thread(
        x,
        gate(i, G.b.U.list.length, 0),
        { x: p.x, y: p.y - (G.b.fan ? 13 : G.b.z * 0.45) },
        G.b.U.fan ? 4 : width(g.v, T, W),
        g.stone === "gold" ? HEX.gold : HEX[g.stone],
        clamp(k * 1.3, 0, 1),
        { s: 0 },
      );
    });
    G.b.U.list.forEach((g, i) => tag(G.b, i, clamp(gb(i) * 3 - 2, 0, 1), sc.B));
    if (sc.B.gaps.length) gapMarks(x, sc.B, G.b.P, G.b.z * 0.92, gb, hit, sc.api);
    n = sc.v;
  }
  x.fillStyle = NIGHT.deep;
  x.beginPath();
  x.arc(G.cx, G.cy, G.r * 0.84, 0, TAU);
  x.fill();
  for (let i = 0; i < 32; i++) bead(x, G.cx + Math.cos((i / 32) * TAU) * G.r * 0.9, G.cy + Math.sin((i / 32) * TAU) * G.r * 0.9, 2.7);
  plate(x, n, G.cx, G.cy + 1, G.r * 0.66, { glow: 0, halo: 0, max: G.r * 1.45 });
}
export const create = (h, o) => bench(h, o, { lay, paint });
