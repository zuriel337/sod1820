// The reader's place when a page that remounts on Back is a long, late-arriving one (World finding, 28.11.2026). One owner for both the effect that
// replaces the first-arrival jump and the open/closed state of a details block; the page and the browser test use these same two hooks.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { historyEntryKey, recallForEntry, rememberForEntry, holdPlace, markReturnedEntry, wasReturnedEntry, returnDecision, departEntry, forgetEntry, readAnchor } from "./historyEntryMemory2029.js";

// A page that remounts on Back and fills in late (the World finding card; the public updates under #world-plane-india). For every history entry the
// page is shown for: remember that the entry was left in-app and where the reader was; when the entry is opened again by Back, hold that place
// from the first frame (scroll anchoring off) until the late content is in (`ready`), since the route's own restore finds a short page and the browser
// would otherwise keep the content below the late block under the finger instead of the row. `entryKey` is the router's location.key.
export function useReturnPlace({ active = true, ready, entryKey }) {
  const state = useRef({ ready: false });
  state.current.ready = ready;
  useLayoutEffect(() => {
    if (!active) return undefined;
    const entry = historyEntryKey();
    const { returning, top: savedTop, anchor: savedAnchor } = returnDecision(entry);
    markReturnedEntry(entry, returning);
    // Opening a window from a control may replace the address of the same history entry; the place of that press stays with the entry.
    const step = window.history.state?.idx ?? null, kept = state.current.press?.step === step ? state.current.press : null;
    let lastTop = kept?.top ?? window.scrollY, lastAnchor = kept?.anchor ?? null, timer = 0, pressedAt = kept?.at ?? -1e9;
    const record = target => {
      // A press inside an open window (the number window) leaves from the control in the page that opened it. On a wide screen the window narrows the
      // page behind it, so what is on screen by then is not where the reader was.
      if (target?.closest?.('[role="dialog"]') && state.current.press?.step === step) return;
      if (target) pressedAt = performance.now(); else if (performance.now() - pressedAt < 3000) return;   // the press is the last word
      lastTop = window.scrollY; lastAnchor = readAnchor(target);
      if (target) state.current.press = { step, at: pressedAt, top: lastTop, anchor: lastAnchor };
    };
    const onScroll = () => { window.clearTimeout(timer); timer = window.setTimeout(() => record(null), 120); };
    const onPress = (event) => {
      const control = event.target.closest?.("a[href],button,[data-world-return-control]");
      if (control) record(control);
    };   // the control the reader presses, before the router leaves
    const first = window.setTimeout(() => record(null), 600);   // a reader who only presses Back from here has not scrolled or pressed anything
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("click", onPress, true);
    document.addEventListener("pointerdown", onPress, true);
    const ownsReturn = savedTop !== null || Boolean(savedAnchor);
    const root = document.documentElement;
    if (ownsReturn) root.dataset.worldReturnEntry = entryKey || entry;
    const stopHold = ownsReturn
      ? holdPlace(savedTop ?? NaN, { settled: () => state.current.ready, anchor: savedAnchor }) : () => {};
    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("click", onPress, true);
      document.removeEventListener("pointerdown", onPress, true);
      window.clearTimeout(timer);
      window.clearTimeout(first);
      stopHold();
      if (root.dataset.worldReturnEntry === (entryKey || entry)) delete root.dataset.worldReturnEntry;
      // Only a real departure counts: the router has already moved on to another entry (a dev double-run or a view toggle leaves the entry as it is).
      if (historyEntryKey() === entry) return;
      departEntry(entry, lastTop, lastAnchor);
    };
  }, [active, entryKey]);
}

// One part of a page that owns only its own links (a shelf on the Home, the gate of "מימד חמש" at the end of a Post): a link in it that opened another page brings the reader
// back to the same line of that link. A place that was kept is dropped once the reader leaves the page by anything else, so the next Back follows the page's own way.
// back(): called once on such a return. over: a selector of what opens over the page from this part (a film), whose links count as its own.
export function usePartReturnPlace(part, { active = true, ready = true, back = null, over = null } = {}) {
  const state = useRef({}); state.current = { ready, back };
  useEffect(() => {
    if (!active) return undefined;
    const entry = historyEntryKey(), { returning, top, anchor } = returnDecision(entry);
    let left = null;
    const press = event => {
      const link = event.target.closest?.("a[href]"), inside = link && part.current?.contains(link);
      if (inside || (link && over && link.closest(over))) left = { href: link.href, top: window.scrollY, anchor: readAnchor(inside ? link : part.current) };
    };
    document.addEventListener("click", press, true);
    if (returning) state.current.back?.();
    const stopHold = returning ? holdPlace(top ?? NaN, { ms: 8000, settled: () => state.current.ready, anchor }) : () => {};
    return () => {
      document.removeEventListener("click", press, true); stopHold();
      if (historyEntryKey() === entry) return;
      if (left && new URL(left.href).pathname === window.location.pathname) departEntry(entry, left.top, left.anchor); else if (returning) forgetEntry(entry);
    };
  }, [active]);
}

// First arrival only: bring the late card to the top. A return keeps the reader's own place.
export function useFirstArrivalScroll({ ready, anchorId, entryKey }) {
  useEffect(() => {
    if (!ready || wasReturnedEntry() || returnDecision().returning) return undefined;
    const frame = window.requestAnimationFrame(() => document.getElementById(anchorId)?.scrollIntoView({ block: "start" }));
    return () => window.cancelAnimationFrame(frame);
  }, [ready, anchorId, entryKey]);
}

export function useFindingReturnPlace({ active, ready, anchorId, entryKey }) {
  useReturnPlace({ active, ready, entryKey });
  useFirstArrivalScroll({ ready: ready && active, anchorId, entryKey });
}

// Panel state is scoped to a history entry, even when React keeps the component
// mounted across two World addresses.
export function useEntryOpen(name, fallback = false) {
  const { key } = useLocation();
  const entry = historyEntryKey();
  const identity = entry + ":" + key + ":" + name;
  const [state, setState] = useState(null);
  const open = state?.identity === identity ? state.open
    : !recallForEntry(name + ":closed", entry) && (fallback || recallForEntry(name, entry));
  const setOpen = (value) => {
    rememberForEntry(name, value, entry);
    rememberForEntry(name + ":closed", !value, entry);
    setState({ identity, open: value });
  };
  return [open, setOpen];
}

export function useRememberedOpen(name, fallback = false) {
  const [open, setOpen] = useEntryOpen(name, fallback);
  return [open, (event) => setOpen(event.currentTarget.open)];
}
