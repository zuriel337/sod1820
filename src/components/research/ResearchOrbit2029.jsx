import React from "react";
import "./researchOrbit2029.css";

// The six reading choices surround the original 2029 rings. Positioning is
// decorative. The controls remain ordinary buttons in the site's reading order.
export default function ResearchOrbit2029({ home, items, onSelect }) {
  return <div className="sod29-research-orbit">
    <div className="sod29-research-orbit-rings" aria-hidden="true"><i /><i /><i /></div>
    <button className="sod29-research-orbit-home" type="button" aria-label={home.label}
      aria-expanded={home.expanded} aria-controls={home.controls}
      aria-pressed={home.expanded == null ? home.current : undefined}
      onClick={() => onSelect(home)}>{home.displayLabel || "העולם"}</button>
    <ul>{items.map((item, index) => {
      const angle = index * 2 * Math.PI / items.length;
      const style = { "--orbit-x": `${50 + 35 * Math.sin(angle)}%`, "--orbit-y": `${50 - 38 * Math.cos(angle)}%` };
      return <li key={item.key || item.kind || item.view} style={style}>
        <button type="button" aria-pressed={item.current} onClick={() => onSelect(item)}>
          {item.label}{item.count != null ? <small>{item.count}</small> : null}
        </button>
      </li>;
    })}</ul>
  </div>;
}
