// OWNER PREVIEW ONLY · the shared pieces, ported from their own drawings (sources in royalLanguageKit2029.js). Each piece keeps ONE behaviour in every room; the room decides where it stands, its size and its light.
//   medal   = a number                        ring    = a method, a press changes the method        letter = a press opens or closes what it adds
//   pulse   = years, a press picks a year     station = value, reason, and the way on               passage = light that opens from the place you pressed
import React from "react";
import { CODE, IN, TAU, clamp, he, hues, pressable, useRoll } from "./royalLanguageKit2029.js";

export const Text = ({ x, y, s = 16, w = 400, a = "middle", c = "var(--rl-ink)", halo = false, children, ...more }) =>
  <text x={x} y={y} fontSize={s} fontWeight={w} fill={c} textAnchor={a} dominantBaseline="central" className={halo ? "rl-halo" : undefined} {...more}>{children}</text>;

// One set of metals and lights for the whole page.
export function Defs({ theme }) {
  const list = hues(theme), dark = theme === "dark";
  const metal = dark ? ["#ffe9b4", "#e4af55", "#b87722", "#efc676"] : ["#e2ae4c", "#b87a1e", "#8a5410", "#c08a2c"];
  return <svg className="rl-defs" width="0" height="0" aria-hidden="true"><defs>
    <linearGradient id="rl-gold" x1="0" y1="0" x2="0" y2="1">{[0, .5, .54, 1].map((at, i) => <stop key={at} offset={at} stopColor={metal[i]} />)}</linearGradient>
    <linearGradient id="rl-digits" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={dark ? "#fff3cf" : "#9a6414"} /><stop offset="1" stopColor={dark ? "#e9b45a" : "#5f3707"} /></linearGradient>
    <radialGradient id="rl-sapphire" cx="36%" cy="30%" r="78%"><stop offset="0" stopColor="#2f6ff0" /><stop offset=".5" stopColor="#1550d0" /><stop offset="1" stopColor="#0b2f96" /></radialGradient>
    <linearGradient id="rl-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe3a6" stopOpacity="0" /><stop offset=".26" stopColor={dark ? "#ffe3a6" : "#fff"} stopOpacity={dark ? .27 : .75} /><stop offset=".6" stopColor={dark ? "#ffd587" : "#fff6da"} stopOpacity={dark ? .1 : .4} /><stop offset="1" stopColor="#ffd587" stopOpacity="0" /></linearGradient>
    <linearGradient id="rl-cord" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={metal[1]} stopOpacity="0" /><stop offset=".45" stopColor={metal[1]} stopOpacity=".5" /><stop offset="1" stopColor={metal[0]} /></linearGradient>
    <radialGradient id="rl-warm"><stop offset="0" stopColor={dark ? "#ffd98a" : "#ffcf6b"} stopOpacity=".62" /><stop offset=".4" stopColor="#f3b04a" stopOpacity=".2" /><stop offset="1" stopColor="#f3b04a" stopOpacity="0" /></radialGradient>
    {Object.entries(list).map(([key, hue]) => <React.Fragment key={key}>
      <radialGradient id={`rl-h-${key}`}><stop offset="0" stopColor={hue} stopOpacity={dark ? .7 : .42} /><stop offset=".45" stopColor={hue} stopOpacity=".18" /><stop offset="1" stopColor={hue} stopOpacity="0" /></radialGradient>
      <radialGradient id={`rl-o-${key}`} cx="50%" cy="38%" r="68%"><stop offset="0" style={{ stopColor: `color-mix(in oklab,${hue} 74%,white)` }} /><stop offset=".55" stopColor={hue} /><stop offset="1" style={{ stopColor: `color-mix(in oklab,${hue} 56%,#050a1e)` }} /></radialGradient>
    </React.Fragment>)}
  </defs></svg>;
}

// The medallion of the World: a royal blue disc in a double gold ring. No arch, no frame around it.
export function Medal({ x, y, r, value, size, royal = true, dim = false, children, ...more }) {
  const s = size || Math.max(12, Math.min(r * .74, r * 2.35 / String(value ?? "").length));
  return <g transform={`translate(${x},${y})`} className="rl-medal" {...more}>
    {royal ? <><circle r={r} fill="url(#rl-sapphire)" stroke="url(#rl-gold)" strokeWidth={r > 40 ? 3.2 : r > 18 ? 2.2 : 1.6} />{r > 15 ? <circle r={r * .86} fill="none" stroke="#ffe2a4" strokeWidth=".9" opacity={dim ? .4 : .7} /> : null}</>
      : <circle r={r} fill="var(--rl-rise)" stroke="var(--rl-ink)" strokeOpacity=".55" strokeWidth="1.4" />}
    {children || <Text x={0} y={1} s={s} w={600} c={royal ? "#fff4d6" : "var(--rl-ink)"}>{value}</Text>}
  </g>;
}

