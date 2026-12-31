// The "מימד חמש" series reader and its media rule, one module for every player of the series (ZURIEL 30.11.2026): the full-screen player
// (DimensionFiveFeed2029.jsx) and the episode played inside its opened row in "עכשיו" (NowDimensionFive2029.jsx). Kept apart from the player so
// the row loads only this reader, never the player, the frame or their styles. Moved unchanged from DimensionFiveFeed2029.jsx (the old player's
// rule: the first .mp4 with its poster and Hebrew/English subtitles, else the first audio with its image and words); one read per page.
import { contentSeriesAdmits, contentSeriesByKey, contentSeriesExclusionReason } from "./contentSeries2029Identity.js";
import { publicPostHref } from "../publicPostUrls.js";
import { hasSuppressedPublicPostTag, publicPostOnlyFilter } from "./publicPostBoundary.js";
import { stripHtml } from "../format.js";

// The series key, the same as DimensionFiveRow2029.jsx (D5_SERIES_KEY); kept literal so this reader never loads a component.
const D5_SERIES_KEY = "dimension-five";

/** Pure: one series Post -> a player item, by the old player's rule, or null when the Post has no video or audio (it opens as a page). */
export function dimensionFiveItem2029(post) {
  const c = typeof post?.content === "string" ? post.content : "";
  const base = { id: String(post?.id), slug: post?.slug, title: stripHtml(post?.title || ""), href: publicPostHref(post) || (post?.slug ? `/${post.slug}` : null) };
  const mp4 = c.match(/https?:\/\/[^"'\s]+\.mp4/i);
  if (mp4) {
    const video = mp4[0];
    const he = c.match(/src="([^"]+)"[^>]*srclang="he"/i) || c.match(/srclang="he"[^>]*src="([^"]+)"/i);
    const en = c.match(/src="([^"]+)"[^>]*srclang="en"/i) || c.match(/srclang="en"[^>]*src="([^"]+)"/i);
    return { ...base, kind: "video", video, poster: (c.match(/poster="([^"]+)"/i) || [])[1] || post.image_url || null,
      he: (he && he[1]) || video.replace(/\.mp4$/i, ".he.vtt"), en: (en && en[1]) || video.replace(/\.mp4$/i, ".en.vtt") };
  }
  const audio = c.match(/https?:\/\/[^"'\s]+\.(?:m4a|mp3|aac|ogg)/i);
  if (audio) return { ...base, kind: "audio", audio: audio[0], image: (c.match(/<img[^>]+src="([^"]+)"/i) || [])[1] || post.image_url || null, text: readableText(c) };
  return null;
}

// The old player's reading text for an audio item: the Post's words as paragraphs, without media, credit and navigation lines. Plain text only.
function readableText(html) {
  const text = String(html || "")
    .replace(/<\/(p|div|h[1-6]|li|blockquote|section|ul)>/gi, "\n\n").replace(/<br\s*\/?>/gi, "\n").replace(/<li[^>]*>/gi, "• ")
    .replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"')
    .replace(/\n{3,}/g, "\n\n").trim();
  return text.split("\n").filter(line => { const t = line.trim(); return !/^🎵/.test(t) && !/מקור חזותי/.test(t) && !/^ראו גם/.test(t) && !/עוד מקוד המציאות/.test(t); })
    .join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

/** Pure: the series' playable list, in the series' order (newest first): the series owner's admission and the public boundary, as the series projection. */
export function dimensionFivePlayable2029(posts) {
  const spec = contentSeriesByKey(D5_SERIES_KEY);
  if (!spec) return [];
  const seen = new Set();
  return (Array.isArray(posts) ? posts : [])
    .filter(post => post?.id != null && !seen.has(String(post.id)) && seen.add(String(post.id)) && contentSeriesExclusionReason(post, spec) == null && !hasSuppressedPublicPostTag(post))
    .sort((a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0) || String(a.id).localeCompare(String(b.id)))
    .map(dimensionFiveItem2029).filter(Boolean);
}

let seriesRead2029 = null;   // one read per page, as the old player cached its list
const readSeries = () => (seriesRead2029 ||= import("../supabaseApi2029.js").then(api => {
  const spec = contentSeriesByKey(D5_SERIES_KEY);
  const category = spec?.membership?.find(rule => rule.field === "categories")?.value;
  return api.getPostsFromSupabase({ category, author: spec?.exactAuthor || null, limit: 60, orderBy: "date", stableOrder: true });
}).then(result => dimensionFivePlayable2029(result?.posts)).catch(error => { seriesRead2029 = null; throw error; }));

export const readDimensionFiveSeries2029 = readSeries;

const ROW_COLUMNS = "id,slug,title,excerpt,author,categories,tags,image_url,thumb_url,date,modified,home_hidden,source,link,wp_id";
/** The newest public Posts of the whole category, for the row at the foot of every page (ZURIEL 31.12.2026: it stood still while guest creators published). One small read.
    The series is unchanged: a Post of another creator comes marked `guest337` with its own credit, as on the Home, and one that is hidden from the Home is not shown. */
export async function fetchDimensionFiveLatest2029({ limit = 12, signal = null, client = null } = {}) {
  const spec = contentSeriesByKey(D5_SERIES_KEY), category = spec.membership.find(rule => rule.field === "categories").value;
  const [{ projectContentSeriesItems }, reader] = await Promise.all([import("./contentSeries2029Projection.js"), client || import("./researchViewMode.js").then(module => module.getPublicResearchClient())]);
  const query = reader.from("posts").select(ROW_COLUMNS).contains("categories", [category]).or(publicPostOnlyFilter())
    .order("date", { ascending: false, nullsFirst: false }).order("id", { ascending: true }).limit(limit);
  const { data, error } = await (signal ? query.abortSignal(signal) : query);
  if (error) throw error;
  const rows = data || [], guests = new Set(rows.filter(row => !contentSeriesAdmits(row, spec)).map(row => String(row.id)));
  return projectContentSeriesItems(rows.filter(row => !(row.home_hidden && guests.has(String(row.id)))), { ...spec, exactAuthor: null }).items
    .map(item => (guests.has(item.id) ? { ...item, guest337: true } : item));
}
