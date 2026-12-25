// The living book of methods. A letter stands on the right page, crosses the fold, and opens on the left one.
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
  goldFill,
  bead,
  rgba,
  HEX,
  put,
  morph,
} from "./letters.js";
const page = (x, sx, x1, y0, y1, s) => {
  const k = (y1 - y0) * 0.045;
  x.beginPath();
  x.moveTo(sx, y0 + k);
  x.bezierCurveTo(lerp(sx, x1, 0.22), y0 - k * 0.9, lerp(sx, x1, 0.6), y0 - k * 0.4, x1, y0);
  x.lineTo(x1, y1);
  x.bezierCurveTo(lerp(sx, x1, 0.6), y1 - k * 0.4, lerp(sx, x1, 0.22), y1 - k * 0.9, sx, y1 + k);
  x.closePath();
};
function book(x, b) {
  const { sx, x0, x1, y0, y1 } = b;
  for (let i = 4; i > 0; i--)
    for (const e of [x0 - i * 1.1, x1 + i * 1.1]) {
      page(x, sx, e, y0 + i * 2.2, y1 + i * 2.4);
      x.fillStyle = i % 2 ? "#a87431" : NIGHT.deep;
      x.fill();
    }
  for (const e of [x0, x1]) {
    page(x, sx, e, y0, y1);
    const g = x.createLinearGradient(sx, 0, e, 0);
    g.addColorStop(0, NIGHT.deep);
    g.addColorStop(0.12, NIGHT.leafDeep);
    g.addColorStop(0.45, NIGHT.leaf);
    g.addColorStop(1, NIGHT.leafDeep);
    x.fillStyle = g;
    x.fill();
    x.lineWidth = 1.4;
    x.strokeStyle = "#9a6a2b";
    x.stroke();
    x.save();
    x.translate(0, 0);
    page(x, sx + (e > sx ? 9 : -9), e + (e > sx ? -8 : 8), y0 + 9, y1 - 9);
    x.lineWidth = 0.8;
    x.strokeStyle = "rgba(230,179,92,.34)";
    x.stroke();
    x.restore();
  }
}
function lay(sc, W, H) {
  const bw = Math.min(W - 18, 940),
    b = { sx: W / 2, x0: W / 2 - bw / 2, x1: W / 2 + bw / 2, y0: 10, y1: H - 14 },
    pw = bw / 2,
    foot = Math.min(58, H * 0.15),
    h = b.y1 - b.y0 - foot - 16;
  const G = { b, pw, foot, h, rc: b.sx + pw / 2, lc: b.sx - pw / 2, mid: b.y0 + 10 + h / 2 };
  const col = (U) => {
    const n = U.list.length,
      byWord = U.word || n > 9;
    const rows = byWord
      ? U.s.words.map((_, w) =>
          U.list
            .map((u, i) => [u, i])
            .filter(([u]) => u.w === w)
            .map((q) => q[1]),
        )
      : U.list.map((_, i) => [i]);
    const rh = Math.min(h / rows.length, W > 700 ? 96 : 72);
    let z = rh * 0.66;
    const need = (r) =>
      r.reduce((s, i) => {
        const u = U.list[i];
        return (
          s +
          wide(u.c, z) +
          z * 0.1 +
          (u.tail ? 0 : u.more.length < 5 ? u.more.reduce((a, e) => a + wide(e.c, z * 0.8) + z * 0.09, 0) : Math.min(u.more.length, 9) * z * 0.62)
        );
      }, 0);
    const room = pw - 30 - (byWord ? 44 : 46);
    rows.forEach((r) => {
      const q = need(r);
      if (q > room) z *= room / q;
    });
    return { U, rows, rh, z, top: G.mid - (rh * (rows.length - 1)) / 2, byWord };
  };
  if (isTurn(sc)) {
    G.B = col(sc.B);
    if (sc.A) G.A = col(sc.A);
  } else {
    const w = (U) => {
      const q = lines(U, pw - 34, Math.min(58, pw * 0.24), { h: h * 0.94, lead: 1.32 });
      q.U = U;
      q.P.forEach((p) => (p.y = G.mid + (p.row - (q.rows - 1) / 2) * q.z * 1.32));
      return q;
    };
    if (sc.B.fan) {
      G.fan = sc.B.list;
    } else if (sc.B.s.k === "רגיל" || sc.B.word) G.wB = w(sc.B);
    else G.B = col(sc.B);
    if (sc.A) G.wA = w(sc.A);
  }
  return G;
}
function paint(x, G, t, { sc, hit }) {
  const { b, pw } = G;
  book(x, b);
  const fy = b.y1 - G.foot * 0.5,
    num = Math.min(30, pw * 0.17);
  const foot = (n, px, a = 1) => {
    x.save();
    x.globalAlpha = a;
    x.strokeStyle = "rgba(230,179,92,.5)";
    x.lineWidth = 1;
    x.beginPath();
    x.moveTo(px - pw * 0.36, b.y1 - G.foot);
    x.lineTo(px + pw * 0.36, b.y1 - G.foot);
    x.stroke();
    plate(x, n, px, fy, num, { glow: 0 });
    x.restore();
  };
  const rowsOf = (U, at, L, ghost) => {
    const z = L.z,
      P = [];
    L.rows.forEach((r, w) => {
      const y = L.top + w * L.rh;
      let q0 = G.rc + r.reduce((s, i) => s + wide(U.list[i].c, z) + z * 0.1, 0) / 2,
        q1 = b.sx - 20,
        sum = 0,
        all = 0;
      r.forEach((i) => {
        const g = U.list[i],
          k = at(i),
          cw = wide(g.c, z) + z * 0.1,
          x0 = q0 - cw / 2,
          x1 = q1 - cw / 2,
          _e = 0;
        let ex = lerp(x0, x1, k);
        q0 -= cw;
        if (U.gaps.length) ex = lerp(x0, G.lc + pw * 0.2, k);
        P[i] = { x: ex, y };
        if (g.from) {
          if (ghost) put(x, morph(g.from, g.from, 0, g.stone), x0, y, z, { a: k ? 0.3 : 1 });
          put(x, morph(g.from, g.c, k, g.stone), ex, y, z, { a: k ? 1 : 0 });
          q1 -= cw;
        } else {
          if (!ghost) {
            if (k <= 0) return;
          } else if (k > 0) glyph(x, g.c, g.stone, x0, y, z, { a: 0.26 });
          const m = g.tail ? 0 : g.more.length,
            sp = Math.min(
              z * 0.62,
              m
                ? (pw - 66 - r.reduce((s, q) => s + wide(U.list[q].c, z) + z * 0.1, 0)) /
                    Math.max(
                      1,
                      r.reduce((s, q) => s + U.list[q].more.length, 0),
                    )
                : 0,
            ),
            ws = m && m < 5 ? g.more.map((e) => wide(e.c, z * 0.8) + z * 0.09) : null,
            tot = ws ? ws.reduce((a, b) => a + b, 0) : m * sp;
          opened(x, U, i, ex, y, z, k, {
            place: (j) =>
              ws
                ? [-(cw * 0.5 + ws.slice(0, j).reduce((a, b) => a + b, 0) + ws[j] / 2), z * 0.05, 0.8]
                : [-(cw * 0.5 + sp * (j + 0.42)), z * 0.06, Math.min(0.74, (sp / z) * 1.3)],
          });
          q1 -= cw + tot * k;
        }
        sum += g.v * (k > 0.55 ? 1 : 0);
        all = Math.max(all, k);
        hit(ex, y, L.rh * 0.5, sc.api.say(U, i));
      });
      if (!U.gaps.length && (ghost || at(r[0]) > 0.5))
        text(
          x,
          String(
            L.byWord
              ? U.list.length && r.reduce((s, i) => s + Math.round(lerp(U.list[i].base, U.list[i].v, at(i) > 0.55 ? 1 : 0)), 0)
              : at(r[0]) > 0.55
                ? U.list[r[0]].v
                : U.list[r[0]].base,
          ),
          b.x0 + 16,
          y,
          Math.min(18, L.rh * 0.36),
          { w: 500, c: "#e9d2a0", halo: 0, a: "left", d: "ltr" },
        );
    });
    if (U.gaps.length) gapMarks(x, U, P, z * 0.9, at, hit, sc.api);
  };
  if (isTurn(sc)) {
    const { U, u, at } = stay(sc, t),
      L = sc.A && U === sc.A ? G.A : G.B;
    rowsOf(U, at, L, 1);
    const rag = U.s.groups.reduce((s, g) => s + g.base, 0);
    foot(rag, G.rc);
    foot(u >= 1 ? U.s.total : u <= 0 ? rag : U.gaps.length ? upto(U, at) : upto(U, at), G.lc);
    return;
  }
  const { ga, gb, go } = twoSides(sc, t),
    knot = { x: b.sx, y: fy };
  const side = (q, k) =>
    q.U.list.forEach((g, i) => {
      const p = q.P[i];
      if (!p) return;
      glyph(x, g.c, q.U.s.k === "רגיל" ? "gold" : q.U.s.m.s, p.x, p.y, q.z, { a: k(i) });
      if (k(i) > 0.9) hit(p.x, p.y, q.z * 0.6, sc.api.say(q.U, i));
    });
  if (G.wA) {
    G.wA.P.forEach((p) => (p.x += 0));
    x.save();
    const S = G.wA.P.map((p) => ({ ...p, x: p.x - (pw - 34) / 2 + G.rc }));
    G.wA.U.list.forEach((g, i) => {
      const s = G.wA.U.s.k === "רגיל" ? "gold" : G.wA.U.s.m.s;
      glyph(x, g.c, s, S[i].x, S[i].y, G.wA.z, { a: go && ga(i) > 0 ? 0.62 : 1 });
      if (go) travel(x, g, S[i], knot, G.wA.z, ga(i), 0.12, s);
      hit(S[i].x, S[i].y, G.wA.z * 0.6, sc.api.say(G.wA.U, i));
    });
    x.restore();
  }
  if (G.fan)
    G.fan.forEach((f, i) => {
      const k = gb(i),
        y = G.mid + (i - (G.fan.length - 1) / 2) * Math.min(52, G.h / G.fan.length),
        px = lerp(knot.x, G.lc, k);
      x.save();
      x.globalAlpha = k;
      text(x, f.c, px, lerp(knot.y, y, k), Math.min(23, pw * 0.13), { max: pw - 36, c: f.stone === "gold" ? undefined : HEX[f.stone], w: 600 });
      x.restore();
      hit(G.lc, y, 24, sc.api.item({ phrase: f.item.phrase, k: f.item.k }));
    });
  else if (G.B) rowsOf(sc.B, gb, G.B, 0);
  else {
    const S = G.wB.P.map((p) => ({ ...p, x: p.x - (pw - 34) / 2 + G.lc }));
    G.wB.U.list.forEach((g, i) => {
      const k = gb(i),
        s = G.wB.U.s.k === "רגיל" ? "gold" : G.wB.U.s.m.s,
        q = ease(k);
      if (!go && !G.wA) {
        glyph(x, g.c, s, S[i].x - G.lc + G.rc, S[i].y, G.wB.z, { a: 0.3 });
      }
      glyph(x, g.c, s, lerp(go ? knot.x : S[i].x - G.lc + G.rc, S[i].x, q), lerp(go ? knot.y : S[i].y, S[i].y, q), G.wB.z, {
        a: Math.min(1, k * 1.8),
        k: go ? 0.5 + 0.5 * q : 1,
      });
      if (k > 0.9) hit(S[i].x, S[i].y, G.wB.z * 0.6, sc.api.say(G.wB.U, i));
    });
  }
  if (go) {
    for (let i = 0; i < 13; i++) {
      const q = i / 12;
      if (Math.abs(q - 0.5) > t * 0.5 + 0.02) continue;
      bead(x, lerp(G.rc - pw * 0.2, G.lc + pw * 0.2, q), b.y1 - G.foot * 0.5 + Math.sin(q * Math.PI) * 0, 2.3);
    }
    foot(sc.v, G.rc);
    foot(sc.v, G.lc, clamp((t - 0.4) * 3, 0, 1));
  } else foot(sc.v, G.lc);
}
export const create = (h, o) => bench(h, o, { lay, paint });
