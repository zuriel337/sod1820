// The one family of royal gauges (ZURIEL 337, 24.12.2026) · the drawings. Sapphire enamel for the channel, gold light for the measure, a hairline for the ground.
// No box, no canvas, no 3D and no timer here: SVG and CSS only, coloured by the roles of the one palette. Every form takes the same facts (gaugeModels2029.js)
// and two sizes: "line" (36px high, for the top of a screen) and "panel" (the open sheet). A panel is drawn at the real width of its place, 1 unit = 1 pixel, so
// its words keep their size on a phone.
import React, { useId, useLayoutEffect, useRef, useState } from "react";
import { DAY_NAMES, he, monthLabel } from "./gaugeModels2029.js";

const TAU = Math.PI * 2, share = (a, b) => (b > 0 ? Math.min(1, a / b) : 0);
const at = (cx, cy, r, turn) => [cx + Math.sin(turn * TAU) * r, cy - Math.cos(turn * TAU) * r];
const Svg = ({ w, h, children, className = "" }) => <svg className={`rg29-svg ${className}`} viewBox={`0 0 ${w} ${h}`} width={w} height={h} aria-hidden="true" focusable="false">{children}</svg>;
const Bead = ({ x, y, r = 3, beat = false }) => <g className={beat ? "rg29-bead is-beat" : "rg29-bead"} style={{ transformOrigin: `${x}px ${y}px` }}><circle cx={x} cy={y} r={r * 2.5} className="rg29-halo" /><circle cx={x} cy={y} r={r} className="rg29-light" /></g>;
const Gold = ({ id, across = false }) => <defs><linearGradient id={id} x1="0" y1={across ? "0" : "1"} x2={across ? "1" : "0"} y2="0"><stop offset="0" className="rg29-g0" /><stop offset="1" className="rg29-g1" /></linearGradient></defs>;

/** 0 · The arc of the searches: gold for the calculators, sapphire for the cipher, one half circle for the week. It is read from the right, like the page. */
export function SearchesGauge({ facts, size, wide }) {
  const id = useId(), line = size === "line", { calc, els, total } = facts.searches, W = line ? 62 : Math.min(wide, 460), w = line ? 5.5 : 20, r = line ? 27 : W / 2 - 34, c = W / 2, base = line ? 33 : r + 26, H = line ? 36 : base + 112;
  const a = share(calc.value, total), gap = line ? .03 : .012, d = `M${c + r},${base}A${r},${r} 0 0 0 ${c - r},${base}`, on = t => [c + Math.cos(t * Math.PI) * r, base - Math.sin(t * Math.PI) * r], [bx, by] = on(a);
  const side = (x, q, word, tone) => <g><circle cx={x} cy={base + 24} r="5" className={tone} /><text x={x} y={base + 58} className="rg29-num" fontSize="30">{he(q.value)}</text><text x={x} y={base + 81} className="rg29-word" fontSize="16">{word}</text>
    {q.today === null ? null : <text x={x} y={base + 103} className="rg29-word" fontSize="14" style={{ direction: "rtl" }}>{he(q.today)} ביממה האחרונה</text>}</g>;
  return <Svg w={W} h={H}><Gold id={id} across />
    <path d={d} className="rg29-channel" strokeWidth={w} />
    {line ? null : Array.from({ length: 41 }, (_, i) => { const t = i / 40 * Math.PI, k = r - w / 2 - 6, l = i % 5 ? 5 : 11; return <line key={i} x1={c + Math.cos(t) * k} y1={base - Math.sin(t) * k} x2={c + Math.cos(t) * (k - l)} y2={base - Math.sin(t) * (k - l)} className={i / 40 <= a ? "rg29-tick is-lit" : "rg29-tick"} />; })}
    <path d={d} pathLength="1" className="rg29-cipher" strokeWidth={w} strokeDasharray={`0 ${a + gap} ${Math.max(0, 1 - a - gap)} 1`} />
    <path d={d} pathLength="1" className="rg29-gold" stroke={`url(#${id})`} strokeWidth={w} strokeDasharray={`${Math.max(0, a - gap)} 1`} />
    <Bead x={bx} y={by} r={line ? 1.6 : 4.5} />
    {line ? null : <><text x={c} y={base - 26} className="rg29-num" fontSize={Math.min(68, r * .4)}>{he(total)}</text><text x={c} y={base} className="rg29-word" fontSize="17">חיפושים השבוע</text>
      {side(c + r - 34, calc, "במחשבונים", "rg29-key-gold")}{side(c - r + 34, els, "בצופן", "rg29-key-cipher")}</>}
  </Svg>;
}

