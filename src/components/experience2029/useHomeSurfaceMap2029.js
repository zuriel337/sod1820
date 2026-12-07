import { useEffect, useRef } from "react";
import { HOME_MAP_ROOT, activeHomeSectionId, discoverHomeSections, homeMapContext, homeMapSignature } from "../../lib/research/homeSurfaceMap2029.js";

// Publishes the Home map to the research context for the canonical frame (the left panel, "כאן" and the bottom bar's progress).
// Runs for the administrator only: the public sees "כאן" locked and pays nothing for the map (no observers, no scroll work).
const READING_LINE = 0.35;

export function useHomeSurfaceMap2029({ research, enabled, href }) {
  const researchRef = useRef(research);
  researchRef.current = research;
  useEffect(() => {
    if (!enabled || typeof document === "undefined") return undefined;
    let rows = [], activeId = null, published = "", frame = 0, timer = 0, alive = true;
    const publish = () => {
      if (!alive || !rows.length) return;
      const signature = `${homeMapSignature(rows)}#${activeId}`;
      if (signature === published) return;
      published = signature;
      researchRef.current?.updateResearchContext?.(homeMapContext({ rows, activeId, href }));
    };
    const place = () => {
      const line = window.innerHeight * READING_LINE;
      activeId = activeHomeSectionId(rows, (row) => document.getElementById(row.id)?.getBoundingClientRect().top, line);
      publish();
    };
    const scan = () => {
      const root = document.querySelector(HOME_MAP_ROOT);
      rows = root ? discoverHomeSections(root) : [];
      place();
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(() => { frame = 0; place(); }); };
    const later = () => { clearTimeout(timer); timer = setTimeout(scan, 300); };
    const root = document.querySelector(HOME_MAP_ROOT);
    const mutations = root && typeof MutationObserver === "function" ? new MutationObserver(later) : null;
    mutations?.observe(root, { childList: true, subtree: true });
    scan();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", later, { passive: true });
    return () => {
      alive = false;
      clearTimeout(timer); if (frame) cancelAnimationFrame(frame);
      mutations?.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", later);
      // Leaving the Home must not leave its map in the shared context (the next page publishes its own).
      researchRef.current?.updateResearchContext?.((current) => current?.dimensions?.homeMap
        ? { dimensions: { surfaceSections: [], bottomTrail: [], activeSectionId: null, surfaceContextHref: null, surfaceFocus: null, surfaceMapLabel: null, homeMap: false } } : {});
    };
  }, [enabled, href]);
}
