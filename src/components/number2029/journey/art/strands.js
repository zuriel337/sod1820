// Two expressions and every number they both reach. Each number is one strand, coloured by the two methods that meet in it.
import { sheet, loop, ease, lerp, clamp, rgba, HEX, glow, text, bead, lines, units, glyph, ready, NIGHT } from "./letters.js";
import { shape, method } from "../journeyReading2029.js";
export async function create(host, { calm, onItem }) {
  await ready();
  const S = sheet(host),
    { c, x } = S;
  let cur = null,
    G = null,
    hits = [];
  const word = (p, w, z, cx, cy) => {
    const U = units(shape("רגיל", p)),
      q = lines(U, w, z, { h: z * 2.5, lead: 1.16 });
    q.U = U;
    q.P.forEach((a) => {
      a.x += cx - w / 2;
      a.y = cy + (a.row - (q.rows - 1) / 2) * q.z * 1.16;
    });
    return q;
  };
  function lay() {
    if (!S.fit() || !cur) return;
    const { W, H } = S,
      wide = W > 700,
      n = cur.at.length;
    G = { wide, n };
    if (wide) {
      const w = Math.min(300, W * 0.25);
      G.a = word(cur.a, w, 74, W - w / 2 - 14, H / 2);
      G.b = word(cur.b, w, 74, w / 2 + 14, H / 2);
      G.p = [
        [W - w - 34, H / 2],
        [w + 34, H / 2],
      ];
    } else {
      G.a = word(cur.a, W - 30, 48, W / 2, H * 0.12);
      G.b = word(cur.b, W - 30, 48, W / 2, H * 0.88);
      const e = (q) => (q.rows / 2) * q.z * 1.16 + 12;
      G.p = [
        [W / 2, H * 0.12 + e(G.a)],
        [W / 2, H * 0.88 - e(G.b)],
      ];
    }
    const span = wide ? Math.min(H * 0.8, n * 82) : Math.min(W * 0.8, n * 104),
      gap = n > 1 ? span / (n - 1) : 0;
    G.off = cur.at.map((_, i) => (n > 1 ? (i - (n - 1) / 2) * Math.min(gap, wide ? 92 : 118) : 0));
  }
  const at = (i, u) => {
    const [[ax, ay], [bx, by]] = G.p,
      k = Math.sin(u * Math.PI) ** 0.8 * G.off[i],
      s = (1 - Math.abs(u * 2 - 1)) * 0 + (i - (G.n - 1) / 2) * 3.2;
    return G.wide ? [lerp(ax, bx, u), ay + k + s] : [ax + k + s, lerp(ay, by, u)];
  };
  const L = loop(calm, (t) => {
    if (!G) return;
    const { W, H } = S;
    x.clearRect(0, 0, W, H);
    hits = [];
    const mid = [W / 2, H / 2];
    glow(x, ...mid, Math.min(W, H) * 0.6, "#b87426", 0.26);
    cur.at.forEach(([v, ka, kb], i) => {
      const q = ease(clamp((t - 0.25 - i * 0.16) / 1.1, 0, 1)),
        lit = ease(clamp((t - 1.2 - i * 0.16) / 0.5, 0, 1));
      for (const [u0, k] of [
        [0, ka],
        [1, kb],
      ]) {
        const h = k === "רגיל" ? HEX.gold : HEX[method(k).s];
        for (const [col, w] of [
          [rgba(NIGHT.deep, 0.9), 11],
          [rgba(h, 0.95), 7],
          ["rgba(255,255,255,.42)", 1.6],
        ]) {
          x.strokeStyle = col;
          x.lineWidth = w;
          x.lineCap = "round";
          x.beginPath();
          for (let j = 0; j <= 24; j++) {
            const p = at(i, Math.abs(u0 - (0.5 * q * j) / 24));
            j ? x.lineTo(...p) : x.moveTo(...p);
          }
          x.stroke();
        }
      }
      if (lit > 0) {
        const [px, py] = at(i, 0.5),
          r = (v > 999 ? 31 : 28) * lit;
        glow(x, px, py, r * 2.6, "#e6a544", 0.4 * lit);
        x.fillStyle = NIGHT.deep;
        x.beginPath();
        x.arc(px, py, r, 0, 7);
        x.fill();
        for (let j = 0; j < 22; j++) bead(x, px + Math.cos((j / 22) * 6.283) * r, py + Math.sin((j / 22) * 6.283) * r, 2.1);
        x.globalAlpha = lit;
        text(x, String(v), px, py + 1, 20, { w: 700, halo: 0, max: r * 1.5 });
        x.globalAlpha = 1;
        hits.push([px, py, v]);
      }
      if (G.wide && lit > 0) {
        x.globalAlpha = lit;
        for (const [u, k] of [
          [0.24, ka],
          [0.76, kb],
        ]) {
          const p = at(i, u);
          text(x, method(k).l, p[0], p[1] - 14, 15, { w: 500, c: "#f0dcae" });
        }
        x.globalAlpha = 1;
      }
    });
    for (const q of [G.a, G.b]) q.U.list.forEach((u, i) => glyph(x, u.c, "gold", q.P[i].x, q.P[i].y, q.z));
    return t < 1.9 + G.n * 0.16;
  });
  const ro = new ResizeObserver(() => {
    lay();
    L.wake();
  });
  ro.observe(host);
  c.addEventListener("click", (e) => {
    const r = c.getBoundingClientRect(),
      h = hits.find((h) => Math.hypot(h[0] - e.clientX + r.left, h[1] - e.clientY + r.top) < 34);
    if (h) onItem?.({ v: h[2] });
  });
  return {
    show(p) {
      cur = p;
      c.setAttribute("role", "img");
      c.removeAttribute("aria-hidden");
      c.setAttribute("aria-label", `${p.a} ו${p.b} נפגשים ב־${p.at.map((q) => q[0]).join(", ")}`);
      lay();
      L.restart();
    },
    destroy() {
      L.stop();
      ro.disconnect();
      host.replaceChildren();
    },
  };
}