// A point of light: a small plain core in the method's colour, and its own glow. It never reads as a cut or polished stone.
export const Light = ({ x, y, r = 5, code = "ragil", on = true, royal = true }) => <g transform={`translate(${x},${y})`} opacity={on ? 1 : .55}>
  {royal && on ? <circle r={r * 2.6} fill={`url(#rl-h-${code})`} /> : null}<circle r={r} fill={`var(--rl-${code})`} />{royal && on ? <circle r={r * .42} fill="var(--rl-core)" /> : null}</g>;

// ─── number rings: the number is a body, every method is an orbit, every point is one public expression ───
export const rowsOf = (by) => Object.entries(by).map(([key, item]) => ({ key, ...item })).sort((a, b) => a.count - b.count);
export const ringPoints = (rows, R, r0) => rows.map((row, i) => { const r = r0 + (R - r0) * (i + 1) / rows.length; return { ...row, r, at: Array.from({ length: row.count }, (_, k) => { const a = -Math.PI / 2 + (k + .5) / row.count * TAU + i * .6; return { a: Math.atan2(Math.sin(a), Math.cos(a)), x: Math.cos(a) * r, y: Math.sin(a) * r }; }) }; });
export function NumberRings({ cx, cy, R, r0, by, method, onMethod, value, flip, onFlip, calm }) {
  const rings = ringPoints(rowsOf(by), R, r0), gap = (R - r0) / rings.length;
  return <g transform={`translate(${cx},${cy})`} data-piece="rings">
    {[1.2, 1.46, 1.78].map((k, i) => <circle key={k} r={R * k} fill="none" stroke="var(--rl-metal)" strokeWidth=".8" opacity={.2 - i * .055} />)}
    <circle r={R * 1.5} fill={`url(#rl-h-${CODE[method]})`} className="rl-core" /><circle r={R * .92} fill="url(#rl-warm)" />
    {rings.map(ring => { const on = ring.key === method, code = CODE[ring.key], br = Math.min(on ? 5.4 : 3.6, TAU * ring.r / ring.count / 3.2); return <g key={ring.key} className="rl-ring" data-on={on || undefined}>
      <circle r={ring.r} fill="none" stroke={on ? "url(#rl-gold)" : "var(--rl-metal)"} strokeWidth={on ? 2 : .9} opacity={on ? 1 : .42} />
      {ring.at.map((p, i) => <Light key={i} x={p.x} y={p.y} r={br} code={code} on={on} />)}
      <circle r={ring.r} className="rl-hit" strokeWidth={Math.min(44, gap)} onClick={() => onMethod(ring.key)}><title>{`${ring.key}: ${ring.count}`}</title></circle></g>; })}
    <MirrorMedal {...{ value, flip, onFlip, calm }} r={r0 * .8} />
  </g>;
}

// ─── the mirror: a press turns the digits around a gold line. A rule of display, not a finding ───
export const mirrorOf = n => Number(String(n).split("").reverse().join(""));
export function MirrorMedal({ value, r, flip, onFlip, royal = true, x = 0, y = 0, calm }) {
  const digits = String(value).split(""), s = r * .74, step = s * .62, mid = (digits.length - 1) / 2;
  return <Medal {...{ x, y, r, royal }} data-piece="mirror" className="rl-medal rl-press" {...pressable(flip ? `להחזיר את ${value}` : `לראות את ${value} במראה`, onFlip, flip)}>
    {royal ? <line y1={-r * .72} y2={r * .72} stroke="#ffe2a4" strokeWidth="1.4" className="rl-axis" data-on={flip || undefined} /> : null}
    {digits.map((c, i) => <g key={i} className={calm ? undefined : "rl-digit"} style={{ transform: `translateX(${(flip ? mid - i : i - mid) * step}px)` }}><Text x={0} y={2} s={s} w={600} c={royal ? "#fff4d6" : "var(--rl-ink)"}>{c}</Text></g>)}
  </Medal>;
}

// ─── the bridge: three expressions hold two numbers together ───
export function Bridge({ threads, royal }) {
  return <g data-piece="bridge">{threads.map(t => <g key={t.word}>
    {t.d.map(d => <React.Fragment key={d}>{royal ? <path d={d} className="rl-thread is-glow" /> : null}<path d={d} className="rl-thread" /></React.Fragment>)}
    <Text x={t.x} y={t.y} s={t.s} w={600}>{t.word}</Text></g>)}</g>;
}

