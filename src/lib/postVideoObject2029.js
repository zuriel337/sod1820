// VideoObject for a Post whose video is its main content (ZURIEL 29.11.2026, S-64 video sample). Only Posts listed in postVideoFacts2029.json
// videoObjects (scripts/scan-post-video-facts.mjs): verified on a phone to be a video Post, and whose first player has an image of that same
// video (YouTube: its own YouTube thumbnail; a stored file: the image shown in its player). Every other Post gets nothing from here: never a
// VideoObject without a matching thumbnail, never for a Post where the video only complements the article. Pure; used by the server document
// (api/og.js) so it is in the first HTML, next to the Post's Article.
import facts from "./research/postVideoFacts2029.json" with { type: "json" };

export function postVideoObject2029(post, { canonical, videoFacts = facts } = {}) {
  const entry = post?.id == null ? null : videoFacts?.videoObjects?.[String(post.id)];
  if (!entry || !canonical || !entry.name || !entry.uploadDate || !entry.thumbnailUrl) return null;
  const ld = { "@context": "https://schema.org", "@type": "VideoObject", "@id": `${canonical}#video`, name: entry.name.slice(0, 110),
    description: String(entry.description || entry.name).slice(0, 300), uploadDate: entry.uploadDate, thumbnailUrl: [entry.thumbnailUrl],
    url: canonical, inLanguage: "he-IL", mainEntityOfPage: canonical };
  if (entry.kind === "youtube" && entry.embedUrl) return { ...ld, embedUrl: entry.embedUrl };
  if (entry.kind === "file" && entry.contentUrl) return { ...ld, contentUrl: entry.contentUrl };
  return null;
}
