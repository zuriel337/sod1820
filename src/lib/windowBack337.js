// On a phone, Back closes the open window or the menu before it leaves the page. The same mechanism as the story window (StoryViewerOnDemand2029):
// one entry of the same page while the window is open, no route and no page view. The router hears every step (its listener is older than ours), so the
// page's entry carries, while the window is open, exactly the address the router already knows: a step between the page and its own window tells it nothing new.
import { useEffect, useRef } from "react";

const MARK = "sod29Window";
const here = win => { const state = win.history.state; return { entry: `${state?.key}|${state?.idx}`, marked: Boolean(state?.[MARK]) }; };

/** The steps themselves, without React: `set(open, close, known)` after every render (`known` = the address the router holds), `stop()` at the end. */
export function windowBack337(win) {
  const { history, location } = win;
  const address = () => `${location.pathname}${location.search}${location.hash}`;
  let at = here(win), open = false, close = null, own = false, again = false, place = null;
  // The router may render between the step and our hearing of it: such a render must not hide the step from `back`.
  const look = () => { const now = here(win); if (now.entry !== at.entry) at = now; return now.marked; };
  const mark = known => {
    if (!here(win).marked) {
      const full = address();
      if (known && known !== full && known.split(/[?#]/)[0] === location.pathname) history.replaceState(history.state, "", known);
      history.pushState({ ...history.state, [MARK]: true }, "", full);
    }
    at = here(win); place = address();
  };
  const back = event => {
    const from = at;
    at = here(win);
    // Another page, or another step inside the same page (a story, a tree): not ours.
    if (from.entry !== at.entry || from.marked === at.marked) { own = false; return; }
    event.stopImmediatePropagation();
    const known = address();
    // The page keeps the exact address it had in the window (a post names the number that was opened).
    if (!at.marked && place && place !== known) history.replaceState(history.state, "", place);
    if (own) { own = false; if (open) mark(known); return; }
    if (open && !at.marked) { again = true; close(); return; }
    // The window was left for another page and is no longer open: its entry shows the same page, so the reader's step goes on past it.
    if (!open) at.marked ? history.forward() : history.back();
  };
  win.addEventListener("popstate", back, true);
  return {
    set(next, closing, known) {
      const was = open;
      open = next; close = closing;
      const marked = look();
      if (marked && (open || was)) place = address();
      // Marked when a window opens, and once more when Back closed one window onto another. Never because the page behind it changed.
      if (open) { if (!was || again) mark(known); again = false; }
      else if (was && at.marked && !own) { own = true; if (marked) history.back(); }
      if (!open && !own) place = null;
    },
    stop() { win.removeEventListener("popstate", back, true); },
  };
}

export function useWindowBack337({ narrow, navOpen, transientKind, closeTransient, closeMobileNav, location }) {
  const steps = useRef(null);
  useEffect(() => {
    steps.current = windowBack337(window);
    return () => steps.current.stop();
  }, []);
  useEffect(() => {
    steps.current.set(Boolean(narrow && (transientKind || navOpen)), () => (transientKind ? closeTransient() : closeMobileNav()),
      `${location.pathname}${location.search}${location.hash}`);
  }, [narrow, navOpen, transientKind, closeTransient, closeMobileNav, location]);
}
