// Shared 2D material: stone facets taken from the stones themselves, gold and beads.
import { NIGHT } from "../journeyNight2029.js";
export { NIGHT };
export const HEX = {
  ragil: "#2f5bff",
  miluy: "#12c27a",
  mdm: "#a4d82a",
  ribua: "#ff2f55",
  mesh: "#25c3ee",
  mist: "#a85cff",
  atbash: "#dfe8ff",
  gadol: "#ff9a2e",
  albam: "#ffd84f",
  siduri: "#f39ac0",
  gold: "#e8b25a",
};
const DEEP = {
  ragil: "#050f4a",
  miluy: "#022e1c",
  mdm: "#263a06",
  ribua: "#430212",
  mesh: "#03303f",
  mist: "#230850",
  atbash: "#46516d",
  gadol: "#5a2402",
  albam: "#5a4300",
  siduri: "#5a1f3c",
  gold: "#5c3407",
};
export const stoneOf = (s, g) =>
  s.k === "אתבש" || s.k === "אלבם" || s.k === "סידורי" ? s.m.s : g === 0 ? "ragil" : s.k === "מילוי דמילוי" ? (g === 1 ? "miluy" : "mdm") : s.m.s;
export const load = (src) =>
  new Promise((r, j) => {
    const i = new Image();
    i.onload = () => r(i);
    i.onerror = j;
    i.src = src;
  });
// Cut stone, drawn facet by facet. Each facet takes its light from where it faces, so stones flash as they turn.
const hx = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)),
  TONES = {};
for (const k in HEX) {
  const d = hx(DEEP[k]),
    m = hx(HEX[k]);
  TONES[k] = Array.from({ length: 33 }, (_, i) => {
    const t = i / 32,
      c = t < 0.6 ? d.map((v, j) => v + ((m[j] - v) * t) / 0.6) : m.map((v) => v + (((250 - v) * (t - 0.6)) / 0.4) * 0.85);
    return `rgb(${c.map(Math.round)})`;
  });
}
const tone = (s, t) => TONES[s][Math.max(0, Math.min(32, Math.round(t * 32)))],
  hash = (n) => {
    const q = Math.sin(n * 127.1 + 11.7) * 43758.5;
    return q - Math.floor(q);
  },
  LIGHT = -2.2;
