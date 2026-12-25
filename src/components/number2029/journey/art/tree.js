// The tree of discoveries. A branch exists only when the link is stored. Small leaves show how much waits at its end.
import { sheet, bead, ease, HEX, TAU, lerp, el, rnd, text, glow, star, loop, facetArc, goldFill, NIGHT } from "./material.js";
export async function create(host, { calm, onItem }) {
  await document.fonts.load("600 20px Rubik", "א");
  const S = sheet(host),
    { x } = S,
    over = el("div", { class: "over" }),
    more = el("button", {
      type: "button",
      class: "turn b",
      onclick: () => {
        page++;
        build();
        L.restart();
      },
    });
  host.append(over, more);
  let cur = null,
    L0 = [],
    page = 0,
    B = null;
  const bez = (p, t) => {
    const u = 1 - t;
    return [
      u * u * u * p[0][0] + 3 * u * u * t * p[1][0] + 3 * u * t * t * p[2][0] + t * t * t * p[3][0],
      u * u * u * p[0][1] + 3 * u * u * t * p[1][1] + 3 * u * t * t * p[2][1] + t * t * t * p[3][1],
    ];
  };
  function build() {
    if (!S.fit() || !cur) return;
    const { W, H } = S,
      per = Math.min(W < 560 ? 8 : 12, Math.max(4, Math.floor((H - 120) / 52) * 2)),
      pages = Math.ceil(cur.links.length / per);
    page %= pages;
    const list = cur.links.slice(page * per, page * per + per);
    more.hidden = pages < 2;
    more.textContent = `עוד ${page + 1 < pages ? Math.min(per, cur.links.length - (page + 1) * per) : Math.min(per, cur.links.length)} קשרים`;
    const n = list.length,
      rows = Math.ceil(n / 2),
      top = H * (rows < 3 ? 0.2 : 0.09),
      bot = H * (rows < 3 ? 0.52 : 0.66),
      X = W / 2,
      base = H - 52,
      dx = Math.min(W * 0.2, 170);

    over.replaceChildren();
    // The crown first, so the tree reads from its top down and the trunk narrows as branches leave it.
    L0 = list.map((l, i) => {
      const side = i % 2 ? -1 : 1,
        r = Math.floor(i / 2),
        q = rows === 1 ? 0.35 : r / (rows - 1),
        y = lerp(top, bot, q) + (side < 0 ? Math.min(22, ((bot - top) / rows) * 0.32) : 0),
        bow = 1 - 0.34 * Math.pow(Math.abs(q - 0.55) / 0.55, 2),
        ex = X + side * dx * bow,
        jy = Math.min(base - 34, y + 46 + 34 * q),
        j = [X + side * 2 + Math.sin(jy * 0.021) * 7, jy],
        p = [j, [X + side * dx * 0.18, jy - 26], [X + side * dx * 0.5, y + 22], [ex, y]];
      const b = el(
        "button",
        { type: "button", class: "leaflabel " + (side > 0 ? "r" : "l"), onclick: () => onItem?.(l) },
        el("span", { text: l.label }),
      );
      b.style.cssText = `top:${y}px;width:${Math.max(56, Math.min(190, (side > 0 ? W - ex : ex) - 27))}px;${side > 0 ? "left" : "right"}:${side > 0 ? ex + 17 : W - ex + 17}px`;
      b.setAttribute("aria-label", `${l.label}. ${l.say}`);
      over.append(b);
      const half = b.offsetHeight / 2 + 2;
      b.style.top = `${Math.max(half, Math.min(H - half, y))}px`;
      return { l, p, side, b, d: 0.5 + (rows - r) * 0.1 + (side < 0 ? 0.05 : 0) };
    });
    B = { X, base, top, W, H };
  }
  const sway = (y) => B.X + Math.sin(y * 0.021) * 7;
  const L = loop(calm, (t) => {
    if (!B) return;
    const { W, H, base, top } = B;
    x.clearRect(0, 0, W, H);
    glow(x, B.X, H * 0.4, Math.min(W, H) * 0.62, "#7a4a14", 0.3);
    // Roots and ground
    const g0 = ease(t / 0.7);
    x.lineCap = "round";
    for (let i = 0; i < 7; i++) {
      const s = (i - 3) / 3;
      x.strokeStyle = "#8a5b20";
      x.lineWidth = (3.2 - Math.abs(s) * 1.4) * g0;
      x.beginPath();
      x.moveTo(sway(base - 8), base - 10);
      x.quadraticCurveTo(B.X + s * 36, base + 2, B.X + s * Math.min(120, W * 0.27) * g0, base + 17 + Math.abs(s) * 7);
      x.stroke();
    }
    // Trunk: thickness is the number of branches still above
    const hi = Math.min(...L0.map((l) => l.p[0][1]), base - 60) - 26,
      g = ease(t / 0.9),
      steps = 64;
    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < steps * g; i++) {
        const y0 = lerp(base, hi, i / steps),
          y1 = lerp(base, hi, (i + 1.6) / steps),
          up = L0.filter((l) => l.p[0][1] < y0).length,
          w = 3 + up * 1.7 + (i < 7 ? (7 - i) * 1.6 : 0);
        x.strokeStyle = [NIGHT.deep, "#a86f28", "#f6cf83"][pass];
        x.lineWidth = [w + 3, w, Math.max(1, w * 0.2)][pass];
        x.beginPath();
        x.moveTo(sway(y0) - (pass === 2 ? w * 0.22 : 0), y0);
        x.lineTo(sway(y1) - (pass === 2 ? w * 0.22 : 0), y1);
        x.stroke();
      }
    }
    let busy = t < 2.6;
    L0.forEach((o, n) => {
      const e = ease((t - o.d) / 0.7);
      if (e <= 0) return;
      const N = 26,
        w0 = 5.2;
      for (const [c, dw] of [
        [NIGHT.deep, 2.6],
        ["#b67b2d", 0],
        ["#f7d48c", -1],
      ]) {
        for (let i = 0; i < N * e; i++) {
          const a = bez(o.p, i / N),
            b = bez(o.p, Math.min(1, (i + 1.3) / N)),
            w = lerp(w0, 1.5, i / N) + dw;
          if (w <= 0.4) continue;
          x.strokeStyle = c;
          x.lineWidth = dw === -1 ? w * 0.34 : w;
          x.beginPath();
          x.moveTo(...a);
          x.lineTo(...b);
          x.stroke();
        }
      }
      // Small leaves, one for each item waiting at the far end
      const k = Math.min(11, o.l.size || 3);
      for (let i = 0; i < k; i++) {
        const u = 0.3 + (0.62 * (i + 0.5)) / k,
          q = ease((t - o.d - 0.3 - u * 0.5) / 0.4);
        if (q <= 0) continue;
        const p = bez(o.p, u),
          s = i % 2 ? 1 : -1,
          a = -Math.PI / 2 + s * (1 + rnd(n * 9 + i) * 0.5) + o.side * 0.35;
        x.save();
        x.translate(...p);
        x.rotate(a);
        x.scale(q, q);
        const z = 9.5 + rnd(i + n) * 3.5,
          lg = x.createLinearGradient(0, 0, z, 0);
        lg.addColorStop(0, "#7d4f16");
        lg.addColorStop(0.6, "#e2ad55");
        lg.addColorStop(1, "#fff0c4");
        x.fillStyle = lg;
        x.beginPath();
        x.moveTo(1, 0);
        x.quadraticCurveTo(z * 0.5, -z * 0.4, z, 0);
        x.quadraticCurveTo(z * 0.5, z * 0.4, 1, 0);
        x.fill();
        x.restore();
      }
      // The fruit: a stone for an expression, a jewel seal for a topic, a star for a number
      const [fx, fy] = o.p[3],
        f = ease((t - o.d - 0.55) / 0.5);
      if (f > 0) {
        if (o.l.type === "number") star(x, fx, fy, 8 * f, "#9fc4ff");
        else {
          x.save();
          x.translate(fx, fy);
          x.scale(f, f);
          const st = o.l.type === "topic" ? "gadol" : o.l.stone || "ragil";
          glow(x, 0, 0, 24, HEX[st], 0.5);
          if (o.l.type === "topic") {
            x.rotate(Math.PI / 4);
            x.fillStyle = goldFill(x, -9, 9);
            x.fillRect(-9, -9, 18, 18);
            x.fillStyle = NIGHT.deep;
            x.fillRect(-5.6, -5.6, 11.2, 11.2);
            x.fillStyle = "#ffd98a";
            x.fillRect(-2.6, -2.6, 5.2, 5.2);
          } else {
            x.fillStyle = "#f0c56b";
            x.beginPath();
            x.arc(0, 0, 11, 0, TAU);
            x.fill();
            facetArc(x, st, 0.6, 9.2, Math.PI, -Math.PI, 0.4);
          }
          x.restore();
        }
      }
      o.b.style.opacity = Math.max(0, f);
    });
    // The root seal
    const y = base + 16;
    glow(x, B.X, y, 70, "#e6a544", 0.5);
    x.fillStyle = NIGHT.deep;
    x.beginPath();
    x.ellipse(B.X, y, 46, 25, 0, 0, TAU);
    x.fill();
    for (let i = 0; i < 30; i++) bead(x, B.X + Math.cos((i / 30) * TAU) * 46, y + Math.sin((i / 30) * TAU) * 25, 2.7);
    text(x, cur.root, B.X, y + 1, cur.root.length > 5 ? 17 : 25, { max: 76, halo: 0 });
    return busy;
  });
  const ro = new ResizeObserver(() => {
    build();
    L.wake();
  });
  ro.observe(host);
  return {
    show(c) {
      cur = c;
      page = 0;
      build();
      L.restart();
    },
    destroy() {
      L.stop();
      ro.disconnect();
      host.replaceChildren();
    },
  };
}
