// To share a place that has nothing to keep, exactly as it is open now. It takes no line of its own (ZURIEL 25.12.2026): it stands beside the main action of the
// place, or beside the way back. Where something is open that can be kept, sharing is one of the five actions (HallKeep2029). The sharing itself is the site's own.
import React, { lazy, Suspense } from "react";
import { useLocation } from "react-router-dom";
import { SHARE_SITE } from "../../lib/share.js";
import "./writing.css";

// Read after the page: the place of the row is kept from the first paint (writing.css), so nothing moves when it arrives.
const ShareActions = lazy(() => import("../ShareActions.jsx"));

export default function HallRow2029({ title = "היכל המחקר", url, surface = "hall", inRow, ...own }) {
  const { pathname, search } = useLocation();
  return <div className="hall-row" data-in-row={inRow || undefined}><Suspense fallback={null}><ShareActions type="page" url={url || `${SHARE_SITE}${pathname}${search}`} title={title} sourceSurface={surface} {...own} /></Suspense></div>;
}
