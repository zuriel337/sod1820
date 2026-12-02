import React from "react";
import "./researchOrbit2029.css";

// The controls use the same rings in both the general and number views.
export default function ResearchOrbit2029({ home, items, onSelect }) {
  return <div className="sod29-research-orbit">
    <div className="sod29-research-orbit-rings" aria-hidden="true"><i /><i /><i /></div>
    <button className="sod29-research-orbit-home" type="button" aria-label={home.label}
      data-orbit-number={home.numeric || undefined}
      aria-expanded={home.expanded} aria-controls={home.controls}
      aria-pressed={home.expanded == null ? home.current : undefined}
      onClick={() => onSelect(home)}>{home.displayLabel || "העולם"}</button>
    <ul>{items.map((item, index) => {
      const angle = index * 2 * Math.PI / items.length;
      const style = { "--orbit-x": `${50 + 35 * Math.sin(angle)}%`, "--orbit-y": `${50 - 38 * Math.cos(angle)}%` };
      return <li key={item.key || item.kind || item.view} style={style}>
        <button type="button" aria-pressed={item.current} data-orbit-available={item.available || undefined} onClick={() => onSelect(item)}>
          {item.label}{item.count != null ? <small>{item.count}</small> : null}
        </button>
      </li>;
    })}</ul>
  </div>;
}
