// ריבוע: every row writes the word up to one more letter, and the rows are added together. Each word has a figure of its own.
// The same rows stand as a triangle, or against a full square in which the letters that are not counted stay faint.
import { sheet, loop, ease, clamp, lerp, text, glow, glyph, ready, HEX, rgba } from "./letters.js";

const SUM = 2.1; // Room for a row's sum, in letters.

export async function create(host, { calm, onSay }) {
  await ready();
  const S = sheet(host), { c, x } = S;
  let cur = null, G = null, from = 0, to = 0, intro = true;

  // The arrangement of words that lets the letters be largest.
  const lay = () => {
    const { W, H } = S, words = cur.words.map((w) => w.length), n = words.length;
    let best = null;
    for (let per = 1; per <= n; per++) {
      const rows = [];
      for (let i = 0; i < n; i += per) rows.push(words.slice(i, i + per).map((k, j) => ({ k, w: i + j })));
      const wide = Math.max(...rows.map((r) => r.reduce((s, b) => s + b.k + SUM, 0) + (r.length - 1) * 0.5));
      const high = rows.reduce((s, r) => s + Math.max(...r.map((b) => b.k)), 0) + (rows.length - 1) * 0.6;
      const z = Math.min((W > 560 ? W * 0.76 : W - 24) / wide, (H - 92) / high, W > 560 ? 84 : 62);
      if (!best || z > best.z) best = { z, rows, high };
    }
    const { z, rows, high } = best, B = [];
    let y = (H - 58 - high * z) / 2 + 6;
    for (const r of rows) {
      const full = (r.reduce((s, b) => s + b.k + SUM, 0) + (r.length - 1) * 0.5) * z, tall = Math.max(...r.map((b) => b.k));
      let right = W / 2 + full / 2;
      for (const b of r) { B[b.w] = { right, y: y + (tall - b.k) * z, k: b.k }; right -= (b.k + SUM + 0.5) * z; }
      y += (tall + 0.6) * z;
    }
    return { z, B, W, H };
  };

  const L = loop(calm, (t) => {
    if (!cur || !G) return false;
    const { z, B, W, H } = G, n = cur.rows.length, beat = Math.min(0.42, 3 / n);
    const end = n * beat + 0.5, m = intro ? to : lerp(from, to, ease(clamp(t / 0.8, 0, 1)));
    G.m = m;
    x.clearRect(0, 0, W, H);
    glow(x, W / 2, H * 0.44, Math.min(W, H) * 0.66, HEX.ribua, 0.13);
    cur.rows.forEach((r, q) => {
      const k = intro ? ease(clamp((t - q * beat) / 0.5, 0, 1)) : 1;
      if (k <= 0) return;
      const b = B[r.w], word = cur.words[r.w], slack = ((b.k - r.n) / 2) * z * (1 - m);
      const y = b.y + (r.i + 0.5) * z, X = (j) => b.right - slack - (j + 0.5) * z;
      word.forEach((ch, j) => {
        if (j > r.i) { if (m > 0.02) glyph(x, ch, "gold", X(j), y, z * 0.8, { a: 0.17 * m * k }); return; }
        const added = j === r.i;
        // The letters of the row above come down, and one new letter joins them.
        const px = added ? X(j) : lerp(X(j) - (0.5 * z) * (1 - m), X(j), k), py = added ? y : lerp(y - z, y, k);
        glyph(x, ch, added ? "ribua" : "gold", px, py, z * 0.8, { a: added ? k : Math.min(1, k * 1.6), k: added ? 0.5 + 0.5 * k : 1 });
      });
      const edge = lerp(X(r.i) - z * 0.5, b.right - b.k * z, m);
      x.globalAlpha = k;
      text(x, r.v.toLocaleString("en"), edge - z * (SUM / 2 - 0.05), y, clamp(z * 0.46, 13, 26), { w: 600, max: z * (SUM - 0.35) });
      x.globalAlpha = 1;
    });
    const a = intro ? ease(clamp((t - n * beat) / 0.5, 0, 1)) : 1;
    if (a > 0) {
      x.globalAlpha = a;
      x.strokeStyle = rgba("#ffdf9a", 0.5); x.lineWidth = 2.4; x.lineCap = "round"; x.setLineDash([0, 6]);
      x.beginPath(); x.moveTo(W / 2 - 62, H - 54); x.lineTo(W / 2 + 62, H - 54); x.stroke(); x.setLineDash([]);
      text(x, cur.total.toLocaleString("en"), W / 2, H - 27, 32, { w: 700 });
      x.globalAlpha = 1;
    }
    return t < (intro ? end : 0.8);
  });
  const ro = new ResizeObserver(() => { if (S.fit() && cur) { G = lay(); L.wake(); } });
  ro.observe(host);
  c.addEventListener("click", (e) => {
    if (!G) return;
    const px = e.offsetX, py = e.offsetY;
    const r = cur.rows.find((q) => { const b = G.B[q.w]; return px < b.right && px > b.right - (b.k + SUM) * G.z && Math.abs(py - b.y - (q.i + 0.5) * G.z) < G.z / 2; });
    if (r) onSay?.(cur.words[r.w].slice(0, r.n).join(""), `השורה הזאת היא ${r.v.toLocaleString("en")}`);
  });
  return {
    show({ read, square }) {
      const same = cur && cur.id === read.phrase;
      if (!same) {
        cur = { id: read.phrase, total: read.total, words: [], rows: [] };
        for (const g of read.groups) {
          (cur.words[g.w] ||= []).push(g.c);
          cur.rows.push({ w: g.w, i: g.i, n: g.i + 1, v: g.v });
        }
      }
      intro = !same; from = same ? (G?.m ?? to) : 0; to = square ? 1 : 0;
      c.setAttribute("role", "img"); c.removeAttribute("aria-hidden");
      c.setAttribute("aria-label", `${cur.rows.map((r) => `${cur.words[r.w].slice(0, r.n).join("")} ${r.v}`).join(", ")}. יחד ${read.total}`);
      if (!same || !G) { S.fit(); G = lay(); }
      L.restart();
    },
    destroy() { L.stop(); ro.disconnect(); host.replaceChildren(); },
  };
}
