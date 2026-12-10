import React, { lazy, Suspense, useState } from "react";
import { messageLinkPreviews, splitMessageLinks } from "../../lib/community/messageLinks.js";
import { avatarThumb } from "../../lib/avatar.js";

// Images attached to a public message or reply are shown by default, also while the text is collapsed: «קריאת ההודעה המלאה»
// expands the text only and is never a gate to the picture. The picture is centered and shown whole (contain: no crop, no distortion),
// a small rendition of the public Storage image is requested (avatarThumb: the existing render endpoint), loading is lazy, and a press opens
// the existing Lightbox (loaded only then). Several images share one compact strip.
const Lightbox = lazy(() => import("../Lightbox.jsx"));

// The same bounded, de-duplicated link list the message body uses (at most three links in all), images only.
export function communityMessageImages(text) {
  return messageLinkPreviews(splitMessageLinks(String(text || ""))).filter(link => link.kind === "image");
}

function MediaItem({ link, index, count, onOpen }) {
  const [stage, setStage] = useState(0);   // 0 = small rendition, 1 = the stored file itself, 2 = could not load
  const [loaded, setLoaded] = useState(false);
  const label = count > 1 ? `הגדלת תמונה ${index + 1} מתוך ${count}` : "הגדלת התמונה המצורפת";
  if (stage === 2) return <a className="sod29-community-media-failed" role="status" href={link.href} target="_blank" rel="noopener noreferrer">התמונה לא נטענה. אפשר לפתוח אותה בקישור ↗</a>;
  const src = stage === 0 ? avatarThumb(link.href, count > 1 ? 480 : 720, 72) : link.href;
  return <button type="button" className={`sod29-community-media-item${loaded ? "" : " is-loading"}`} aria-label={label} title={label} onClick={() => onOpen(index)}>
    <img src={src} alt="תמונה שצורפה להודעה" loading="lazy" decoding="async" referrerPolicy="no-referrer"
      onLoad={() => setLoaded(true)} onError={() => setStage(current => (current === 0 && src !== link.href ? 1 : 2))} />
  </button>;
}

export default function CommunityMessageImages2029({ text }) {
  const images = communityMessageImages(text);
  const [open, setOpen] = useState(null);
  if (!images.length) return null;
  const lightboxImages = images.map((link, index) => ({ id: `community-${index}`, name: "תמונה שצורפה להודעה", image_url: link.href, thumb_url: avatarThumb(link.href, 480, 72) }));
  return <>
    <div className="sod29-community-media" data-count={images.length} aria-label={images.length > 1 ? "תמונות שצורפו להודעה" : "תמונה שצורפה להודעה"}>
      {images.map((link, index) => <MediaItem key={link.key} link={link} index={index} count={images.length} onOpen={setOpen} />)}
    </div>
    {open !== null ? <Suspense fallback={null}><Lightbox images={lightboxImages} initialIndex={open} onClose={() => setOpen(null)} /></Suspense> : null}
  </>;
}
