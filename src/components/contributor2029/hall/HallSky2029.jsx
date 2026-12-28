// Direction 5, the firmament: every number of the researcher is a star, larger the more phrases it holds. A line is drawn only between two numbers the researcher wrote in the same message.
import React, { useMemo, useState } from "react";
import { DayWorks, NumberStory, Title } from "./HallParts2029.jsx";
import CanonicalProgress from "../../CanonicalProgress.jsx";
import "./hallSky2029.css";

const WorldSky = React.lazy(() => import("./WorldSky2029.jsx"));

const GOLDEN = 2.399963, W = 1200, H = 760;
function firmament(model) {
  const entries = model.numbers.slice(0, 44).map((entry) => ({ key: `n${entry.value}`, label: String(entry.value), entry, weight: entry.rows.length }));
  const days = entries.length < 8 ? model.days.slice(0, 30).map((day) => ({ key: day.date, label: `${day.date.slice(8, 10)}.${day.date.slice(5, 7)}`, day, weight: day.items.length })) : [];
  const stars = [...entries, ...days].map((star, index, all) => { const radius = Math.sqrt((index + .6) / all.length), angle = index * GOLDEN + .7; return { ...star, x: W / 2 + Math.cos(angle) * radius * W * .45, y: H / 2 + Math.sin(angle) * radius * H * .43, size: 2.4 + Math.min(8, Math.sqrt(star.weight) * 2.2) }; });
  const links = new Map(), byMessage = new Map();
  for (const star of stars) for (const message of star.entry?.mentions || []) byMessage.set(message.id, [...(byMessage.get(message.id) || []), star]);
  for (const group of byMessage.values()) for (let i = 0; i < group.length; i += 1) for (let j = i + 1; j < group.length; j += 1) links.set(`${group[i].key}|${group[j].key}`, [group[i], group[j]]);
  return { stars, links: [...links] };
}
export default function HallSky2029({ model }) {
  const { stars, links } = useMemo(() => firmament(model), [model]), [on, setOn] = useState(0), [world, setWorld] = useState(false), star = stars[on];
  if (!star) return <Title model={model} />;
  if (world) return <React.Suspense fallback={<div className="rh-reading"><CanonicalProgress compact title="פותח את שמי העולם" /></div>}><WorldSky onBack={() => setWorld(false)} /></React.Suspense>;
  const tied = new Set(links.filter(([, pair]) => pair.includes(star)).flatMap(([, pair]) => pair.map((item) => item.key)));
  const shift = { "--x": `${((W / 2 - star.x) / W * 34).toFixed(2)}%`, "--y": `${((H / 2 - star.y) / H * 26).toFixed(2)}%` };
  return <div className="rh-sky">
    <header><Title model={model} /><button data-action-id="sky.leave" type="button" className="r29-btn is-quiet rh-more" onClick={() => setWorld(true)}>לצאת אל שמי העולם</button></header>
    <div className="rh-sky-dome"><div className="rh-sky-field" style={shift}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">{links.map(([key, [a, b]]) => <line key={key} x1={a.x} y1={a.y} x2={b.x} y2={b.y} data-on={a === star || b === star || undefined} />)}</svg>
      <ul>{stars.map((item, index) => <li key={item.key} style={{ left: `${item.x / W * 100}%`, top: `${item.y / H * 100}%`, "--size": `${item.size}px` }} data-on={index === on || undefined} data-tied={tied.has(item.key) || undefined} data-far={index > 13 || undefined}>
        <button data-action-id="sky.point" type="button" aria-pressed={index === on} onClick={() => setOn(index)}><i aria-hidden="true" /><bdi>{item.label}</bdi></button></li>)}</ul>
    </div></div>
    <div className="rh-sky-story" aria-live="polite">{star.entry ? <NumberStory key={star.key} entry={star.entry} eager /> : <DayWorks key={star.key} day={star.day} discoveries={model.discoveries} shown={2} eager />}</div>
  </div>;
}
