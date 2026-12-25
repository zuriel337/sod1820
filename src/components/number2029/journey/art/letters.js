// The letters themselves. Every letter is cut from its method's stone, and can open, change into another letter, or travel.
import { el, sheet, facetBar, goldFill, stoneOf, text, clamp, lerp, ease, loop, rgba, HEX, glow, NIGHT } from "./material.js";
export * from "./material.js";
const Z = 104,
  B = Math.round(Z * 1.36),
  F = `700 ${Z}px Rubik`,
  mc = document.createElement("canvas").getContext("2d"),
  W = new Map(),
  S = new Map(),
  PL = new Map();
export const FIN = { ך: "כ", ם: "מ", ן: "נ", ף: "פ", ץ: "צ" };
export const ready = () => document.fonts.load(F, "א");
export function wide(c, z = 1) {
  if (!W.has(c)) {
    mc.font = F;
    W.set(c, mc.measureText(c).width / Z);
  }
  return W.get(c) * z;
}
const board = (w, h) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")];
};
// A slab of the stone, or of gold, that the letter is cut from.
function slab(s, w) {
  const id = s + w;
  if (PL.has(id)) return PL.get(id);
  const [c, x] = board(w, B);
  if (s === "gold") {
    x.fillStyle = goldFill(x, B * 0.2, B * 0.86);
    x.fillRect(0, 0, w, B);
  } else {
    x.save();
    x.translate(w / 2, B * 0.52);
    x.rotate(-0.42);
    const R = B * 0.92;
    for (let i = -1; i <= 1; i++) facetBar(x, s, -R, R, i * B * 0.62, B * 0.62);
    x.restore();
    const g = x.createLinearGradient(0, B * 0.16, 0, B * 0.9);
    g.addColorStop(0, "rgba(255,255,255,.42)");
    g.addColorStop(0.4, "rgba(255,255,255,.06)");
    g.addColorStop(1, "rgba(0,0,0,.12)");
    x.fillStyle = g;
    x.fillRect(0, 0, w, B);
  }
  PL.set(id, c);
  return c;
}
function finish(mask, s, w) {
  const [b, y] = board(w, B);
  y.drawImage(mask, 0, 0);
  y.globalCompositeOperation = "source-in";
  y.drawImage(slab(s, w), 0, 0);
  const [c, x] = board(w, B);
  // The setting: a dark seat, a gold rim, then the stone.
  const rim = (r, f) => {
    const [t, q] = board(w, B);
    for (let k = 0; k < 20; k++) {
      const a = (k / 20) * 6.283;
      q.drawImage(mask, Math.cos(a) * r, Math.sin(a) * r);
    }
    q.globalCompositeOperation = "source-in";
    q.fillStyle = f;
    q.fillRect(0, 0, w, B);
    x.drawImage(t, 0, 0);
  };
  rim(s === "gold" ? 2.6 : 5.2, NIGHT.deep);
  if (s !== "gold") rim(3.8, goldFill(x, B * 0.2, B * 0.86));
  x.drawImage(b, 0, 0);
  return c;
}
export function sprite(c, s) {
  const id = c + "|" + s;
  if (S.has(id)) return S.get(id);
  const w = Math.ceil(wide(c, Z) + Z * 0.36),
    [m, x] = board(w, B);
  x.font = F;
  x.textAlign = "center";
  x.textBaseline = "alphabetic";
  x.direction = "rtl";
  x.fillStyle = "#fff";
  x.fillText(c, w / 2, B * 0.76);
  const o = finish(m, s, w);
  S.set(id, o);
  return o;
}
// One letter turning into another: the two outlines are blended by distance, so the shape itself changes.
const Q = 60,
  SD = new Map();
