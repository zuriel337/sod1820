import React, { useState } from "react";
import { thumb } from "../../lib/img.js";
import "./canonicalMediaImage2029.css";

/**
 * Canonical 2029 content-media image.
 * Default policy is preserve-the-whole-image. Cropping must be an explicit future opt-in.
 */
export default function CanonicalMediaImage2029({
  item = null,
  src = null,
  alt = "",
  primary = false,
  thumbnail = false,
  loading = "lazy",
  decoding = undefined,
  fetchPriority = undefined,
  srcSet = undefined,
  sizes = undefined,
  className = "",
}) {
  // Image law (ZURIEL 2.12.2026): a card image is small, so it is a PREPARED small image: the item's ready thumbnail when it has one, otherwise a bounded rendition of its
  // image. It never falls back to the original (a 1,536 px original in a 209 px card cost 143 KB). The original stays whole for the primary image and the reading view.
  const resolvedSrc = src || (
    primary
      ? (item?.imageUrl || item?.thumbUrl || null)
      : (item?.thumbUrl || (item?.imageUrl ? thumb(item.imageUrl, thumbnail ? 160 : 480, 62) : null))
  );
  // Design Contract V2 §8.3: a listed image never stays a broken square. A failed load removes the
  // image (the card keeps its title/text) instead of showing the browser's broken-image glyph.
  const [failedSrc, setFailedSrc] = useState(null);
  if (!resolvedSrc || failedSrc === resolvedSrc) return null;
  // Lazy (below-the-fold) media decodes off the critical path; an eager/priority image keeps the browser default.
  const resolvedDecoding = decoding ?? (loading === "lazy" ? "async" : undefined);
  const resolvedAlt = alt || item?.label || "תמונה";

  return <img
    src={resolvedSrc}
    alt={resolvedAlt}
    loading={loading}
    decoding={resolvedDecoding}
    fetchPriority={fetchPriority}
    srcSet={srcSet}
    sizes={srcSet ? sizes : undefined}
    className={[
      "sod29-canonical-media-image",
      primary ? "is-primary" : "",
      thumbnail ? "is-thumbnail" : "",
      className,
    ].filter(Boolean).join(" ")}
    data-media-fit="preserve-whole-image"
    onError={() => setFailedSrc(resolvedSrc)}
  />;
}
