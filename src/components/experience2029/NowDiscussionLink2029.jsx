import React, { useEffect, useState } from "react";
import { resolveNowDiscussionHref } from "../../lib/nowDiscussionLink2029.js";

// The way from an opened row to the community (ZURIEL 25.12.2026): "לדיון בקהילה" only when an existing thread of this very message was verified; otherwise the
// plain "לקהילה", which promises no discussion. Until the check answers nothing is drawn and the opened row is untouched.
const COMMUNITY = "/community/chat";
export default function NowDiscussionLink2029({ model, onOpen }) {
  const [href, setHref] = useState(null);
  useEffect(() => {
    let active = true;
    setHref(null);
    // After the opened row has painted: the check never stands in front of opening the item.
    const run = () => resolveNowDiscussionHref(model).then(found => { if (active) setHref(found || COMMUNITY); }, () => { if (active) setHref(COMMUNITY); });
    const idle = typeof window !== "undefined" && window.requestIdleCallback;
    const handle = idle ? window.requestIdleCallback(run, { timeout: 800 }) : setTimeout(run, 0);
    return () => { active = false; if (idle) window.cancelIdleCallback?.(handle); else clearTimeout(handle); };
  }, [model.id]);
  if (!href) return null;
  return <a className="r29-btn sod29-action" href={href} data-now-action={href === COMMUNITY ? "community" : "community-discussion"}
    onClick={event => {
      if (!onOpen || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault(); onOpen(href);
    }}>{href === COMMUNITY ? "לקהילה" : "לדיון בקהילה"}</a>;
}
