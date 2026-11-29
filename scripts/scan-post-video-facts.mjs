// Post video facts (ZURIEL 29.11.2026, S-64 video sample). Reads public rows with the public anonymous key only and writes
// src/lib/research/postVideoFacts2029.json, used by the page and the first document (posters) and by api/og.js (VideoObject):
//   posters       { [post id]: { [authored <video> src]: image } }: a <video> in the Post body that has no opening image gets the stored image of
//                 THE SAME video (video_media_assets_v1: the asset whose media_url is that src; poster_url, else thumb_url; an image file only).
//   videoObjects  { [post id]: VideoObject fields } only for Posts in APPROVED below: a Post whose video was verified to be its main content
//                 (live phone sample, docs/reviews/video-61-mobile-sample-20261129) AND whose first player has an image of that same video:
//                 YouTube: the video's own YouTube thumbnail and embed address; a stored file: the image shown in its player (its poster, or the
//                 asset image added above) and the file. A Post with no matching image gets nothing (never a claim without a thumbnail).
// Run again after Posts or videos change: node scripts/scan-post-video-facts.mjs   (network to the public API)
import { readFileSync, writeFileSync } from "node:fs";
import { JSDOM } from "jsdom";

const API = "https://linswmnnkjxvweumprav.supabase.co";
const ANON = /SUPABASE_ANON\s*=\s*'([^']+)'/.exec(readFileSync(new URL("../src/lib/supabase.js", import.meta.url), "utf8"))[1];
const OUT = new URL("../src/lib/research/postVideoFacts2029.json", import.meta.url);
// The candidates are the 61 "video is the main content" Posts (docs/reviews/speed-baseline-20261128/gsc-147-posts-classification.json); approved
// are the 11 of the 12 sampled on a phone on 29.11.2026 (the 12th, shalosh-devarim-shemeymiyim-elul, stays for review: 149 words before its player).
const APPROVED = [
  "/הרב-פינטו-אנחנו-בסוף-אנחנו-לא-יודעים-ל", "/16224-2", "/שלוש-שעות-אחרונות-גילוי-מדהים-מהשמיים", "/הסרט-שמוכיח-סופית-שהצפנים-בתורה-זו-תופ",
  "/בת-מלך-סרט-מרהיב-בחסות-ארגון-בחגוי-הסל", "/שיחת-וידאו-של-האדמור-מרימנוב-שליטא-מא", "/מה-היה-כתוב-בפתק-ששם-נשיא-ארגנטינה-בכות",
  "/מסימני-הגאולה-חילזון-כחול-נראה-בישראל", "/post/universe-size", "/מסרים-מצדיקים-וכן-מנפטרים-לאחרונה-על-ה", "/post/manifest-identity",
];
const IMAGE = /\.(?:jpe?g|png|webp|avif|gif)(?:[?#]|$)/i;
const YOUTUBE = /(?:youtube(?:-nocookie)?\.com\/(?:embed\/|watch\?(?:[^#]*&)?v=|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/i;
const key = src => { try { const u = new URL(String(src || ""), "https://sod1820.co.il"); return `${u.origin}${u.pathname}`; } catch { return ""; } };
const slugOf = value => { try { return decodeURIComponent(String(value || "")).toLowerCase(); } catch { return String(value || "").toLowerCase(); } };
let textOf = null;   // set below: the DOM decodes every entity (&#8211; and the rest), not a hand list
const strip = html => textOf(String(html || "")).replace(/\s+/g, " ").trim();
const iso = value => { const s = String(value || ""); if (/^\d{4}-\d{2}-\d{2}T/.test(s) && /(Z|[+-]\d{2}:?\d{2})$/.test(s)) return s; const m = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2})?/.exec(s); return m ? `${m[0].length > 10 ? m[0] : `${m[0]}T00:00:00`}+00:00` : null; };

async function readAll(table, select, extra = "") {
  const rows = [];
  for (let from = 0; ; from += 500) {
    const response = await fetch(`${API}/rest/v1/${table}?select=${select}${extra}&limit=500&offset=${from}`, { headers: { apikey: ANON, Authorization: `Bearer ${ANON}` } });
    if (!response.ok) throw new Error(`read_${table}_${response.status}`);
    const page = await response.json(); rows.push(...page); if (page.length < 500) break;
  }
  return rows;
}

const posts = await readAll("posts", "id,slug,title,excerpt,content,date,image_url", "&order=id");
const assets = await readAll("video_media_assets_v1", "video_kind,media_url,youtube_id,poster_url,thumb_url,google_indexable,primary_source_type,primary_source_id", "&order=asset_key");
const fileImage = new Map();      // media key -> image of the same stored file
for (const a of assets) {
  if (!a.media_url || a.youtube_id) continue;
  const image = [a.poster_url, a.thumb_url].find(u => u && IMAGE.test(u));
  if (image && !fileImage.has(key(a.media_url))) fileImage.set(key(a.media_url), image);
}
const youtubeAssets = new Set(assets.filter(a => a.youtube_id && a.google_indexable !== false).map(a => a.youtube_id));

const { window } = new JSDOM("<!doctype html><body></body>");
textOf = html => { const t = window.document.createElement("template"); t.innerHTML = html; return t.content.textContent || ""; };
const posters = {}; const videoObjects = {}; const notes = [];
const approved = new Set(APPROVED.map(path => slugOf(path.replace(/^\/(?:post\/)?/, ""))));
for (const post of posts) {
  if (!/<video|<iframe/i.test(post.content || "")) continue;
  const doc = new window.DOMParser().parseFromString(`<body>${post.content}</body>`, "text/html");
  // The catalog's image of a video placed in a Post is the Post's cover (video_media_placements_v1: p.image_url AS poster_url). It is the image of
  // THAT video only when no other video of the same Post maps to the same image; a shared cover is never given to two different videos.
  const added = {}; const videosOfImage = new Map();
  for (const video of doc.querySelectorAll("video")) {
    const src = video.getAttribute("src") || video.querySelector("source[src]")?.getAttribute("src") || "";
    const image = fileImage.get(key(src)); if (!image) continue;
    if (!videosOfImage.has(image)) videosOfImage.set(image, new Set()); videosOfImage.get(image).add(key(src));
  }
  for (const video of doc.querySelectorAll("video")) {
    if ((video.getAttribute("poster") || "").trim()) continue;
    const src = video.getAttribute("src") || video.querySelector("source[src]")?.getAttribute("src") || "";
    const image = fileImage.get(key(src));
    if (src && image && videosOfImage.get(image).size === 1) added[src] = image;
    else if (src && image) notes.push({ id: post.id, src: key(src).slice(-40), skipped: "poster: the image is shared by several videos of this Post" });
  }
  if (Object.keys(added).length) posters[post.id] = added;
  if (!approved.has(slugOf(post.slug))) continue;
  approved.delete(slugOf(post.slug));
  // the first player in the body, in document order
  const player = doc.querySelector("video, iframe");
  const name = strip(post.title); const uploadDate = iso(post.date); const description = (strip(post.excerpt) || name).slice(0, 300);
  if (!player || !name || !uploadDate) { notes.push({ id: post.id, slug: slugOf(post.slug), skipped: "no player, title or date" }); continue; }
  if (player.tagName === "IFRAME") {
    const id = YOUTUBE.exec(player.getAttribute("src") || "")?.[1];
    if (!id || !youtubeAssets.has(id)) { notes.push({ id: post.id, slug: slugOf(post.slug), skipped: "first player is not a catalogued YouTube video" }); continue; }
    videoObjects[post.id] = { kind: "youtube", name, description, uploadDate, thumbnailUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, embedUrl: `https://www.youtube.com/embed/${id}`, youtubeId: id };
  } else {
    const src = player.getAttribute("src") || player.querySelector("source[src]")?.getAttribute("src") || "";
    const own = (player.getAttribute("poster") || "").trim();
    const image = own && IMAGE.test(own) ? own : added[src] || null;
    const assetImage = fileImage.get(key(src));
    if (!image || !assetImage || (!own && videosOfImage.get(assetImage)?.size !== 1)) { notes.push({ id: post.id, slug: slugOf(post.slug), skipped: "the stored video has no image of its own" }); continue; }
    videoObjects[post.id] = { kind: "file", name, description, uploadDate, thumbnailUrl: image, contentUrl: key(src), imageSource: own ? "player-poster" : "video-asset" };
  }
  videoObjects[post.id].verified = "phone sample 29.11.2026 (docs/reviews/video-61-mobile-sample-20261129): the video is the Post's main content";
}
for (const left of approved) notes.push({ slug: left, skipped: "approved address not found among Posts" });
const out = { generated: new Date().toISOString(), source: "public anonymous reads of posts and video_media_assets_v1",
  counts: { posts: posts.length, assets: assets.length, postsWithAddedPosters: Object.keys(posters).length, videosWithAddedPosters: Object.values(posters).reduce((n, m) => n + Object.keys(m).length, 0), videoObjects: Object.keys(videoObjects).length, approved: APPROVED.length },
  notes, posters, videoObjects };
writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n");
console.log(JSON.stringify(out.counts), JSON.stringify(notes));
