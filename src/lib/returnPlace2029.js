// The reader's place when a page that remounts on Back is a long, late-arriving one (World finding, 28.11.2026). One owner for both the effect that
// replaces the first-arrival jump and the open/closed state of a details block; the page and the browser test use these same two hooks.
import { useEffect, useRef, useState } from "react";
import { historyEntryKey, recallForEntry, rememberForEntry, holdPlace, markReturnedEntry, wasReturnedEntry, returnDecision, departEntry } from "./historyEntryMemory2029.js";

// A page that remounts on Back and fills in late (the World finding card; the public updates under #world-plane-india). For every history entry the
// page is shown for: remember that the entry was left in-app and where the reader was; when the entry is opened again by Back, hold that place
// from the first frame (scroll anchoring off) until the late content is in (`ready`), since the route's own restore finds a short page and the browser
// would otherwise keep the content below the late block under the finger instead of the row. `entryKey` is the router's location.key.
export function useReturnPlace({ active = true, ready, entryKey }) {
  const state = useRef({ ready: false });
  state.current.ready = ready;
  useEffect(() => {
    if (!active) return undefined;
    const entry = historyEntryKey();
    const { returning, top: savedTop } = returnDecision(entry);
    markReturnedEntry(entry, returning);
    let lastTop = window.scrollY;
    const track = () => { if (window.scrollY > 0) lastTop = window.scrollY; };
    window.addEventListener("scroll", track, { passive: true });
    const stopHold = savedTop ? holdPlace(savedTop, { settled: () => state.current.ready }) : () => {};
    return () => {
      window.removeEventListener("scroll", track);
      stopHold();
      // Only a real departure counts: the router has already moved on to another entry (a dev double-run or a view toggle leaves the entry as it is).
      if (historyEntryKey() === entry) return;
      departEntry(entry, lastTop);
    };
  }, [active, entryKey]);
}

// First arrival only: bring the late card to the top. A return keeps the reader's own place.
export function useFirstArrivalScroll({ ready, anchorId, entryKey }) {
  useEffect(() => {
    if (!ready || wasReturnedEntry()) return undefined;
    const frame = window.requestAnimationFrame(() => document.getElementById(anchorId)?.scrollIntoView({ block: "start" }));
    return () => window.cancelAnimationFrame(frame);
  }, [ready, anchorId, entryKey]);
}

export function useFindingReturnPlace({ active, ready, anchorId, entryKey }) {
  useReturnPlace({ active, ready, entryKey });
  useFirstArrivalScroll({ ready: ready && active, anchorId, entryKey });
}

// A details block that stays as the reader left it for this history entry.
export function useRememberedOpen(name) {
  const [open, setOpen] = useState(() => recallForEntry(name));
  useEffect(() => { rememberForEntry(name, open); }, [name, open]);
  return [open, event => setOpen(event.currentTarget.open)];
}
