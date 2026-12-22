import { OWNER_REVIEW } from "../../lib/publicLaunch2029.js";
import { useEffect, useState } from "react";

// ROYAL SHELL (ZURIEL 337, 18.12.2026): the approved Royal shell look, laid on the existing frame. Preview only:
// the flag is a build constant, so a production build contains neither this loader nor the stylesheet.
// The stylesheet carries the values of the approved shell package (backdrop, glass, icon colours, orb, motion); nothing is re-drawn.
export const ROYAL_SHELL_PREVIEW = import.meta.env.VITE_ROYAL_FOUNDATION_PREVIEW === "true";

let loaded = false;
let pending = null;
function load() {
  if (!ROYAL_SHELL_PREVIEW) return Promise.resolve(false);
  if (loaded) return Promise.resolve(true);
  pending ||= import("./royalShell2029.css").then(() => { loaded = true; return true; }).catch(() => false);
  return pending;
}

if (ROYAL_SHELL_PREVIEW) {
  if (typeof document !== 'undefined') {
    const query = new URLSearchParams(window.location.search);
    const compare = OWNER_REVIEW && query.get('study') === 'palace';
    const root = document.documentElement;
    root.dataset.study = 'ink';
    if (!OWNER_REVIEW || !query.has('study') || compare || query.get('study') === 'king') {
      root.dataset.home337 = 'short';
      root.dataset.palace337 = compare && ['1','2','3'].includes(query.get('v')) ? query.get('v') : '1';
      if (compare) root.dataset.compare337='yes';
    }
  }
}
// Share the prefetch promise with the frame so its canvas never enters normal flow.
export const shellReady = load();
export function useRoyalShell2029() {
  const [ready, setReady] = useState(ROYAL_SHELL_PREVIEW);
  useEffect(() => {
    if (!ROYAL_SHELL_PREVIEW || loaded) { setReady(loaded); return undefined; }
    let alive = true;
    load().then((ok) => { if (alive) setReady(ok); });
    return () => { alive = false; };
  }, []);
  return ready;
}
