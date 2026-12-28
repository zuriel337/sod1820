// The firmament that becomes a river: the researcher's numbers stand as stars along one band of light, the band falls to the horizon and runs on as the river of the days.
// A star turns the river to the days that hold its number. Everything shown is the page's own material; the light behind it is decoration only.
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { DayWorks, NumberStory, Title, countWords, reducedMotion, wholeNumber } from "./HallParts2029.jsx";
import { courseAt, daysOfNumber, placeStars } from "./hallCourse2029.js";
import { isLowPowerContext } from "../../../lib/spatial/gpuCapability.js";
import CanonicalProgress from "../../CanonicalProgress.jsx";
import "./hallFirmamentRiver2029.css";

const WorldSky = React.lazy(() => import("./WorldSky2029.jsx")), FEW = 8, STEP = 6;
const starsOf = (model) => {
  const numbers = model.numbers.map((entry) => ({ key: `n${entry.value}`, label: String(entry.value), entry, weight: entry.rows.length + entry.mentions.length * .5 }));
  // A researcher with few numbers still has a sky: the days of their material join it.
  const days = numbers.length < FEW ? model.days.slice(0, 18).map((day) => ({ key: day.date, label: `${Number(day.date.slice(8, 10))}.${Number(day.date.slice(5, 7))}`, day, weight: Math.min(3, day.items.length) * .5 })) : [];
  return [...numbers, ...days];
};
function useFrame(host) {
  const [frame, setFrame] = useState(null);
  useLayoutEffect(() => { const node = host.current; if (!node) return undefined;
    const measure = () => { const width = node.clientWidth, narrow = width < 760, sky = narrow ? 470 : Math.max(680, Math.min(860, window.innerHeight * .82)); setFrame((old) => old && old.width === width && (narrow || old.sky === sky) ? old : { width, narrow, sky, left: node.getBoundingClientRect().left - node.firstElementChild.getBoundingClientRect().left }); };
    measure(); const watch = new ResizeObserver(measure); watch.observe(node); return () => watch.disconnect(); }, [host]);
  return frame;
}

function Sky({ frame, stars, links, on, choose }) {
  const placed = useMemo(() => placeStars(stars, frame), [stars, frame]), chosen = placed.find((star) => star.key === on);
  const tied = chosen ? links.get(chosen.key) || [] : [], ends = placed.filter((star) => tied.includes(star.key));
  return <div className="rh-fr-sky" style={{ height: frame.sky }}>
    <svg width={frame.width} height={frame.sky} aria-hidden="true">{ends.map((star) => <path key={`${on}${star.key}`} pathLength="1" d={`M${chosen.x} ${chosen.y}Q${(chosen.x + star.x) / 2 + (star.y - chosen.y) * .16} ${(chosen.y + star.y) / 2 - (star.x - chosen.x) * .16} ${star.x} ${star.y}`} />)}</svg>
    <ul aria-label="המספרים של החוקר">{placed.map((star) => <li key={star.key} style={{ left: star.x, top: star.y, fontSize: star.size, "--near": star.near.toFixed(2) }} data-on={star.key === on || undefined} data-tied={tied.includes(star.key) || undefined}>
      <button data-action-id="sky.choose" type="button" aria-pressed={star.key === on} onClick={() => choose(star.key)}><bdi>{star.label}</bdi></button></li>)}</ul>
  </div>;
}
function River({ model, frame, days, entry, onAll, run }) {
  const [count, setCount] = useState(STEP), [springs, setSprings] = useState([]), shown = days.slice(0, count);
  useLayoutEffect(() => { const node = run.current; if (!node) return undefined;
    const measure = () => setSprings([...node.querySelectorAll(".rh-fr-day")].map((stop) => { const y = node.offsetTop + stop.offsetTop + 24, { x } = courseAt(y - 34, frame), start = stop.dataset.side === "start", edge = frame.narrow ? frame.width - 36 : start ? stop.offsetLeft - 14 : stop.offsetLeft + stop.offsetWidth + 14; return { y: y - node.offsetTop, x, edge }; }));
    measure(); const watch = new ResizeObserver(measure); watch.observe(node); for (const stop of node.children) watch.observe(stop); return () => watch.disconnect(); }, [frame, count, days, run]);
  return <section className="rh-fr-river" ref={run} aria-labelledby="rh-river-name">
    <svg className="rh-fr-springs" width={frame.width} height="100%" aria-hidden="true">{springs.map(({ x, y, edge }) => <g key={y}><path d={`M${x} ${y - 34}C${x + (edge - x) * .2} ${y + 4} ${x + (edge - x) * .55} ${y} ${edge} ${y}`} /><circle cx={x} cy={y - 34} r="3.5" /></g>)}</svg>
    <header><h2 id="rh-river-name">{entry ? <>הנהר של <bdi>{entry.value}</bdi></> : "נהר הימים"}</h2>
      <p aria-live="polite">{countWords(days.length, "יום אחד", "ימים")}{days.length > 1 ? ", מהחדש לישן" : ""}</p>
      {entry ? <button data-action-id="sky.days" type="button" className="r29-btn is-quiet rh-more" onClick={onAll}>לכל הימים</button> : null}</header>
    {shown.map((day, index) => <article className="rh-fr-day" key={day.date} data-side={index % 2 ? "end" : "start"} style={{ "--row": index + 2 }}><DayWorks day={day} discoveries={model.discoveries} about={entry} shown={2} headingLevel="h3" /></article>)}
    {count < days.length ? <button data-action-id="sky.more" type="button" className="r29-btn is-quiet rh-more rh-fr-on" style={{ gridRow: shown.length + 4 }} onClick={() => setCount(count + STEP)}>להמשיך במורד הנהר, עוד {wholeNumber(days.length - count)} ימים</button> : null}
  </section>;
}

