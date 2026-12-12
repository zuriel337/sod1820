import React, { useRef, useState } from "react";

// Keep the public saved file as the source. The focused projection is derived
// only for display and never modifies the stored object or opens the engine.
const focused = new Map();

export default function ElsSavedPoster2029({ src, alt, className, onError, eager = false }) {
  const [result, setResult] = useState(null);
  const current = useRef(src);
  current.current = src;
  const preview = (result?.src === src && result.image) || focused.get(src);
  const [failed, setFailed] = useState(null);
  if (failed === src) return null;
  return <img className={className} src={preview || src} alt={alt} loading={eager ? "eager" : "lazy"}
    decoding="async" fetchPriority={eager ? "high" : undefined} referrerPolicy="no-referrer" onError={event => { setFailed(src); onError?.(event); }}
    onLoad={event => {
      if (!src || src.startsWith("data:") || preview || focused.has(src)) return;
      const { naturalWidth, naturalHeight } = event.currentTarget;
      if (Math.max(naturalWidth, naturalHeight) < 1100) return;
      import("./elsSavedPosterFocus2029.js").then(({ focusSavedElsPoster }) => focusSavedElsPoster(src)).then(image => {
        if (focused.size >= 12) focused.delete(focused.keys().next().value);
        focused.set(src, image);
        if (image && current.current === src) setResult({ src, image });
      }).catch(() => {});
    }} />;
}
