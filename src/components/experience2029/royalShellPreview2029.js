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

// True once the stylesheet is in, so the class that switches the look on never arrives before the rules it needs.
export function useRoyalShell2029() {
  const [ready, setReady] = useState(loaded);
  useEffect(() => {
    if (!ROYAL_SHELL_PREVIEW || loaded) { setReady(loaded); return undefined; }
    let alive = true;
    load().then((ok) => { if (alive) setReady(ok); });
    return () => { alive = false; };
  }, []);
  return ready;
}