const poly = (x, f, ...p) => {
  x.fillStyle = f;
  x.strokeStyle = f;
  x.lineWidth = 0.6;
  x.beginPath();
  p.forEach((q, i) => (i ? x.lineTo(...q) : x.moveTo(...q)));
  x.closePath();
  x.fill();
  x.stroke();
};
// A run of square cuts between two edges. at(u,v) maps the strip to the drawing.
function cuts(x, s, at, len, w, face, thin) {
  const bv = thin ? 0 : 0.2,
    n = thin ? Math.max(1, Math.round(len / 26)) : Math.max(1, Math.round(len / (w * 1.25))),
    side = Math.min(0.32, (bv * w) / (len / n)),
    sub = Math.max(1, Math.ceil(len / n / 16));
  const lit = (a) => 0.5 + 0.5 * Math.cos(a - LIGHT);
  for (let i = 0; i < n; i++) {
    const a = i / n,
      b = (i + 1) / n,
      m = (a + b) / 2,
      f = face(m),
      h = hash(i + n * 3 + w);
    if (thin) {
      const f0 = lit(f);
      poly(x, tone(s, 0.34 + 0.34 * f0 + 0.12 * h), at(a, 0), at(a, 1), at(b, 1), at(b, 0));
      poly(x, tone(s, 0.6 + 0.3 * f0), at(a, 0.82), at(a, 1), at(b, 1), at(b, 0.82));
      continue;
    }
    const ia = a + side / n,
      ib = b - side / n,
      strip = (v0, v1, t, inner) => {
        for (let q = 0; q < sub; q++) {
          const u0 = q / sub,
            u1 = (q + 1) / sub;
          poly(x, tone(s, t), at(a + (b - a) * u0, v0), at(a + (b - a) * u1, v0), at(ia + (ib - ia) * u1, v1), at(ia + (ib - ia) * u0, v1));
        }
      };
    strip(1, 1 - bv, 0.3 + 0.62 * lit(f));
    strip(0, bv, 0.3 + 0.62 * lit(f + Math.PI));
    poly(x, tone(s, 0.22 + 0.6 * lit(f + Math.PI / 2)), at(a, 0), at(a, 1), at(ia, 1 - bv), at(ia, bv));
    poly(x, tone(s, 0.22 + 0.6 * lit(f - Math.PI / 2)), at(b, 0), at(b, 1), at(ib, 1 - bv), at(ib, bv));
    const c = at(m + ((h - 0.5) * 0.12) / n, 0.5),
      A = at(ia, 1 - bv),
      B = at(ib, 1 - bv),
      C = at(ib, bv),
      D = at(ia, bv),
      t = at(m, 1 - bv),
      o = at(m, bv);
    poly(x, tone(s, 0.3 + 0.3 * hash(i * 4 + 1)), A, t, c);
    poly(x, tone(s, 0.42 + 0.34 * hash(i * 4 + 2)), t, B, c);
    poly(x, tone(s, 0.2 + 0.3 * h), B, C, c);
    poly(x, tone(s, 0.5 + 0.32 * hash(i * 4 + 3)), C, o, c);
    poly(x, tone(s, 0.24 + 0.26 * hash(i * 7 + 5)), o, D, c);
    poly(x, tone(s, 0.46 + 0.2 * h), D, A, c);
  }
}
export function facetArc(x, s, ri, ro, a, b, spin, thin) {
  if (!thin && ro - ri > 62) {
    const m = ri + (ro - ri) * 0.46;
    facetArc(x, s, ri, m, a, b, spin);
    facetArc(x, s, m, ro, a, b, spin);
    return;
  }
  const len = (Math.abs(a - b) * (ri + ro)) / 2;
  if (len < 0.4) return;
  x.fillStyle = tone(s, 0.4);
  x.beginPath();
  x.arc(0, 0, ro, a, b, true);
  x.arc(0, 0, ri, b, a, false);
  x.closePath();
  x.fill();
  cuts(
    x,
    s,
    (u, v) => {
      const t = a + (b - a) * u,
        r = ri + (ro - ri) * v;
      return [Math.cos(t) * r, Math.sin(t) * r];
    },
    len,
    ro - ri,
    (u) => a + (b - a) * u + spin,
    thin || len < 5,
  );
}
export function facetBar(x, s, x0, x1, y, h) {
  const len = x1 - x0;
  if (len < 0.4) return;
  cuts(
    x,
    s,
    (u, v) => [x0 + len * u, y + h / 2 - h * v],
    len,
    h,
    () => -Math.PI / 2,
    len < 5,
  );
}
export function goldFill(x, y0, y1) {
  const g = x.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, "#fff3cf");
  g.addColorStop(0.42, "#f0c56b");
  g.addColorStop(0.58, "#b87a26");
  g.addColorStop(1, "#f3cd7c");
  return g;
}
export function bead(x, cx, cy, r) {
  const g = x.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.05, cx, cy, r);
  g.addColorStop(0, "#fffbe9");
  g.addColorStop(0.25, "#ffd98a");
  g.addColorStop(0.65, "#b9771f");
  g.addColorStop(1, "#3d2106");
  x.fillStyle = g;
  x.beginPath();
  x.arc(cx, cy, r, 0, 7);
  x.fill();
}
export const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(1 - t, 3));
export function sheet(host) {
  const c = document.createElement("canvas");
  c.setAttribute("aria-hidden", "true");
  host.append(c);
  const x = c.getContext("2d");
  let W = 0,
    H = 0;
  return {
    c,
    x,
    fit() {
      const w = host.clientWidth,
        h = host.clientHeight,
        d = Math.min(devicePixelRatio || 1, 2.5);
      if (!w || !h) return false;
      W = w;
      H = h;
      c.width = w * d;
      c.height = h * d;
      x.setTransform(d, 0, 0, d, 0, 0);
      return true;
    },
    get W() {
      return W;
    },
    get H() {
      return H;
    },
  };
}
// Shared material for the new pictures.
export const TAU = Math.PI * 2,
  clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  lerp = (a, b, t) => a + (b - a) * t;
