import { useEffect, useRef } from "react";

// THE behaviour of a dialog (Design V2 §14.13): RoyalSheet2029 uses it, and so does a dialog that keeps a look of its own.
//   · focus moves in on open, stays inside (Tab and Shift+Tab wrap), and returns to the opener on close;
//   · Escape closes the newest open dialog only; the page behind does not scroll while one is open.
// The handlers are read when a key is pressed, so a new onClose on every render never moves the focus.
const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
const dialogs = [];
let pageOverflow = "";
const focus = target => { if (target?.isConnected) target.focus({ preventScroll: true }); };

export default function useRoyalDialog2029(ref, { open = true, onClose, first, opener } = {}) {
  const now = useRef(null);
  now.current = { onClose, first, opener };
  useEffect(() => {
    if (!open) return undefined;
    const me = {}, before = document.activeElement, html = document.documentElement;
    if (!dialogs.length) { pageOverflow = html.style.overflow; html.style.overflow = "hidden"; }
    dialogs.push(me);
    const items = () => [...(ref.current?.querySelectorAll(FOCUSABLE) || [])].filter(item => item.getClientRects().length);
    focus(now.current.first?.current || items()[0] || ref.current);
    const onKey = event => {
      if (dialogs.at(-1) !== me || !ref.current) return;
      const above = document.activeElement?.closest?.('[aria-modal="true"]');
      if (above && above !== ref.current) return; // another window, with keys of its own, stands above this one
      if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); now.current.onClose?.(); return; }
      if (event.key !== "Tab") return;
      const all = items(), at = document.activeElement, inside = ref.current.contains(at) && at !== ref.current;
      const edge = event.shiftKey ? all[0] : all.at(-1);
      if (inside && at !== edge) return;
      event.preventDefault();
      focus((event.shiftKey ? all.at(-1) : all[0]) || ref.current);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      dialogs.splice(dialogs.indexOf(me), 1);
      if (!dialogs.length) html.style.overflow = pageOverflow;
      focus(now.current.opener?.current || before);
    };
  }, [open, ref]);
}
