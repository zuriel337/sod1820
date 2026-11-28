// The reader's place when a page that remounts on Back is a long, late-arriving one (World finding, 28.11.2026). One owner for both the effect that
// replaces the first-arrival jump and the open/closed state of a details block; the page and the browser test use these same two hooks.
import { useEffect, useRef, useState } from "react";
import { historyEntryKey, rememberForEntry, recallForEntry, rememberNumberForEntry, recallNumberForEntry, holdPlace } from "./historyEntryMemory2029.js";

// `active`: the finding view is on. `ready`: the late block (the finding card) is in the page. First arrival: bring the card to the top. Return by Back:
// keep the reader's own place, held from the start (scroll anchoring off) until the card is in, since the card arrives after the route's own restore
// found a short page and the browser would otherwise keep the content below the card under the finger instead of the row.
export function useFindingReturnPlace({ active, ready, anchorId }) {
  const state = useRef({ returning: false, ready: false });
  state.current.ready = ready;
  useEffect(() => {
    if (!active) return undefined;
    const entry = historyEntryKey();
    const returning = recallForEntry("left-finding", entry);
    state.current.returning = returning;
    rememberForEntry("left-finding", false, entry);
    const savedTop = returning ? recallNumberForEntry("finding-scroll", entry) : null;
    let lastTop = window.scrollY;
    const track = () => { if (window.scrollY > 0) lastTop = window.scrollY; };
    window.addEventListener("scroll", track, { passive: true });
    const stopHold = savedTop ? holdPlace(savedTop, { settled: () => state.current.ready }) : () => {};
    return () => {
      window.removeEventListener("scroll", track);
      stopHold();
      rememberForEntry("left-finding", true, entry);
      rememberNumberForEntry("finding-scroll", lastTop, entry);
    };
  }, [active]);
  useEffect(() => {
    if (!ready || state.current.returning) return undefined;
    const frame = window.requestAnimationFrame(() => document.getElementById(anchorId)?.scrollIntoView({ block: "start" }));
    return () => window.cancelAnimationFrame(frame);
  }, [ready, anchorId]);
}

// A details block that stays as the reader left it for this history entry.
export function useRememberedOpen(name) {
  const [open, setOpen] = useState(() => recallForEntry(name));
  useEffect(() => { rememberForEntry(name, open); }, [name, open]);
  return [open, event => setOpen(event.currentTarget.open)];
}
