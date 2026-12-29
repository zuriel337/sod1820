import React, { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { ENTRY_METHODS_LEARNING_HREF, LEARN_SCOPE } from "../../lib/entryLearn2029.js";
import "./learnMark2029.css";

// ONE page-help action for the whole site (ZURIEL 26.11.2026): "? מה זה?", a quiet 44px text button at the inline-end corner of the page's opening, opening one
// disclosure that closes with Escape or "סגירת ההסבר" and returns focus to the button. The Hall intro (RoyalIntro2029) uses the same label and box. It explains the PAGE
// only; "why is this finding shown" is a different action (the inline "למה?" / ⓘ beside the finding) and never uses this button.
// `actions={false}` leaves out the way to the methods: beside the name of a room (RoomHelp.jsx) it is offered only where methods are the subject.
export const PAGE_HELP_LABEL = "מה זה?";
export const MethodsLearningLink = React.lazy(() => import("./MethodsLearningLink2029.jsx"));

export default function LearnMark2029({
  scope = LEARN_SCOPE.CONCEPT,
  label = "איך זה עובד?",
  compact = false,
  prominent = false,
  children = null,
  actions = null,
  onOpen = null,
  onDismiss = null,
  onStillUnclear = null,
  ariaLabel = null,
  className = "",
}) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const trigger = useRef(null);
  const panel = useRef(null);
  const onSurface = scope === LEARN_SCOPE.SURFACE;
  // Screen-level help has a short visible name and full accessible context.
  // Inline concept help keeps its existing icon-only compact variant.
  const showLabel = !compact || onSurface;
  const visibleLabel = onSurface ? PAGE_HELP_LABEL : label;
  const context = ariaLabel || label;
  const accessibleLabel = showLabel && visibleLabel !== context ? `${visibleLabel} — ${context}` : context;

  const close = () => { setOpen(false); trigger.current?.focus(); };
  // The panel stays whole on screen wherever the button sits (the corner differs by page and by direction): shift it back inside the viewport, 8px from each edge.
  useLayoutEffect(() => {
    const node = panel.current;
    if (!open || !node) return;
    node.style.translate = "";
    const box = node.getBoundingClientRect(), edge = document.documentElement.clientWidth - 8;
    const shift = box.left < 8 ? 8 - box.left : box.right > edge ? edge - box.right : 0;
    if (shift) node.style.translate = `${shift}px`;
  }, [open]);
  useEffect(() => {
    if (!open || !onSurface) return undefined;
    const onKey = event => { if (event.key === "Escape") { event.stopPropagation(); close(); } };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);
  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next) onOpen?.();
  };

  return <div
    className={[
      "sod29-learn-mark",
      `scope-${scope}`,
      compact ? "is-compact" : "",
      showLabel ? "has-visible-label" : "",
      prominent ? "is-prominent" : "",
      open ? "is-open" : "",
      className,
    ].filter(Boolean).join(" ")}
    data-learn-scope={scope}
  >
    <button
      ref={trigger}
      type="button"
      className="sod29-learn-mark-trigger"
      onClick={toggle}
      aria-expanded={open}
      aria-controls={panelId}
      aria-label={accessibleLabel}
      style={onSurface ? { gap: 4 } : undefined}
    >
      <span className="sod29-learn-mark-symbol" aria-hidden="true">?</span>
      {showLabel ? <span className="sod29-learn-mark-label">{visibleLabel}</span> : null}
    </button>
    {open ? <div id={panelId} ref={panel} className="sod29-learn-mark-disclosure">
      <div className="sod29-learn-mark-copy">{children}</div>
      {actions ?? onSurface ? <div className="sod29-learn-mark-actions">
        {actions}
        {onSurface ? <React.Suspense fallback={null}><MethodsLearningLink href={ENTRY_METHODS_LEARNING_HREF} /></React.Suspense> : null}
      </div> : null}
      {onSurface ? <button className="r29-btn is-quiet sod29-learn-mark-close" type="button" onClick={close}>סגירת ההסבר</button> : null}
      {onStillUnclear ? <button className="sod29-learn-mark-help" type="button" onClick={onStillUnclear}><span aria-hidden="true">!</span><span>עדיין לא ברור?</span></button> : null}
      {onDismiss ? <button className="sod29-learn-mark-dismiss" type="button" onClick={() => { setOpen(false); onDismiss(); }}>לא עכשיו</button> : null}
    </div> : null}
  </div>;
}
