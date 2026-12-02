import React, { useEffect, useRef, Suspense } from "react";

const SharedNowDetail = React.lazy(() => import("./NowPublications2029.jsx").then(module => ({ default: module.NowRowDetail2029 })));

export default function StoryViewerOnDemand2029({ model, entry, onClose, ...props }) {
  const dialog = useRef(null);
  useEffect(() => {
    const node = dialog.current;
    const previous = document.activeElement;
    node.showModal();
    return () => { node.close(); previous?.focus(); };
  }, []);
  return <dialog ref={dialog} aria-label="סטורי אור הגאולה" onCancel={event => { event.preventDefault(); onClose(); }}>
    <header><strong>{model.title}</strong><button className="sod29-action" type="button" onClick={onClose}>סגירה</button></header>
    <Suspense fallback={<p role="status">טוען את הסטורי…</p>}>
      <SharedNowDetail {...props} model={model} playbackEntry={entry} />
    </Suspense>
  </dialog>;
}
