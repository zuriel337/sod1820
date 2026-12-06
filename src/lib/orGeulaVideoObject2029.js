// VideoObject for the Or HaGeula watch page /or-geula/video/<id> (28.11.2026). Search Console (26.11) listed 48 pages under "no thumbnail URL provided":
// the 2029 watch page carried no VideoObject at all (the older client writer in seo.js is no longer called), so a crawler that found a video on the page
// had no thumbnail to read. One pure builder, used by the server document (api/og.js) so it exists in the first HTML.
//   - the item's own video file: its stored thumbnail (thumb_url, a real image) as thumbnailUrl, the file as contentUrl;
//   - a YouTube link in the item's text: the video's own YouTube thumbnail as thumbnailUrl and the embed address as embedUrl;
//   - anything else (text, image, a video without a stored thumbnail, an item held out of search): no VideoObject (never a claim without a thumbnail).
const YOUTUBE_ID = /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:[^\s#]*&)?v=|shorts\/|embed\/))([A-Za-z0-9_-]{11})(?![A-Za-z0-9_-])/i;
const isoDate = value => { const s = String(value || ""); if (/^\d{4}-\d{2}-\d{2}T/.test(s) && /(Z|[+-]\d{2}:?\d{2})$/.test(s)) return s; const m = /^\d{4}-\d{2}-\d{2}/.exec(s); return m ? `${m[0]}T00:00:00+00:00` : undefined; };

export function orGeulaYouTubeId2029(text) { const m = YOUTUBE_ID.exec(String(text || "")); return m ? m[1] : null; }
export function orGeulaVideoThumbnail2029(item) {
  if (item?.mediaKind === "video" && item.posterHref) return item.posterHref;
  const id = orGeulaYouTubeId2029(item?.text);
  return !item?.mediaHref && id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : null;
}
export function orGeulaVideoObject2029(item, { site, canonical } = {}) {
  if (!item || item.seoHeld || !site || !canonical) return null;
  const name = String(item.title || "").trim();
  if (!name) return null;
  const uploadDate = isoDate(item.at);
  if (!uploadDate) return null;
  const base = { "@context": "https://schema.org", "@type": "VideoObject", "@id": `${canonical}#video`, name, description: String(item.seoDescription || name).slice(0, 300), uploadDate, url: canonical, inLanguage: "he-IL" };
  if (item.mediaKind === "video" && item.mediaHref && item.posterHref) return { ...base, thumbnailUrl: [item.posterHref], contentUrl: item.mediaHref };
  const id = !item.mediaHref ? orGeulaYouTubeId2029(item.text) : null;
  if (id) return { ...base, thumbnailUrl: [`https://i.ytimg.com/vi/${id}/hqdefault.jpg`], embedUrl: `https://www.youtube.com/embed/${id}` };
  return null;
}