function field(c) {
  if (SD.has(c)) return SD.get(c);
  const [k, x] = board(Q, Q);
  x.font = `700 ${Q / 1.36}px Rubik`;
  x.textAlign = "center";
  x.direction = "rtl";
  x.fillText(c, Q / 2, Q * 0.76);
  const d = x.getImageData(0, 0, Q, Q).data,
    on = new Uint8Array(Q * Q),
    e = [];
  for (let i = 0; i < Q * Q; i++) on[i] = d[i * 4 + 3] > 127;
  for (let y = 1; y < Q - 1; y++)
    for (let i = 1; i < Q - 1; i++) {
      const p = y * Q + i;
      if (on[p] && (!on[p - 1] || !on[p + 1] || !on[p - Q] || !on[p + Q])) e.push(i, y);
    }
  const f = new Float32Array(Q * Q);
  for (let y = 0; y < Q; y++)
    for (let i = 0; i < Q; i++) {
      let m = 1e9;
      for (let k = 0; k < e.length; k += 2) {
        const a = e[k] - i,
          b = e[k + 1] - y,
          r = a * a + b * b;
        if (r < m) m = r;
      }
      f[y * Q + i] = (on[y * Q + i] ? 1 : -1) * Math.sqrt(m);
    }
  SD.set(c, f);
  return f;
}
export function morph(a, b, u, s) {
  const n = Math.round(clamp(u, 0, 1) * 12);
  if (n === 0) return sprite(a, "gold");
  if (n === 12) return sprite(b, s);
  const id = a + b + n + s;
  if (S.has(id)) return S.get(id);
  const f = field(a),
    g = field(b),
    k = n / 12,
    [c, x] = board(Q, Q),
    im = x.createImageData(Q, Q);
  for (let i = 0; i < Q * Q; i++) {
    const v = f[i] * (1 - k) + g[i] * k + 0.6;
    im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = 255;
    im.data[i * 4 + 3] = clamp((v + 0.7) / 1.4, 0, 1) * 255;
  }
  x.putImageData(im, 0, 0);
  const [m, y] = board(B, B);
  y.imageSmoothingQuality = "high";
  y.drawImage(c, 0, 0, B, B);
  const o = finish(m, s, B);
  S.set(id, o);
  return o;
}
export function put(x, img, px, py, size, o = {}) {
  const k = (size / Z) * (o.k ?? 1);
  if (k <= 0 || (o.a ?? 1) <= 0) return;
  x.save();
  x.globalAlpha *= o.a ?? 1;
  x.translate(px, py);
  if (o.r) x.rotate(o.r);
  x.drawImage(img, (-img.width * k) / 2, (-img.height * k) / 2, img.width * k, img.height * k);
  x.restore();
}
export const glyph = (x, c, s, px, py, size, o) => put(x, sprite(c, s), px, py, size, o);
// ---- what a picture receives: the units of an expression. Long texts are read word by word.
export { units } from "../journeyReading2029.js";
// Lines of letters, right to left, broken only between words.
export function lines(U, w, max, o = {}) {
  const L = U.list,
    gap = o.gap ?? 0.34,
    room = o.room || (U.gaps.length ? (u, z) => z * 0.62 : () => 0),
    need = (z) => {
      const rows = [[]];
      let at = 0;
      L.forEach((u, i) => {
        const a = wide(u.c, z) + (o.pad ?? 0.12) * z + room(u, z),
          nw = i && u.w !== L[i - 1].w;
        if (nw) {
          let wd = 0;
          for (let k = i; k < L.length && L[k].w === u.w; k++) wd += wide(L[k].c, z) + (o.pad ?? 0.12) * z + room(L[k], z);
          if (at + gap * z + wd > w && rows.at(-1).length) {
            rows.push([]);
            at = 0;
          } else at += gap * z;
        }
        rows.at(-1).push([i, at, a]);
        at += a;
      });
      return rows;
    };
  let z = max,
    r = need(z);
  const fits = (r) => r.every((q) => !q.length || q.at(-1)[1] + q.at(-1)[2] <= w) && r.length * z * (o.lead ?? 1.25) <= (o.h ?? 1e9);
  while (!fits(r) && z > 9) {
    z *= 0.94;
    r = need(z);
  }
  const P = [];
  r.forEach((q, n) => {
    const all = q.length ? q.at(-1)[1] + q.at(-1)[2] : 0;
    q.forEach(([i, at, a]) => (P[i] = { x: w / 2 + all / 2 - at - a / 2, row: n, a }));
  });
  return { z, rows: r.length, P, h: r.length * z * (o.lead ?? 1.25) };
}
// The number that has really been counted so far, by the parts already in place.
export const upto = (U, at) =>
  U.list.reduce((t, u, i) => {
    const k = at(i);
    if (U.gaps.length) return t;
    if (u.from) return t + (k > 0.5 ? u.v : 0);
    let v = k > 0 ? u.own.v : 0;
    u.more.forEach((p, j) => {
      if (k > (j + 1) / (u.more.length + 1)) v += p.v;
    });
    return t + v;
  }, 0) + U.gaps.reduce((t, g, i) => t + (at(g.b) > 0.6 ? g.v : 0), 0);
