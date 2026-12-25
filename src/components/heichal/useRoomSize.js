// The page is the only thing that scrolls (ZURIEL 25.12.2026: "it is cut in the middle of the page"). A room of the Hall is its own isolated document
// (royal337/heichal-lab.html), so it says how tall it is and the page gives it that height; the page answers which part of it is in sight, and a window of the
// room opens there. Only two bounded numbers pass each way.
import { useEffect, useLayoutEffect, useRef, useState } from "react";

const LEFT = new Map(); // how tall each room stood, so that a way back lands on the same place before the document has arrived
const size = n => Number.isSafeInteger(n) && n >= 0 && n <= 60000;

/** `frame` is the ref of the iframe and `room` the name of what stands in it. Returns { height, stands }: the height to give it, and whether it has told one yet. */
export default function useRoomSize(frame, room) {
  const [height, setHeight] = useState(() => LEFT.get(room) || 0), [stands, setStands] = useState(false), now = useRef(room); now.current = room;
  useLayoutEffect(() => { setHeight(was => LEFT.get(room) || was); }, [room]);
  useEffect(() => {
    let wait = 0;
    // The bar at the head and the line of doors at the foot cover the page; between them is what the reader sees.
    const cover = () => { const css = getComputedStyle(frame.current); return [parseFloat(css.scrollMarginTop) || 0, parseFloat(css.scrollMarginBottom) || 0]; };
    const sight = () => { wait = 0; const el = frame.current; if (!el?.contentWindow) return; const [head, foot] = cover(), top = Math.max(0, Math.round(head - el.getBoundingClientRect().top)), seen = Math.max(320, Math.round(window.innerHeight - head - foot)); el.contentWindow.postMessage({ kind: "hall-view", top, height: seen }, "*"); };
    const look = () => { wait ||= requestAnimationFrame(sight); };
    const hear = event => {
      const el = frame.current, msg = event.data; if (!el || event.source !== el.contentWindow || event.origin !== "null") return;
      if (msg?.kind === "hall-height" && size(msg.height) && msg.height >= 120) { LEFT.set(now.current, msg.height); setHeight(msg.height); setStands(true); look(); }
      else if (msg?.kind === "hall-show" && size(msg.top) && size(msg.bottom)) {
        const [head, foot] = cover(), at = el.getBoundingClientRect().top, top = at + msg.top - head, over = at + msg.bottom - (window.innerHeight - foot), by = msg.start || top < 0 ? top : over > 0 ? Math.min(top, over) : 0;
        if (Math.abs(by) > 2) window.scrollBy({ top: by, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      }
    };
    window.addEventListener("message", hear); window.addEventListener("scroll", look, { passive: true }); window.addEventListener("resize", look); look();
    return () => { cancelAnimationFrame(wait); window.removeEventListener("message", hear); window.removeEventListener("scroll", look); window.removeEventListener("resize", look); };
  }, [frame]);
  return { height, stands, again: setStands };
}
