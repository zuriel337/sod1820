// Direction 6, the scroll: the researcher's own words, set as large as they deserve, unrolled sideways from the newest. The browser's own sideways scroll carries it, so keyboard, wheel, touch and
// screen readers all work without a mechanism of ours.
import React, { useRef, useState } from "react";
import { Equals, Go, Title, When, reducedMotion } from "./HallParts2029.jsx";
import "./hallScroll2029.css";

const size = (text) => text.length < 60 ? "voice" : text.length < 170 ? "verse" : "column";
export default function HallScroll2029({ model }) {
  const roll = useRef(null), [count, setCount] = useState(16), works = model.showable.slice(0, count);
  const move = (way) => roll.current?.scrollBy({ left: way * roll.current.clientWidth * -.8, behavior: reducedMotion() ? "auto" : "smooth" });
  const more = (event) => { const node = event.currentTarget; if (count < model.showable.length && node.scrollWidth - Math.abs(node.scrollLeft) - node.clientWidth < node.clientWidth) setCount(count + 16); };
  let before = null;
  return <div className="rh-scroll">
    <div className="rh-scroll-roll" ref={roll} onScroll={more} tabIndex={0} role="region" aria-label={`המגילה של ${model.name}`}>
      <section className="rh-scroll-open"><Title model={model} />{model.discoveries.length ? <ul className="rh-equations">{model.discoveries.slice(0, 4).map((row) => <Equals key={row.id} row={row} />)}</ul> : null}</section>
      {works.map((item, index) => { const text = item.words || item.headline, fresh = item.day !== before; before = item.day; return <article key={item.id} data-size={size(text)} data-picture={item.picture ? "" : undefined}>
        {fresh ? <When at={item.date} /> : <p className="rh-when" aria-hidden="true">{"\u00a0"}</p>}
        <div className="rh-scroll-body">{item.picture ? <a href={item.href || item.mediaUrl}><img src={item.picture} alt="" loading={index < 2 ? "eager" : "lazy"} decoding="async" /></a> : null}
          {text ? <p className="rh-scroll-words">{text}</p> : null}</div>
        {item.href ? <Go className="rh-go" href={item.href}>לדף המלא</Go> : null}
      </article>; })}
    </div>
    <p className="rh-scroll-hands"><button data-action-id="scroll.start" type="button" onClick={() => move(-1)}>לתחילת המגילה</button><button data-action-id="scroll.more" type="button" onClick={() => move(1)}>לפתוח עוד</button></p>
  </div>;
}
