// "אוצר המלוכה" on the Home (ZURIEL 2.12.2026): the latest gematria images of the gallery, as in the old Home's treasures. One bounded read of the gallery's public gematria images (the same
// public admission as the archive and the world gallery: published, public tier, not hidden by the curator, a real gallery), newest first by the date the finding occurred. A card carries the
// image's READY thumbnail only (never the original), its value and name, and the exact link to that image in its gallery. Nothing is invented: a row without a thumbnail, a name or a gallery is not shown.
import { gallerySourceHref2029 } from "./gallerySourceHref2029.js";
import { publicMediaTitle } from "../presentation/contentTitle.js";

export const HOME_TREASURE_GEMATRIA_LIMIT = 8;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SELECT = "id,name,thumb_url,published,min_tier,curator_hidden,occurred_at,created_at,primary_value,image_type,gallery_id,galleries!inner(id,wp_gallery_id)";

export function treasureGematriaItem(row) {
  const gallery = row?.galleries;
  if (!UUID.test(row?.id || "") || row.image_type !== "gematria" || Number(row.published) !== 1 || Number(row.min_tier) !== 0 || row.curator_hidden === true
    || !gallery || gallery.id !== row.gallery_id || !Number.isSafeInteger(Number(gallery.wp_gallery_id)) || Number(gallery.wp_gallery_id) < 1) return null;
  const thumb = typeof row.thumb_url === "string" && /^https:\/\//.test(row.thumb_url) ? row.thumb_url : null;
  const value = Number.isSafeInteger(Number(row.primary_value)) && Number(row.primary_value) > 0 ? Number(row.primary_value) : null;
  // The gallery's own names of these images are often an admin note ("עדכון 23/4/2026 נוספו 3 תמונות חדשות") or empty: such a name is not a title, and the card says what it is (a gematria) with its value.
  const named = publicMediaTitle(row.name);
  const title = named && !/^עדכון(?:\s|$)/.test(named) ? named : value != null ? "גימטריה" : null;
  const href = gallerySourceHref2029(Number(gallery.wp_gallery_id), row.id);
  if (!thumb || !title || !href) return null;
  return { id: row.id, title, thumb, href, value, at: row.occurred_at || row.created_at || null };
}

export async function fetchHomeTreasureGematria2029({ client = null, signal = null, limit = HOME_TREASURE_GEMATRIA_LIMIT } = {}) {
  const api = client || (await import("./researchViewMode.js")).getPublicResearchClient();
  const size = Math.max(1, Math.min(Number(limit) || HOME_TREASURE_GEMATRIA_LIMIT, 12));
  let query = api.from("gallery_images").select(SELECT).eq("image_type", "gematria").eq("published", 1).eq("min_tier", 0)
    .not("curator_hidden", "is", true).not("thumb_url", "is", null).gt("galleries.wp_gallery_id", 0)
    .order("occurred_at", { ascending: false, nullsFirst: false }).order("id", { ascending: false }).limit(size + 4);
  if (signal) query = query.abortSignal(signal);
  const { data, error } = await query;
  if (error) throw error;
  const seen = new Set();
  return (Array.isArray(data) ? data : []).map(treasureGematriaItem).filter(item => item && !seen.has(item.id) && seen.add(item.id)).slice(0, size);
}
