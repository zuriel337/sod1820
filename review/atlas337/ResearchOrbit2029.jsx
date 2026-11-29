import React from 'react';
import { Link } from 'react-router-dom';
import './researchOrbit2029.css';

export default function ResearchOrbit2029({ label, identity, items, onNavigate, reveal = false }) {
  const layout = items.length > 6 ? 'list' : 'orbit';
  return <nav className="research-orbit" aria-label={label} data-layout={layout} data-reveal={reveal || undefined}>
    <div className="research-orbit-field">
      <div className="research-orbit-rings" aria-hidden="true">
        <i className="research-orbit-ring outer" />
        <i className="research-orbit-ring middle" />
        <i className="research-orbit-ring inner" />
      </div>
      <div className="research-orbit-core" data-kind={identity.kind}>
        {identity.caption && <small>{identity.caption}</small>}
        <strong dir="auto">{identity.label}</strong>
      </div>
      <ul className="research-orbit-links">
        {items.map(({ id, label: itemLabel, to, current }, index) => {
          const angle = index * 2 * Math.PI / items.length;
          const style = {
            '--orbit-x': `${50 + 37 * Math.sin(angle)}%`,
            '--orbit-y': `${50 - 39 * Math.cos(angle)}%`,
          };
          return <li key={id} style={style}>
            <Link to={to} aria-current={current ? 'true' : undefined} onClick={event => onNavigate?.(event, id)}>
              {itemLabel}
            </Link>
          </li>;
        })}
      </ul>
    </div>
  </nav>;
}
