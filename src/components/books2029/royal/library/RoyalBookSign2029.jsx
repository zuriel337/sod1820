import React, { useMemo } from "react";
// Every book is drawn from its own numbers: nothing here is ornament that the book does not carry. 400 by 400, one ink and one light.
const at = (r, a) => [200 + r * Math.cos(a), 200 + r * Math.sin(a)], n = v => Math.round(v * 10) / 10, TAU = Math.PI * 2;
const line = (a, b) => `M${n(a[0])} ${n(a[1])}L${n(b[0])} ${n(b[1])}`;
const SIGNS = {
  // 70 rows of 26: 1,820 stones, narrowing as they rise.
  tower: () => { let d = ""; for (let row = 0; row < 70; row++) { const w = 236 - row * 2.1, y = 372 - row * 4.9; for (let i = 0; i < 26; i++) d += `M${n(200 - w / 2 + (i + .5) * w / 26)} ${n(y)}h.01`; } return [["dots", d], ["light", "M200 28V14M188 34L178 24M212 34L222 24"]]; },
  gates: () => { const p = Array.from({ length: 22 }, (_, i) => at(176, TAU * i / 22 - Math.PI / 2)); let d = "", first = ""; for (let i = 0; i < 22; i++) for (let j = i + 1; j < 22; j++) { if (i) d += line(p[i], p[j]); else first += line(p[i], p[j]); } return [["net", d], ["light thin", first], ["dots big", p.map(q => `M${n(q[0])} ${n(q[1])}h.01`).join("")]]; },
  lights: ({ signs }) => { const by = { q: "", p: "", s: "", m: "" }; [...signs.lights].forEach((k, i) => { const q = at(19 * Math.sqrt(i + 1), i * 2.39996); by[k] += `M${n(q[0])} ${n(q[1])}h.01`; }); return [["dots glow", by.q + by.p], ["dots big", by.s], ["dots mid", by.m], ["light big", by.q], ["light mid", by.p]]; },
  palaces: ({ chapters }) => { const total = chapters.reduce((a, c) => a + c.to - c.from + 1, 0); let r = 190; return chapters.map((c, i) => { const w = 150 * (c.to - c.from + 1) / total + 2, m = r - w / 2; r -= w + 3.4; return [i % 2 ? "arch" : "arch lit", `M${n(200 - m)} 378V${n(210)}A${n(m)} ${n(m)} 0 0 1 ${n(200 + m)} 210V378`, w]; }); },
  names: () => [[72, 184, 26, "net"], [42, 142, 34, "ray"], [22, 92, 50, "light"]].map(([count, r, len, tone]) => [tone, Array.from({ length: count }, (_, i) => line(at(r, TAU * i / count - Math.PI / 2), at(r - len, TAU * i / count - Math.PI / 2))).join("")]),
  voices: ({ signs }) => { let soul = "", mind = ""; [...signs.voices].forEach((who, i) => { const row = Math.floor(i / 38), x = 386 - (i % 38) * 10, y = 46 + row * 62; if (who === "n") soul += `M${x} ${y}v-22`; else mind += `M${x} ${y + 4}v22`; }); return [["light voice", soul], ["ray voice", mind]]; },
  scroll: ({ chapters }) => { const parts = chapters.slice(1), total = parts.reduce((a, c) => a + c.to - c.from + 1, 0); let x = 368, ink = "", cut = ""; parts.forEach((c, i) => { const w = 336 * (c.to - c.from + 1) / total; if (i) cut += `M${n(x)} 118V282`; for (let y = 138; y < 276; y += 11) ink += `M${n(x - 5)} ${y}H${n(x - w + 5)}`; x -= w; }); return [["net", ink], ["light thin", cut], ["ray", "M32 118H368M32 282H368"], ["post", "M380 84V316M20 84V316"], ["light big", "M380 78h.01M20 78h.01M380 322h.01M20 322h.01"]]; },
  shells: ({ chapters }) => { const total = chapters.reduce((a, c) => a + c.to - c.from + 1, 0); let r = 188; return chapters.map((c, i) => { const w = 128 * (c.to - c.from + 1) / total + 1, m = r - w / 2; r -= w + 5; return [i % 2 ? "arch" : "arch lit", `M${n(200 - m)} 200A${n(m)} ${n(m * .72)} 0 0 1 ${n(200 + m)} 200A${n(m)} ${n(m * .72)} 0 0 1 ${n(200 - m)} 200`, w]; }); },
};
export default function RoyalBookSign2029({ sign, signs, chapters, label }) {
  const parts = useMemo(() => SIGNS[sign]({ signs, chapters }), [sign, signs, chapters]);
  return <svg className="arh29-sign" data-sign={sign} viewBox="0 0 400 400" role="img" aria-label={label}>{parts.map(([tone, d, width], i) => <path key={i} className={tone} d={d} style={width ? { strokeWidth: n(width) } : undefined} />)}</svg>;
}
