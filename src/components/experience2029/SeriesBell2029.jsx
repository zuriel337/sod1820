import React, { lazy, Suspense, useCallback, useEffect, useId, useState } from "react";
import WatchButton from "../WatchButton.jsx";
import BellGlyph from "../BellGlyph.jsx";
import { useAuth } from "../../lib/AuthContext.jsx";
import { postFollowLocked } from "../../lib/research/postFollowOpenStore2029.js";
import { fetchPostFollowTargets2029 } from "../../lib/research/postsCatalog2029Projection.js";

const RoyalSheet2029 = lazy(() => import("./RoyalSheet2029.jsx"));

/** Pure: what the bell shows. `state` is the server resolver result (ready | unsupported | unavailable) or null while unknown. */
export function seriesBellView({ locked, state }) {
  // ZURIEL 18.11.2026: series follows are not active yet; the bell says plainly that it is under construction.
  if (locked) return { kind: "building", reason: "מעקב אחרי הסדרה · בבנייה" };
  if (state === "ready") return { kind: "live" };
  if (state === "unsupported") return { kind: "off", reason: "עדכוני הסדרה עדיין אינם פעילים" };
  if (state === "unavailable") return { kind: "off", reason: "לא ניתן לאמת כרגע את מעקב הסדרה" };
  return { kind: "pending", reason: "בודק את מעקב הסדרה…" };
}

export default function SeriesBell2029({ seriesKey, label, source = "home_series_2029" }) {
  const { isAdmin } = useAuth();
  const locked = postFollowLocked(isAdmin);
  const titleId = useId();
  const [open, setOpen] = useState(false);
  const [state, setState] = useState(null);
  useEffect(() => {
    if (locked || !open) return undefined;
    let live = true;
    setState(null);
    fetchPostFollowTargets2029({ scope: { kind: "series", key: seriesKey } })
      .then(items => { if (live) setState(items.find(item => item.entityType === "series")?.state || "unavailable"); })
      .catch(() => { if (live) setState("unavailable"); });
    return () => { live = false; };
  }, [locked, open, seriesKey]);
  const view = seriesBellView({ locked, state });
  const close = useCallback(() => { setOpen(false); setState(null); }, []);
  if (locked) {
    // #337 / #1470: the closed bell is the same Royal icon button, disabled (a closed action is shown, never faked), with its reason in the name and in the visible word beside it.
    return <span className="h29-bell-slot r29"><button type="button" className="h29-bell r29-btn is-quiet is-icon" disabled aria-label={`${label}: ${view.reason}`} title={view.reason} data-home-series-bell="building"><BellGlyph /></button><small className="h29-bell-building" aria-hidden="true">בבנייה</small></span>;
  }
  return <span className="h29-bell-slot r29">
    <button type="button" className="h29-bell r29-btn is-quiet is-icon" aria-label={`מעקב אחרי ${label}`} aria-haspopup="dialog" aria-expanded={open}
      onClick={() => setOpen(true)}><BellGlyph /></button>
    {open ? <Suspense fallback={null}><RoyalSheet2029 titleId={titleId} data-sheet="series-follow" onClose={close}>
      <h2 id={titleId}>מעקב אחרי {label}</h2>
      {view.kind === "live"
        ? <WatchButton variant="2029" topic={`series:${seriesKey}`} source={source} publicFollow noPush label="מעקב" followLabel="עוקבים"
            explainer={`עדכון באתר כשמתפרסם תוכן חדש ב${label}`} />
        : <p role="status">{view.reason}</p>}
      <div className="r29-btn-group"><button type="button" className="r29-btn is-quiet" onClick={close}>סגירה</button></div>
    </RoyalSheet2029></Suspense> : null}
  </span>;
}