// How far letter i has opened at global progress u.
export const wave = (u, i, n, soft = 0.45) => ease(clamp((u - (n > 1 ? i / (n - 1) : 0) * (1 - soft)) / soft, 0, 1));
// The middle of a change of method: which reading is on the table, and how open it is.
export function reading(sc, t) {
  const A = sc.A?.s.k === "רגיל" ? null : sc.A,
    Bk = sc.B.s.k === "רגיל";
  if (!A) return { U: sc.B, u: clamp((t - 0.1) / 0.82, 0, 1) };
  if (Bk) return { U: A, u: 1 - clamp((t - 0.08) / 0.84, 0, 1) };
  return t < 0.44 ? { U: A, u: 1 - t / 0.44 } : { U: sc.B, u: clamp((t - 0.48) / 0.5, 0, 1) };
}
// What one letter does, in words.
export function tell(U, i) {
  const u = U.list[i],
    k = U.s.k;
  if (U.word) return [`${u.c}: ${u.v}`, `${u.v} מתוך ${U.s.total}.`];
  if (u.from) return [`${u.from} הופכת ל${u.c}`, `הערך משתנה מ־${u.base} ל־${u.v}.`];
  if (U.gaps.length) {
    const g = U.gaps.find((g) => g.a === i) || U.gaps.find((g) => g.b === i);
    if (!g) return [`${u.c}: ${u.base}`, "אין לה שכנה באותה מילה."];
    const a = U.list[g.a],
      b = U.list[g.b];
    return [`בין ${a.c} ל${b.c}: ${g.v}`, `${Math.max(a.base, b.base)} פחות ${Math.min(a.base, b.base)}.`];
  }
  if (!u.more.length) return [`${u.c}: ${u.v}`, `${u.v} מתוך ${U.s.total}.`];
  const say =
    k === "ריבוע"
      ? `עד ${u.c} נבנה ״${u.text}״`
      : k === "קדמי"
        ? `כל האותיות עד ${u.c}`
        : k === "גדול"
          ? `${u.c} סופית`
          : `${u.c} נפתחת ל״${u.text}״`;
  return [`${say}: ${u.v}`, u.more.length < 7 ? [u.own, ...u.more].map((p) => p.v).join(" + ") + "." : `${u.more.length + 1} אותיות מצטברות.`];
}
// Where the opened parts of a letter stand, for pictures that open sideways.
export function opened(x, U, i, px, py, z, k, o = {}) {
  const u = U.list[i],
    n = u.more.length;
  if (u.from) put(x, morph(FIN[u.from] && !u.c ? u.from : u.from, u.c, k, u.stone), px, py, z);
  else {
    glyph(x, u.c, u.stone, px, py, z, { k: u.tail ? 1 + 0.28 * k : 1 });
    if (u.tail && k > 0.1) {
      x.save();
      x.globalAlpha = k;
      glyph(x, u.c, "gadol", px, py, z * 1.28);
      x.restore();
    }
  }
  if (n && !u.tail && o.place)
    u.more.forEach((p, j) => {
      const q = ease(clamp(k * (n + 1) - j - 0.4, 0, 1));
      if (q <= 0) return;
      const [dx, dy, s] = o.place(j, n, u);
      glyph(x, p.c, p.s, px + dx * q, py + dy * q, z * s, { k: 0.35 + 0.65 * q, a: Math.min(1, q * 1.6) });
    });
}
// The shared bench: it plays the change once, then the person holds it. Dragging opens and closes the letters.
export async function bench(host, { calm, onSay, onItem }, art) {
  await ready();
  const Sh = sheet(host),
    { c, x } = Sh,
    bar = el("input", { type: "range", min: "0", max: "1000", value: "0", class: "scrub", "aria-label": "לפתוח ולסגור את האותיות" }),
    hint = el("div", { class: "scrubbox" }, bar);
  host.append(hint);
  let sc = null,
    G = null,
    hits = [],
    t = 0,
    held = false,
    from = 0;
  const FOOT = 46;
  const lay = () => {
    if (!Sh.fit() || !sc) return;
    G = art.lay(sc, Sh.W, Sh.H - FOOT);
  };
  const L = loop(calm, (s) => {
    if (!G || !sc) return;
    if (!held) {
      t = calm.matches ? 1 : clamp((s - from) / (sc.time || 3.4), 0, 1);
      bar.value = t * 1000;
    }
    x.clearRect(0, 0, Sh.W, Sh.H);
    hits = [];
    art.paint(x, G, t, {
      sc,
      W: Sh.W,
      H: Sh.H - FOOT,
      s: calm.matches ? 0 : s,
      hit: (px, py, r, f) => hits.push([px, py, r, f]),
    });
    return !held && t < 1;
  });
  const ro = new ResizeObserver(() => {
    lay();
    L.wake();
  });
  ro.observe(host);
  const grab = (v) => {
    held = true;
    t = clamp(v, 0, 1);
    bar.value = t * 1000;
    L.wake();
  };
  bar.addEventListener("input", () => grab(bar.value / 1000));
  let d = null;
  c.addEventListener("pointerdown", (e) => {
    d = { x: e.clientX, y: e.clientY, t, m: false };
  });
  c.addEventListener("pointermove", (e) => {
    if (!d || !e.buttons) return;
    const q = d.x - e.clientX;
    if (!d.m && Math.abs(q) > 8 && Math.abs(q) > Math.abs(e.clientY - d.y)) {
      d.m = true;
      c.setPointerCapture(e.pointerId);
    }
    if (d.m) grab(d.t + q / (Sh.W * 0.7));
  });
  c.addEventListener("pointerup", (e) => {
    if (d && !d.m) {
      const r = c.getBoundingClientRect(),
        a = e.clientX - r.left,
        b = e.clientY - r.top;
      let best = null,
        m = 1e9;
      for (const h of hits) {
        const q = Math.hypot(h[0] - a, h[1] - b);
        if (q < Math.max(h[2], 20) && q < m) {
          m = q;
          best = h[3];
        }
      }
      best?.();
    }
    d = null;
  });
  c.addEventListener("pointercancel", () => (d = null));
  const api = {
    say: (U, i) => () => onSay?.(...tell(U, i)),
    item: (a) => () => onItem?.(a),
  };
  return {
    show(ctx) {
      sc = ctx.scene;
      if (!sc) return;
      sc.api = api;
      held = false;
      t = 0;
      bar.style.visibility = sc.still ? "hidden" : "";
      c.setAttribute("role", "img");
      c.removeAttribute("aria-hidden");
      c.setAttribute("aria-label", sc.label);
      lay();
      L.restart();
    },
    get t() {
      return t;
    },
    set t(v) {
      grab(v);
    },
    destroy() {
      L.stop();
      ro.disconnect();
      host.replaceChildren();
    },
  };
}
// ---- shared strokes for the six pictures
export const twoSides = (sc, t) => {
  const n = sc.A?.list.length || 1,
    m = sc.B.list.length,
    go = sc.kind === "meet" && sc.A;
  return {
    ga: (i) => (go ? wave(clamp(t / 0.5, 0, 1), i, n, 0.6) : 1),
    gb: (i) => (go ? wave(clamp((t - 0.42) / 0.56, 0, 1), i, m, 0.6) : wave(clamp(t / 0.8, 0, 1), i, m, 0.6)),
    go,
  };
};
export const stay = (sc, t) => {
  const r = reading(sc, t),
    n = r.U.list.length;
  return { ...r, at: (i) => wave(r.u, i, n) };
};
export const isTurn = (sc) => sc.kind === "turn" || (sc.kind !== "meet" && sc.B.s.k !== "רגיל" && !sc.B.fan);
// Copies of the letters travel along a bend; the letters themselves stay readable where they were.
export function travel(x, u, a, b, z, q, bend = 0.2, s) {
  if (q <= 0 || q >= 1) return;
  const e = q * q * (3 - 2 * q),
    mx = (a.x + b.x) / 2 + (b.y - a.y) * bend,
    my = (a.y + b.y) / 2,
    p = 1 - e,
    px = p * p * a.x + 2 * p * e * mx + e * e * b.x,
    py = p * p * a.y + 2 * p * e * my + e * e * b.y;
  glyph(x, u.c, s || u.stone, px, py, z, { k: lerp(1, 0.45, e), a: q > 0.85 ? (1 - q) / 0.15 : 1 });
}
export function gapMarks(x, U, P, z, at, hit, api) {
  U.gaps.forEach((g, i) => {
    const a = P[g.a],
      b = P[g.b],
      k = at(g.b);
    if (!a || !b || k <= 0) return;
    const same = Math.abs(a.y - b.y) < z * 0.5,
      stack = Math.abs(a.x - b.x) < z * 0.4,
      mx = (a.x + b.x) / 2 - (stack ? z * 1.5 : 0),
      my = (a.y + b.y) / 2 + (same ? z * 0.72 : 0),
      w = Math.max(16, z * (stack ? 1.1 : 0.62)) * k;
    x.save();
    x.globalAlpha *= k;
    x.strokeStyle = rgba(HEX.mist, 0.75);
    x.lineWidth = 1.6;
    x.beginPath();
    x.moveTo(a.x, a.y + (same ? z * 0.42 : 0));
    x.quadraticCurveTo(mx, my + (same ? z * 0.1 : 0), b.x, b.y + (same ? z * 0.42 : 0));
    x.stroke();
    facetBar(x, "mist", mx - w / 2, mx + w / 2, my, Math.max(10, z * 0.3));
    text(x, String(g.v), mx, my + (same ? z * 0.4 : 0), Math.max(13, Math.min(19, z * 0.42)), { c: "#f1ddff", w: 600 });
    x.restore();
    hit?.(mx, my, z * 0.5, api.say(U, g.a));
  });
}
export function plate(x, n, px, py, size, o = {}) {
  if (o.glow !== 0) glow(x, px, py, size * 2.1, "#e09a3a", 0.3);
  return text(x, String(n), px, py, size, { w: 700, ...o });
}
