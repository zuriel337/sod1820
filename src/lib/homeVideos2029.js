// The Home's own videos (ZURIEL 2.12.2026): the videos uploaded to the system (the plane, "יום משיח בא", the ciphers) roll in the reality map's window.
// ONE reader (the existing getHomeVideos, table home_videos), shared by the window and the "הסרטים האחרונים" strip, so a Home visit asks once.
// The window takes the first HOME_VIDEO_WINDOW videos in the owner's order; the strip below keeps only the rest (a video never appears twice,
// and none is dropped). An image is always the prepared small one: the video's own poster or YouTube's ready hqdefault, never a larger original.
import { getHomeVideos } from "./supabase.js";

export const HOME_VIDEO_WINDOW = 6;
export const HOME_VIDEOS_READ = 12;
export const HOME_VIDEOS_TTL_MS = 60 * 1000;
export const HOME_VIDEOS_HREF = "/2029/posts?category=וידאו";

let cache = null;
export function readHomeVideos2029({ now = Date.now(), reader = getHomeVideos } = {}) {
  if (cache && now - cache.at < HOME_VIDEOS_TTL_MS) return cache.promise;
  const promise = Promise.resolve().then(() => reader({ limit: HOME_VIDEOS_READ })).then(rows => Array.isArray(rows) ? rows : []).catch(() => []);
  const entry = { at: now, promise };
  cache = entry;
  promise.then(rows => { if (!rows.length && cache === entry) cache = null; });
  return promise;
}
export function forgetHomeVideos2029() { cache = null; }

const YT_ID = /^[A-Za-z0-9_-]{6,20}$/;
/** Rows of home_videos as cards. `href` is injected (the Home's own post address rule). Rows without a title are not shown. */
export function homeVideoModels2029(rows, href) {
  return (Array.isArray(rows) ? rows : []).flatMap(row => {
    const title = typeof row?.title === "string" ? row.title.trim() : "";
    const yt = typeof row?.yt === "string" && YT_ID.test(row.yt) ? row.yt : null;
    if (!title || (!yt && !row?.slug)) return [];
    const key = yt || String(row.slug);
    return [{ id: `video:${key}`, sourceRef: `video:${key}`, slug: row.slug || null, title,
      href: row.slug ? href(row) : HOME_VIDEOS_HREF,
      imageUrl: row.poster_url || (yt ? `https://i.ytimg.com/vi/${yt}/hqdefault.jpg` : null),
      publishedAt: row.uploaded_at || null, pinned: row.pinned === true }];
  });
}
