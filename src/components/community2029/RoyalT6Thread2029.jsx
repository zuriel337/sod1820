// Royal Community tour v6 — the full thread, opened from the stream (337, 24.12.2026). PREVIEW ONLY.
// A dialog over the same list: nothing under it is unmounted, so closing returns to exactly the same place (scroll, focus, opened items).
// Every message is the same LiveMessage the stream and the chat use; every reply names the message it answers only where the source proved it.
import React, { useEffect, useRef } from "react";
import { Msg6, ThreadHead6 } from "./RoyalT6Parts2029.jsx";
import { dayKey, dayLabel } from "../../lib/community/communityRoyal2029.js";
import WaitingLine from "../WaitingLine.jsx";

export default function Thread6({ unit, note = null, onClose, returnTo, restoreY }) {
  const panel = useRef(null), closeBtn = useRef(null);
  // The effect runs once per opening: the latest callbacks are read through refs, so a changed callback never closes or re-locks the sheet.
  const api = useRef({ onClose, returnTo, restoreY });
  api.current = { onClose, returnTo, restoreY };
  useEffect(() => {
    const onClose = () => api.current.onClose();
    const opener = document.activeElement;
    // No overflow lock on the page (it shifts the scroll position): the sheet stops the wheel and touch outside its own panel instead.
    const sheet = panel.current?.parentElement;
    const stop = e => { if (!panel.current?.contains(e.target)) e.preventDefault(); };
    sheet?.addEventListener("wheel", stop, { passive: false });
    sheet?.addEventListener("touchmove", stop, { passive: false });
    closeBtn.current?.focus({ preventScroll: true });
    const key = e => {
      if (e.key === "Escape") { e.preventDefault(); onClose(); return; }
      if (e.key !== "Tab" || !panel.current) return;
      const f = [...panel.current.querySelectorAll("a[href],button:not([disabled]),[tabindex]:not([tabindex='-1']),audio[controls],video[controls]")].filter(el => el.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("keydown", key);
      sheet?.removeEventListener("wheel", stop);
      sheet?.removeEventListener("touchmove", stop);
      // back to exactly the place it was opened from: the scroll it had, and the opener (or the thread's own row when it was opened by a link)
      const target = (opener && opener.isConnected && opener !== document.body ? opener : api.current.returnTo?.()) || null;
      const spot = api.current.restoreY?.();
      if (target) target.focus?.({ preventScroll: true });
      // Anchor on the thread's own row, not on a number: pictures that load meanwhile cannot move the reader away from it.
      if (spot) { const go = () => { const el = document.getElementById(spot.id); if (el) { const d = el.getBoundingClientRect().top - spot.top; if (Math.abs(d) > 1) window.scrollBy(0, d); } }; requestAnimationFrame(go); [90, 260, 600].forEach(t => setTimeout(go, t)); }
      else if (target) { const r = target.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) target.scrollIntoView({ block: "center" }); }
    };
  }, []);
  let lastDay = null;
  // Inside the page (the royal frame's own tokens), clear of the frame's crown bar above and its bottom bar below.
  return <div className="t6-sheet" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
    <div className="t6-panel" ref={panel} role="dialog" aria-modal="true" aria-labelledby={"t6-th-" + unit.id} data-source={unit.source}>
      <header className="t6-panelhead">
        <div>
          <ThreadHead6 unit={unit} />
          <h2 id={"t6-th-" + unit.id} dir="auto">{unit.subject || (unit.source === "chat" ? "שיחה בקהילה" : "שרשור")}</h2>
          <p className="t6-writers">{unit.writers.join(" · ")}</p>
        </div>
        <button ref={closeBtn} type="button" className="t6-close" onClick={onClose} aria-label="סגירת השרשור וחזרה לזרם">חזרה לזרם</button>
      </header>
      {note && <p className="t6-threadnote" role="status" data-state={note.status}>{note.status === "loading" ? <WaitingLine as="span" role={undefined}>טוענים את המשך השרשור…</WaitingLine> : note.status === "partial" ? "לא כל השרשור נטען. הטעינה נעצרה כדי לא להעמיס; אפשר לפתוח שוב מאוחר יותר." : ""}</p>}
      <div className="t6-spine" data-draw>
        {unit.msgs.map((item, i) => {
          const d = dayKey(item.msg.at), head = d !== lastDay; lastDay = d;
          return <React.Fragment key={item.msg.id}>
            {head && <h3 className="t6-day"><span>{dayLabel(d)}</span></h3>}
            <Msg6 unit={unit} item={item} index={i} />
          </React.Fragment>;
        })}
      </div>
    </div>
  </div>;
}