/** 1 · A ring: how much of the whole. The bead stands where the measure ends; a thin second arc holds what was approved in part. */
export function RingGauge({ facts, size }) {
  const id = useId(), line = size === "line", x = facts.findings, S = line ? 36 : 220, c = S / 2, w = line ? 4.5 : 15, r = c - (line ? 5 : 20), a = share(x.approved, x.total), p = share(x.states[1].count, x.total), [bx, by] = at(c, c, r, a);
  const arc = (length, start = 0) => ({ pathLength: 1, strokeDasharray: `${length} 1`, transform: `rotate(${-90 + start * 360} ${c} ${c})` });
  return <Svg w={S} h={S}><Gold id={id} across />
    <circle cx={c} cy={c} r={r} className="rg29-channel" strokeWidth={w} />
    {line ? null : <><circle cx={c} cy={c} r={r + w / 2 + 5} className="rg29-hair" />{Array.from({ length: 60 }, (_, i) => { const [x1, y1] = at(c, c, r - w / 2 - 5, i / 60), [x2, y2] = at(c, c, r - w / 2 - (i % 5 ? 9 : 14), i / 60); return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} className={i / 60 < a ? "rg29-tick is-lit" : "rg29-tick"} />; })}</>}
    {p ? <circle cx={c} cy={c} r={r} className="rg29-partly" strokeWidth={w * .34} {...arc(p, a)} /> : null}
    {a ? <circle cx={c} cy={c} r={r} className="rg29-arc" stroke={`url(#${id})`} strokeWidth={w} {...arc(a)} /> : null}
    <Bead x={bx} y={by} r={line ? 1.8 : 5} />
    {line ? null : <><text x={c} y={c + 4} className="rg29-num" fontSize={Math.min(50, 190 / he(x.total).length)}>{he(x.total)}</text><text x={c} y={c + 30} className="rg29-word" fontSize="16">ממצאים</text></>}
  </Svg>;
}

/** 2 · A living pulse: one beat for every day. The light at its end is today. */
export function PulseGauge({ facts, size, wide }) {
  const id = useId(), line = size === "line", days = line ? facts.days.slice(-14) : facts.days.slice(wide < 480 ? -28 : -42), W = line ? 104 : wide, H = line ? 36 : 210, pad = line ? 7 : 16, base = line ? 27 : 156, up = base - (line ? 5 : 22), step = (W - pad * 2) / days.length, max = Math.max(...days.map(d => d.n));
  // Time runs in reading order: the oldest day on the right, today on the left.
  const X = i => W - pad - step * (i + .5);
  const d = days.map((q, i) => { const x = X(i), h = q.n / max * up; return `L${x + step * .42},${base}L${x + step * .14},${base - h}L${x - step * .16},${base + h * .16}L${x - step * .34},${base}`; }).join("");
  const top = days.reduce((b, q, i) => (q.n > days[b].n ? i : b), 0), end = days.length - 1;
  return <Svg w={W} h={H}><Gold id={id} across />
    <line x1={pad / 2} x2={W - pad / 2} y1={base} y2={base} className="rg29-hair" />
    <path d={`M${W - pad / 2},${base}${d}L${X(end)},${base}`} className="rg29-pulse-shade" strokeWidth={line ? 4.5 : 9} />
    <path d={`M${W - pad / 2},${base}${d}L${X(end)},${base}`} pathLength="1" className="rg29-pulse" stroke={`url(#${id})`} strokeWidth={line ? 1.6 : 2.4} />
    <Bead x={X(end) - step * .34} y={base} r={line ? 2.2 : 4.5} beat />
    {line ? null : <>{[top, end].filter((v, i, l) => l.indexOf(v) === i).map(i => <text key={i} x={Math.min(W - 34, Math.max(34, X(i)))} y={i === top ? base - up - 6 : base - days[i].n / max * up - 10} className="rg29-num is-small" fontSize="19">{he(days[i].n)}</text>)}
      <text x={W - pad} y={H - 14} className="rg29-word" textAnchor="start" fontSize="16">{dayLabel(days[0].d)}</text><text x={pad} y={H - 14} className="rg29-word" textAnchor="end" fontSize="16">היום</text></>}
  </Svg>;
}
const dayLabel = d => `${Number(d.slice(8))}.${Number(d.slice(5, 7))}`;

