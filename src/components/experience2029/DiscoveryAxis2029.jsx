// "העת הזאת": the front card (612 and 216 orbiting, CSS only) above the ONE existing public timeline (Timeline2029), fed by the discovery's axis rows.
// No new axis component: the rows go through buildPublicTimeline, so dates, roles and the "you are here" mark are the site's own.
import React, { useMemo } from "react";
import Timeline2029 from "./Timeline2029.jsx";
import { buildPublicTimeline } from "../../lib/research/timeline2029.js";
import { publicPostUnitHref } from "../../lib/publicPostUrls.js";
import { DISCOVERY_AXIS, DISCOVERY_ORBIT, DISCOVERY_POST } from "./discoveryScenes2029.js";
import "./discoveryTicker2029.css";

export default function DiscoveryAxis2029({ axis = DISCOVERY_AXIS, orbit = DISCOVERY_ORBIT, post = DISCOVERY_POST }) {
  const rows = useMemo(() => buildPublicTimeline(axis.map(item => ({ ...item, href: item.unit ? publicPostUnitHref(post, item.unit) : null })), {}), [axis, post]);
  const href = publicPostUnitHref(post, orbit.station);
  return <div className="da29" data-discovery-axis>
    <a className="da29-card" href={href || undefined} aria-label={`${orbit.headline}: ${orbit.from} מול ${orbit.to}`}>
      <span className="da29-orbit" aria-hidden="true"><b className="da29-a" dir="ltr">{orbit.from}</b><i className="da29-ring" /><b className="da29-b" dir="ltr">{orbit.to}</b></span>
      <span className="da29-text"><em>{orbit.date}</em><strong>{orbit.headline}</strong><small>{orbit.line}</small></span>
    </a>
    <Timeline2029 rows={rows} surface="number" subtitle="מה קרה · מה נמצא · מה נוסף" className="da29-line" />
  </div>;
}
