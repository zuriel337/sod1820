import { useEffect } from "react";
import { privacyStamp } from "../privacyHold.js";

// A room reports what the person opened. Nothing loads or leaves unless they joined the live stream, and a quick
// pass through a page (under a second and a half) reports nothing.
export function useLiveShare2029(action, value) {
  useEffect(() => {
    if (!value) return undefined;
    const since = privacyStamp();
    const timer = setTimeout(() => {
      try { if (localStorage.getItem("sod-live-join") !== "1") return; } catch { return; }
      import("./liveParticipation2029.js").then(live => live.shareOpen(action, value, since)).catch(() => {});
    }, 1500);
    return () => clearTimeout(timer);
  }, [action, value]);
}
