import React, { useState } from "react";

// The public saved picture is shown whole. No-crop law: no focused projection that trims its edges.
export default function ElsSavedPoster2029({ src, alt, className, onError, eager = false }) {
  const [failed, setFailed] = useState(null);
  if (failed === src) return null;
  return <img className={className} src={src} alt={alt} loading={eager ? "eager" : "lazy"}
    decoding="async" fetchPriority={eager ? "high" : undefined} referrerPolicy="no-referrer" onError={event => { setFailed(src); onError?.(event); }} />;
}
