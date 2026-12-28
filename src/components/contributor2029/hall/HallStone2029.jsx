// Direction 4, the heart of sapphire: one cut stone (the site's own icosahedron geometry) that turns under the hand. Each facet carries one of the researcher's numbers, or a day when
// there are fewer numbers than facets. Drawn as light flat facets with a projection of our own: no 3D library is downloaded.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { icosahedronSolid } from "../../../lib/spatial/icosahedronLayout3D.js";
import { DayWorks, NumberStory, Title, reducedMotion } from "./HallParts2029.jsx";
import "./hallStone2029.css";

const SOLID = icosahedronSolid(190), LIGHT = [-.42, .74, .52];
const turn = ([x, y, z], a, b) => { const cx = x * Math.cos(a) + z * Math.sin(a), cz = -x * Math.sin(a) + z * Math.cos(a); return [cx, y * Math.cos(b) - cz * Math.sin(b), y * Math.sin(b) + cz * Math.cos(b)]; };
const show = ([x, y, z]) => { const scale = 900 / (900 - z); return [x * scale, -y * scale]; };
// Every facet is cut: a raised table and three bevels around it, each with its own normal, so the light moves over the stone as it turns.
const mix = (a, b, t) => a.map((n, i) => n + (b[i] - n) * t), normalOf = ([a, b, c], out) => { const u = b.map((n, i) => n - a[i]), v = c.map((n, i) => n - a[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], size = Math.hypot(...n) * (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0 ? -1 : 1); return n.map((value) => value / size); };
const CUTS = SOLID.faces.map((face) => { const outer = face.vertexIndices.map((index) => SOLID.vertices[index]), top = face.centroid.map((n) => n * 1.075), inner = outer.map((point) => mix(top, point.map((n, i) => n + (top[i] - face.centroid[i])), .66));
  return [{ points: inner, normal: face.normal, table: true }, ...[0, 1, 2].map((i) => { const points = [outer[i], outer[(i + 1) % 3], inner[(i + 1) % 3], inner[i]]; return { points, normal: normalOf(points, face.normal) }; })]; });
const shine = (normal) => { const dot = Math.max(0, normal[0] * LIGHT[0] + normal[1] * LIGHT[1] + normal[2] * LIGHT[2]); return Math.round((dot * .55 + dot ** 6 * .75) * 100); };
// Facets in the order a slow turn meets them, so the first numbers are neighbours.
const ORDER = SOLID.faces.map((face) => face.index).sort((a, b) => Math.abs(SOLID.faces[a].normal[1]) - Math.abs(SOLID.faces[b].normal[1]) || Math.atan2(SOLID.faces[a].normal[0], SOLID.faces[a].normal[2]) - Math.atan2(SOLID.faces[b].normal[0], SOLID.faces[b].normal[2]));
const pose = (index) => { const [x, y, z] = SOLID.faces[index].normal; return [Math.atan2(-x, z), Math.asin(Math.max(-1, Math.min(1, y)))]; };

export default function HallStone2029({ model }) {
  const numbers = model.numbers.slice(0, 20).map((entry) => ({ key: `n${entry.value}`, label: String(entry.value), entry })), days = model.days.slice(0, 20 - numbers.length).map((day) => ({ key: day.date, label: day.date.slice(8, 10) + "." + day.date.slice(5, 7), day }));
  const facets = [...numbers, ...days], [chosen, setChosen] = useState(0), [view, setView] = useState(() => { const [a, b] = pose(ORDER[0]); return [a + .5, b - .3]; });
  const now = useRef(view), frame = useRef(0), drag = useRef(null);
  const set = useCallback((next) => { now.current = next; setView(next); }, []);
  const fly = useCallback((target) => { cancelAnimationFrame(frame.current); const from = now.current, wrap = Math.atan2(Math.sin(target[0] - from[0]), Math.cos(target[0] - from[0])); if (reducedMotion()) return set([from[0] + wrap, target[1]]);
    const start = performance.now(), step = (time) => { const t = Math.min(1, (time - start) / 900), ease = 1 - (1 - t) ** 3; set([from[0] + wrap * ease, from[1] + (target[1] - from[1]) * ease]); if (t < 1) frame.current = requestAnimationFrame(step); }; frame.current = requestAnimationFrame(step); return undefined; }, [set]);
  const choose = (index) => { setChosen(index); fly(pose(ORDER[index])); };
  useEffect(() => { if (facets.length) fly(pose(ORDER[0])); return () => cancelAnimationFrame(frame.current); }, [facets.length, fly]);
  const [a, b] = view, faces = SOLID.faces.map((face) => { const normal = turn(face.normal, a, b); return { face, normal, slot: ORDER.indexOf(face.index), depth: normal[2], cuts: CUTS[face.index].map((cut) => ({ table: cut.table, light: shine(turn(cut.normal, a, b)), corners: cut.points.map((point) => show(turn(point, a, b)).map((n) => n.toFixed(1)).join(",")).join(" ") })), centre: show(turn(face.centroid.map((n) => n * 1.075), a, b)) }; }).sort((x, y) => x.depth - y.depth);
  const down = (event) => { cancelAnimationFrame(frame.current); drag.current = { x: event.clientX, y: event.clientY, from: now.current, moved: false }; };
  const move = (event) => { const start = drag.current; if (!start) return; const dx = event.clientX - start.x, dy = event.clientY - start.y; if (!start.moved && Math.hypot(dx, dy) < 5) return; if (!start.moved) { start.moved = true; event.currentTarget.setPointerCapture?.(event.pointerId); } set([start.from[0] + dx / 150, Math.max(-1.3, Math.min(1.3, start.from[1] + dy / 190))]); };
  const up = () => { const moved = drag.current?.moved; drag.current = null; if (moved) { const front = [...faces].reverse().find((item) => item.slot < facets.length); if (front) choose(front.slot); } };
  const active = facets[chosen];
  return <div className="rh-stone">
    <header><Title model={model} /></header>
    <div className="rh-stone-table">
      <svg className="rh-stone-gem" viewBox="-250 -245 500 540" aria-hidden="true" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { drag.current = null; }}>
        <defs><radialGradient id="rh-stone-under"><stop offset="0" stopColor="var(--rh-tone)" stopOpacity=".5" /><stop offset="1" stopColor="var(--rh-tone)" stopOpacity="0" /></radialGradient></defs>
        <ellipse cx="0" cy="248" rx="210" ry="34" fill="url(#rh-stone-under)" />
        {faces.map(({ face, slot, depth, cuts, centre }) => { const item = facets[slot], front = depth > 0; return <g key={face.index} data-front={front || undefined} data-on={slot === chosen || undefined} onClick={() => { if (front && item && !drag.current?.moved) choose(slot); }}>
          {cuts.map((cut, index) => <polygon key={index} data-table={cut.table || undefined} points={cut.corners} style={{ "--light": `${cut.light}%` }} />)}
          {front && item && depth > .3 ? <text x={centre[0]} y={centre[1]} style={{ fontSize: `${(item.label.length > 3 ? 27 : 36) * (0.45 + depth * .55)}px`, opacity: Math.min(1, (depth - .3) * 2.4) }}>{item.label}</text> : null}</g>; })}
      </svg>
      <div className="rh-stone-story" aria-live="polite">{active?.entry ? <NumberStory key={active.key} entry={active.entry} eager /> : active ? <DayWorks key={active.key} day={active.day} discoveries={model.discoveries} shown={2} eager /> : null}</div>
    </div>
    <ul className="rh-stone-facets" aria-label="פאות האבן">{facets.map((item, index) => <li key={item.key}><button data-action-id="hall.stone" type="button" aria-pressed={index === chosen} onClick={() => choose(index)}><bdi>{item.label}</bdi></button></li>)}</ul>
  </div>;
}
