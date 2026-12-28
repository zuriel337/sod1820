import React, { useRef } from "react";
import { createPortal } from "react-dom";
import useRoyalDialog2029 from "../../lib/useRoyalDialog2029.js";
import "./royal2029.css";

// THE dialog of the Royal layer (Design V2 §14.13, ZURIEL 25.11.2026): one behaviour for every sheet, not only one look. `.r29-sheet` in royal2029.css draws it.
//   · role="dialog", aria-modal, labelled by its one title (titleId);
//   · closes on Escape, on a press on the backdrop, and through the content's own close/primary button (onClose);
//   · focus moves in on open, stays inside (Tab and Shift+Tab wrap), and returns to the opener on close;
//   · the page behind does not scroll while it is open.
// The keyboard, focus and scroll live in useRoyalDialog2029, shared with the dialogs that keep their own look.
export default function RoyalSheet2029({ titleId, onClose, children, "data-sheet": sheet }) {
  const ref = useRef(null);
  useRoyalDialog2029(ref, { onClose });
  return createPortal(<div className="r29 r29-sheet-backdrop" onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
    <section ref={ref} tabIndex={-1} className="r29-sheet" role="dialog" aria-modal="true" aria-labelledby={titleId} data-sheet={sheet}>{children}</section>
  </div>, document.querySelector(".sod29-root") || document.body);
}
