// "הבית החי" readers (ZURIEL 4.12.2026): bounded, read-only, anonymous public reads through the SAME public client the Home already uses
// (getPublicResearchClient). No write, no RPC of its own, no new table: the rows are admitted by the existing RLS plus the filters the existing readers apply
// (published, public tier, not hidden, not encrypted). Presentation shaping is in homeLiving2029Model.js.
import { loadPublicOrGeulaCollection2029 } from "../publicContinuityReaders2029.js";
import { gallerySourceHref2029 } from "./gallerySourceHref2029.js";

const client = async () => (await import("./researchViewMode.js")).getPublicResearchClient();

/** The treasures the curator marked in the gallery (`gallery_images.treasure = true`), public tier, not hidden. */
export const TREASURE_COLUMNS = "id,name,description,occurred_at,created_at,thumb_url,image_url,published,min_tier,curator_hidden,primary_value,image_type,gallery_id,galleries!inner(id,wp_gallery_id)";
export async function fetchMarkedTreasures2029({ api = null, signal = null, limit = 8 } = {}) {
  const db = api || await client();
  let query = db.from("gallery_images").select(TREASURE_COLUMNS).eq("treasure", true).eq("min_tier", 0)
    .not("curator_hidden", "is", true).gt("published", 0).gt("galleries.wp_gallery_id", 0)
    .order("occurred_at", { ascending: false, nullsFirst: false }).order("id", { ascending: false }).limit(Math.max(1, Math.min(limit, 12)));
  if (signal) query = query.abortSignal(signal);
  const { data, error } = await query;
  if (error) throw error;
  return (Array.isArray(data) ? data : []).map(row => {
    const gallery = row.galleries;
    const href = gallery && gallery.id === row.gallery_id ? gallerySourceHref2029(Number(gallery.wp_gallery_id), row.id) : null;
    return href ? { ...row, href } : null;
  }).filter(Boolean);
}

/** The latest published gematria phrases: public tier 3, verified, published, never encrypted (the table's own public-read policy admits the same). */
export async function fetchLatestGematriaWords2029({ api = null, signal = null, limit = 60 } = {}) {
  const db = api || await client();
  let query = db.from("gematria_words").select("id,phrase,ragil,other_value,other_method,created_at")
    .eq("is_published", true).eq("is_verified", true).eq("visibility_tier", 3).or("is_encrypted.is.null,is_encrypted.eq.false")
    .not("ragil", "is", null).order("created_at", { ascending: false }).limit(Math.max(1, Math.min(limit, 120)));
  if (signal) query = query.abortSignal(signal);
  const { data, error } = await query;
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

/** Phrases that reach `value` in one of the layers (ragil / misratar / gadol), under the same public admission. */
export async function fetchPhrasesOfValue2029(value, { api = null, signal = null, limit = 80 } = {}) {
  const n = Number(value);
  if (!Number.isSafeInteger(n) || n < 1) return [];
  const db = api || await client();
  let query = db.from("gematria_words").select("id,phrase,ragil,misratar,gadol")
    .eq("is_published", true).eq("is_verified", true).eq("visibility_tier", 3).or("is_encrypted.is.null,is_encrypted.eq.false")
    .or(`ragil.eq.${n},misratar.eq.${n},gadol.eq.${n}`).limit(Math.max(1, Math.min(limit, 200)));
  if (signal) query = query.abortSignal(signal);
  const { data, error } = await query;
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

// Completion governs admission. Only the actual titling method can establish attribution.
export const OR_GEULA_PROCESSED = Object.freeze(["enriched", "done", "source_title"]);
function processingOf(row) {
  if (["caption", "source_title", "youtube_oembed", "link_og", "existing"].includes(row.enrichment_source)) return "source";
  if (["image_vision", "thumbnail_vision", "neighbor_context", "stt"].includes(row.enrichment_source)) return "ai";
  return row.enrichment_status === "source_title" ? "source" : null;
}
const OR_GEULA_SELECT = "id,channel,status,page_only,expires_at,created_at,text,seo_title,speaker,credit,image_url,thumb_url,enrichment_status,enrichment_source";

/**
 * Or HaGeula items that completed processing. It is the existing collection reader (the same admission, mapping and links as /or-geula) with one added filter,
 * enrichment_status, supplied through the reader's own `readRows` seam, so the public page and its reader are untouched.
 */
export async function fetchProcessedOrGeula2029({ api = null, signal = null, now = Date.now() } = {}) {
  const db = api || await client();
  const states = new Map();
  const readRows = async (table, params, { signal: abort } = {}) => {
    if (table !== "channel_updates") throw new Error("unsupported_home_or_geula_table");
    const limit = Number(params.limit);
    let query = db.from(table).select(OR_GEULA_SELECT).eq("channel", "or-geula").eq("status", "live").eq("page_only", false)
      .or(`expires_at.is.null,expires_at.gt.${new Date(now).toISOString()}`).in("enrichment_status", OR_GEULA_PROCESSED)
      .order("created_at", { ascending: false }).order("id", { ascending: false }).range(0, Math.max(0, limit - 1));
    if (abort) query = query.abortSignal(abort);
    const { data, error } = await query;
    if (error) throw error;
    for (const row of data || []) states.set(String(row.id).toLowerCase(), processingOf(row));
    return data || [];
  };
  const result = await loadPublicOrGeulaCollection2029({ readRows, signal, now });
  return { ...result, items: result.items.map(item => ({ ...item, processing: states.get(item.id) ?? null })) };
}
