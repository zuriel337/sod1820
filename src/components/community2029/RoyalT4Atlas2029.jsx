// Royal Community tour v4 · alternative "אטלס הרקיע" — cartography (337, 24.12.2026). PREVIEW ONLY.
// Front: a polar map of the last thirty days. Angle is the hour of the day, distance from the centre is how long ago: the newest finding is nearest the middle.
// Square: the researchers on one ring; a bridge joins two of them who spoke in the same voice (or hold the same number). Nothing here counts anything.
import React, { useMemo, useState } from "react";
import { Figure } from "./RoyalTourRhythm2029.jsx";
import { Scene } from "./RoyalTourParts2029.jsx";
import { atlasPoints, ATLAS_RINGS, ATLAS_HOURS, chordView, ATLAS_DAYS } from "../../lib/community/communityRoyalTour4.js";
import { people } from "../../lib/community/communityRoyalTour3.js";
import { sourceOf } from "../../lib/community/communityRoyalTour2029.js";
import { Num, VerifiedSeal, initialOf, nf } from "./RoyalT4Parts2029.jsx";

const KEY = e => e.key === "Enter" || e.key === " ";

export function AtlasFront({ entries, viewer, now }) {
  const pts = useMemo(() => atlasPoints(entries, now), [entries, now]);
  const [id, setId] = useState(null);
  const on = pts.find(p => p.id === id) || pts[0];
  const older = entries.length - pts.length;
  return <div className="t4-atlas">
    <figure className="t4-map">
      <svg viewBox="0 0 100 100" role="group" aria-label={`אטלס הגילויים: ${pts.length} גילויים ב־${ATLAS_DAYS} הימים האחרונים. הזווית היא שעת היום, והמרחק מהמרכז הוא כמה זמן עבר`}>
        <defs><radialGradient id="t4-core"><stop offset="0" stopColor="currentColor" stopOpacity=".55" /><stop offset="1" stopColor="currentColor" stopOpacity="0" /></radialGradient></defs>
        <circle className="t4-core" cx="50" cy="50" r="12" fill="url(#t4-core)" />
        {ATLAS_RINGS.map(r => <g key={r.d}><circle className="t4-ring-line" cx="50" cy="50" r={r.r} /><text className="t4-ring-label" x="50" y={50 - r.r - 0.9} textAnchor="middle">{r.label}</text></g>)}
        {ATLAS_HOURS.map(h => <g key={h.h}><line className="t4-spoke" x1="50" y1="50" x2={50 + 47 * Math.cos(h.a)} y2={50 + 47 * Math.sin(h.a)} /><text className="t4-hour" x={50 + 49.6 * Math.cos(h.a)} y={50 + 49.6 * Math.sin(h.a) + 1} textAnchor="middle">{String(h.h).padStart(2, "0")}</text></g>)}
        {on && <line className="t4-pin" x1="50" y1="50" x2={on.x} y2={on.y} />}
        {pts.map(p => {
          const src = sourceOf(p.entry.source);
          return <g key={p.id} className="t4-pt" data-hue={src.hue} data-kind={p.entry.kind} data-on={p.id === on?.id || undefined} role="button" tabIndex={0} aria-pressed={p.id === on?.id}
            aria-label={`${p.entry.title}`} onClick={() => setId(p.id)} onKeyDown={e => { if (KEY(e)) { e.preventDefault(); setId(p.id); } }}>
            <circle className="t4-pt-halo" cx={p.x} cy={p.y} r={2.6 + Math.min(2.2, p.entry.numbers.length * 0.7)} />
            <circle className="t4-pt-dot" cx={p.x} cy={p.y} r={p.id === on?.id ? 1.7 : 1.15} />
            <circle className="t4-pt-hit" cx={p.x} cy={p.y} r="4.4" />
          </g>;
        })}
      </svg>
      <figcaption>{older > 0 ? `${nf(older)} גילויים ישנים יותר מחוץ למפה` : "כל הגילויים על המפה"}</figcaption>
    </figure>
    <div className="t4-atlas-side" aria-live="polite">
      {on ? <Scene entry={on.entry} entries={entries} viewer={viewer} lead startOpen={false} /> : <p className="t4-empty">אין גילויים ב־{ATLAS_DAYS} הימים האחרונים.</p>}
    </div>
    <div className="t4-atlas-figs"><Figure id="clock" /><Figure id="spiral" /></div>
  </div>;
}

