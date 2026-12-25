// The living palace on the page: the scene, and over it real names that are real links. Without WebGL the same plan is a drawing.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useThemePreset } from "../../../src/lib/themePreset2029.js";
import { evaluateS4Capability, prefersReducedMotion } from "../../../src/lib/spatial/gpuCapability.js";
import { planOf, FLOOR } from "./plan.js";
import { Branches, Gem, Lights } from "./Tree.jsx";
import { wordsOf } from "./state.js";

/** The same plan from the front. It serves a device without WebGL, and nothing in it is written by hand. */
function Drawing({ kingdom, lights, focus, pick }) {
  const { buildings, windows } = useMemo(() => planOf(kingdom), [kingdom]), one = focus && buildings.find(b => b.space === focus), Y = (b, y) => 24 - (b.at[1] * 1.15 + y) + b.at[2] * .28;
  const box = one ? [one.at[0] - one.w / 2 - 2, Y(one, one.h + 4), one.w + 4, one.h + 6] : [-19, -4, 38, 34];
  return <svg className="kg-drawing" viewBox={box.join(" ")} role="group" aria-label="הארמון">{[...buildings].sort((a, b) => a.at[2] - b.at[2]).map(b => <g key={b.space.id} onClick={() => pick(b.space)}>
    {(b.floors.length ? b.floors : [{ y: 0, w: 3, family: b.space }]).map((f, i) => <React.Fragment key={i}><rect className="kg-wall" x={b.at[0] - f.w / 2} y={Y(b, f.y + FLOOR)} width={f.w} height={FLOOR} /><rect className="kg-lip" x={b.at[0] - f.w / 2 - .15} y={Y(b, f.y + FLOOR)} width={f.w + .3} height=".14" /></React.Fragment>)}
    <path className="kg-dome" d={`M${b.at[0] - 1.3} ${Y(b, b.h)}q-.4 -1.3 1.3 -2.5q1.7 1.2 1.3 2.5z`} /><path className="kg-lip" d={`M${b.at[0] - .05} ${Y(b, b.h + 3.4)}h.1v1h-.1z`} />
    {windows.filter(w => w.b === b).map(w => { const l = lights(w.node), y = Y(b, w.y - b.at[1]); return <path key={w.node.id} className={`kg-pane${l.at ? " is-at" : ""}${l.mine ? " is-mine" : ""}${l.live ? " is-live" : ""}${l.building ? " is-building" : ""}`} onClick={focus === b.space ? e => { e.stopPropagation(); pick(w.node); } : undefined} d={`M${w.x - .34} ${y + .6}v-.8a.34 .34 0 0 1 .68 0v.8z`}><title>{w.node.title}</title></path>; })}
  </g>)}</svg>;
}
export default function Palace({ kingdom, place, lights, go, start = null, className = "", children = null }) {
  const host = useRef(null), layer = useRef(null), scene = useRef(null), light = useThemePreset(), [flat, setFlat] = useState(() => { try { return evaluateS4Capability().tier === "none"; } catch { return false; } });
  const [focus, setFocus] = useState(start), [chosen, setChosen] = useState(null), now = useRef({}); now.current = { focus, lights };
  const pick = node => { if (node.kind === "space") { if (!node.families.length) { if (now.current.focus === node) return go(node.href, true); } setFocus(node); setChosen(null); } else setChosen(node); };
  const picked = useRef(pick); picked.current = pick;
  useEffect(() => { if (flat) return undefined; let gone = false;
    const onFrame = ({ spaces, windows }) => { const el = layer.current; if (!el) return; for (const p of spaces) { const b = el.querySelector(`[data-space="${CSS.escape(p.space.id)}"]`); if (b) { const half = b.offsetWidth / 2 + 2; b.style.transform = `translate(-50%,0) translate(${Math.min(Math.max(p.x, half), el.clientWidth - half).toFixed(1)}px,${p.y.toFixed(1)}px)`; } }
      const tag = el.querySelector("[data-tag]"), w = tag && windows.find(q => q.node.id === tag.dataset.tag); if (w) { const half = tag.offsetWidth / 2 + 6; tag.style.transform = `translate(-50%,-100%) translate(${Math.min(Math.max(w.x, half), el.clientWidth - half).toFixed(1)}px,${Math.max(w.up - 4, 50).toFixed(1)}px)`; } };
    import("./palace3d.js").then(({ createPalace }) => { if (gone || !host.current) return; try { scene.current = createPalace(host.current, { light, calm: prefersReducedMotion(), kingdom, lights: now.current.lights, onFrame, onPick: node => picked.current(node) }); scene.current.aim(now.current.focus); host.current.dataset.ready = ""; } catch { setFlat(true); } }).catch(() => setFlat(true));
    return () => { gone = true; scene.current?.stop(); scene.current = null; }; }, [flat, light, kingdom]);
  useEffect(() => { scene.current?.show(lights); }, [lights]);
  useEffect(() => { scene.current?.aim(focus); }, [focus]);
  useEffect(() => { scene.current?.look(chosen); }, [chosen]);
  const tag = chosen && chosen.kind === "room" ? chosen : null;
  return <div className={`kg-palace ${className}`} data-flat={flat || undefined}>
    <div className="kg-stage"><div className="kg-canvas" ref={host}>{flat && <Drawing {...{ kingdom, lights, focus, pick }} />}</div>
      <div className="kg-labels" ref={layer}>{!focus && kingdom.spaces.map(s => { const l = lights(s); return <button type="button" key={s.id} data-space={s.id} className={l.here ? "is-here" : undefined} onClick={() => pick(s)}>{s.short || s.title}{l.live && <i className="kg-live" />}{l.mine > 0 && <i className="kg-mine">{l.mine > 1 ? l.mine : ""}</i>}<span className="kg-sr">{wordsOf(l)}</span></button>; })}
        {tag && !flat && (tag.state === "open" ? <Link data-tag={tag.id} className="kg-tag" to={tag.href} onClick={() => go(tag.href, true)}>{tag.title}<b>כניסה</b></Link> : <span data-tag={tag.id} className="kg-tag">{tag.title}<b>בבנייה</b></span>)}</div>
      {focus && <button type="button" className="kg-out" onClick={e => { const page = e.currentTarget.closest(".kg-over,.kg-stepback,.kg-menu"); setFocus(null); setChosen(null); if (page?.tabIndex === -1) page.focus(); }}><Gem l={{}} />כל הארמון</button>}
    </div>
    <div className="kg-wing">{focus ? <><div className="kg-wing-head"><strong>{focus.title}</strong>{focus.line && <p>{focus.line}</p>}<Link className="r29-btn is-gold" to={focus.href} onClick={() => go(focus.href, true)}>כניסה</Link></div><Branches key={focus.id} space={focus} lights={lights} go={go} onLook={setChosen} /></>
      : <p className="kg-hint">{place.node ? <>אתם ב<b>{place.node.short || place.node.title}</b>. נגיעה באגף מקרבת אליו.</> : "נגיעה באגף מקרבת אליו ופותחת את חדריו."}</p>}{!focus && children}</div>
  </div>;
}
export { Lights };
