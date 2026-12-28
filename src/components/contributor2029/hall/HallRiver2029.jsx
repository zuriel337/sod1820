// Direction 2, the river of light: the researcher's days run from today to the first source along one current. A light travels the current with the reader.
import React, { useEffect, useRef, useState } from "react";
import { DayWorks, Title, reducedMotion } from "./HallParts2029.jsx";
import "./hallRiver2029.css";

const curve = (points) => points.reduce((path, [x, y], index) => { if (!index) return `M${x} ${y}`; const [px, py] = points[index - 1], half = (y - py) / 2; return `${path}C${px} ${py + half} ${x} ${y - half} ${x} ${y}`; }, "");
export default function HallRiver2029({ model }) {
  const [count, setCount] = useState(6), [bank, setBank] = useState(null), river = useRef(null), light = useRef(null), days = model.days.slice(0, count);
  useEffect(() => {
    const node = river.current; if (!node || typeof ResizeObserver === "undefined") return undefined;
    const measure = () => { const width = node.clientWidth, narrow = width < 760, stops = [...node.querySelectorAll(".rh-stop")];
      const x = (index) => narrow ? width - 14 - (index % 2 ? 12 : 0) : width / 2 + (index % 2 ? 1 : -1) * Math.min(70, width * .05) * -1;
      const points = [[narrow ? width - 20 : width / 2, 0], ...stops.map((stop, index) => [x(index), stop.offsetTop + 22]), [narrow ? width - 16 : width / 2, node.scrollHeight]];
      setBank({ width, height: node.scrollHeight, path: curve(points), points: points.slice(1, -1) }); };
    const watch = new ResizeObserver(measure); watch.observe(node); measure(); return () => watch.disconnect();
  }, [count]);
  useEffect(() => {
    if (!bank || reducedMotion()) return undefined; let frame = 0;
    const draw = () => { frame = 0; const top = river.current?.getBoundingClientRect().top || 0, part = Math.max(0, Math.min(1, (window.innerHeight * .55 - top) / bank.height)); if (light.current) light.current.style.strokeDashoffset = String(1 - part); };
    const ask = () => { frame ||= requestAnimationFrame(draw); }; draw(); window.addEventListener("scroll", ask, { passive: true }); return () => { window.removeEventListener("scroll", ask); cancelAnimationFrame(frame); };
  }, [bank]);
  return <div className="rh-river">
    <header><Title model={model} /></header>
    <div className="rh-river-run" ref={river}>
      {bank ? <svg className="rh-river-water" width={bank.width} height={bank.height} viewBox={`0 0 ${bank.width} ${bank.height}`} aria-hidden="true">
        <path d={bank.path} className="rh-river-wide" /><path d={bank.path} className="rh-river-mid" /><path d={bank.path} className="rh-river-thread" />
        <path d={bank.path} ref={light} pathLength="1" className="rh-river-light" />{bank.points.map(([x, y]) => <circle key={y} cx={x} cy={y} r="5" />)}</svg> : null}
      {days.map((day, index) => <section className="rh-stop" key={day.date} data-side={index % 2 ? "end" : "start"} style={{ "--row": index + 1 }}><DayWorks day={day} discoveries={model.discoveries} eager={!index} shown={2} /></section>)}
    </div>
    {count < model.days.length ? <button data-action-id="river.more" type="button" className="r29-btn is-quiet rh-more rh-river-on" onClick={() => setCount(count + 6)}>להמשיך במורד הנהר</button> : null}
  </div>;
}
