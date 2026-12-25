// The one row of actions of a room without a result: to share the room, exactly as it is open now. It stands where ResearchActions2029 stands in a room that
// has a result, so the hand finds the same action in the same place everywhere in the Hall and in its books. The sharing itself is the site's own.
import React, { lazy, Suspense } from "react";
import { useLocation } from "react-router-dom";
import { SHARE_SITE } from "../../lib/share.js";
import "./writing.css";

// Read after the page: the place of the row is kept from the first paint (writing.css), so nothing moves when it arrives.
const ShareActions = lazy(() => import("../ShareActions.jsx"));

export default function HallRow2029({ title = "היכל המחקר", url, surface = "hall", ...own }) {
  const { pathname, search } = useLocation();
  return <div className="hall-row"><Suspense fallback={null}><ShareActions type="page" url={url || `${SHARE_SITE}${pathname}${search}`} title={title} sourceSurface={surface} {...own} /></Suspense></div>;
}
