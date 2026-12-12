// One descriptor inside the existing RLS-protected positions. Never treat an
// arbitrary URL, an SVG, or a legacy screenshot as a generated inline asset.
export const MATRIX_IMAGE_VERSION = 1;
export const MAX_INLINE_LENGTH = 48000;

// Card lists project scalar metadata only. An inline asset stays on its RLS row.
export const MATRIX_IMAGE_FIELDS = "saved_image_status:positions->matrixImage->>status,saved_image_version:positions->matrixImage->version,saved_image_at:positions->matrixImage->>generatedAt";

export function deferredMatrixImage(row) {
  if (row?.saved_shape || row?.saved_image_status !== "ready" || row.saved_image_version !== MATRIX_IMAGE_VERSION) return null;
  return row.saved_image_at || row.created_at || null;
}

export function inlineMatrixImage(value) {
  return typeof value === "string" && value.length <= MAX_INLINE_LENGTH
    && /^data:image\/(?:webp;base64,UklGR|jpeg;base64,\/9j\/)[a-zA-Z0-9+/]+={0,2}$/.test(value) ? value : null;
}

export function savedMatrixImage(row) {
  const stored = row?.positions?.matrixImage || row?.saved_matrix_image;
  if (stored?.version !== MATRIX_IMAGE_VERSION) return { status: "not_created" };
  const inline = inlineMatrixImage(stored.inline);
  const url = row?.saved_shape || row?.positions?.shapeUrl;
  if (stored.status !== "ready" || !(inline || url)) return { status: "failed" };
  return { status: "ready", version: stored.version, generatedAt: stored.generatedAt || row.created_at, inline, url };
}

// Older page-only saves use positions (except shapeUrl) in their identity.
// Their creation clock comes from the row so retrying the identical save stays idempotent.
export function matrixImageReceipt(media, shapeUrl, { pageOnly = false, budget = MAX_INLINE_LENGTH } = {}) {
  let inline = null;
  if (!shapeUrl && budget > 0) {
    try { inline = inlineMatrixImage(media?.inline); } catch { /* Canvas encoding failed. Save the matrix anyway. */ }
  }
  const ready = Boolean((media?.shape && shapeUrl) || (inline && inline.length <= budget));
  return {
    version: MATRIX_IMAGE_VERSION, status: ready ? "ready" : "failed",
    ...(!pageOnly && ready ? { generatedAt: new Date().toISOString() } : {}),
    ...(ready && inline ? { inline } : {}),
  };
}
