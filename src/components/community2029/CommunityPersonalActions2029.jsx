import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../lib/AuthContext.jsx";
import { getNotificationPrefs } from "../../lib/supabase.js";
import { watchToggle } from "../../lib/commandCenter.js";
import { makeEntity } from "../../lib/research/entity.js";
import PersonalSaveButton2029 from "../userCenter/PersonalSaveButton2029.jsx";
import WatchButton from "../WatchButton.jsx";

// These are projections of the existing private library and Follow controller.
// Mount the follow reader only on explicit opening, rather than once per feed row.
const followIO = Object.freeze({ read: getNotificationPrefs, toggle: watchToggle });
export default function CommunityPersonalActions2029({ row, rootId, href }) {
  const auth = useAuth();
  const [open, setOpen] = useState(false);
  const menu = useRef(null);
  const options = useRef(null);
  useLayoutEffect(() => {
    const panel = options.current;
    if (!open || !panel) return undefined;
    const bar = panel.closest(".sod29-root")?.querySelector(".sod29-command-island.is-unified-bar");
    let lift = 0, shift = 0;
    const position = () => {
      const box = panel.getBoundingClientRect();
      // Keep the panel inside the screen horizontally (a row's menu button can sit near the middle; a fixed-width panel then ran off the edge).
      const view = document.documentElement.clientWidth || window.innerWidth, edge = 8;
      const naturalLeft = box.left - shift, naturalRight = box.right - shift;
      let nextShift = 0;
      if (naturalRight > view - edge) nextShift = view - edge - naturalRight;
      if (naturalLeft + nextShift < edge) nextShift = edge - naturalLeft;
      let nextLift = lift;
      const dock = bar?.getBoundingClientRect();
      if (dock) {
        const left = box.left - shift + nextShift, right = box.right - shift + nextShift;
        const overlaps = dock.height > 0 && left < dock.right && right > dock.left && box.top + lift < dock.bottom;
        nextLift = overlaps ? Math.min(Math.max(0, box.bottom + lift - dock.top + 8), Math.max(0, box.top + lift - 8)) : 0;
      }
      if (nextLift === lift && nextShift === shift) return;
      lift = nextLift; shift = nextShift;
      panel.style.translate = `${shift}px -${lift}px`;
    };
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(position);
    resize?.observe(panel);
    if (bar) resize?.observe(bar);
    position();
    window.addEventListener("resize", position);
    window.addEventListener("scroll", position, { passive: true });
    return () => {
      resize?.disconnect();
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", position);
    };
  }, [open]);
  useEffect(() => {
    if (!open) return undefined;
    const close = event => { if (menu.current && !menu.current.contains(event.target)) menu.current.open = false; };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);
  const entity = makeEntity({ type: "contribution", ref: row.id, title: `הודעה של ${row.authorName}`, link: href, metadata: { origin: row.origin, communityThreadId: rootId } });
  return <details ref={menu} className="sod29-community-personal-menu" onToggle={event => setOpen(event.currentTarget.open)} onKeyDown={event => { if (event.key === "Escape") { event.preventDefault(); event.currentTarget.open = false; event.currentTarget.querySelector("summary")?.focus(); } }}>
    <summary aria-label="שמירה ומעקב" title="שמירה ומעקב"><span aria-hidden="true">⋯</span></summary>
    {open ? <div ref={options} className="sod29-community-personal-options">
      {auth.user?.id && auth.verified ? <>
        {/* The same save and follow controls (icon + word, Royal family) as the post and the rest of the site: PersonalSaveButton2029 royal and WatchButton variant 2029 (the one bell glyph). */}
        <div className="sod29-community-personal-icons">
          <PersonalSaveButton2029 entity={entity} royal />
          <WatchButton communityThread topic={`thread:${rootId}`} source="community_thread" label="מעקב" followLabel="עוקב" explainer="עדכון בפעמון כשתתווסף תגובה לשרשור" variant="2029" noPush followIO={followIO} />
        </div>
      </> : <Link className="sod29-community-secondary" to={`/login?returnTo=${encodeURIComponent(href)}`}>כניסה לשמירה ולמעקב</Link>}
    </div> : null}
  </details>;
}
