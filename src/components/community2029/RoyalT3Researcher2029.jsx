// Royal Community tour v3 — one researcher's page (337, 24.12.2026). PREVIEW ONLY.
// Square → researcher → findings → numbers → research areas, with the figure of the chosen look at the heart of the page.
import React, { useMemo } from "react";
import { Link } from "react-router-dom";
import { people } from "../../lib/community/communityRoyalTour3.js";
import { voicesOf, MEASURES } from "../../lib/community/communityRoyalTour2029.js";
import { Scene, Num, initialOf, nf } from "./RoyalTourParts2029.jsx";
import { HeldCounts } from "./RoyalTourMetrics2029.jsx";
import { Plate } from "./RoyalTourRhythm2029.jsx";
import { VerifiedSeal } from "./RoyalT3Square2029.jsx";

// dome: the researcher's own numbers as stars, joined when they stand in one finding
function Own({ r }) {
  const nums = r.numbers.slice(0, 10);
  const pos = new Map(nums.map((n, i) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / nums.length; return [n, [50 + 33 * Math.cos(a), 50 + 33 * Math.sin(a)]]; }));
  const links = [];
  r.entries.forEach(e => { const ns = e.numbers.filter(n => pos.has(n)); for (let i = 1; i < ns.length; i++) links.push([ns[0], ns[i]]); });
  return <figure className="t3-own"><svg viewBox="0 0 100 100" role="img" aria-label="המספרים של החוקר">
    {links.map(([a, b], i) => <line key={i} className="t3-bridge is-on" x1={pos.get(a)[0]} y1={pos.get(a)[1]} x2={pos.get(b)[0]} y2={pos.get(b)[1]} />)}
    <circle className="t3-core" cx="50" cy="50" r="7" /><text className="t3-initial" x="50" y="52.4" textAnchor="middle">{initialOf(r.name)}</text>
    {nums.map(n => { const [x, y] = pos.get(n); return <g key={n}><circle className="t3-halo" cx={x} cy={y} r="7" fill="currentColor" opacity=".14" /><circle className="t3-star" cx={x} cy={y} r="1.6" /><text className="t3-num" x={x} y={y + 6.4} textAnchor="middle">{n}</text></g>; })}
  </svg></figure>;
}
// scroll: the researcher's road, month by month
function Road({ r }) {
  const by = new Map();
  r.entries.forEach(e => { const k = String(e.at).slice(0, 7); by.set(k, (by.get(k) || 0) + 1); });
  const ks = [...by.keys()].sort(); if (ks.length < 3) return null;   // a road needs at least three months to be a road
  const max = Math.max(...by.values()), w = 100 / Math.max(ks.length, 6);
  return <figure className="t3-road"><svg viewBox="0 0 100 34" role="img" aria-label="הדרך של החוקר לפי חודשים" preserveAspectRatio="none">
    <path className="t3-ribbon" d={`M0 30 ${ks.map((k, i) => `L${(i + 0.5) * w} ${30 - 24 * (by.get(k) / max)}`).join(" ")} L${ks.length * w} 30 Z`} />
    {ks.map((k, i) => <circle key={k} className="t3-knot" cx={(i + 0.5) * w} cy={30 - 24 * (by.get(k) / max)} r="1.1" />)}
  </svg><figcaption>{ks[0].slice(0, 4)}–{ks[ks.length - 1].slice(0, 4)}</figcaption></figure>;
}

export default function Researcher({ entries, viewer, slug, look, onPick, onSquare, metrics, marks }) {
  const rs = useMemo(() => people(entries), [entries]);
  const i = Math.max(0, rs.findIndex(x => x.slug === slug));
  const r = rs[i];
  if (!r) return null;
  const voices = voicesOf(r.entries);
  const parts = MEASURES.filter(m => r.parts[m.id]);
  return <div className="t3-researcher" data-look={look}>
    <nav className="t3-hop" aria-label="מעבר בין חוקרים">
      <button type="button" onClick={onSquare} className="rt-go">הכיכר</button>
      <span><button type="button" className="r29-btn is-icon" onClick={() => onPick(rs[(i + rs.length - 1) % rs.length].slug)} aria-label="החוקר הקודם">‹</button><button type="button" className="r29-btn is-icon" onClick={() => onPick(rs[(i + 1) % rs.length].slug)} aria-label="החוקר הבא">›</button></span>
    </nav>
    <header className="rt-hero">
      <span className="rt-initial is-hero" aria-hidden="true">{initialOf(r.name)}</span>
      <h2>{r.name} <VerifiedSeal on={r.verified} size={20} /></h2>
      {r.field && <p className="t3-field">{r.field}</p>}
      {parts.length > 0 && <ul className="rt-held" aria-label="מה החוקר מחזיק">{parts.map(m => <li key={m.id} data-hue={m.hue}><b>{nf(r.parts[m.id])}</b><span>{m.label}</span></li>)}</ul>}
      <HeldCounts view={metrics} slug={r.slug} />
    </header>
    {/* the statistics session's royal figures, one per look: the researcher's days on the four-year board, the conversation spiral, or the week clock */}
    {look === "dome" && <><Own r={r} /><Plate id="spiral" /></>}
    {look === "scroll" && <><Road r={r} /><Plate id="board" marks={marks} /></>}
    {look === "hall" && <><Plate id="board" marks={marks} /><Plate id="clock" /></>}
    {r.numbers.length > 0 && <section className="rt-section" aria-label="המספרים"><h3>המספרים</h3><p className="rt-numbers">{r.numbers.map(n => <Num key={n} n={n} size="l" />)}</p></section>}
    {voices.length > 0 && <section className="rt-section" aria-label="תחומי המחקר"><h3>איפה הוא כותב</h3><ul className="t3-fields">{voices.map(v => <li key={v.id} data-hue={v.hue}><i aria-hidden="true" />{v.label}<small>{v.n}</small></li>)}</ul></section>}
    <section className="rt-section" aria-label="הממצאים"><h3>הממצאים</h3>
      <ol className="rt-road">{r.entries.slice(0, 6).map((e, k) => <li key={e.id}><Scene entry={e} entries={entries} viewer={viewer} lead={k === 0 && Boolean(e.image || e.numbers.length)} /></li>)}</ol>
    </section>
    <p className="rt-foot-links"><Link className="rt-go" to={r.href}>לדף הכותב באתר</Link></p>
  </div>;
}
