// Royal Community tour v3 — the researchers' square in three royal forms (337, 24.12.2026). PREVIEW ONLY: props in, markup out.
//   Constellation (dome): every researcher is a group of stars, their numbers; a number two researchers hold joins their groups.
//   Rail (scroll): a row of medallions to swipe; the one in the middle opens below.
// A public name is always shown. Verified is a gold seal; a public but unverified name is a quiet hollow ring. Nobody is drawn as verified without the flag.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { people } from "../../lib/community/communityRoyalTour3.js";
import { Scene, Num, initialOf, nf } from "./RoyalTourParts2029.jsx";

export const VerifiedSeal = ({ on, size = 14 }) => on
  ? <svg className="t3-seal" width={size} height={size} viewBox="0 0 24 24" role="img" aria-label="חוקר מאומת"><circle cx="12" cy="12" r="10.5" /><path d="M7.5 12.4l3 3 6-6.6" /></svg>
  : null;

const golden = i => i * 2.399963;
function layout(rs) {
  const n = rs.length;
  return rs.map((r, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n, rad = n === 1 ? 0 : 31 + (i % 2) * 9;
    const cx = 50 + rad * Math.cos(a), cy = 62 + rad * 0.98 * Math.sin(a);
    const nums = r.numbers.slice(0, 7).map((num, k) => ({ num, x: cx + (7 + k * 1.5) * Math.cos(golden(k) + i), y: cy + (7 + k * 1.5) * Math.sin(golden(k) + i) }));
    return { r, cx, cy, stars: nums };
  });
}

export function Constellation({ entries, viewer, onOpen }) {
  const rs = useMemo(() => people(entries), [entries]);
  const lay = useMemo(() => layout(rs), [rs]);
  const [slug, setSlug] = useState(rs[0]?.slug);
  const on = lay.find(l => l.r.slug === slug) || lay[0];
  const shared = useMemo(() => {
    const by = new Map();
    lay.forEach(l => l.stars.forEach(s => { if (!by.has(s.num)) by.set(s.num, []); by.get(s.num).push({ ...s, slug: l.r.slug }); }));
    return [...by.entries()].filter(([, v]) => v.length > 1);
  }, [lay]);
  if (!on) return null;
  return <div className="t3-const">
    <figure className="t3-sky">
      <svg viewBox="0 0 100 124" role="group" aria-label="כיכר החוקרים: כל חוקר הוא קבוצת כוכבים">
        <defs><radialGradient id="t3-halo"><stop offset="0" stopColor="currentColor" stopOpacity=".85" /><stop offset="1" stopColor="currentColor" stopOpacity="0" /></radialGradient></defs>
        {shared.map(([num, v]) => v.slice(1).map(s => <line key={num + s.slug} className="t3-bridge" x1={v[0].x} y1={v[0].y} x2={s.x} y2={s.y} />))}
        {lay.map(l => <g key={l.r.slug} className="t3-group" data-on={l.r.slug === on.r.slug || undefined} data-verified={l.r.verified || undefined}>
          <polyline className="t3-lines" points={l.stars.map(s => `${s.x},${s.y}`).join(" ")} />
          {l.stars.map(s => <circle key={s.num} className="t3-star" cx={s.x} cy={s.y} r="1.25" />)}
          <circle className="t3-halo" cx={l.cx} cy={l.cy} r={7 + 6 * Math.sqrt(l.r.total / Math.max(...rs.map(x => x.total)))} fill="url(#t3-halo)" />
          <g role="button" tabIndex={0} aria-pressed={l.r.slug === on.r.slug} aria-label={`${l.r.name}: ${nf(l.r.total)}`} onClick={() => setSlug(l.r.slug)} onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSlug(l.r.slug); } }}>
            <circle className="t3-core" cx={l.cx} cy={l.cy} r="4.8" /><text className="t3-initial" x={l.cx} y={l.cy + 1.7} textAnchor="middle">{initialOf(l.r.name)}</text>
            <text className="t3-name" x={l.cx} y={l.cy + 10.6} textAnchor="middle">{l.r.name}</text><circle className="t3-hit" cx={l.cx} cy={l.cy} r="7" />
          </g>
        </g>)}
      </svg>
    </figure>
    <div className="t3-pick" aria-live="polite">
      <header><span className="rt-initial is-big" aria-hidden="true">{initialOf(on.r.name)}</span>
        <div><h3>{on.r.name} <VerifiedSeal on={on.r.verified} /></h3>{on.r.field && <p>{on.r.field}</p>}</div>
        <button type="button" className="rt-go" onClick={() => onOpen(on.r.slug)}>לדף החוקר</button></header>
      {on.r.numbers.length > 0 && <p className="rt-numbers">{on.r.numbers.slice(0, 6).map(n => <Num key={n} n={n} size="m" />)}</p>}
      {on.r.entries[0] && <Scene entry={on.r.entries[0]} entries={entries} viewer={viewer} />}
    </div>
  </div>;
}

export function Rail({ entries, viewer, onOpen }) {
  const rs = useMemo(() => people(entries), [entries]);
  const [slug, setSlug] = useState(rs[0]?.slug);
  const track = useRef(null);
  const on = rs.find(r => r.slug === slug) || rs[0];
  useEffect(() => { const el = track.current?.querySelector('[aria-pressed="true"]'); el?.scrollIntoView?.({ inline: "center", block: "nearest", behavior: "smooth" }); }, [slug]);
  if (!on) return null;
  const max = Math.max(...rs.map(r => r.total), 1);
  return <div className="t3-rail">
    <ol className="t3-medals" ref={track} aria-label="חוקרים">
      {rs.map(r => <li key={r.slug}><button type="button" aria-pressed={r.slug === on.slug} data-verified={r.verified || undefined} style={{ "--fill": (0.2 + 0.8 * (r.total / max)).toFixed(2) }} onClick={() => setSlug(r.slug)}>
        <span className="t3-medal"><b>{initialOf(r.name)}</b></span><span className="t3-medal-name">{r.name}<VerifiedSeal on={r.verified} size={12} /></span><small>{nf(r.total)}</small>
      </button></li>)}
    </ol>
    <div className="t3-pick" aria-live="polite">
      <header><div><h3>{on.name} <VerifiedSeal on={on.verified} /></h3>{on.field && <p>{on.field}</p>}</div><button type="button" className="rt-go" onClick={() => onOpen(on.slug)}>לדף החוקר</button></header>
      {on.numbers.length > 0 && <p className="rt-numbers">{on.numbers.slice(0, 6).map(n => <Num key={n} n={n} size="m" />)}</p>}
      {on.entries.slice(0, 2).map(e => <Scene key={e.id} entry={e} entries={entries} viewer={viewer} />)}
    </div>
  </div>;
}