export function AtlasSquare({ entries, viewer, onOpen }) {
  const rs = useMemo(() => people(entries), [entries]);
  const view = useMemo(() => chordView(rs), [rs]);
  const [slug, setSlug] = useState(rs[0]?.slug);
  const on = view.nodes.find(n => n.p.slug === slug) || view.nodes[0];
  const top = Math.max(1, ...rs.map(r => r.total));
  if (!on) return null;
  const mine = view.chords.filter(c => c.from === on || c.to === on);
  return <div className="t4-chord">
    <figure className="t4-ringmap">
      <svg viewBox="0 0 100 100" role="group" aria-label="כיכר החוקרים: החוקרים על טבעת, וגשר בין מי שדיברו באותו קול">
        <circle className="t4-ring-line" cx="50" cy="50" r="37" />
        {view.chords.map((c, i) => {
          const hot = c.from === on || c.to === on;
          const mx = (c.from.x + c.to.x) / 2, my = (c.from.y + c.to.y) / 2;
          const d = `M${c.from.x},${c.from.y} Q${50 + (mx - 50) * 0.35},${50 + (my - 50) * 0.35} ${c.to.x},${c.to.y}`;
          return <g key={i}><path className="t4-bridge" d={d} data-on={hot || undefined} data-kind={c.kind} />
            {hot && <text className="t4-bridge-label" x={50 + (mx - 50) * 0.675} y={50 + (my - 50) * 0.675} textAnchor="middle">{c.kind === "voice" ? sourceOf(c.value).label : c.value}</text>}</g>;
        })}
        {view.nodes.map(n => {
          const r = 3.4 + 4.6 * Math.sqrt(n.p.total / top);
          const lx = 50 + 47.5 * Math.cos(n.a), ly = 50 + 47.5 * Math.sin(n.a);
          return <g key={n.p.slug} className="t4-node" data-on={n.p === on.p || undefined} data-verified={n.p.verified || undefined} role="button" tabIndex={0} aria-pressed={n.p === on.p}
            aria-label={`${n.p.name}: ${nf(n.p.total)}`} onClick={() => setSlug(n.p.slug)} onKeyDown={e => { if (KEY(e)) { e.preventDefault(); setSlug(n.p.slug); } }}>
            <circle className="t4-node-disc" cx={n.x} cy={n.y} r={r} />
            <text className="t4-node-letter" x={n.x} y={n.y + 1.5} textAnchor="middle">{initialOf(n.p.name)}</text>
            <text className="t4-node-name" x={lx} y={ly} textAnchor={Math.cos(n.a) > 0.3 ? "start" : Math.cos(n.a) < -0.3 ? "end" : "middle"}>{n.p.name.split(" ")[0]}</text>
            <circle className="t4-pt-hit" cx={n.x} cy={n.y} r={Math.max(r, 6)} />
          </g>;
        })}
      </svg>
      <figcaption>גשר = אותו קול. נקודה גדולה = יותר תרומות.</figcaption>
    </figure>
    <div className="t3-pick t4-pick" aria-live="polite">
      <header>
        <span className="rt-initial is-big" aria-hidden="true">{initialOf(on.p.name)}</span>
        <div><h3>{on.p.name} <VerifiedSeal on={on.p.verified} /></h3>{on.p.field && <p>{on.p.field}</p>}</div>
        <button type="button" className="rt-go" onClick={() => onOpen(on.p.slug)}>לדף החוקר</button>
      </header>
      {on.p.numbers.length > 0 && <p className="rt-numbers">{on.p.numbers.slice(0, 6).map(x => <Num key={x} n={x} size="m" />)}</p>}
      {mine.length > 0 && <p className="t4-bridges">{mine.map((c, i) => { const other = c.from === on ? c.to : c.from; return <span key={i} data-kind={c.kind}>{c.kind === "voice" ? sourceOf(c.value).label : c.value} · {other.p.name.split(" ")[0]}</span>; })}</p>}
      {on.p.entries[0] && <Scene entry={on.p.entries[0]} entries={entries} viewer={viewer} />}
    </div>
  </div>;
}
