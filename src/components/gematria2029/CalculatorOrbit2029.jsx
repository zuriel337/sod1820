// Adapted from Royal Revelation / RoyalPulse on MagicPath. Only existing method results are passed in.
import React,{useId} from 'react'
const fmt=n=>n.toLocaleString('en-US')
export default function Orbit({
  items,active,open,
  current,
  select,
  animate
}) {
  const uid = useId().replace(/:/g, "");
  const coords = items.map((m, i) => ({
    m,
    x: 180 + Math.cos(-Math.PI / 2 + i * Math.PI * 2 / items.length) * 126,
    y: 157 + Math.sin(-Math.PI / 2 + i * Math.PI * 2 / items.length) * 116
  }));
  const selected = active||items.find(m => m.id === current) || items[0];
  if (!selected) return null;
  return <div className={"rp-orbit " + (animate ? "rp-motion" : "")}><svg viewBox="0 0 360 314" className="rp-orbit-svg" aria-hidden="true"><defs><radialGradient id={uid + "g"}><stop stopColor="#25477b" stopOpacity=".75" /><stop offset="1" stopColor="#071323" stopOpacity="0" /></radialGradient><linearGradient id={uid + "l"}><stop stopColor="#d6b56e" stopOpacity=".85" /><stop offset="1" stopColor="#4c7ac4" stopOpacity=".25" /></linearGradient></defs><ellipse cx="180" cy="157" rx="177" ry="152" fill={"url(#" + uid + "g)"} />{[42, 66, 91, 117, 139].map((n, i) => <ellipse key={n} cx="180" cy="157" rx={n} ry={n * .91} stroke={i === 1 ? "#ab8a4e" : "#43638e"} opacity={i === 1 ? .55 : .32} fill="none" strokeDasharray={i % 2 ? "3 6" : "none"} />)}{coords.map(({
        m,
        x,
        y
      }) => <g key={m.id}><path d={"M180 157 Q" + ((180 + x) / 2 + 12) + " " + ((157 + y) / 2 - 12) + " " + x + " " + y} fill="none" stroke={m.id === current ? "#e2c178" : "#40618f"} strokeWidth={m.id === current ? 1.7 : .8} opacity={m.id === current ? .9 : .5} /><circle cx={x} cy={y} r={m.id === current ? 23 : 18} stroke={m.id === current ? "#e3bf73" : "#6788b5"} opacity=".7" fill="#122442" />{m.id === current && <circle className="rp-halo" cx={x} cy={y} r="26" stroke="#d9ba75" strokeWidth=".8" fill="none" />}</g>)}<circle cx="180" cy="157" r="54" fill="#0c1a32" stroke="#a88b53" strokeWidth=".8" /><circle cx="180" cy="157" r="49" stroke="#4a6896" strokeDasharray="2 5" fill="none" /><circle className="rp-halo" cx="180" cy="157" r="59" stroke="#d4af37" strokeOpacity=".55" fill="none" /></svg>
 {coords.map(({
      m,
      x,
      y
    }) => <button key={m.id} className={"rp-node " + (m.id === current ? "active" : "")} style={{
      left: x / 360 * 100 + "%",
      top: y / 314 * 100 + "%"
    }} onClick={() => select(m.id)} aria-label={m.name} aria-pressed={m.id === current}><span>{m.glyph}</span><small>{m.name}</small></button>)}
 <button type="button" onClick={open} className="rp-orbit-center"><small>{selected.name}</small><strong style={{fontSize: String(selected.value||"").length>5?"3.9cqw":String(selected.value||"").length>3?"5.2cqw":undefined}}>{selected.value == null ? "—" : fmt(selected.value)}</strong><span>{selected.metric}</span></button></div>;
}
