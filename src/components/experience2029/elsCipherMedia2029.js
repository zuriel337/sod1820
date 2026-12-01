import { thumb } from "../../lib/img.js";

// Approved review images already drawn from these public, verified occurrences.
// Visibility and placement still come exclusively from the library reader.
const reviewedStripImages = import.meta.env.VITE_ELS_MATRIX_FIRST_REVIEW === "true" ? {
  "9e193d77-6e62-465b-8a50-0d16fc0eba7f": new URL("./media/els-reviewed-7018.webp", import.meta.url).href,
  "6784079e-976c-484a-a609-98f14b1d96ae": new URL("./media/els-reviewed-72.webp", import.meta.url).href,
  "715afb95-e30f-41bf-8f8b-80bfba1fe9c5": new URL("./media/els-reviewed-4772.webp", import.meta.url).href,
} : {};

export function cipherMediaPreview(row, width) {
  if (row?.visibility !== "public") return null;
  const review = row.status === "published" ? reviewedStripImages[row.id] : null;
  return thumb(row.saved_shape || row.positions?.shapeUrl || row.image_url, width) || review || null;
}
