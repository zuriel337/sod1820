import { useEffect } from "react";
import { shouldPlayAwakening } from "./awakening2029.js";

// The arrival cue (see awakening2029.js) observes the real frame without
// holding its first paint. Only an eligible arrival downloads the effect.
let finished = false;

function read(fn, fallback) { try { return fn(); } catch { return fallback; } }

export default function Awakening2029() {
  useEffect(() => {
    if (finished || typeof MutationObserver === "undefined") return undefined;
    let stopped = false;
    const stop = () => { stopped = true; observer.disconnect(); window.clearTimeout(giveUp); };
    const check = () => {
      if (stopped) return;
      const crown = document.querySelector(".sod29-header-crown img");
      if (!crown || document.querySelector(".sod29-opening")) return;
      finished = true;
      stop();
      const context = () => ({
        search: read(() => window.location.search, ""),
        reducedMotion: read(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches, false),
        webdriver: read(() => navigator.webdriver === true, false),
        waitedMs: read(() => performance.now(), 0),
        scrolled: read(() => window.scrollY > 10 || document.documentElement.getAttribute("data-crown-scrolled") === "true", false),
      });
      if (!shouldPlayAwakening(context())) return;
      const address = window.location.href;
      void import("./awakeningVisual2029.js").then(({ playAwakening }) => {
        if (crown.isConnected && window.location.href === address && shouldPlayAwakening(context())) playAwakening(crown);
      }).catch(() => {});
    };
    const observer = new MutationObserver(check);
    observer.observe(document.body || document.documentElement, { childList: true, subtree: true });
    const giveUp = window.setTimeout(stop, 20000);
    check();
    return stop;
  }, []);
  return null;
}
