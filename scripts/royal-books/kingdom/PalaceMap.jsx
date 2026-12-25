// The map of the palace: the palace itself, and under it four steps that go down from it, the space, the family, the room and what is inside the room. One golden
// thread runs from step to step through the lit names. A name that holds others opens the next step; a name that is lit is a door.
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useThemePreset } from "../../../src/lib/themePreset2029.js";
import { evaluateS4Capability, prefersReducedMotion } from "../../../src/lib/spatial/gpuCapability.js";
import { carry, childrenOf } from "./kingdom.js";
import { planOf, FLOOR } from "./plan.js";
import { wordsOf } from "./state.js";
import { BRAND_LOCKUP_HERO_2029 } from "../../../src/lib/brandAssets2029.js";

const Gem = ({ l = {} }) => <i className={`kg-gem${l.at ? " is-at" : l.here ? " is-here" : ""}${l.building ? " is-building" : ""}`} aria-hidden="true" />;
const Lights = ({ l }) => <>{l.live && <i className="kg-live" title="פעילות ציבורית ביממה" />}{l.mine > 0 && <i className="kg-mine" title="נעיצות שלי">{l.mine > 1 ? l.mine : ""}</i>}</>;

/** The same plan from the front. It serves a device without WebGL, and nothing in it is written by hand. */
function Drawing({ kingdom, lights, focus, pick }) {
  const { buildings, windows } = useMemo(() => planOf(kingdom), [kingdom]), one = focus && buildings.find(b => b.space === focus), Y = (b, y) => 24 - (b.at[1] * 1.15 + y) + b.at[2] * .28;
  const box = one ? [one.at[0] - one.w / 2 - 2, Y(one, one.h + 4), one.w + 4, one.h + 6] : [-19, -4, 38, 34];
  return <svg className="kg-drawing" viewBox={box.join(" ")} role="group" aria-label="הארמון">{[...buildings].sort((a, b) => a.at[2] - b.at[2]).map(b => <g key={b.space.id} onClick={() => pick(b.space)}>
    {(b.floors.length ? b.floors : [{ y: 0, w: 3, family: b.space }]).map((f, i) => <React.Fragment key={i}><rect className="kg-wall" x={b.at[0] - f.w / 2} y={Y(b, f.y + FLOOR)} width={f.w} height={FLOOR} /><rect className="kg-lip" x={b.at[0] - f.w / 2 - .15} y={Y(b, f.y + FLOOR)} width={f.w + .3} height=".14" /></React.Fragment>)}
    {b.space.id !== "hall" && <path className="kg-dome" d={`M${b.at[0] - 1.3} ${Y(b, b.h)}q-.4 -1.3 1.3 -2.5q1.7 1.2 1.3 2.5z`} />}{b.space.id === "hall" ? <image href={BRAND_LOCKUP_HERO_2029.src} x={b.at[0] - 2.8} y={Y(b, b.h) - 5.1} width="5.6" height="5.6" /> : <path className="kg-lip" d={`M${b.at[0]} ${Y(b, b.h) - 3.3}l.24 .4l-.24 .4l-.24 -.4z`} />}
    {windows.filter(w => w.b === b).map(w => { const l = lights(w.node), y = Y(b, w.y - b.at[1]); return <path key={w.node.id} className={`kg-pane${l.at || l.here ? " is-at" : ""}${l.mine ? " is-mine" : ""}${l.live ? " is-live" : ""}${l.building ? " is-building" : ""}`} onClick={focus === b.space ? e => { e.stopPropagation(); pick(w.node); } : undefined} d={`M${w.x - .34} ${y + .6}v-.8a.34 .34 0 0 1 .68 0v.8z`}><title>{w.node.title}</title></path>; })}
  </g>)}</svg>;
}
/** The palace. It turns to the space that is lit below, and a touch on it lights the same name on the steps. */
function Palace({ kingdom, lights, focus, look, pick }) {
  const host = useRef(null), layer = useRef(null), scene = useRef(null), light = useThemePreset(), [flat, setFlat] = useState(() => { try { return evaluateS4Capability().tier === "none"; } catch { return false; } });
  const now = useRef({}); now.current = { focus, lights, look, pick };
  useEffect(() => { if (flat) return undefined; let gone = false;
    const onFrame = ({ spaces }) => { const el = layer.current; if (!el) return; for (const p of spaces) { const b = el.querySelector(`[data-space="${CSS.escape(p.space.id)}"]`); if (b) { const half = b.offsetWidth / 2 + 2; b.style.transform = `translate(-50%,0) translate(${Math.min(Math.max(p.x, half), el.clientWidth - half).toFixed(1)}px,${p.y.toFixed(1)}px)`; } } };
    import("./palace3d.js").then(({ createPalace }) => { if (gone || !host.current) return; try { scene.current = createPalace(host.current, { light, calm: prefersReducedMotion(), kingdom, lights: now.current.lights, onFrame, onPick: node => now.current.pick(node) }); scene.current.aim(now.current.focus); scene.current.look(now.current.look); host.current.dataset.ready = ""; } catch { setFlat(true); } }).catch(() => setFlat(true));
    return () => { gone = true; scene.current?.stop(); scene.current = null; }; }, [flat, light, kingdom]);
  useEffect(() => { scene.current?.show(lights); }, [lights]);
  useEffect(() => { scene.current?.aim(focus); }, [focus]);
  useEffect(() => { scene.current?.look(look); }, [look]);
  return <div className="kg-stage" data-flat={flat || undefined}><div className="kg-canvas" ref={host}>{flat && <Drawing {...{ kingdom, lights, focus, pick }} />}</div>
    <div className="kg-labels" ref={layer} aria-hidden="true">{!focus && !flat && kingdom.spaces.map(s => <button type="button" tabIndex={-1} key={s.id} data-space={s.id} className={lights(s).here ? "is-here" : undefined} onClick={() => pick(s)}>{s.short || s.title}<Lights l={lights(s)} /></button>)}</div></div>;
}
const LEVELS = ["מרחב", "משפחה", "חדר", "בתוך החדר"], WORD = { space: 0, family: 1, room: 2, tool: 3 };
/** The steps that go down from the palace. */
function Steps({ kingdom, lit, lights, pick, go, address }) {
  const box = useRef(null), [thread, draw] = useState({ d: "", dots: [] });
  const rows = []; for (let list = kingdom.spaces, i = 0; list.length; i++) { rows.push(list); const on = lit[i]; if (!on) break; list = childrenOf(on); }
  const key = lit.map(n => n.id).join();
  useLayoutEffect(() => { const el = box.current; if (!el) return undefined; let frame; const calm = prefersReducedMotion();
    const trace = () => { const base = el.getBoundingClientRect(), pts = [...el.querySelectorAll("li>.is-lit")].map(x => { const r = x.getBoundingClientRect(), list = x.closest("ol"), ol = list.getBoundingClientRect(), step = x.closest("section").offsetTop + list.offsetTop; return { x: Math.min(Math.max(r.left + r.width / 2, ol.left + 8), ol.right - 8) - base.left, top: step + 7, y: step + list.offsetHeight }; });
      let d = pts.length ? `M${pts[0].x} -34V${pts[0].top}` : ""; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], m = (a.y + b.top) / 2; d += `M${a.x} ${a.y}C${a.x} ${m + 6} ${b.x} ${m - 6} ${b.x} ${b.top}`; } draw({ d, dots: pts }); };
    const later = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(trace); };
    for (const ol of el.querySelectorAll("ol")) { const on = ol.querySelector(".is-lit"); if (on) { const r = on.getBoundingClientRect(), o = ol.getBoundingClientRect(); ol.scrollBy({ left: r.left + r.width / 2 - o.left - o.width / 2, behavior: calm ? "auto" : "smooth" }); } ol.addEventListener("scroll", later, { passive: true }); }
    trace(); const watch = new ResizeObserver(later); watch.observe(el); const lists = [...el.querySelectorAll("ol")]; return () => { cancelAnimationFrame(frame); watch.disconnect(); lists.forEach(o => o.removeEventListener("scroll", later)); }; }, [key, kingdom]);
  return <div className="kg-steps" ref={box}><svg className="kg-line" aria-hidden="true"><path d={thread.d} />{thread.dots.map((p, i) => <rect key={i} x={p.x - 3.5} y={p.y - 3.5} width="7" height="7" transform={`rotate(45 ${p.x} ${p.y})`} />)}</svg>
    {rows.map((list, i) => <section key={i ? lit[i - 1].id : "top"} data-step={i} aria-label={LEVELS[WORD[list[0].kind]]}><h3>{LEVELS[WORD[list[0].kind]]}</h3><ol>{list.map(n => { const l = lights(n), on = lit[i] === n, more = childrenOf(n).length > 0, extra = wordsOf(l), text = <><span>{n.short && i < 2 ? n.short : n.title}</span><Lights l={l} /></>;
      if (n.state !== "open" && !more) return <li key={n.id}><span className={`is-closed${on ? " is-lit" : ""}`}><Gem l={l} />{text}<small>בבנייה</small></span></li>;
      return <li key={n.id}>{on || !more ? <a href={carry(n.href, address)} className={on ? "is-lit" : undefined} aria-current={l.at ? "location" : undefined} aria-label={`${n.title}${extra ? `, ${extra}` : ""}. כניסה`} onClick={e => { if (e.metaKey || e.ctrlKey || e.button) return; e.preventDefault(); e.stopPropagation(); go(n.href); }}>{text}{on && <small>{l.at ? "אתם כאן" : "כניסה"}</small>}</a>
        : <button type="button" aria-expanded="false" aria-label={`${n.title}${extra ? `, ${extra}` : ""}. פתיחת המדרגה הבאה`} onClick={() => pick(n)}>{text}</button>}</li>; })}</ol></section>)}</div>;
}
const chainOf = node => (node?.path || []).filter(n => !n.only);
export default function PalaceMap({ kingdom, place, address, lights, go, close, sample, live }) {
  const [lit, light] = useState(() => chainOf(place.node)), [near, turn] = useState(false), space = lit[0] || null;
  // First the whole palace, then the turn to where one stands.
  useEffect(() => { if (!space) return undefined; const t = setTimeout(() => turn(true), prefersReducedMotion() ? 0 : 1500); return () => clearTimeout(t); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { light(chainOf(place.node)); }, [kingdom]); // eslint-disable-line react-hooks/exhaustive-deps
  const pick = node => { light(chainOf(node)); turn(true); }, look = lit.find(n => n.kind === "room") || null, number = place.path.find(n => n.number);
  return <><Palace {...{ kingdom, lights, look, pick }} focus={near ? space : null} />{near && space && <button type="button" className="kg-out" onClick={e => { turn(false); e.currentTarget.closest("[role=dialog]")?.focus(); }}>כל הארמון</button>}
    <Steps {...{ kingdom, lit, lights, pick, go, address }} />
    <footer className="kg-foot"><button type="button" onClick={() => go(number ? number.href : "/world?view=connections")}><b>העץ האחד</b>{number ? ` של ${number.title}` : ""}</button><button type="button" onClick={() => { close(); setTimeout(() => document.querySelector(".sod29-dock-here")?.click(), 60); }}><b>כאן</b>, הדרך שלי</button>
      <details><summary>האורות</summary><ul><li><Gem l={{ at: true }} />זהב: המקום שבו אתם נמצאים, והדרך אליו.</li><li><i className="kg-mine" />תכלת: אישי, רק אתם רואים. מקומות שנעצתם בהם ממצא.{sample ? " כאן הנעיצות הן דוגמה." : ""}</li><li><i className="kg-live" />ענבר נושם: ציבורי. נמדדה פעילות ביממה, בלי מספרים ובלי שמות. נקרא ב־{live}.</li><li><Gem l={{ building: true }} />יהלום חלול: בבנייה.</li></ul></details></footer></>;
}