export default function HallFirmamentRiver2029({ model }) {
  const host = useRef(null), canvas = useRef(null), run = useRef(null), story = useRef(null), light = useRef(null), frame = useFrame(host);
  const all = useMemo(() => starsOf(model), [model]), [page, setPage] = useState(0), [on, setOn] = useState(all[0]?.key), [turned, setTurned] = useState(null), [world, setWorld] = useState(false);
  const links = useMemo(() => { const map = new Map(), byMessage = new Map(); for (const star of all) for (const item of star.entry?.mentions || []) byMessage.set(item.id, [...(byMessage.get(item.id) || []), star.key]);
    for (const keys of byMessage.values()) for (const key of keys) map.set(key, [...new Set([...(map.get(key) || []), ...keys.filter((other) => other !== key)])]); return map; }, [all]);
  const per = frame?.narrow ? 16 : 40, pages = Math.ceil(all.length / per), stars = useMemo(() => all.slice(page * per, (page + 1) * per), [all, page, per]);
  const star = all.find((item) => item.key === on) || all[0], entry = turned === null ? null : model.numbers.find((item) => item.value === turned) || null;
  const daysOf = (item) => { const dates = daysOfNumber(item); return model.days.filter((day) => dates.has(day.date)); }, days = useMemo(() => entry ? daysOf(entry) : model.days, [entry, model]); // eslint-disable-line react-hooks/exhaustive-deps
  const here = star?.entry ? daysOf(star.entry).length : 0;
  useEffect(() => { if (!frame || world) return undefined; if (light.current) { light.current.place(frame); return undefined; }
    let live = true; const start = () => import("./hallLight2029.js").then(({ startHallLight }) => { if (live && canvas.current) light.current = startHallLight(canvas.current, frame, { still: reducedMotion() || isLowPowerContext() }); }).catch(() => {});
    const wait = window.requestIdleCallback ? window.requestIdleCallback(start, { timeout: 1200 }) : setTimeout(start, 300); return () => { live = false; (window.cancelIdleCallback || clearTimeout)(wait); }; }, [frame, world]);
  useEffect(() => () => { light.current?.stop(); light.current = null; }, [world]);
  if (world) return <React.Suspense fallback={<div className="rh-reading"><CanonicalProgress compact title="פותח את שמי העולם" /></div>}><WorldSky onBack={() => setWorld(false)} hall="7" /></React.Suspense>;
  // Near numbers answer the pointer a little more than far ones: the depth of the sky.
  const lean = (event) => { if (event.pointerType !== "mouse" || reducedMotion()) return; event.currentTarget.style.setProperty("--lean-x", (event.clientX / window.innerWidth - .5).toFixed(3)); event.currentTarget.style.setProperty("--lean-y", (event.clientY / window.innerHeight - .5).toFixed(3)); };
  // On a phone the words of the chosen number come into view under the sky, and the sky stays in view.
  const choose = (key) => { setOn(key); if (frame.narrow) requestAnimationFrame(() => { const star = host.current?.querySelector(".rh-fr-sky [data-on]")?.getBoundingClientRect().top - 120, top = Math.min(star, story.current?.getBoundingClientRect().top - window.innerHeight * .6); if (top > 0) window.scrollBy({ top, behavior: reducedMotion() ? "auto" : "smooth" }); }); };
  const toRiver = (value) => { setTurned(value); requestAnimationFrame(() => run.current?.scrollIntoView({ block: "start", behavior: reducedMotion() ? "auto" : "smooth" })); };
  const turnPage = () => { const next = (page + 1) % pages; setPage(next); setOn(all[next * per].key); };
  return <div className="rh-fr" ref={host} style={frame ? { "--sky": `${frame.sky}px` } : undefined}>
    <div className="rh-fr-light" aria-hidden="true"><canvas ref={canvas} /></div>
    <div className="rh-fr-top" onPointerMove={lean}>
      <header><Title model={model} /></header>
      {frame && star ? <Sky frame={frame} stars={stars} links={links} on={star.key} choose={choose} /> : null}
      {pages > 1 && frame ? <button data-action-id="sky.page" type="button" className="r29-btn is-quiet rh-more rh-fr-next" onClick={turnPage}>{page + 1 < pages ? `עוד ${countWords(all.length - (page + 1) * per, "מספר אחד", "מספרים")}` : "חזרה למספרים הראשיים"}</button> : null}
      {star ? <div className="rh-fr-story" ref={story} aria-live="polite">{star.entry ? <NumberStory key={star.key} entry={star.entry} eager /> : <DayWorks key={star.key} day={star.day} discoveries={model.discoveries} shown={1} eager />}
        <p className="rh-fr-ways">{here ? <button data-action-id="sky.river" type="button" className="r29-btn is-quiet rh-more" onClick={() => toRiver(star.entry.value)}>{here === 1 ? "ליום שלו בנהר" : `ל־${wholeNumber(here)} הימים שלו בנהר`}</button> : null}
          <button data-action-id="sky.world" type="button" className="r29-btn is-quiet rh-more" onClick={() => setWorld(true)}>לצאת אל שמי העולם</button></p></div> : null}
    </div>
    {frame && days.length ? <River key={turned ?? "all"} model={model} frame={frame} days={days} entry={entry} onAll={() => setTurned(null)} run={run} /> : null}
  </div>;
}
