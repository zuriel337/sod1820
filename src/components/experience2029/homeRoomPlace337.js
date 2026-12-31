// The Home holds a place for each lower room before it loads, so nothing moves when the room arrives. A room that has nothing to show gives its place
// back (ZURIEL 29.12.2026: no empty stretches, on a phone too), and only the part of the place that stands below the screen. So the page under the
// reader never moves: a room that is still ahead closes whole, a room that is partly on the screen closes down to the end of the screen.
const EMPTY = Object.freeze({
  ".hs337": ":not([aria-busy=true]):has(.hs337-path:not([data-front]))",
  "#arrivals": ":has(#reality-stream>p:not([role]))",
  "#home-new-gematria": ":has(.hng29>h2+.hng29-note:last-child)",
  "#home-dimension-five": ":has(.space337>p[role=status])",
  "#home-or-geula": ":has(>[data-none])",
  "[data-gauge-slot=home]": ":has(>.ht-none)",
});

/** What stays of the place: nothing changes (null), it closes whole (0), or it closes to this height. */
export function roomPlace337({ top, bottom }, screen) {
  if (top >= screen) return 0;
  return bottom > screen ? Math.ceil(screen - top) : null;
}

export function giveBackEmptyPlaces337(page) {
  let frame = 0;
  const settle = () => {
    frame = 0;
    for (const [room, empty] of Object.entries(EMPTY)) {
      const node = page.querySelector(room);
      if (!node) continue;
      if (!node.matches(empty)) { if (node.dataset.fold) { delete node.dataset.fold; node.style.removeProperty("--fold"); } continue; }
      if (node.dataset.fold === "0") continue;
      const place = roomPlace337(node.getBoundingClientRect(), window.innerHeight);
      if (place != null) { node.dataset.fold = String(place); node.style.setProperty("--fold", `${place}px`); }
    }
  };
  const soon = () => { frame ||= requestAnimationFrame(settle); };
  const watch = new MutationObserver(soon);
  watch.observe(page, { childList: true, subtree: true, attributes: true, attributeFilter: ["aria-busy", "data-none"] });
  window.addEventListener("scroll", soon, { passive: true });
  soon();
  return () => { watch.disconnect(); window.removeEventListener("scroll", soon); cancelAnimationFrame(frame); };
}
