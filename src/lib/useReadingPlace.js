// Where a reader stands inside a part of a book, for every book alike: the passage or the page that is at the top of the screen once the scrolling rests.
// An address that names a passage holds while that passage is still where the address brought it, so a short one near the end of a part is kept as well.
// Only the name of the place goes to `keep` (lib/bookReadingPlace2029.js, this device alone). Words that were searched for are never part of it.
import { useEffect, useRef } from "react";
import { departEntry, historyEntryKey, wasReturnedEntry } from "./historyEntryMemory2029.js";

const REST = 160, SETTLE = 500, LINE = 130, NEAR = 60;
/** The last of the places whose beginning has already passed under the line, or -1 before the first of them. */
export const placeAt = (tops, line = LINE) => tops.findLastIndex(top => top <= line);
/** Whether a named passage still stands where its address brings it: under the bar, or lower on the last screen of the page. */
export const stillThere = (top, { atEnd = false, screen = 0 } = {}) => top >= -NEAR && top <= (atEnd ? screen : LINE + NEAR);

/** Opens a named passage at its line. A page that was entered from a scrolled one is moved once more by the browser, which still corrects the scroll of
 *  the page before it; so the line is set again on the next frame. Returns what stops that second step. */
export function landAt(node, block = "start") {
  const land = () => node.scrollIntoView({ block, behavior: "instant" });
  land(); node.focus({ preventScroll: true });
  const frame = requestAnimationFrame(land);
  return () => cancelAnimationFrame(frame);
}

// While the next page is still being fetched, the part that is left is only hidden: it still hears the scroll that goes back to the top. So nothing is
// noted once the reader stands on another step, or while the places have no size; otherwise leaving would write the beginning of the part.
export function useReadingPlace({ ready, target = "", entryKey, places, keep }) {
  const kept = useRef(keep); kept.current = keep;
  useEffect(() => {
    if (!ready) return undefined;
    const step = historyEntryKey();
    let held = !wasReturnedEntry() && target ? document.getElementById(target) : null;
    if (held || !wasReturnedEntry()) kept.current(held?.id || "");
    const note = () => {
      if (historyEntryKey() !== step || !document.querySelector(places)?.getClientRects().length) return;
      if (held && stillThere(held.getBoundingClientRect().top, { atEnd: window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4, screen: window.innerHeight })) return;
      held = null; const all = [...document.querySelectorAll(places)]; kept.current(all[placeAt(all.map(node => node.getBoundingClientRect().top))]?.id || "");
    };
    // A fresh arrival has just been noted and a landing scrolls, so only a return is looked at without waiting for a movement: measuring costs a phone.
    let timer = wasReturnedEntry() ? setTimeout(note, SETTLE) : 0;
    const moved = () => { clearTimeout(timer); timer = setTimeout(note, REST); };
    // A refresh is a return to the same step: the site's own memory of the place (useReturnPlace) finds the line, also when the address names another passage.
    const leave = () => { clearTimeout(timer); note(); if (historyEntryKey() === step) departEntry(step, window.scrollY); };
    addEventListener("scroll", moved, { passive: true }); addEventListener("pagehide", leave);
    return () => { clearTimeout(timer); removeEventListener("scroll", moved); removeEventListener("pagehide", leave); };
  }, [ready, target, entryKey, places]);
}
