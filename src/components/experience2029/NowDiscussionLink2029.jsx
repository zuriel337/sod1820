import React, { useEffect, useState } from "react";
import { resolveNowDiscussionHref } from "../../lib/nowDiscussionLink2029.js";

// Appears only AFTER an existing community thread is verified; until then (and on any failure) it renders nothing and the opened row is untouched.
export default function NowDiscussionLink2029({ model, onOpen }) {
  const [href, setHref] = useState(null);
  useEffect(() => {
    let active = true;
    setHref(null);
    // After the opened row has painted: the check never stands in front of opening the item.
    const run = () => resolveNowDiscussionHref(model).then(found => { if (active) setHref(found); }, () => {});
    const idle = typeof window !== "undefined" && window.requestIdleCallback;
    const handle = idle ? window.requestIdleCallback(run, { timeout: 800 }) : setTimeout(run, 0);
    return () => { active = false; if (idle) window.cancelIdleCallback?.(handle); else clearTimeout(handle); };
  }, [model.id]);
  if (!href) return null;
  return <a className="r29-btn sod29-action" href={href} data-now-action="community-discussion"
    onClick={event => {
      if (!onOpen || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault(); onOpen(href);
    }}>לדיון בקהילה</a>;
}