// ─── the pulse: up is a publication the number leads, down is one where it stands beside another number ───
export function NumberPulse({ years, w, mid, x0 = 0, x1 = w, up, down, year, onYear, royal, labels, name, small }) {
  const list = Object.entries(years).map(([y, [a, b]]) => ({ y: Number(y), a, b })), st = (x1 - x0) / list.length, x = i => x0 + st * (i + .5), k = st * .34, now = list.findIndex(item => item.y === year);
  let d = `M0,${mid}`; list.forEach((u, i) => { const q = x(i); d += `L${q - k},${mid}${u.a || u.b ? `L${q - k * .36},${mid - u.a * up}L${q + k * .36},${mid + u.b * down}L${q + k},${mid}` : ""}`; }); d += `L${w},${mid}`;
  const pick = event => { const box = event.currentTarget.ownerSVGElement.getBoundingClientRect(); onYear(list[clamp(Math.floor((event.clientX - box.left - x0) / st), 0, list.length - 1)].y); };
  const key = event => { const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key]; if (step) { event.preventDefault(); onYear(list[clamp(now + step, 0, list.length - 1)].y); } };
  const here = list[now], top = mid - Math.max(...list.map(u => u.a)) * up - 34, low = labels + 16;
  return <g data-piece="pulse">
    {royal ? <><path d={d} className="rl-pulse is-glow" /><path d={d} className="rl-pulse" /></> : <line x1="0" x2={w} y1={mid} y2={mid} stroke="var(--rl-ink)" opacity=".5" />}
    {list.map((u, i) => { const on = i === now, off = royal ? k * .36 : 0, b = Math.min(24, st - 10); return <g key={u.y} opacity={on ? 1 : .82}>
      {royal ? <>{u.a ? <Light x={x(i) - off} y={mid - u.a * up} r={on ? 6.5 : 4} code="lamp" /> : null}{u.b ? <Light x={x(i) + off} y={mid + u.b * down} r={on ? 6.5 : 4} code="ragil" /> : null}</>
        : <><rect x={x(i) - b / 2} y={mid - u.a * up - 1} width={b} height={u.a * up} fill="var(--rl-lamp)" /><rect x={x(i) - b / 2} y={mid + 1} width={b} height={u.b * down} fill="var(--rl-ragil)" /></>}
      {on && u.a ? <Text x={x(i) - off} y={mid - u.a * up - 20} s={19} w={650} halo>{u.a}</Text> : null}{on && u.b ? <Text x={x(i) + off} y={mid + u.b * down + 20} s={19} w={650} halo>{u.b}</Text> : null}
      <Text x={x(i)} y={labels} s={on ? 17 : 14} w={on ? 650 : 400} c={on ? "var(--rl-ink)" : "var(--rl-weak)"} halo>{small ? `׳${String(u.y).slice(2)}` : u.y}</Text></g>; })}
    <rect x={x0} y={top} width={x1 - x0} height={low - top} fill="transparent" className="rl-press" onPointerDown={pick} onPointerMove={event => event.pointerType === "mouse" && pick(event)} onKeyDown={key}
      role="slider" tabIndex={0} aria-label={`${name}, לפי שנים`} aria-valuemin={list[0].y} aria-valuemax={list.at(-1).y} aria-valuenow={year} aria-valuetext={`${year}: ${here.a} כמספר מוביל, ${here.b} לצד מספר אחר`} />
  </g>;
}

