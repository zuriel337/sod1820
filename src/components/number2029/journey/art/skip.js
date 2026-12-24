// A cipher: its letters in order along one thread. The beads between two letters stand for the letters of the text that are passed over.
import { sheet, loop, ease, clamp, lerp, text, bead, glow, glyph, ready } from "./letters.js";

export async function create(host, { calm }) {
  await ready();
  const S = sheet(host), { c, x } = S;
  let cur = null;
  const L = loop(calm, (t) => {
    const { W, H } = S;
    if (!cur || !W) return false;
    x.clearRect(0, 0, W, H);
    glow(x, W / 2, H / 2, Math.min(W, H) * 0.7, "#b87426", 0.24);
    const letters = [...cur.term.replace(/\s/g, "")], n = letters.length;
    // Rows alternate direction, so the thread is continuous from the first letter to the last.
    const fits = Math.max(2, Math.floor((W - 40) / (W > 700 ? 110 : 70))), rows = Math.ceil(n / fits), per = Math.ceil(n / rows);
    const step = Math.min((W - 70) / Math.max(1, per - 1), 150), rh = Math.min((H - 90) / rows, 130), z = Math.min(step * 0.62, rh * 0.7, 74);
    const at = (i) => {
      const r = Math.floor(i / per), k = i % per, q = r % 2 ? per - 1 - k : k;
      return [W / 2 + (((rows === 1 ? n : per) - 1) / 2 - q) * step, H / 2 - 16 + (r - (rows - 1) / 2) * rh];
    };
    const P = letters.map((_, i) => at(i));
    letters.forEach((ch, i) => {
      const k = ease(clamp((t - i * 0.2) / 0.5, 0, 1));
      if (i && k > 0) {
        const [ax, ay] = P[i - 1], [bx, by] = P[i], dots = 9;
        for (let j = 1; j <= dots; j++) {
          const u = j / (dots + 1);
          if (u < k) bead(x, lerp(ax, bx, u), lerp(ay, by, u) + (ay === by ? Math.sin(u * Math.PI) * z * 0.5 : 0), 2.4);
        }
      }
    });
    letters.forEach((ch, i) => {
      const k = ease(clamp((t - i * 0.2) / 0.5, 0, 1));
      if (k > 0) glyph(x, ch, "gold", ...P[i], z, { a: k, k: 0.7 + 0.3 * k });
    });
    text(x, `דילוג ${cur.skip.toLocaleString("en")}`, W / 2, H - 26, 20, { w: 600 });
    return t < n * 0.2 + 0.6;
  });
  const ro = new ResizeObserver(() => { S.fit(); L.wake(); });
  ro.observe(host);
  return {
    show(p) {
      cur = p;
      c.setAttribute("role", "img"); c.removeAttribute("aria-hidden");
      c.setAttribute("aria-label", `${p.term}, דילוג ${p.skip}`);
      S.fit(); L.restart();
    },
    destroy() { L.stop(); ro.disconnect(); host.replaceChildren(); },
  };
}