/** 3 · A trend. Months draw a ridge; two halves of one week draw two lamps and the thread between them. */
export function TrendGauge({ facts, size, wide }) {
  const id = useId(), line = size === "line", W = line ? 84 : wide, H = line ? 36 : 230, base = line ? 31 : 178, up = base - (line ? 6 : 40), h = facts.months ? null : facts.activity.halves;
  const points = h ? [{ key: "earlier", n: h.earlier, name: "חצי השבוע שלפניו" }, { key: "recent", n: h.recent, name: "חצי השבוע האחרון" }] : facts.months.map(m => ({ key: m.m, n: m.n, name: monthLabel(m.m).split(" ")[0] })), open = Boolean(facts.months);
  const max = Math.max(...points.map(p => p.n)), pad = line ? 9 : h ? Math.min(150, W * .22) : 40, X = i => W - pad - (W - pad * 2) * (i / (points.length - 1)), Y = n => base - n / max * up;
  const curve = points.map((p, i) => { if (!i) return `M${X(0)},${Y(p.n)}`; const m = (X(i - 1) + X(i)) / 2; return `C${m},${Y(points[i - 1].n)} ${m},${Y(p.n)} ${X(i)},${Y(p.n)}`; }).join(""), every = Math.ceil(points.length / (W / 76));
  return <Svg w={W} h={H}><Gold id={id} across /><defs><linearGradient id={id + "d"} x1="0" y1="0" x2="0" y2="1"><stop offset="0" className="rg29-d0" /><stop offset="1" className="rg29-d1" /></linearGradient></defs>
    <path d={`${curve}L${X(points.length - 1)},${base}L${X(0)},${base}Z`} fill={`url(#${id}d)`} className="rg29-depth" />
    <line x1="2" x2={W - 2} y1={base} y2={base} className="rg29-hair" />
    <path d={curve} pathLength="1" className="rg29-pulse" stroke={`url(#${id})`} strokeWidth={line ? 1.8 : 3} />
    {open && !line ? <text x={X(points.length - 1)} y={base + 45} className="rg29-word" fontSize="14">עד היום</text> : null}
    {points.map((p, i) => { const last = i === points.length - 1, show = !line && (points.length < 8 || last || p.n === max); return <g key={p.key}>{line ? null : <line x1={X(i)} x2={X(i)} y1={Y(p.n)} y2={base} className="rg29-hair" />}{last ? <Bead x={X(i)} y={Y(p.n)} r={line ? 2.2 : 5} /> : line ? null : <circle cx={X(i)} cy={Y(p.n)} r="3.4" className="rg29-dot" />}
      {show ? <text x={X(i)} y={Y(p.n) - 14} className="rg29-num is-small" fontSize={h ? 30 : 19}>{he(p.n)}</text> : null}{line || (i % every && !last) ? null : <text x={X(i)} y={base + 26} className="rg29-word" fontSize="16">{p.name}</text>}</g>; })}
  </Svg>;
}

