// Same native document for any valid historical gallery ID. URLs are
// locators, never permission to render the listed row without public re-admission.
export function gallerySourceHref2029(wpGalleryId, galleryImageId = null) {
  if (!Number.isSafeInteger(wpGalleryId) || wpGalleryId < 1) return null;
  const base = `/world?view=gallery&gallery=${wpGalleryId}`;
  if (galleryImageId == null) return base;
  if (typeof galleryImageId !== "string" || !/^[a-f0-9]{8}-[a-f0-9]{4}-[1-5][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(galleryImageId)) return null;
  return `${base}&image=${encodeURIComponent(galleryImageId)}#gallery-source-${galleryImageId}`;
}