// ─── letters pour into the sum, and the wheel around it closes only when the parts reach the total ───
export function LetterSpheres({ letters, w, y0, max = 92, minStep = 44, royal, onLetter, method, target, gap = 26, twoLines }) {
  const words = []; letters.forEach(l => (words[l.w] ??= []).push(l));
  const oneRow = letters.length * minStep + (words.length - 1) * gap <= w, rows = oneRow ? [letters] : words, longest = Math.max(...rows.map(r => r.length)), step = clamp((w - (oneRow ? (words.length - 1) * gap : 0) - 8) / longest, 24, max), r = Math.min(step * .42, 42), rh = r * 2 + (twoLines ? 40 : 46), at = [];
  rows.forEach((row, ri) => { const gaps = oneRow ? row.at(-1).w - row[0].w : 0, wide = row.length * step + gaps * gap; let x = w / 2 + wide / 2, last = row[0].w; row.forEach(l => { if (l.w !== last) { x -= gap; last = l.w; } at.push({ ...l, x: x - step / 2, y: y0 + r + ri * rh }); x -= step; }); });
  const code = CODE[method], bottom = y0 + rows.length * rh;
  return { bottom, r, at, node: <g data-piece="letters">
    {at.map(l => { const p = target(l); return <path key={`p${l.at}`} d={`M${l.x},${l.y + r + 28}C${l.x},${l.y + r + 96} ${p.x + p.nx * 74},${p.y + p.ny * 74} ${p.x},${p.y}`} fill="none" className="rl-pour" data-on={l.on || undefined} style={{ stroke: l.on ? "var(--rl-metal)" : undefined }} />; })}
    {at.map(l => { const lit = l.on, face = lit && l.name ? l.name : l.c, show = lit ? l.v : l.base, tone = lit ? code : l.base ? "ragil" : null; return <g key={`l${l.at}`} transform={`translate(${l.x},${l.y})`} className="rl-letter rl-press" data-on={lit || undefined} {...pressable(`${l.c}, ${show}`, () => onLetter(l.at), lit)}>
      <rect x={-Math.max(22, r)} y={-Math.max(22, r)} width={Math.max(44, r * 2)} height={Math.max(44, r * 2 + 30)} fill="transparent" />
      {royal && tone ? <circle r={r * 1.5} fill={`url(#rl-h-${tone})`} opacity=".7" /> : null}
      <circle r={r} fill={tone ? (royal ? `url(#rl-o-${tone})` : `var(--rl-${tone})`) : "var(--rl-seat)"} stroke={royal ? "url(#rl-gold)" : "var(--rl-ink)"} strokeOpacity={royal ? 1 : .4} strokeWidth={lit ? 2.2 : 1.2} />
      <Text x={0} y={2} s={face.length > 1 ? r * (face.length > 3 ? .56 : .68) : r * 1.02} w={600} c={tone === "atbash" ? "var(--rl-onpale)" : tone ? "#fff" : "var(--rl-weak)"}>{face}</Text>
      <Text x={0} y={r + 17} s={r < 20 ? 14 : 17} w={600} halo>{he(show)}</Text></g>; })}
  </g> };
}
const arc = (ri, ro, a, b) => { const p = (r, t) => `${Math.cos(t) * r},${Math.sin(t) * r}`, big = a - b > Math.PI ? 1 : 0; return `M${p(ro, a)}A${ro},${ro} 0 ${big} 0 ${p(ro, b)}L${p(ri, b)}A${ri},${ri} 0 ${big} 1 ${p(ri, a)}Z`; };
// Counter-clockwise from the gate at the top, the way Hebrew runs around a circle.
export const wheelAt = (letters, total) => { let v = 0; return letters.map(l => { const a = v / total; v += l.v; const mid = -Math.PI / 2 - (a + l.v / total / 2) * TAU; return { a, b: v / total, mid }; }); };
export function ValueWheel({ cx, cy, ri, ro, letters, total, sum, method, royal, calm, onLetter }) {
  const now = useRoll(sum, calm), code = CODE[method], spans = wheelAt(letters, total || 1), closed = sum === total, pad = letters.length > 1 ? Math.min(.012, 1.4 / ro) : 0, top = -Math.PI / 2;
  const seg = (key, from, to, tone, on, at) => to - from < .0004 ? null : <path key={key} d={arc(ri, ro, top - from * TAU - (to - from > .98 ? .001 : pad), top - to * TAU + (to - from > .98 ? .001 : pad))} onClick={() => onLetter(at)} className="rl-arc" data-on={on || undefined}
    style={{ fill: on ? `var(--rl-${tone})` : "transparent", stroke: "var(--rl-metal)" }} />;
  return <g transform={`translate(${cx},${cy})`} data-piece="wheel">
    {royal ? <circle r={ro * 1.5} fill="url(#rl-warm)" className="rl-close" data-on={closed || undefined} /> : null}
    <circle r={(ri + ro) / 2} fill="none" stroke="var(--rl-seat)" strokeWidth={ro - ri + 4} />
    {letters.map((l, i) => { const { a, b } = spans[i]; if (!l.base) return seg(i, a, b, code, l.on, l.at); const cut = a + l.base / total; return <React.Fragment key={i}>{seg(`${i}a`, a, cut, "ragil", true, l.at)}{seg(`${i}b`, cut, b, code, l.on, l.at)}</React.Fragment>; })}
    <circle r={ro + 5} fill="none" stroke={royal ? "url(#rl-gold)" : "var(--rl-ink)"} strokeOpacity={royal ? 1 : .4} strokeWidth="1.6" />
    {letters.map((l, i) => { const { a, b } = spans[i], cut = l.base ? a + l.base / total : a, [from, to] = cut - a > b - cut ? [a, cut] : [cut, b], mid = top - (from + to) / 2 * TAU, long = (to - from) * TAU * (ri + ro) / 2; return long > 20 && letters.length > 1 ? <Text key={`t${i}`} x={Math.cos(mid) * (ri + ro) / 2} y={Math.sin(mid) * (ri + ro) / 2 + 1} s={Math.min(22, (ro - ri) * .62)} w={600} c={l.on || l.base ? "#fff" : "var(--rl-weak)"}>{l.c}</Text> : null; })}
    <path d={`M0,${-ro - 15}L8,${-ro - 5}L0,${-ro + 5}L-8,${-ro - 5}Z`} fill={closed ? "url(#rl-gold)" : "var(--rl-seat)"} stroke="var(--rl-metal)" />
    <Medal x={0} y={0} r={ri - 7} value={now} royal={royal} size={Math.min((ri - 7) * .72, (ri - 7) * 2.2 / String(total).length)} />
  </g>;
}