/** 4 · A clock of twenty-four hours. A ray is an hour, its length is how much was written then; the hand is the hour now, in Israel. */
export function ClockGauge({ facts, size, hour = null }) {
  const line = size === "line", { hours, peak, grid } = facts.clock, S = line ? 36 : 300, c = S / 2, max = Math.max(...hours), r0 = line ? 6 : 84, r1 = line ? 16.5 : 122, gm = Math.max(...grid.flat());
  return <Svg w={S} h={S} className="rg29-clock">
    <circle cx={c} cy={c} r={r0 - (line ? 1.6 : 6)} className="rg29-hair" />
    {hours.map((n, h) => { const t = (h + .5) / 24, [x1, y1] = at(c, c, r0, t), [x2, y2] = at(c, c, r0 + (r1 - r0) * Math.max(.06, n / max), t); return <line key={h} x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={line ? 1.9 : 9} className={h === peak ? "rg29-ray is-peak" : "rg29-ray"} style={{ "--k": n / max }} />; })}
    {line ? null : grid.map((row, d) => row.map((n, h) => { if (!n) return null; const [x, y] = at(c, c, 26 + d * 7.6, (h + .5) / 24); return <circle key={`${d}-${h}`} cx={x} cy={y} r={.8 + 2.3 * Math.sqrt(n / gm)} className={h === peak ? "rg29-star is-peak" : "rg29-star"} style={{ "--k": n / gm }} />; }))}
    {line ? null : [0, 6, 12, 18].map(h => { const [x, y] = at(c, c, r1 + 15, h / 24); return <text key={h} x={x} y={y + 5} className="rg29-word" fontSize="15">{h}</text>; })}
    {hour === null ? null : (() => { const t = (hour + .5) / 24, [x, y] = at(c, c, r1 + (line ? 0 : 3), t), [x0, y0] = at(c, c, line ? 0 : r0 - 6, t); return <g><line x1={x0} y1={y0} x2={x} y2={y} className="rg29-hand" strokeWidth={line ? 1 : 1.6} />{line ? null : <Bead x={x} y={y} r={3.4} />}</g>; })()}
  </Svg>;
}

/** 5 · Five pillars of the research. Each is measured alone against everything that was taken in. */
export function StagesGauge({ facts, size, wide }) {
  const id = useId(), line = size === "line", { stages, total } = facts.findings;
  if (line) return <Svg w={58} h={36}><Gold id={id} />{stages.map((s, i) => { const x = 58 - 9 - i * 10, h = Math.max(s.count ? 1.5 : 0, share(s.count, total) * 24); return <g key={s.id}><rect x={x - 3} y="7" width="6" height="24" rx="1.4" className="rg29-shaft" /><rect x={x - 3} y={31 - h} width="6" height={h} rx="1.4" fill={`url(#${id})`} /><line x1={x - 4.2} x2={x + 4.2} y1="6" y2="6" className="rg29-cap" /><line x1={x - 4.2} x2={x + 4.2} y1="32" y2="32" className="rg29-cap" /></g>; })}</Svg>;
  const W = wide, small = W < 480, H = small ? 262 : 280, top = 54, base = small ? 190 : 214, gap = W / 5, col = Math.min(54, gap * .62), wing = col / 2 + (small ? 4 : 6);
  return <Svg w={W} h={H}><Gold id={id} /><line x1="4" x2={W - 4} y1={base + 10} y2={base + 10} className="rg29-hair" />
    {stages.map((s, i) => { const x = W - gap * (i + .5), h = share(s.count, total) * (base - top), y = base - h; return <g key={s.id}>
      <rect x={x - col / 2} y={top} width={col} height={base - top} className="rg29-shaft" />
      <rect x={x - col / 2} y={y} width={col} height={h} fill={`url(#${id})`} className="rg29-fill" style={{ transformOrigin: `${x}px ${base}px` }} />
      {[-.32, -.11, .11, .32].map(k => k * col).map(f => <line key={f} x1={x + f} x2={x + f} y1={top + 2} y2={base - 2} className="rg29-flute" />)}
      {s.count && h < base - top ? <line x1={x - col / 2} x2={x + col / 2} y1={y} y2={y} className="rg29-level" /> : null}
      <path d={`M${x - wing},${top - 9}H${x + wing}L${x + col / 2},${top}H${x - col / 2}ZM${x - col / 2},${base}H${x + col / 2}L${x + wing},${base + 9}H${x - wing}Z`} className="rg29-capital" />
      <text x={x} y={top - 21} className="rg29-num is-small" fontSize={small ? (total >= 1e4 ? 15.5 : 18) : 26}>{he(s.count)}</text>{s.label.split(" ").map((word, k) => <text key={word} x={x} y={base + 32 + k * 19} className="rg29-word" fontSize={small ? 14 : 17}>{word}</text>)}</g>; })}
  </Svg>;
}

