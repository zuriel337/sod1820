// "כיכר החוקרים" over the discovery stream: the writers as medallions, the most recently active first, each with the date and kind of the
// last activity. Choosing one narrows the stream to them. "קשרים" opens the royal network: writers, the numbers they wrote after "=" and
// proven replies. Those numbers are the writers' text, not calculated or verified here. Reuses the approved view models.
import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { networkView } from "../../lib/community/communityRoyal2029.js";
import { ACTIVITY_LABELS, writerKey } from "../../lib/community/communityWriterActivity.js";
import { relativeTimeLabel } from "../../lib/relativeTime2029.js";
import { groupWriterProfileHref } from "../../lib/research/worldGroupSource.js";

const initial = name => [...String(name).replace(/[^\p{L}]/gu, "")][0] || "·";

export default function CommunitySquare2029({ seats, rows, selected, onWriter, onValue }) {
  const [network, setNetwork] = useState(false);
  const chosen = seats.find(seat => seat.key === selected);
  return <div className="group-square">
    <div className="group-square-head"><span>כיכר החוקרים</span>
      <button type="button" className="group-square-toggle" aria-expanded={network} onClick={() => setNetwork(!network)}>{network ? "סגירת הקשרים" : "הרשת המלכותית"}</button></div>
    <ul className="group-seats" aria-label="כתבים לפי פעילות אחרונה">{seats.map(seat => <li key={seat.key}>
      <button type="button" aria-pressed={selected === seat.key} onClick={() => onWriter(selected === seat.key ? "" : seat.key)}>
        <span className="group-seat-medal" aria-hidden="true">{initial(seat.name)}</span>
        <b>{seat.name}</b>
        <time dateTime={seat.at}>{relativeTimeLabel(seat.at)}</time>
        <small>{ACTIVITY_LABELS[seat.kind] || ACTIVITY_LABELS.stream}</small>
      </button></li>)}</ul>
    {chosen && <p className="group-chosen" role="status">מציגים את {chosen.name}
      {chosen.slug && groupWriterProfileHref(chosen.slug) && <> · <Link to={groupWriterProfileHref(chosen.slug)}>לדף הכתב</Link></>}
      <button type="button" onClick={() => onWriter("")}>לכל הכתבים</button></p>}
    {network && <Network rows={rows} onWriter={onWriter} onValue={onValue} selected={selected} />}
  </div>;
}

function Network({ rows, onWriter, onValue, selected }) {
  const view = useMemo(() => {
    const items = rows.filter(item => item.sourceKind !== "channel_update" && writerKey(item)).map(item => ({
      id: item.sourceRef, sourceRef: item.sourceRef, parentRef: item.parentRef || null, credit: item.creator, text: item.fullText || "",
      arrivalAt: item.arrivalAt, key: writerKey(item),
    }));
    const keys = new Map(items.map(item => [item.credit, item.key]));
    return { ...networkView(items), keys };
  }, [rows]);
  if (!view.nodes.length) return <p className="group-network-note">אין עדיין קשרים בהודעות שנטענו.</p>;
  const at = new Map(view.nodes.map(node => [node.id, node]));
  const lit = selected ? view.connected("w:" + [...view.keys].find(([, key]) => key === selected)?.[0]) : null;
  const pick = node => node.type === "writer" ? onWriter(view.keys.get(node.label) || "") : onValue(node.label);
  return <figure className="group-network">
    <svg viewBox={`-8 -6 ${view.size + 16} ${view.size + 12}`} role="group" aria-label="קשרים בין כתבים למספרים">
      {view.edges.map((edge, i) => at.get(edge.from) && at.get(edge.to) && <line key={i} data-type={edge.type} data-lit={!lit || (lit.has(edge.from) && lit.has(edge.to))}
        x1={at.get(edge.from).x} y1={at.get(edge.from).y} x2={at.get(edge.to).x} y2={at.get(edge.to).y} />)}
      {view.nodes.map(node => <g key={node.id} role="button" tabIndex={0} data-type={node.type} data-lit={!lit || lit.has(node.id)}
        aria-label={node.type === "writer" ? node.label : "המספר " + node.label} onClick={() => pick(node)}
        onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); pick(node); } }}>
        <circle cx={node.x} cy={node.y} r={node.type === "writer" ? 4.2 : 3} />
        <text x={node.x} y={node.type === "writer" ? node.y + 8 : node.y + 1}>{node.label}</text>
      </g>)}
    </svg>
    <figcaption className="group-network-note">קווים רק ממספרים שהכותבים כתבו אחרי ״=״ ומתגובות מוכחות. המספרים הם טקסט הכותבים, לא חושבו כאן.</figcaption>
  </figure>;
}
