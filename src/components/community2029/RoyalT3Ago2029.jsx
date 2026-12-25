// Relative publication time for the Royal Community (337, 24.12.2026): "לפני 5 דקות", "לפני שעתיים", "לפני 3 ימים", "לפני חודש", "לפני שנה".
// It renews itself once every 30 seconds through one shared timer. A click opens the exact time of publication, and, only when it differs, the time of the original event.
import React, { useState, useSyncExternalStore } from "react";
import { relTime, exactTime, exactDay, differs } from "../../lib/community/communityRoyalTour3.js";

let tick = Date.now();
const subs = new Set();
let timer = null;
const subscribe = cb => {
  subs.add(cb);
  if (!timer) { tick = Date.now(); timer = setInterval(() => { tick = Date.now(); subs.forEach(f => f()); }, 30000); }
  return () => { subs.delete(cb); if (!subs.size && timer) { clearInterval(timer); timer = null; } };
};
export const useNow = () => useSyncExternalStore(subscribe, () => tick, () => tick);

export function Ago({ iso, occurred = null }) {
  const now = useNow();
  const [open, setOpen] = useState(false);
  if (!Number.isFinite(Date.parse(iso))) return null;
  return <span className="rt-agowrap">
    <button type="button" className="rt-ago" aria-expanded={open} onClick={() => setOpen(v => !v)}><time dateTime={iso}>{relTime(iso, now)}</time></button>
    {open && <span className="rt-agoexact" role="status">פורסם {exactTime(iso)}{differs(iso, occurred) && <> · האירוע המקורי {exactDay(occurred)}</>}</span>}
  </span>;
}
