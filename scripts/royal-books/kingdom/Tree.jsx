// The tree of the kingdom: a real list, and behind it one trunk of royal wood with a branch to every place. The wood is drawn from where the names stand, so a new
// place grows its branch by itself. A space opens its branch; a room is a leaf, and a leaf is a door.
import React, { useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Icon from "../../../src/components/experience2029/NavigationIcon2029.jsx";
import { wordsOf } from "./state.js";

export const Gem = ({ l, big }) => <i className={`kg-gem${big ? " is-big" : ""}${l.at ? " is-at" : l.here ? " is-here" : ""}${l.building ? " is-building" : ""}`} aria-hidden="true" />;
export const Lights = ({ l }) => <span className="kg-lights">{l.live && <i className="kg-live" title="פעילות ציבורית ביממה" />}{l.mine > 0 && <i className="kg-mine" title="נעיצות שלי">{l.mine > 1 ? l.mine : ""}</i>}{l.building && <small>בבנייה</small>}<span className="kg-sr">{wordsOf(l)}</span></span>;

export function Leaf({ node, l, go, onLook }) {
  const body = <><Gem l={l} /><span className="kg-name">{node.title}</span><Lights l={l} /></>, look = onLook && { onPointerEnter: () => onLook(node), onPointerLeave: () => onLook(null), onFocus: () => onLook(node), onBlur: () => onLook(null) };
  return <li data-k={node.id} data-depth="3">{l.building ? <span className="kg-row is-closed">{body}</span> : <Link className="kg-row" to={node.href} aria-current={l.at ? "page" : undefined} onClick={() => go(node.href)} {...look}>{body}</Link>}</li>;
}
export function Branches({ space, lights, go, onLook, first }) {
  const mine = space.families.find(f => lights(f).here), [open, setOpen] = useState(first?.kind === "family" ? first.id : mine?.id || (space.families.length === 1 ? space.families[0].id : null));
  if (space.families.length === 1) return <ul className="kg-list is-rooms">{space.families[0].rooms.map(r => <Leaf key={r.id} node={r} l={lights(r)} go={go} onLook={onLook} />)}</ul>;
  return <ul className="kg-list is-families">{space.families.map(f => { const l = lights(f), on = open === f.id; return <li key={f.id} data-k={f.id} data-depth="2" className={on ? "is-open" : undefined}>
    <button type="button" className="kg-row" aria-expanded={on} onClick={() => setOpen(on ? null : f.id)} onPointerEnter={() => onLook?.(f)} onPointerLeave={() => onLook?.(null)}><Gem l={l} /><span className="kg-name">{f.title}</span><Lights l={{ ...l, building: false }} /><i className="kg-turn" aria-hidden="true" /></button>
    {on && <ul className="kg-list is-rooms">{f.rooms.map(r => <Leaf key={r.id} node={r} l={lights(r)} go={go} onLook={onLook} />)}{(f.doors || []).map(d => <li key={d.to} data-k={`door:${d.to}`} data-depth="3"><Link className="kg-row is-door" to={d.to.startsWith("/") ? d.to : "/books"} onClick={() => go(d.to)}><i className="kg-gem is-door" aria-hidden="true" /><span className="kg-name">{d.title}</span><small>דלת להיכל הספרים</small></Link></li>)}</ul>}
  </li>; })}</ul>;
}

const X = { 1: 32, 2: 58, 3: 82 };
function Wood({ wake }) {
  const mark = useRef(null), [draw, setDraw] = useState(null);
  useLayoutEffect(() => {
    const el = mark.current?.parentElement; if (!el) return undefined;
    const measure = () => {
      const box = el.getBoundingClientRect(), nodes = [...el.querySelectorAll("[data-k]")].map(li => { const gem = li.querySelector(".kg-gem"), r = gem.getBoundingClientRect(); return { id: li.dataset.k, d: +li.dataset.depth, up: li.parentElement.closest("[data-k]")?.dataset.k, x: box.right - (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 - box.top, on: gem.matches(".is-at,.is-here"), door: gem.matches(".is-door,.is-building") }; });
      setDraw({ w: box.width, h: box.height, nodes });
    };
    measure(); const watch = new ResizeObserver(measure); watch.observe(el); return () => watch.disconnect();
  }, [wake]);
  if (!draw) return <svg ref={mark} aria-hidden="true" width="0" height="0" />;
  const { w, h, nodes } = draw, at = Object.fromEntries(nodes.map(n => [n.id, n])), px = x => w - x, spaces = nodes.filter(n => n.d === 1), last = spaces.at(-1)?.y || h, foot = h - 4, T = 13;
  // A branch leaves its stem below the place and rises to it, as a branch does. It is a body that narrows, not a line.
  const limb = (x0, y0, x1, y1, a, b) => { const p = x0 + (x1 - x0) * .18, q = x0 + (x1 - x0) * .42; return `M${px(x0)} ${y0 - a}C${px(p)} ${y0 - a - (y0 - y1) * .5} ${px(q)} ${y1 - b} ${px(x1)} ${y1 - b}L${px(x1)} ${y1 + b}C${px(q + 3)} ${y1 + b + 1} ${px(p + 4)} ${y0 - (y0 - y1) * .3} ${px(x0)} ${y0 + a}Z`; };
  const vein = (x0, y0, x1, y1) => { const p = x0 + (x1 - x0) * .2, q = x0 + (x1 - x0) * .42; return `M${px(x0)} ${y0}C${px(p)} ${y0 - (y0 - y1) * .5} ${px(q)} ${y1} ${px(x1)} ${y1}`; };
  const stems = nodes.filter(n => n.d < 3 || true).map(n => ({ n, kids: nodes.filter(k => k.up === n.id) })).filter(s => s.kids.length), rise = d => ({ 1: 27, 2: 17, 3: 13 }[d]);
  const lit = nodes.filter(n => n.on), way = lit.map((n, i) => { const x0 = i ? lit[i - 1].x : T, y0 = n.y + rise(n.d); return `${i ? `M${px(lit[i - 1].x)} ${lit[i - 1].y}L${px(x0)} ${y0}` : `M${px(T)} ${foot}L${px(T)} ${y0}`}${vein(x0, y0, n.x, n.y).replace(/^M/, "L")}`; }).join("");
  return <svg ref={mark} className="kg-wood" width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
    <defs><linearGradient id="kg-bark" x1="0" x2="1"><stop offset="0" stopColor="var(--kg-wood-3)" /><stop offset=".45" stopColor="var(--kg-wood-1)" /><stop offset="1" stopColor="var(--kg-wood-2)" /></linearGradient><linearGradient id="kg-limb" x1="1" x2="0"><stop offset="0" stopColor="var(--kg-wood-2)" /><stop offset=".6" stopColor="var(--kg-wood-1)" /><stop offset="1" stopColor="var(--kg-bronze)" /></linearGradient></defs>
    <g fill="url(#kg-limb)">{nodes.map(n => { const p = n.d === 1 ? { x: T, y: 0 } : at[n.up]; return p && <path key={n.id} className="kg-limb" opacity={n.door ? .45 : 1} d={limb(p.x, n.y + rise(n.d), n.x + 5, n.y, { 1: 7, 2: 3.6, 3: 2 }[n.d], { 1: 2, 2: 1.2, 3: .8 }[n.d])} />; })}
      {stems.map(({ n, kids }) => <path key={n.id} d={`M${px(n.x) - 2.2} ${n.y + 6}L${px(n.x) + 2.2} ${n.y + 6}L${px(n.x) + 1.2} ${kids.at(-1).y + rise(kids[0].d) + 1}L${px(n.x) - 1.2} ${kids.at(-1).y + rise(kids[0].d) + 1}Z`} />)}</g>
    <path fill="url(#kg-bark)" d={`M${px(T) - 2} ${Math.max(0, (spaces[0]?.y || 30) + 2)}C${px(T) - 7} ${h * .4} ${px(T) - 5} ${h * .7} ${px(T) - 9} ${last + 34}Q${px(T) - 14} ${foot} ${px(T) - 26} ${h}L${px(-6)} ${h}L${px(-6)} ${last + 60}Q${px(T) + 7} ${last + 30} ${px(T) + 6} ${h * .6}C${px(T) + 4} ${h * .3} ${px(T) + 3} ${h * .2} ${px(T) + 3} ${Math.max(0, (spaces[0]?.y || 30) + 6)}Z`} />
    <path className="kg-grain" d={`M${px(T) - 3} ${(spaces[0]?.y || 30) + 26}C${px(T) - 5} ${h * .4} ${px(T) - 1} ${h * .6} ${px(T) - 6} ${h - 10}M${px(T) + 2} ${(spaces[0]?.y || 30) + 60}C${px(T)} ${h * .5} ${px(T) + 4} ${h * .7} ${px(T) + 1} ${h - 6}`} />
    <g className="kg-leaves">{nodes.filter(n => n.d < 3 && !n.door).flatMap((n, i) => { const x = px(n.d === 1 ? T : at[n.up]?.x || T), y = n.y + rise(n.d), k = n.d === 1 ? 1 : .72, one = (dx, dy, a) => <path key={`${n.id}${dx}`} transform={`translate(${x + dx * k} ${y + dy * k}) rotate(${a}) scale(${k})`} d="M0 0C3 -5 9 -6 13 -2C10 3 4 4 0 0Z" />; return n.d === 1 ? [one(7, 14, 20 + i * 7 % 30), one(-9, 26, 150 - i * 9 % 30), one(-7, -34, 200 + i * 5 % 20)] : [one(-3, 9, 165)]; })}</g>
    <g className="kg-vein">{nodes.filter(n => !n.on && !n.door).map(n => { const p = n.d === 1 ? { x: T } : at[n.up]; return p && <path key={n.id} d={vein(p.x, n.y + rise(n.d) - 1, n.x + 5, n.y - .5)} />; })}</g>
    {way && <><path className="kg-way is-halo" d={way} /><path className="kg-way" pathLength="1" d={way} /></>}
  </svg>;
}
export default function Tree({ kingdom, lights, place, go }) {
  const [open, setOpen] = useState(place.path[0]?.id || null);
  return <div className="kg-tree"><Wood wake={`${open}|${place.node?.id}|${kingdom.spaces.length}`} />
    <ul className="kg-list is-spaces">{kingdom.spaces.map(s => { const l = lights(s), on = open === s.id, flat = !s.families.length; const body = <><Gem l={l} big /><Icon name={s.icon} size={22} /><span className="kg-name">{s.title}</span><Lights l={l} /></>;
      return <li key={s.id} data-k={s.id} data-depth="1" className={`${on ? "is-open" : ""}${s.fresh ? " is-fresh" : ""}`}>
        {flat ? <Link className="kg-row" to={s.href} aria-current={l.at ? "page" : undefined} onClick={() => go(s.href)}>{body}{place.node === s && place.leaf && <b className="kg-leafname">{place.leaf}</b>}</Link>
          : <div className="kg-pair"><button type="button" className="kg-row" aria-expanded={on} onClick={() => setOpen(on ? null : s.id)}>{body}{!on && <i className="kg-turn" aria-hidden="true" />}</button>{on && <Link className="kg-in" to={s.href} onClick={() => go(s.href)} aria-label={`כניסה אל ${s.title}`}>כניסה</Link>}</div>}
        {on && !flat && <Branches space={s} lights={lights} go={go} />}
      </li>; })}</ul></div>;
}