// ─── the ladder: every rung is a letter, and the ladder ends at the number ───
export function Ladder({ x, y, h, width = 120, rungs, value, method, title, royal, on, onPick, small }) {
  const r = small ? 34 : 42, top = y + r * 2 + 16, bot = y + h - 64, gap = (bot - top) / rungs.length, code = CODE[method];
  return <g className="rl-ladder rl-press" data-piece="ladder" data-on={on || undefined} {...pressable(`${title}, ${IN[method]}, ${value}. לשים במחשבון`, onPick, on)}>
    <rect x={x - width / 2 - 14} y={y} width={width + 62} height={h} fill="transparent" />
    {[-1, 1].map(q => { const d = `M${x + q * width / 2},${bot + 10}L${x + q * width * .36},${top - 10}`; return <React.Fragment key={q}>{royal ? <path d={d} className="rl-rail is-glow" /> : null}<path d={d} className="rl-rail" stroke={royal ? "url(#rl-gold)" : "var(--rl-ink)"} /></React.Fragment>; })}
    {rungs.map((v, i) => { const yy = bot - gap * (i + .5), hw = width / 2 - width * .14 * (bot - yy) / (bot - top); return <g key={i}>{royal ? <path d={`M${x - hw},${yy}L${x + hw},${yy + .01}`} stroke={`var(--rl-${code})`} strokeWidth={13} opacity=".2" strokeLinecap="round" /> : null}
      <path d={`M${x - hw},${yy}L${x + hw},${yy + .01}`} stroke={`var(--rl-${code})`} strokeWidth={royal ? 5 : 3} strokeLinecap="round" /><Text x={x + hw + 22} y={yy} s={small ? 14 : 16} w={600} halo>{v}</Text></g>; })}
    <Medal x={x} y={y + r + 3} r={r} value={value} royal={royal} size={r * .66} />
    <Text x={x} y={y + h - 32} s={small ? 17 : 20} w={600} halo>{title}</Text><Text x={x} y={y + h - 9} s={15} c="var(--rl-weak)" halo>{IN[method]}</Text>
  </g>;
}

// ─── the station: the medallion of the journeys, a dark seat inside a ring of gold beads ───
export function StationMedal({ value, size = 58, on = false }) {
  const r = size / 2 - 3, n = Math.round(r * TAU / 6.4);
  return <svg width={size} height={size} viewBox={`${-size / 2} ${-size / 2} ${size} ${size}`} aria-hidden="true" className="rl-seat" data-on={on || undefined}><circle r={r} fill="var(--rl-seat)" />
    {Array.from({ length: n }, (_, i) => <circle key={i} cx={Math.cos(i / n * TAU) * r} cy={Math.sin(i / n * TAU) * r} r="1.75" fill="var(--rl-bead)" />)}
    <text y="1" fontSize={size * .3} fontWeight="600" textAnchor="middle" dominantBaseline="central" fill="url(#rl-digits)">{value}</text></svg>;
}
export function Station({ value, why, go, onGo, last = false }) {
  return <div className="rl-station" data-piece="station"><StationMedal value={value} size={62} on /><p>{why}</p><button type="button" className="rl-go" onClick={onGo}>{go}<i aria-hidden="true" data-last={last || undefined} /></button></div>;
}
