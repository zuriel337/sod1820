import React from "react";
import { useDiscoveryCenter, DiscoveryTotals } from "./DiscoveryCenter2029.jsx";
import GematriaLine2029 from "./GematriaLine2029.jsx";
import { recordTimeLabel } from "../../lib/relativeTime2029.js";
import "./personalLatestGematrias2029.css";

// The top of the personal area (ZURIEL 25.12.2026): the newest public gematrias, each in the ONE shared gematria line, with a sapphire date tile that says when it came up,
// and under them the site's own totals. Nothing is read or counted here: the two readers, the cache and the numbers are the discovery centre's (lib/research/discoveryCenter2029.js,
// the statistics owner's totals). Lazy, so the personal area's first paint does not wait for it; its place is reserved, so nothing moves when it arrives.
const SHOWN = 4;
const day = at => new Date(at).toLocaleDateString("he-IL", { day: "numeric", timeZone: "Asia/Jerusalem" });
const month = at => new Date(at).toLocaleDateString("he-IL", { month: "short", timeZone: "Asia/Jerusalem" });

export default function PersonalLatestGematrias2029() {
  const { status, model, totals } = useDiscoveryCenter(true);
  const items = (model?.latest || []).filter(item => item.createdAt && Number.isFinite(Date.parse(item.createdAt))).slice(0, SHOWN);
  const hasTotals = Boolean(totals?.byType?.length);
  return <section className="plg29 r29" data-personal-latest-gematrias aria-label="גימטריות אחרונות" aria-busy={status === "loading"}>
    <h2 className="plg29-h">גימטריות אחרונות</h2>
    {items.length ? <ul className="plg29-list">
      {items.map(item => <li key={`${item.id}:${item.method}`} className="plg29-item">
        <time className="plg29-date" dateTime={item.createdAt} aria-label={recordTimeLabel(item.createdAt, "relative")}><b>{day(item.createdAt)}</b><small>{month(item.createdAt)}</small></time>
        <GematriaLine2029 value={item.value} phrase={item.phrase} method={item.method} methodLabel={item.methodLabel} creditName={item.creditName} creditSlug={item.creditSlug} />
      </li>)}
    </ul> : status === "loading" ? <div className="plg29-wait" aria-hidden="true" /> : null}
    {hasTotals ? <div className="plg29-totals"><DiscoveryTotals totals={totals} includeActivity={false} /></div> : null}
  </section>;
}
