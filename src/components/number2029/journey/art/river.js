// The river. Documents stand on its banks in the order of time. A longer stretch of water is a longer stretch of time.
import { sheet, bead, ease, TAU, clamp, lerp, el, rnd, text, glow, load, loop, goldFill, rgba, NIGHT } from "./material.js";
const day = (d) => (d ? d.slice(0, 10).split("-").reverse().map(Number).join(".") : "");
export async function create(host, { calm, onSay, onItem }) {
  await document.fonts.load("600 20px Rubik", "א");
  const S = sheet(host),
    { c, x } = S;
  let D = [],
    Y = [],
    i = 0,
    cam = 0,
    camx = 0,
    cur = null,
    my = 0,
    box = null;
  const prev = el("button", { type: "button", class: "turn a", text: "המסמך הקודם", onclick: () => go(-1) }),
    next = el("button", { type: "button", class: "turn b", text: "המסמך הבא", onclick: () => go(1) });
  host.append(prev, next);
  const mid = (z) => Math.sin(z * 0.62) * 0.62 + Math.sin(z * 0.23 + 1) * 0.4,
    wid = (z) => 0.5 + 0.06 * Math.sin(z * 1.7);
  function go(d) {
    const n = clamp(i + d, 0, D.length - 1);
    if (n === i && d) return;
    i = n;
    prev.disabled = i === 0;
    next.disabled = i === D.length - 1;
    const q = D[i];
    onSay?.(q.t, `התאריך הרשום לתמונה: ${day(q.on)}`);
    L.wake();
  }
  const L = loop(calm, (t) => {
    const { W, H } = S;
    if (!W || !D.length) return;
    const hy = H * 0.2,
      F = Math.min(W * 1.08, H * 1.36),
      sf = F / 1.5,
      dw = Math.min(1.02, (D[i].img.width / D[i].img.height) * 0.62) * sf,
      tz = D[i].z - 1.5,
      tx = D[i].x - D[i].side * clamp((W / 2 - dw / 2 - 12) / sf, 0, 0.2);
    cam = calm.matches ? tz : lerp(cam, tz, 0.055);
    camx = calm.matches ? tx : lerp(camx, tx, 0.055);
    const T = calm.matches ? 0 : t,
      P = (px, z) => {
        const d = z - cam;
        return [W / 2 + (F * (px - camx)) / d, hy + (F * 0.72) / d, F / d];
      };
    x.clearRect(0, 0, W, H);
    const sky = x.createLinearGradient(0, 0, 0, hy * 1.4);
    sky.addColorStop(0, rgba(NIGHT.ground, 0));
    sky.addColorStop(1, NIGHT.leaf);
    x.fillStyle = sky;
    x.fillRect(0, 0, W, hy * 1.4);
    glow(x, W / 2 - camx * 30, hy, W * 0.55, "#c98532", 0.5);
    const land = x.createLinearGradient(0, hy, 0, H);
    land.addColorStop(0, NIGHT.ground);
    land.addColorStop(1, rgba(NIGHT.ground, 0));
    x.fillStyle = land;
    x.fillRect(0, hy, W, H - hy);
    // Water, far to near
    const Z = [];
    for (let z = cam + 0.42, s = 0.03; z < cam + 26; z += s, s *= 1.04) Z.push(z);
    for (let k = Z.length - 1; k > 0; k--) {
      const a = Z[k - 1],
        b = Z[k],
        A = P(mid(a) - wid(a), a),
        B = P(mid(a) + wid(a), a),
        C = P(mid(b) + wid(b), b),
        E = P(mid(b) - wid(b), b),
        f = Math.exp(-(a - cam) * 0.16),
        sh = 0.32 + 0.18 * Math.sin(a * 5 - T * 1.2 + Math.sin(a * 2.3) * 1.6);
      const wg = x.createLinearGradient(A[0], 0, B[0], 0),
        co = (m, q) =>
          `rgb(${Math.round(lerp(120, m[0] + q * sh, f))},${Math.round(lerp(76, m[1] + q * sh, f))},${Math.round(lerp(34, m[2] + q * 1.5 * sh, f))})`;
      wg.addColorStop(0, co([6, 10, 34], 10));
      wg.addColorStop(0.3, co([14, 34, 92], 34));
      wg.addColorStop(0.52 + 0.1 * Math.sin(a * 2.3 - T * 0.5), co([44, 70, 138], 74));
      wg.addColorStop(0.75, co([14, 34, 92], 34));
      wg.addColorStop(1, co([6, 10, 34], 10));
      x.fillStyle = wg;
      x.beginPath();
      x.moveTo(A[0], A[1]);
      x.lineTo(B[0], B[1]);
      x.lineTo(C[0], C[1] - 0.6);
      x.lineTo(E[0], E[1] - 0.6);
      x.fill();
      for (const [s, p, q] of [
        [-1, A, E],
        [1, B, C],
      ]) {
        x.strokeStyle = `rgba(236,184,98,${0.25 + 0.6 * f})`;
        x.lineWidth = clamp(p[2] * 0.011, 0.5, 4);
        x.beginPath();
        x.moveTo(p[0], p[1]);
        x.lineTo(q[0], q[1]);
        x.stroke();
      }
    }
    // Light carried by the current, moving forward in time
    x.save();
    x.globalCompositeOperation = "lighter";
    for (let n = 0; n < 170; n++) {
      const z = cam + 0.45 + ((rnd(n) * 14 + T * 0.42) % 14),
        u = (rnd(n + 80) * 2 - 1) * 0.82,
        [px, py, s] = P(mid(z) + u * wid(z), z),
        tw = 0.35 + 0.65 * Math.abs(Math.sin(T * 1.3 + n));
      x.fillStyle = `rgba(255,220,150,${0.6 * tw * Math.exp(-(z - cam) * 0.2)})`;
      x.beginPath();
      x.ellipse(px, py, clamp(s * (0.02 + 0.06 * rnd(n + 9)), 1, 26), clamp(s * 0.0035, 0.5, 2), 0, 0, TAU);
      x.fill();
    }
    x.restore();
    // Beside text the land melts into the ground of the journey. The documents are drawn after it, so they are never faded.
    if (W > 520) {
      const side = x.createLinearGradient(0, 0, W, 0);
      side.addColorStop(0, "#000");
      side.addColorStop(0.16, "rgba(0,0,0,0)");
      side.addColorStop(0.84, "rgba(0,0,0,0)");
      side.addColorStop(1, "#000");
      x.save();
      x.globalCompositeOperation = "destination-out";
      x.fillStyle = side;
      x.fillRect(0, 0, W, H);
      x.restore();
    }
    // Year stones on the near bank
    Y.forEach((y) => {
      const d = y.z - cam;
      if (d < 0.7 || d > 16) return;
      const [px, py, s] = P(mid(y.z) - y.side * (wid(y.z) + 0.28), y.z),
        fs = clamp(s * 0.115, 9, 40);
      x.globalAlpha = clamp((d - 0.7) * 2, 0, 1) * clamp(1.4 - d / 12, 0, 1);
      text(x, String(y.y), px, py - fs * 0.4, fs, { w: 500, c: "#c99a4e", halo: 0 });
      x.globalAlpha = 1;
    });
    box = null;
    [...D].reverse().forEach((q) => {
      const d = q.z - cam;
      if (d < 0.55 || d > 22) return;
      const [px, py, s] = P(q.x, q.z),
        ar = q.img.width / q.img.height,
        w = Math.min(1.02, ar * 0.62) * s,
        h = w / ar,
        base = py - 0.1 * s,
        on = q === D[i],
        a = clamp((d - 0.55) * 3, 0, 1) * clamp(1.5 - d / 11, 0.12, 1);
      x.globalAlpha = a;
      const pad = 0.018 * s;
      // Reflection, stand, frame, and the whole document
      x.fillStyle = "rgba(0,0,0,.55)";
      x.beginPath();
      x.ellipse(px, py, w * 0.56, 0.045 * s, 0, 0, TAU);
      x.fill();
      x.fillStyle = goldFill(x, base, py);
      x.fillRect(px - w * 0.3, base, w * 0.6, py - base);
      x.fillStyle = NIGHT.deep;
      x.fillRect(px - w * 0.3 + 1, base + pad * 0.6, w * 0.6 - 2, py - base - pad);
      x.fillStyle = goldFill(x, base - h - pad * 2, base);
      x.fillRect(px - w / 2 - pad, base - h - pad * 2, w + pad * 2, h + pad * 2);
      x.fillStyle = "#fff";
      x.drawImage(q.img, px - w / 2, base - h - pad, w, h);
      if (!on) {
        x.fillStyle = rgba(NIGHT.deep, clamp((d - 1.5) * 0.25, 0.12, 0.55));
        x.fillRect(px - w / 2, base - h - pad, w, h);
      }
      if (s > 60) text(x, day(q.on), px, (base + py) / 2, clamp(s * 0.056, 10, 19), { w: 600, halo: 0, max: w * 0.56 });
      if (on) box = [px - w / 2, base - h, w, h + 0.1 * s, q];
      x.globalAlpha = 1;
    });
    return !calm.matches;
  });
  const lay = () => {
      S.fit();
      L.wake();
    },
    ro = new ResizeObserver(lay);
  ro.observe(host);
  c.style.touchAction = "pan-y";
  let d = null;
  c.addEventListener("pointerdown", (e) => {
    d = e.clientX;
    c.setPointerCapture(e.pointerId);
  });
  c.addEventListener("pointerup", (e) => {
    if (d == null) return;
    const m = e.clientX - d;
    d = null;
    if (Math.abs(m) > 34) return go(m > 0 ? 1 : -1);
    const r = c.getBoundingClientRect(),
      px = e.clientX - r.left,
      py = e.clientY - r.top;
    if (box && px > box[0] && px < box[0] + box[2] && py > box[1] && py < box[1] + box[3]) onItem?.(box[4]);
  });
  return {
    async show(z) {
      const me = ++my,
        all = await Promise.all(z.docs.map((q) => load(q.src).then((img) => ({ ...q, img }), () => null))),
        docs = all.filter(Boolean);
      if (me !== my) return;
      if (!docs.length) throw new Error("no-image");
      const ms = (q) => Date.parse(q);
      let zz = 2;
      D = docs.map((q, n) => {
        if (n) {
          const days = (ms(q.on) - ms(docs[n - 1].on)) / 864e5;
          zz += 1.15 + 2.1 * Math.sqrt(days / 365);
        }
        const side = n % 2 ? -1 : 1;
        return { ...q, z: zz, side, x: mid(zz) + side * (wid(zz) + 0.36) };
      });
      Y = [];
      for (let y = +D[0].on.slice(0, 4) + 1; y <= +D.at(-1).on.slice(0, 4); y++) {
        const at = Date.parse(`${y}-01-01`),
          k = D.findIndex((q) => ms(q.on) >= at);
        if (k < 1) continue;
        const a = D[k - 1],
          b = D[k];
        Y.push({ y, z: lerp(a.z, b.z, (at - ms(a.on)) / (ms(b.on) - ms(a.on) || 1)), side: k % 2 ? 1 : -1 });
      }
      i = 0;
      cam = calm.matches ? 0 : -1;
      camx = 0;
      S.fit();
      prev.disabled = true;
      next.disabled = D.length < 2;
      go(0);
      L.restart();
    },
    destroy() {
      my++;
      L.stop();
      ro.disconnect();
      host.replaceChildren();
    },
  };
}
