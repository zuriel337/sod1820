import React, { useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import NavigationIcon2029 from "../experience2029/NavigationIcon2029.jsx";
import { canPopWorldReturn, holdPlace, wasReturnedEntry } from "../../lib/historyEntryMemory2029.js";

export const worldBranches = [
  ["topics", "נושאים וחיבורים", "garden"],
  ["families", "סדרות ומשפחות", "hash"],
  ["people", "חוקרים וכותבים", "community"],
  ["sources", "מקורות ותיעודים", "books"],
  ["discoveries", "גילויים ומחקרים", "signal"],
];

export function worldInteriorHref(order, options = {}) {
  return "/world?" + new URLSearchParams({ view: "sources", order, ...options }) + "#world-order";
}
// The original comparison URLs remain bookmarks. No other source, filter,
// message or return anchor may be displaced by the interior reading.
export function isWorldInterior2029(params, hash) {
  const order = params.get("order");
  return params.get("view") === "sources" && (!hash || hash === "#world-order")
    && ["branches", "story", "lens"].includes(order)
    && !params.has("source") && (!params.has("record") || (order === "lens" && !params.has("item")))
    && [...params.keys()].every(key =>
      ["view", "order", "path", "item", "writer", "page", "record"].includes(key)
      && params.getAll(key).length === 1);
}

// The World index and all its readers share one set of branch links.
// Only restore a route emitted by the hierarchy. An external deep link
// still gets a real parent, without inventing a previous visit.
function previousReading(href) {
  if (typeof href !== "string" || !href.startsWith("/world?") || !href.endsWith("#world-order")) return null;
  const params = new URLSearchParams(href.slice("/world?".length, -"#world-order".length));
  if (!isWorldInterior2029(params, "#world-order")) return null;
  const order = params.get("order");
  const parent = params.get("path");
  if (order === "branches" && parent === "people") return "חזרה לחוקרים";
  if (order === "story" || params.has("record")) return "חזרה לתיעוד";
  if (order === "lens") return "חזרה לנושא";
  return null;
}

export function WorldBranchTrail({ branch }) {
  const location = useLocation();
  const navigate = useNavigate();
  const parent = worldBranches.find(([id]) => id === branch);
  const from = location.state?.returnTo;
  const label = previousReading(from);
  return <div className="r29 ws29-trail" role="group" aria-label="מיקום בענפי הידע">
    <Link to={worldInteriorHref("branches")}>ענפי הידע</Link>
    {parent && <><span aria-hidden="true">←</span>
      <Link to={worldInteriorHref("branches", { path: branch })}>
        <span className="r29-medal" aria-hidden="true"><NavigationIcon2029 name={parent[2]} size={18} /></span>
        {parent[1]}
      </Link></>}
    {label && <Link className="ws29-resume" to={from} onClick={event => {
      if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
        !canPopWorldReturn(from, location.state)) return;
      event.preventDefault();
      navigate(-1);
    }}>{label}</Link>}
  </div>;
}

// A heading may arrive after the page's generic hash jump. Keep the
// named destination still while the preceding writer list fills in.
export function useWorldSectionArrival(id, ready = true) {
  const { hash } = useLocation();
  useEffect(() => {
    if (!ready || hash !== "#" + id || wasReturnedEntry()) return;
    const target = document.getElementById(id);
    if (!target) return;
    target.focus({ preventScroll: true });
    const base = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
    target.scrollIntoView({ block: "start", behavior: "instant" });
    return holdPlace(NaN, { anchor: { id, base }, quiet: 3200 });
  }, [id, hash, ready]);
}
