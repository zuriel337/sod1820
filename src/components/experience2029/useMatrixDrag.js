import { clampZoom } from "../../lib/elsMatrixZoom.js";
import { useRef, useEffect, useLayoutEffect } from "react";

export function useMatrixDrag(scrollRef) {
  const dragRef = useRef({ active: false, moved: false });
  const stopDrag = (event) => {
    const el = scrollRef.current;
    const drag = dragRef.current;
    if (!drag.active) return;
    drag.active = false;
    try { if (el?.hasPointerCapture?.(event.pointerId)) el.releasePointerCapture(event.pointerId); } catch { /* noop */ }
    el?.classList.remove("is-dragging");
    setTimeout(() => { dragRef.current.moved = false; }, 0);
  };

  const onPointerDown = (event) => {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    const el = scrollRef.current;
    if (!el) return;
    dragRef.current = {
      active: true,
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      left: el.scrollLeft,
      top: el.scrollTop,
      moved: false,
    };

  };

  const onPointerMove = (event) => {
    const el = scrollRef.current;
    const drag = dragRef.current;
    if (!el || !drag.active || drag.pointerId !== event.pointerId) return;
    if (event.buttons === 0) { stopDrag(event); return; }
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 4 && !drag.moved) {
      drag.moved = true;
      // Capture only a real drag; capturing pointerdown retargets ordinary letter clicks.
      try { el.setPointerCapture(event.pointerId); } catch { /* noop */ }
      el.classList.add("is-dragging");
    }
    el.scrollLeft = drag.left - dx;
    el.scrollTop = drag.top - dy;
  };

  return { dragRef, onPointerDown, onPointerMove, onPointerUp: stopDrag, onPointerCancel: stopDrag };
}


// The normal and spaced windows are projections of the same occurrence.
// Commit a pinch once, anchoring the same corpus cell under the fingers.
export function useMatrixPinch({scrollRef, dragRef, state, visible, onZoomChange}) {
  const pinchRef = useRef(null), pinchCommitRef = useRef(null), pinchSettledZoom = useRef(null), zoomChangeRef = useRef(onZoomChange);
  zoomChangeRef.current = onZoomChange;
  const currentZoom = clampZoom(Number(state?.ui?.zoom) || 1);
  const zoomRef = useRef(currentZoom);
  zoomRef.current = currentZoom;
  useLayoutEffect(() => {
    const commit = pinchCommitRef.current;
    if (commit && currentZoom !== commit.baseZoom) {
      pinchSettledZoom.current = currentZoom;
      commit.finish();
    }
  }, [currentZoom]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!visible || !el) return undefined;
    const distance = touches => Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY);
    const midpoint = touches => ({
      x: (touches[0].clientX + touches[1].clientX) / 2,
      y: (touches[0].clientY + touches[1].clientY) / 2,
    });
    const clearTransform = grid => {
      grid.style.transform = "";
      grid.style.transformOrigin = "";
      el.classList.remove("is-pinching");
    };
    const start = event => {
      if (event.touches.length !== 2 || state?.verification?.state !== "MATCH" || pinchCommitRef.current) return;
      const startDistance = distance(event.touches);
      const grid = el.querySelector(".els29-native-matrix");
      if (!grid || !startDistance) return;
      event.preventDefault();
      const initial = midpoint(event.touches);
      const cell = document.elementFromPoint(initial.x, initial.y)?.closest("[data-els-index]");
      const anchor = cell && grid.contains(cell) ? cell : grid;
      const rect = anchor.getBoundingClientRect(), gridRect = grid.getBoundingClientRect();
      const baseZoom = zoomRef.current;
      grid.style.transformOrigin = `${initial.x - gridRect.left}px ${initial.y - gridRect.top}px`;
      pinchRef.current = { grid, anchor, initial, target: initial, startDistance, baseZoom, liveZoom: baseZoom,
        x: (initial.x - rect.left) / rect.width, y: (initial.y - rect.top) / rect.height };
      dragRef.current.moved = true;
      el.classList.add("is-pinching");
    };
    const move = event => {
      const pinch = pinchRef.current;
      if (!pinch || event.touches.length !== 2) return;
      event.preventDefault();
      pinch.liveZoom = clampZoom(pinch.baseZoom * distance(event.touches) / pinch.startDistance);
      pinch.target = midpoint(event.touches);
      const { initial, target, liveZoom, baseZoom } = pinch;
      pinch.grid.style.transform = `translate(${target.x - initial.x}px, ${target.y - initial.y}px) scale(${liveZoom / baseZoom})`;
    };
    const finish = event => {
      const pinch = pinchRef.current;
      if (!pinch || event.touches?.length >= 2) return;
      pinchRef.current = null;
      dragRef.current.suppressClickUntil = Date.now() + 400;
      const settle = () => {
        clearTimeout(pinchCommitRef.current?.timer);
        pinchCommitRef.current = null;
        clearTransform(pinch.grid);
        if (!pinch.anchor.isConnected || event.type === "touchcancel") return;
        const rect = pinch.anchor.getBoundingClientRect();
        el.scrollBy({ left: rect.left + rect.width * pinch.x - pinch.target.x,
          top: rect.top + rect.height * pinch.y - pinch.target.y, behavior: "instant" });
      };
      if (event.type !== "touchcancel" && Math.abs(pinch.liveZoom - pinch.baseZoom) > 0.03) {
        pinchCommitRef.current = { baseZoom: pinch.baseZoom, finish: settle, timer: setTimeout(settle, 1200) };
        zoomChangeRef.current?.(pinch.liveZoom);
      } else settle();
      window.setTimeout(() => { dragRef.current.moved = false; }, 400);
    };
    el.addEventListener("touchstart", start, { passive: false });el.addEventListener("touchmove", move, { passive: false });
    el.addEventListener("touchend", finish, { passive: false });el.addEventListener("touchcancel", finish, { passive: false });
    return () => { el.removeEventListener("touchstart", start);el.removeEventListener("touchmove", move);el.removeEventListener("touchend", finish);el.removeEventListener("touchcancel", finish);
      clearTimeout(pinchCommitRef.current?.timer);
      pinchCommitRef.current = null;
      const grid = el.querySelector(".els29-native-matrix");
      if (grid) clearTransform(grid);
      pinchRef.current = null;
    };
  }, [visible, state?.axis?.hitId, state?.verification?.state]);

  return { currentZoom, pinchCommitRef, pinchSettledZoom };
}
