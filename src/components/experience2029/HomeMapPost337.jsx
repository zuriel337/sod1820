// The reality map on the Home, right under "עדכונים אחרונים" (ZURIEL 29.12.2026). The unit is drawn exactly as it was. Which Post it leads to is decided by
// itself (mapPost337 in lib/homeSince.js): nobody chooses it by hand, and it never repeats what the updates show.
import React from "react";
import { Link } from "react-router-dom";
import { contentSeriesByKey } from "../../lib/research/contentSeries2029Identity.js";
import { HOME_LIVING_COPY_HE as T } from "../../lib/homeLivingCopy2029.js";

const MAP = contentSeriesByKey("reality-map");
const RINGS = [55, 50, 43, 13], PETALS = [...Array(12).keys()];

/** post: undefined = not known yet, and its place is held; null = no such Post now, and the unit leads to the whole series. */
export default function HomeMapPost337({ post }) {
  return <section aria-label={MAP.label} data-home-flagship="true" aria-busy={post === undefined || undefined}>
    <Link className="pick337" to={post?.href || `/2029/posts?series=${encodeURIComponent(MAP.key)}`}>
      <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" aria-hidden="true">
        {RINGS.map(r => <circle key={r} cx={60} cy={60} r={r} strokeWidth={.7} strokeDasharray={r === 50 ? "1 3" : undefined} />)}
        {PETALS.map(n => <ellipse key={n} cx={60} cy={60} rx={16} ry={43} transform={`rotate(${n * 15} 60 60)`} strokeWidth={.65} opacity={.62} />)}
        <path d="M60 43 Q61 59 77 60 Q61 61 60 77 Q59 61 43 60 Q59 59 60 43" fill="currentColor" />
      </svg>
      <span><small>{post ? "גילוי נבחר מתוך מפת המציאות" : "סדרה מתעדכנת"}</small><strong>{post ? post.title : MAP.label}</strong><em>{post ? "לקריאה ←" : T.mapMore}</em></span>
    </Link>
  </section>;
}
