import React, { useRef, useState } from "react";

export default function ElsFindingOrder2029({ findings, selected, editable, onSelect, onMove, onRemove, onUndo }) {
  const list = useRef(null);
  const undo = useRef(null);
  const pointer = useRef(null);
  const [drag, setDrag] = useState(null);
  const targetAt = event => {
    const item = document.elementFromPoint(event.clientX, event.clientY)?.closest("[data-els-order-term]");
    return list.current?.contains(item) ? item.dataset.elsOrderTerm : null;
  };
  const endDrag = () => { pointer.current = null; setDrag(null); };
  const remove = label => {
    onRemove(label);
    requestAnimationFrame(() => undo.current?.focus({ preventScroll: true }));
  };

  return <div className={editable ? "els29-finding-order" : undefined}>
    {findings.length > 0 ? <div ref={list} className={`els29-axis-words els29-axis-findings${editable ? " is-editing" : ""}`}
      role="group" aria-label="ממצאי הצופן לפי סדר ההצגה">
      {findings.map((step, index) => <div className="els29-order-item" key={step.label} data-els-order-term={step.label}
        data-drag-state={drag?.label === step.label ? "source" : drag?.target === step.label ? "target" : undefined}
        onKeyDown={editable ? event => {
          if (event.key !== "Delete") return;
          event.preventDefault();
          remove(step.label);
        } : undefined}>
        {editable ? <button type="button" className="r29-btn is-quiet els29-order-handle" data-els-control="move_presentation_finding"
          aria-label={`שנה את סדר ${step.label} בהצגה`} title="גרירה או חיצי המקלדת"
          onPointerDown={event => {
            if (!event.isPrimary || event.button !== 0) return;
            pointer.current = { id: event.pointerId, label: step.label };
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={event => {
            if (pointer.current?.id !== event.pointerId) return;
            setDrag({ label: step.label, target: targetAt(event) });
          }}
          onPointerUp={event => {
            if (pointer.current?.id !== event.pointerId) return;
            const target = targetAt(event);
            if (target && target !== step.label) onMove(step.label, target);
            endDrag();
          }}
          onPointerCancel={endDrag} onLostPointerCapture={endDrag}
          onKeyDown={event => {
            const delta = { ArrowUp: -1, ArrowRight: -1, ArrowDown: 1, ArrowLeft: 1 }[event.key];
            if (!delta) return;
            event.preventDefault();
            const target = findings[index + delta];
            if (target) onMove(step.label, target.label);
          }}><span aria-hidden="true">⠿</span></button> : null}
        <button type="button" className="r29-btn is-quiet" aria-pressed={selected === step.label}
          onClick={() => onSelect(step)}>{step.label}</button>
        {editable ? <button type="button" className="r29-btn is-quiet els29-order-remove" data-els-control="omit_presentation_finding"
          aria-label={`הסר את ${step.label} מההצגה`} onClick={() => remove(step.label)}><span aria-hidden="true">×</span></button> : null}
      </div>)}
    </div> : null}
    {editable && onUndo ? <div className="els29-order-undo">
      <span role="status">סדר ההצגה עודכן</span>
      <button ref={undo} type="button" className="r29-btn is-quiet" data-els-control="undo_presentation_edit" onClick={onUndo}>בטל שינוי</button>
    </div> : null}
  </div>;
}
