// The prism of methods. One expression goes in; every method is a ray with its own number. Touch a ray and the letters are read again.
import {
  NIGHT,
  bench,
  lines,
  units,
  opened,
  gapMarks,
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
  put,
  goldFill,
  wide,
} from "./letters.js";
import { ALL, shape, value } from "../journeyReading2029.js";
const cache = new Map(),
  read = (k, p) => {
    const id = k + p;
    if (!cache.has(id)) cache.set(id, shape(k, p));
    return cache.get(id);
  };
function lay(sc, W, H) {
  const p = sc.B.s.phrase,
    ms = ALL.filter((m) => m.k !== "סידורי" && read(m.k, p).ok && (m.k !== "גדול" || /[ךםןףץ]/.test(p))),
    n = ms.length,
    w = Math.min(W - 28, 860),
    side = W > 640,
    L = (q) => {
      const r = lines(q, w, Math.min(56, W * 0.125), { h: H * 0.18, lead: 1.1 });
      r.U = q;
      r.P.forEach((a) => {
        a.x += (W - w) / 2;
        a.y = H * 0.1 + (a.row - (r.rows - 1) / 2) * r.z * 1.1;
      });
      return r;
    };
  const tip = { x: W / 2, y: H * 0.2 },
    hw = Math.min(58, W * 0.145),
    base = H * 0.2 + hw * 1.42;
  const rays = ms.map((m, i) => {
    const q = n > 1 ? i / (n - 1) : 0.5,
      x = lerp(W / 2 + w * 0.45, W / 2 - w * 0.45, q);
    const up = !side && n > 5 && i % 2 === 0,
      yl = H * (side ? 0.9 : 0.87),
      yu = H * 0.74,
      f = (yu - base) / (yl - base);
    return { m, v: value(m.k, p), x: up ? lerp(W / 2, x, f * 1.06) : x, y: up ? yu : yl };
  });
  return { L: L(sc.B), A: sc.A && sc.A.s.phrase !== p ? L(sc.A) : null, rays, tip, hw, base, w, side };
}
function paint(x, G, t, { sc, W, H, hit }) {
  const here = sc.B.s.k,
    meet = sc.kind === "meet" && sc.A,
    enter = meet ? clamp((t - 0.38) / 0.3, 0, 1) : 1,
    open = clamp((t - (meet ? 0.62 : 0.12)) / (meet ? 0.38 : 0.8), 0, 1),
    { tip, hw, base } = G,
    mid = { x: tip.x, y: lerp(tip.y, base, 0.62) };
  if (meet) {
    const A = G.A || G.L,
      s = sc.A.s.k === "רגיל" ? "gold" : sc.A.s.m.s;
    sc.A.list.forEach((g, i) => {
      const q = wave(clamp(t / 0.4, 0, 1), i, sc.A.list.length, 0.6),
        p = A.P[i];
      if (!p) return;
      if (q <= 0) glyph(x, g.c, s, p.x, p.y, A.z);
      travel(x, g, p, mid, A.z, q, 0, s);
    });
  }
  // the light that enters, and the rays
  x.save();
  x.globalCompositeOperation = "lighter";
  const ly = H * 0.1 + (G.L.rows / 2) * G.L.z * 1.1,
    g0 = x.createLinearGradient(0, ly, 0, tip.y + 20);
  g0.addColorStop(0, "rgba(255,232,180,.02)");
  g0.addColorStop(1, "rgba(255,232,180,.5)");
  x.fillStyle = g0;
  x.beginPath();
  x.moveTo(tip.x - G.w * 0.36, ly);
  x.lineTo(tip.x + G.w * 0.36, ly);
  x.lineTo(tip.x + 3, tip.y + hw * 0.6);
  x.lineTo(tip.x - 3, tip.y + hw * 0.6);
  x.fill();
  G.rays.forEach((r) => {
    const on = r.m.k === here,
      w = on ? Math.min(13, W * 0.018) : Math.min(5, W * 0.009),
      h = HEX[r.m.s],
      g = x.createLinearGradient(mid.x, mid.y, r.x, r.y);
    g.addColorStop(0, rgba(h, on ? 0.98 : 0.6));
    g.addColorStop(1, rgba(h, on ? 0.72 : 0.26));
    x.fillStyle = g;
    x.beginPath();
    x.moveTo(mid.x - 2, base - 8);
    x.lineTo(mid.x + 2, base - 8);
    x.lineTo(r.x + w, r.y - 20);
    x.lineTo(r.x - w, r.y - 20);
    x.fill();
  });
  x.restore();
  // the stone itself
  const face = (a, c) => {
    x.beginPath();
    a.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p)));
    x.closePath();
    x.fillStyle = c;
    x.fill();
  };
  const T = [tip.x, tip.y],
    Lb = [tip.x - hw, base],
    R = [tip.x + hw, base],
    M = [tip.x, base - hw * 0.42];
  face([T, Lb, R], NIGHT.deep);
  face([T, Lb, M], "rgba(190,205,255,.34)");
  face([T, M, R], "rgba(120,140,220,.2)");
  face([Lb, M, R], "rgba(255,240,210,.16)");
  x.lineWidth = 2;
  x.strokeStyle = goldFill(x, tip.y, base);
  x.lineJoin = "round";
  x.beginPath();
  x.moveTo(...T);
  x.lineTo(...Lb);
  x.lineTo(...R);
  x.closePath();
  x.stroke();
  x.lineWidth = 0.8;
  for (const p of [T, Lb, R]) {
    x.beginPath();
    x.moveTo(...M);
    x.lineTo(...p);
    x.stroke();
  }
  if (meet) plate(x, sc.v, mid.x, base - hw * 0.42, hw * 0.52, { glow: 0, a: "center" });
  // the letters, opening in the method that is lit
  const U = sc.B,
    z = G.L.z,
    big = U.word,
    cols = U.list.length,
    yy = H * 0.535,
    at = (i) => wave(open, i, cols, 0.5);
  {
    const g = x.createLinearGradient(0, yy - z, 0, yy + z);
    g.addColorStop(0, rgba(NIGHT.deep, 0));
    g.addColorStop(0.35, rgba(NIGHT.deep, 0.72));
    g.addColorStop(0.65, rgba(NIGHT.deep, 0.72));
    g.addColorStop(1, rgba(NIGHT.deep, 0));
    if (here !== "רגיל" || meet) {
      x.fillStyle = g;
      x.fillRect(W / 2 - G.w / 2, yy - z, G.w, z * 2);
    }
  }
  U.list.forEach((g, i) => {
    const p = G.L.P[i],
      q = wave(enter, i, cols, 0.6);
    if (enter < 1 || meet) glyph(x, g.from || g.c, "gold", lerp(mid.x, p.x, q), lerp(mid.y, p.y, q), z, { a: q, k: lerp(0.4, 1, q) });
    else glyph(x, g.from || g.c, "gold", p.x, p.y, z);
    if (q > 0.9) hit(p.x, p.y, z * 0.6, sc.api.say(U, i));
  });
  if (here !== "רגיל" || meet) {
    const q = lines(U, G.w * 0.96, Math.min(38, z * 0.9), {
        h: H * 0.17,
        lead: 1.1,
        room: (u, k) => (U.gaps.length ? k * 0.7 : u.tail ? 0 : Math.min(u.more.length, 8) * k * 0.46),
      }),
      P = [];
    q.P.forEach((p, i) => {
      const g = U.list[i],
        m = g.tail ? 0 : Math.min(g.more.length, 8),
        px = p.x + (W - G.w * 0.96) / 2 + m * q.z * 0.23,
        py = yy + (p.row - (q.rows - 1) / 2) * q.z * 1.1,
        k = at(i);
      if (k <= 0) return;
      P[i] = { x: px, y: py };
      x.save();
      x.globalAlpha = Math.min(1, k * 2);
      const s = q.z * 0.46,
        over = g.more.length > 8 ? 8 / g.more.length : 1;
      opened(x, U, i, lerp(mid.x, px, ease(k)), lerp(base, py, ease(k)), q.z, clamp(k * 1.4 - 0.4, 0, 1), {
        place: (j) => [-(wide(g.c, q.z) * 0.5 + s * (j * over + 0.45)), q.z * 0.06, 0.66 * (over < 1 ? 0.8 : 1)],
      });
      x.restore();
      if (k > 0.9) hit(px, py, q.z * 0.6, sc.api.say(U, i));
    });
    if (U.gaps.length) gapMarks(x, U, P, q.z, at, hit, sc.api);
  }
  G.rays.forEach((r) => {
    const on = r.m.k === here,
      n = on && isTurn(sc) && t < 1 ? (open >= 1 ? r.v : upto(U, at)) : r.v;
    text(x, String(n), r.x, r.y, on ? 25 : 18, { w: on ? 700 : 500, c: on ? undefined : "#d9c496" });
    text(x, r.m.l, r.x, r.y + (on ? 22 : 18), on ? 16 : 14, {
      w: on ? 600 : 400,
      c: on ? "#fff1cd" : "#b8a174",
      max: (G.w / G.rays.length) * (G.side ? 1 : 1.9),
    });
    hit(r.x, r.y + 8, 26, sc.api.item({ ray: 1, direct: 1, m: r.m.k, v: r.v, p: U.s.phrase }));
  });
}
export const create = (h, o) => bench(h, o, { lay, paint });
