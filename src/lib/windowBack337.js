// On a phone, Back closes the open window or the menu before it leaves the page. The same mechanism as the story window (StoryViewerOnDemand2029):
// one entry of the same address while the window is open, no route, no hash and no page view. The page's own address and place never change, so the
// router is not told about a step between the page and its own window.
import { useEffect, useRef } from "react";

const MARK = "sod29Window";
const here = win => { const state = win.history.state; return { entry: `${state?.key}|${state?.idx}`, marked: Boolean(state?.[MARK]) }; };

/** The steps themselves, without React: `set(open, close)` after every render, `stop()` at the end. */
export function windowBack337(win) {
  const { history } = win;
  let at = here(win), open = false, close = null, own = false, again = false;
  const mark = () => { if (!here(win).marked) history.pushState({ ...history.state, [MARK]: true }, ""); at = here(win); };
  const back = event => {
    const from = at;
    at = here(win);
    // Another page, or another step inside the same page (a story, a tree): not ours.
    if (from.entry !== at.entry || from.marked === at.marked) { own = false; return; }
    event.stopImmediatePropagation();
    if (own) { own = false; if (open) mark(); return; }
    if (open && !at.marked) { again = true; close(); return; }
    // The window was left for another page and is no longer open: its entry shows the same page, so the reader's step goes on past it.
    if (!open) at.marked ? history.forward() : history.back();
  };
  win.addEventListener("popstate", back, true);
  return {
    set(next, closing) {
      const was = open;
      open = next; close = closing;
      at = here(win);
      // Marked when a window opens, and once more when Back closed one window onto another. Never because the page behind it changed.
      if (open) { if (!was || again) mark(); again = false; }
      else if (was && at.marked && !own) { own = true; history.back(); }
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
    steps.current.set(Boolean(narrow && (transientKind || navOpen)), () => (transientKind ? closeTransient() : closeMobileNav()));
  }, [narrow, navOpen, transientKind, closeTransient, closeMobileNav, location]);
}
