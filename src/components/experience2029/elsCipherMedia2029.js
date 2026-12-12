import { deferredMatrixImage, inlineMatrixImage, savedMatrixImage } from "../../lib/elsMatrixImage.js";
import { thumb } from "../../lib/img.js";
import { publicNowMediaHref } from "../../lib/research/systemFeedPublicSources2029.js";

// Approved review images already drawn from these public, verified occurrences.
// Visibility and placement still come exclusively from the library reader.
const reviewedStripImages = import.meta.env.VITE_ELS_MATRIX_FIRST_REVIEW === "true" ? {
  "9e193d77-6e62-465b-8a50-0d16fc0eba7f": new URL("./media/els-reviewed-7018.webp", import.meta.url).href,
  "6784079e-976c-484a-a609-98f14b1d96ae": new URL("./media/els-reviewed-72.webp", import.meta.url).href,
  "715afb95-e30f-41bf-8f8b-80bfba1fe9c5": new URL("./media/els-reviewed-4772.webp", import.meta.url).href,
} : {};

// Only simultaneous reads are shared. No image survives here after completion.
// The public surface uses its anonymous reader even for a signed-in viewer.
const pending = new Map();

export function deferredCipherKey(row) {
  const at = row?.deferredImageAt || deferredMatrixImage(row);
  if (!row?.id || !at || row.saved_shape) return null;
  const published = row.visibility === "public" && row.status === "published";
  if (!published && (!row.owner_user_id || !["private", "public"].includes(row.visibility))) return null;
  return JSON.stringify([row.id, row.visibility, published ? null : row.owner_user_id, at]);
}

export function readDeferredCipherImage(key) {
  if (pending.has(key)) return pending.get(key);
  const request = (async () => {
    const [id, visibility, owner, at] = JSON.parse(key);
    const client = owner ? (await import("../../lib/supabase.js")).supabase
      : (await import("../../lib/research/researchViewMode.js")).getPublicResearchClient();
    const query = client.from("els_records").select("created_at,saved_matrix_image:positions->matrixImage")
      .eq("id", id).eq("visibility", visibility);
    const { data, error } = await (owner ? query.eq("owner_user_id", owner) : query.eq("status", "published")).maybeSingle();
    const asset = !error && savedMatrixImage(data);
    return asset?.generatedAt === at ? asset.inline : null;
  })().finally(() => pending.delete(key));
  pending.set(key, request);
  return request;
}

export function cipherMediaPreview(row, width) {
  const generated = savedMatrixImage(row);
  if (row?.visibility === "private") return generated.inline || null;
  if (row?.visibility !== "public") return null;
  const embedded = generated.inline || inlineMatrixImage(row.saved_shape);
  if (embedded) return embedded;
  const savedMatrix = row.saved_shape || row.positions?.shapeUrl;
  if (width > 720 && savedMatrix) return savedMatrix;
  const shelf = width <= 320 ? row.saved_mini || row.positions?.mediaVariants?.mini
    : row.saved_library || row.positions?.mediaVariants?.library;
  const recorded = publicNowMediaHref(shelf);
  if (recorded) return /\.png(?:\?|$)/i.test(recorded) ? thumb(recorded, width) : recorded;
  const review = row.status === "published" ? reviewedStripImages[row.id] : null;
  return thumb(savedMatrix || row.image_url, width) || review || null;
}
