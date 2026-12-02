import React, { lazy, Suspense, useCallback, useEffect, useId, useState } from "react";
import WatchButton from "../WatchButton.jsx";
import BellGlyph from "../BellGlyph.jsx";
import { useAuth } from "../../lib/AuthContext.jsx";
import { postFollowLocked } from "../../lib/research/postFollowOpenStore2029.js";
import { fetchPostFollowTargets2029 } from "../../lib/research/postsCatalog2029Projection.js";
import { sharedFollowIO, usePostFollowing } from "./postFollowShared2029.js";
import { useApproach2029 } from "./useApproach2029.js";
import { contentSubSeriesByKey } from "../../lib/research/contentSeries2029Identity.js";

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

// ZURIEL 2.12.2026: the SAME small, quiet follow action as in the Post (one family, one bell): an outline bell (a 44px icon button, like the Post's row on a phone) while you do not follow,
// and a filled bell with the word "עוקב" when you do (aria-pressed), so nobody has to open anything to learn the state and nobody meets a "cancel follow" button. It opens the same Royal panel as the Post's
// bell with ONE checkbox row of the series (the same WatchButton check2029 over the one shared follow I/O), so ticking it updates the bell at once. The saved follows are read
// once for all bells, only when a bell is near the screen (Speed Law), and never while follows are closed.
export default function SeriesBell2029({ seriesKey, label, source = "home_series_2029" }) {
  const { isAdmin } = useAuth();
  // A sub-series ("מעבר לכוכבים") is followable only when the database resolver knows it (followState "ready"); until then its bell is the same "בבנייה" state, never a live control.
  const sub = contentSubSeriesByKey(seriesKey);
  const locked = postFollowLocked(isAdmin) || Boolean(sub && sub.followState !== "ready");
  const titleId = useId();
  const [open, setOpen] = useState(false);
  const [state, setState] = useState(null);
  const [slotRef, near] = useApproach2029(!locked);
  const topic = `series:${seriesKey}`;
  const following = usePostFollowing(near && !locked ? [topic] : []);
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
    // The closed bell is the same Royal button, disabled (a closed action is shown, never faked), with its reason in the name and in the visible word beside it.
    return <span className="h29-bell-slot r29" ref={slotRef}><button type="button" className="h29-bell r29-btn is-quiet is-icon" disabled aria-label={`${label}: ${view.reason}`} title={view.reason} data-home-series-bell="building"><BellGlyph /></button><small className="h29-bell-building" aria-hidden="true">בבנייה</small></span>;
  }
  const on = following === true;
  return <span className="h29-bell-slot r29" ref={slotRef}>
    <button type="button" className={`h29-bell r29-btn is-quiet${on ? " is-following" : " is-icon"}`} aria-haspopup="dialog" aria-expanded={open} aria-pressed={on}
      aria-label={on ? `עוקב אחרי ${label} — ניהול המעקב` : `מעקב אחרי ${label}`} title={on ? "עוקב" : "מעקב"} data-home-series-bell={on ? "following" : "ready"}
      onClick={() => setOpen(true)}><BellGlyph size={18} filled={on} />{on ? <span>עוקב</span> : null}</button>
    {open ? <Suspense fallback={null}><RoyalSheet2029 titleId={titleId} data-sheet="series-follow" onClose={close}>
      <h2 id={titleId}>מעקב</h2>
      {view.kind === "live"
        ? <><p>{`עדכון באתר כשמתפרסם תוכן חדש ב${label}. בלי מייל ובלי התראות דפדפן.`}</p>
          <div className="r29-check-group" role="group" aria-label="מה לעקוב אחריו">
            <WatchButton variant="check2029" topic={topic} source={source} publicFollow noPush followIO={sharedFollowIO} label={`סדרה: ${label}`} />
          </div></>
        : <p role="status">{view.reason}</p>}
      <div className="r29-btn-group"><button type="button" className="r29-btn is-primary" onClick={close}>סגירה</button></div>
    </RoyalSheet2029></Suspense> : null}
  </span>;
}