export const el = (t, p = {}, ...k) => {
  const e = document.createElement(t);
  for (const a in p) {
    if (a === "class") e.className = p[a];
    else if (a === "text") e.textContent = p[a];
    else if (a.startsWith("on")) e[a] = p[a];
    else if (p[a] != null && p[a] !== false) e.setAttribute(a, p[a] === true ? "" : p[a]);
  }
  e.append(...k.flat().filter((x) => x != null));
  return e;
};
export const rnd = (n) => {
  const q = Math.sin(n * 91.7 + 3.1) * 43758.5453;
  return q - Math.floor(q);
};
export const rgba = (h, a) => `rgba(${[1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join()},${a})`;
export function text(x, s, px, py, size, o = {}) {
  x.font = `${o.w || 600} ${size}px Rubik`;
  x.textAlign = o.a || "center";
  x.textBaseline = "middle";
  x.direction = o.d || "rtl";
  x.lineJoin = "round";
  if (o.max) {
    const m = x.measureText(s).width;
    if (m > o.max) {
      size *= o.max / m;
      x.font = `${o.w || 600} ${size}px Rubik`;
    }
  }
  if (o.halo !== 0) {
    x.lineWidth = o.halo || size * 0.3;
    x.strokeStyle = rgba(NIGHT.deep, 0.8);
    x.strokeText(s, px, py);
  }
  x.fillStyle = o.c || goldFill(x, py - size * 0.55, py + size * 0.55);
  x.fillText(s, px, py);
  return size;
}
export function glow(x, cx, cy, r, h, a) {
  const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
  g.addColorStop(0, rgba(h, a));
  g.addColorStop(0.35, rgba(h, a * 0.35));
  g.addColorStop(1, rgba(h, 0));
  x.fillStyle = g;
  x.fillRect(cx - r, cy - r, r * 2, r * 2);
}
export function star(x, cx, cy, r, h, a = 1) {
  x.save();
  x.globalCompositeOperation = "lighter";
  glow(x, cx, cy, r * 3.4, h, 0.55 * a);
  x.translate(cx, cy);
  for (const [k, l] of [
    [0, 1],
    [Math.PI / 4, 0.5],
  ]) {
    x.save();
    x.rotate(k);
    for (let i = 0; i < 4; i++) {
      x.rotate(Math.PI / 2);
      const g = x.createLinearGradient(0, 0, 0, -r * 2.1 * l);
      g.addColorStop(0, `rgba(255,250,232,${a})`);
      g.addColorStop(1, rgba(h, 0));
      x.fillStyle = g;
      x.beginPath();
      x.moveTo(-r * 0.24 * l, 0);
      x.lineTo(0, -r * 2.1 * l);
      x.lineTo(r * 0.24 * l, 0);
      x.fill();
    }
    x.restore();
  }
  x.fillStyle = `rgba(255,252,240,${a})`;
  x.beginPath();
  x.arc(0, 0, r * 0.36, 0, TAU);
  x.fill();
  x.restore();
}
// A frame loop that sleeps when nothing moves. step(seconds) returns true while it still needs frames.
export function loop(calm, step) {
  let raf = 0,
    t0 = performance.now(),
    dead = false;
  const run = (n) => {
    raf = 0;
    if (dead) return;
    if (step(calm.matches ? 99 : (n - t0) / 1000) && !calm.matches) wake();
  };
  const wake = () => {
    if (!raf && !dead) raf = requestAnimationFrame(run);
  };
  return {
    wake,
    restart() {
      t0 = performance.now();
      wake();
    },
    stop() {
      dead = true;
      cancelAnimationFrame(raf);
    },
  };
}