/** 6 · A figure with no frame. Under it, a hairline: when there are two halves of a week to compare, the light leans to the fuller one. */
export function FigureGauge({ facts, size }) {
  const { value, halves } = facts.activity, lean = halves ? halves.recent / (halves.recent + halves.earlier) : null;
  return <span className={`rg29-figure is-${size}`}><bdi>{he(value)}</bdi><i className="rg29-lean" aria-hidden="true" style={lean === null ? undefined : { "--lean": lean }} data-lean={lean === null ? undefined : ""} /></span>;
}

/** 7 · Seven lights of the week. The flame is the day; a day without messages stays unlit. */
export function WeekGauge({ facts, size, wide }) {
  const line = size === "line", week = facts.week, max = Math.max(...week.map(d => d.n)), W = line ? 78 : Math.min(wide, 520), H = line ? 36 : 270, gap = line ? 10.4 : W / 7.4, rim = line ? 17 : 104, foot = line ? 33 : 216, cx = W / 2, fw = line ? 2.1 : 11, fh = line ? 12 : 62;
  return <Svg w={W} h={H}>
    <line x1={cx} x2={cx} y1={rim} y2={foot} className="rg29-branch" /><line x1={cx - gap} x2={cx + gap} y1={foot} y2={foot} className="rg29-branch" />
    {[1, 2, 3].map(k => <path key={k} d={`M${cx - gap * k},${rim}A${gap * k},${(foot - rim) * (.3 + k * .19)} 0 0 0 ${cx + gap * k},${rim}`} className="rg29-branch" />)}
    {week.map(q => { const x = cx + (3 - q.day) * gap, f = q.n ? fh * (.3 + .7 * q.n / max) : 0, y = rim - (line ? 1.5 : 7); return <g key={q.d}>
      <line x1={x - fw * 1.1} x2={x + fw * 1.1} y1={rim} y2={rim} className="rg29-branch" />
      {f ? <path d={`M${x},${y - f}C${x + fw * 1.5},${y - f * .42} ${x + fw},${y} ${x},${y}C${x - fw},${y} ${x - fw * 1.5},${y - f * .42} ${x},${y - f}Z`} className={q.today ? "rg29-flame is-today" : "rg29-flame"} /> : null}
      {line ? null : <><text x={x} y={y - f - 10} className="rg29-num is-small" fontSize="19">{he(q.n)}</text><text x={x} y={H - 18} className="rg29-word" fontSize={W < 400 ? 13 : 16}>{q.today ? "היום" : DAY_NAMES[q.day]}</text></>}</g>; })}
  </Svg>;
}

/** 8 · Where the decisions stand. The four states are one whole, so here, and only here, the parts share one beam. */
export function StatesGauge({ facts, size }) {
  const { states, total } = facts.findings, seen = states.filter(s => s.count);
  return <span className={`rg29-states is-${size}`}><span className="rg29-beam">{seen.map(s => <i key={s.id} data-state={s.id} style={{ flexGrow: s.count / total }} />)}</span>
    {size === "line" ? null : <span className="rg29-keys">{seen.map(s => <span key={s.id}><i data-state={s.id} /><bdi>{he(s.count)}</bdi> {s.label}</span>)}</span>}</span>;
}

const FORMS = { searches: SearchesGauge, ring: RingGauge, pulse: PulseGauge, trend: TrendGauge, clock: ClockGauge, stages: StagesGauge, figure: FigureGauge, week: WeekGauge, states: StatesGauge };
export default function RoyalGauge2029({ form, facts, size = "panel", hour = null }) {
  const Form = FORMS[form], ref = useRef(null), [wide, setWide] = useState(0), panel = size === "panel";
  useLayoutEffect(() => {
    const el = ref.current; if (!panel || !el) return undefined;
    const read = () => setWide(Math.max(280, Math.min(680, Math.floor(el.clientWidth)))), watch = new ResizeObserver(read);
    read(); watch.observe(el); return () => watch.disconnect();
  }, [panel]);
  if (!Form) return null;
  return <span ref={ref} className={`rg29-form is-${size}`} data-form={form}>{panel && !wide ? null : <Form facts={facts} size={size} hour={hour} wide={wide} />}</span>;
}
