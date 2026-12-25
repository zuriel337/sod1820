// The stage of the one tree: the whole tree with the name of every wing at the end of its branch, or one branch seen from near with what hangs on it. Moving between them is a
// walk in one space: the same tree turns right and left. The stage owns no address and no data; it says where the reader chose to go, and the page keeps that in its own address.
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { isLowPowerContext } from "../../lib/spatial/gpuCapability.js";
import { TRUNK, between, growTree, project, treeFrame } from "./treeShape2029.js";
import "./tree2029.css";

const still = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches, ease = (t) => t < .5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2, REST = 7000, WHOLE = .46;
const sized = (nodes) => [...nodes].map((node) => ({ w: node.offsetWidth, h: node.offsetHeight }));

/** What hangs on a branch: a number, a name, or a whole small picture in a place that is kept for it. */
const Fruit = ({ picture, label, name }) => <>{picture === undefined ? null : <i className="tree-picture">{picture ? <img src={picture} alt="" decoding="async" /> : null}</i>}{label ? <bdi>{label}</bdi> : null}{name ? <span>{name}</span> : null}</>;

export default function TreeStage2029({ wings, focus = null, onFocus, heart = null, seed, ready = true, label }) {
  const host = useRef(null), canvas = useRef(null), core = useRef(null), names = useRef(null), fruits = useRef(null), live = useRef(null), dragged = useRef(false);
  const [box, setBox] = useState(null), [turn, setTurn] = useState(0), at = wings.findIndex((wing) => wing.id === focus), near = at >= 0;
  useLayoutEffect(() => { const node = host.current, measure = () => setBox((old) => old && old.w === node.clientWidth && old.h === node.clientHeight ? old : { w: node.clientWidth, h: node.clientHeight }); measure(); const watch = new ResizeObserver(measure); watch.observe(node); return () => watch.disconnect(); }, []);
  // The shape follows the wings and what each holds. It is grown again only when one of these, or the stage, really changes.
  const plan = JSON.stringify([ready, wings.map((wing) => [wing.id, wing.count, (wing.fruits || []).map((fruit) => fruit.key)])]);
  // The tree keeps one body for the near and the whole view, so its shape is measured on the taller of the two.
  const frame = useMemo(() => box ? treeFrame(box.w, box.h) : null, [box]);
  useLayoutEffect(() => {
    if (!frame) return;
    const own = sized(names.current.children), hung = [...fruits.current.children].map((list) => sized(list.children));
    const tree = growTree({ frame, seed, wings: ready ? wings.map((wing, w) => ({ ...wing, ...own[w], fruits: (wing.fruits || []).map((fruit, i) => ({ ...fruit, ...hung[w][i] })) })) : [{ id: "trunk", count: 90, fruits: [] }] });
    const state = live.current ||= { cam: null, on: new Float32Array(14), grow: 0, time: 0, lean: [0, 0], aim: [0, 0], moved: 0, handle: 0, last: 0, drag: 0, hover: -1, light: null, seen: true };
    Object.assign(state, { tree, frame, ready, spots: wings.map((_, w) => tree.leaves.filter((leaf) => leaf.wing === w && leaf.kind).sort((a, b) => a.kind - b.kind)) });
    // A branch keeps its own light when others join it; its place in the row may have moved.
    const lit = new Map((state.ids || []).map((id, w) => [id, state.on[w]])); state.ids = wings.map((wing) => wing.id); state.on = Float32Array.from({ length: 14 }, (_, w) => lit.get(state.ids[w]) ?? 0);
    state.at = at; state.fly = null; state.cam = camOf(state, at); state.light?.size(state.soft); state.light?.plant(tree, frame); words(state); wake(state);
  }, [plan, frame, seed]); // eslint-disable-line react-hooks/exhaustive-deps
  const camOf = (state, w) => state.ready && w >= 0 ? state.tree.cams[w] : state.tree.all;
  // The words follow the same camera as the light.
  function words(state) {
    const { cam, tree } = state, far = Math.max(0, Math.min(1, 1 - (cam.zoom - 1) * 2.4)), lean = { ...cam, yaw: cam.yaw + state.lean[0] * .16, pitch: cam.pitch + state.lean[1] * .1 };
    const put = (node, spot, dx, dy, show) => { node.style.transform = `translate(${(spot.x + dx).toFixed(1)}px,${(spot.y + dy).toFixed(1)}px) translate(-50%,-50%)`; node.style.zIndex = String(Math.max(0, 900 - Math.round(spot.y))); node.style.opacity = show.toFixed(2); node.style.visibility = show < .04 ? "hidden" : "visible"; };
    state.shown = lean;
    if (state.ready) [...names.current.children].forEach((node, w) => { if (tree.tips[w]) put(node, project(lean, tree.tips[w]), tree.names[w].x, tree.names[w].y, far); });
    if (state.ready) [...fruits.current.children].forEach((list, w) => { const show = Math.max(0, (state.on[w] - .5) * 2) * (1 - far); list.style.visibility = show < .04 ? "hidden" : "visible"; if (show >= .04 || !state.laid) [...list.children].forEach((node, i) => { const leaf = state.spots[w][i]; if (leaf) put(node, project(lean, leaf.at), 0, node.offsetHeight / 2 + 4, show); }); });
    const middle = project(lean, [0, 0, 0]); put(core.current, middle, 0, 0, far); state.laid = true;
  }
  function step(state, now) {
    state.handle = 0; if (!state.seen || document.hidden) { state.last = 0; return; }
    const gap = state.last ? Math.min(now - state.last, 60) : 16, real = state.last ? Math.min(now - state.last, 500) : 16, calm = Math.max(0, Math.min(1, (REST - (now - state.moved)) / 2200)), quiet = still() || state.low; state.last = now; state.time += gap / 1000 * calm;
    const aim = state.ready ? 1 : TRUNK * 1.02; state.grow = quiet ? aim : state.grow + Math.min(aim - state.grow, real / 1000 * (state.ready ? .62 : .3)) || state.grow;
    if (state.fly) { const t = quiet ? 1 : Math.min(1, (now - state.fly.at) / state.fly.long); state.cam = between(state.fly.from, state.fly.to, ease(t)); if (t >= 1) { state.cam = state.fly.to; state.fly = null; } }
    else if (state.drag) { const side = around(state, state.drag > 0 ? 1 : -1); state.cam = between(camOf(state, state.at), side === null ? pull(state) : camOf(state, side), side === null ? 1 : Math.min(.5, Math.abs(state.drag) * .6)); }
    let moving = Boolean(state.fly || state.drag || state.grow < aim - .001);
    state.lean = state.lean.map((value, i) => { const next = value + (state.aim[i] - value) * .08; if (Math.abs(next - state.aim[i]) > .002) moving = true; return quiet ? 0 : next; });
    for (let w = 0; w < 14; w += 1) { const goal = state.at < 0 || !state.ready ? (state.hover === w ? 1 : WHOLE) : w === state.at ? 1 : 0, next = quiet ? goal : state.on[w] + (goal - state.on[w]) * Math.min(1, gap / 170); if (Math.abs(goal - next) > .01) { moving = true; state.on[w] = next; } else state.on[w] = goal; }
    words(state); state.light?.draw({ cam: state.shown, time: state.time, grow: state.grow, on: state.on, shift: state.shift });
    if (quiet) { if (moving) state.handle = requestAnimationFrame((t) => step(state, t)); return; }
    if (state.light && state.low === undefined && gap > 55 && (state.slow = (state.slow || 0) + 1) > 24 && (state.soft || 1) > .5) { state.soft = (state.soft || 1) - .25; state.slow = 0; state.light.size(state.soft); }
    if (moving || calm > 0) state.handle = requestAnimationFrame((t) => step(state, t)); else state.last = 0;
  }
  const around = (state, side) => { const next = state.at + side; return next < -1 || next >= (state.ready ? state.tree.cams.length : 0) ? null : next; };
  const pull = (state) => { const cam = camOf(state, state.at); return { ...cam, x: cam.x + state.drag * 46 }; };
  const wake = (state) => { state.moved = performance.now(); state.handle ||= requestAnimationFrame((t) => step(state, t)); };
  useEffect(() => { const state = live.current; if (!state?.tree) return; const from = state.cam; state.at = at; state.drag = 0; const to = camOf(state, at); if (from !== to) state.fly = { from, to, at: performance.now(), long: 1050 }; wake(state); }, [at, plan, frame]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const node = host.current; let alive = true; const state = () => live.current;
    const place = () => { if (!canvas.current) return; const a = canvas.current.getBoundingClientRect(), b = node.getBoundingClientRect(); state().shift = [b.left - a.left, b.top - a.top]; };
    const start = () => import("./treeLight2029.js").then(({ startTreeLight }) => { if (!alive || !state()) return; const light = startTreeLight(canvas.current, turn > 2); if (!light) return; state().light = light; state().low = isLowPowerContext() || undefined; place(); light.size(); light.plant(state().tree, state().frame); canvas.current.dataset.lit = "yes"; wake(state()); }).catch(() => {});
    // A graphics card may let go of a page at any moment. The tree then starts again on a fresh canvas, and after three times it is drawn with the pen.
    const sheet = canvas.current, lost = () => { if (alive) setTurn((old) => old + 1); }; sheet.addEventListener("webglcontextlost", lost);
    const wait = window.requestIdleCallback ? window.requestIdleCallback(start, { timeout: 900 }) : setTimeout(start, 200);
    const watch = new IntersectionObserver(([entry]) => { if (!state()) return; state().seen = entry.isIntersecting; if (entry.isIntersecting) wake(state()); }); watch.observe(node);
    const looks = new MutationObserver(() => { if (state()?.light) { state().light.paint(); wake(state()); } }); looks.observe(document.documentElement, { attributes: true });
    const size = new ResizeObserver(() => { if (alive && canvas.current && state()?.light) { place(); state().light.size(state().soft); wake(state()); } }); size.observe(canvas.current);
    const lean = (event) => { if (event.pointerType === "mouse" && state()) { state().aim = [event.clientX / window.innerWidth - .5, event.clientY / window.innerHeight - .5]; wake(state()); } }, back = () => state() && wake(state());
    window.addEventListener("pointermove", lean, { passive: true }); document.addEventListener("visibilitychange", back);
    return () => { alive = false; sheet.removeEventListener("webglcontextlost", lost); (window.cancelIdleCallback || clearTimeout)(wait); watch.disconnect(); looks.disconnect(); size.disconnect(); window.removeEventListener("pointermove", lean); document.removeEventListener("visibilitychange", back); if (state()) { cancelAnimationFrame(state().handle); state().handle = 0; state().light?.stop(); state().light = null; } };
  }, [turn]); // eslint-disable-line react-hooks/exhaustive-deps
  // A finger turns the tree. The branch on the left is the next one, so pulling to the right brings it, the way a page of a Hebrew book turns.
  const press = useRef(null);
  const down = (event) => { dragged.current = false; press.current = { x: event.clientX, y: event.clientY, id: event.pointerId, at: performance.now() }; };
  const move = (event) => { const from = press.current, state = live.current; if (!from || event.pointerId !== from.id || !state?.ready) return; const dx = event.clientX - from.x; if (!dragged.current && (Math.abs(dx) < 9 || Math.abs(dx) < Math.abs(event.clientY - from.y))) return;
    if (!dragged.current) { dragged.current = true; event.currentTarget.setPointerCapture?.(event.pointerId); } state.fly = null; state.drag = dx / state.frame.width; wake(state); };
  const up = (event) => { const from = press.current, state = live.current; press.current = null; if (!from || !dragged.current || !state) return; const dx = event.clientX - from.x, quick = Math.abs(dx) / Math.max(1, performance.now() - from.at) > .45, side = around(state, dx > 0 ? 1 : -1); state.drag = 0;
    if (event.type !== "pointercancel" && side !== null && (quick || Math.abs(dx) > state.frame.width * .2)) onFocus(side < 0 ? null : wings[side].id); else { state.fly = { from: state.cam, to: camOf(state, state.at), at: performance.now(), long: 420 }; wake(state); } };
  const hover = (w) => { if (live.current) { live.current.hover = w; wake(live.current); } };
  return <div className="tree-stage" ref={host} data-near={near || undefined} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onClickCapture={(event) => { if (dragged.current) { event.preventDefault(); event.stopPropagation(); dragged.current = false; } }}>
    <canvas ref={canvas} key={turn} aria-hidden="true" />
    <nav aria-label={label}><ul className="tree-names" ref={names}>{wings.map((wing, w) => <li key={wing.id} style={{ visibility: "hidden" }}>
      <button type="button" aria-current={wing.id === focus ? "true" : undefined} onClick={() => onFocus(wing.id)} onPointerEnter={(event) => event.pointerType === "mouse" && hover(w)} onPointerLeave={() => hover(-1)} onFocus={() => hover(w)} onBlur={() => hover(-1)}>
        {wing.mark || null}{wing.countText ? <bdi>{wing.countText}</bdi> : null}<span>{wing.title}</span></button></li>)}</ul></nav>
    <div className="tree-fruits" ref={fruits}>{wings.map((wing) => <ul key={wing.id} aria-label={wing.fruitsLabel} style={{ visibility: "hidden" }}>{(wing.fruits || []).map((fruit) => <li key={fruit.key} style={{ "--weight": (fruit.weight || 0).toFixed(2) }} data-long={fruit.name ? "yes" : undefined}>
      {fruit.draw || (fruit.href ? <Link to={fruit.href} aria-label={fruit.say}><Fruit {...fruit} /></Link> : <button type="button" aria-pressed={fruit.on === undefined ? undefined : fruit.on === true} onClick={fruit.pick}><Fruit {...fruit} /></button>)}</li>)}</ul>)}</div>
    <div className="tree-heart" ref={core}>{heart}</div>
  </div>;
}
