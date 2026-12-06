import fs from "node:fs";
const ANON = process.env.SOD_ANON; const H = { apikey: ANON, Authorization: "Bearer " + ANON }; const R = "https://linswmnnkjxvweumprav.supabase.co/rest/v1/";
const lines = fs.readFileSync("/tmp/gsc/טבלה.csv", "utf8").trim().split("\n").slice(1).map(l => { const [p, v, d] = l.split(","); return { page: p, video: v, crawled: d?.trim() }; });
const enc = s => encodeURIComponent(s).replace(/%[0-9A-F]{2}/g, m => m.toLowerCase());
const slugOf = p => { const path = new URL(p).pathname; return enc(decodeURIComponent(path.startsWith("/post/") ? path.slice(6) : path.slice(1)).replace(/\/+$/, "")); };
const out = [];
for (const r of lines) { r.slug = slugOf(r.page); }
const get = async (t, q) => { const x = await fetch(R + t + "?" + q, { headers: H }); const j = await x.json(); return Array.isArray(j) ? j : (console.error("ERR", t, JSON.stringify(j).slice(0, 120)), []); };
// posts in chunks by slug
const posts = new Map();
for (let i = 0; i < lines.length; i += 15) { const chunk = lines.slice(i, i + 15).map(r => r.slug); const q = "select=id,slug,title,content,categories,tags,image_url,thumb_url,excerpt&slug=" + encodeURIComponent("in.(" + chunk.map(s => '"' + s + '"').join(",") + ")"); for (const p of await get("posts", q)) posts.set(p.slug, p); }
let assets = []; for (let o = 0; o < 3000; o += 1000) { const x = await fetch(R + "video_media_assets_v1?select=public_id,title,video_kind,media_url,youtube_id,poster_url,thumb_url,google_indexable,primary_page_url,primary_source_type,uses_generic_page,placement_count", { headers: { ...H, Range: o + "-" + (o + 999) } }); const j = await x.json(); if (!Array.isArray(j)) { console.error("ERRA", JSON.stringify(j).slice(0, 100)); break; } assets = assets.concat(j); if (j.length < 1000) break; }
console.error("assets", assets.length);
const byYt = new Map(assets.filter(a => a.youtube_id).map(a => [a.youtube_id, a])), byUrl = new Map(assets.filter(a => a.media_url).map(a => [a.media_url.split("?")[0], a]));
const strip = h => String(h || "").replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ").replace(/<iframe[\s\S]*?<\/iframe>/gi, " ").replace(/<video[\s\S]*?<\/video>/gi, " ").replace(/<figure[^>]*>[\s\S]*?<\/figure>/gi, m => /<video|<iframe/i.test(m) ? " " : m).replace(/<[^>]+>/g, " ").replace(/&nbsp;|&#\d+;|&[a-z]+;/g, " ").replace(/\s+/g, " ").trim();
const rows = [];
for (const r of lines) { const p = posts.get(r.slug); const yt = (r.video.match(/embed\/([A-Za-z0-9_-]{11})/) || [])[1]; const a = yt ? byYt.get(yt) : byUrl.get(r.video.split("?")[0]);
  const row = { page: r.page, slug: r.slug, video: yt ? "yt:" + yt : r.video.split("/").pop().slice(0, 30), kind: yt ? "youtube" : /supabase/.test(r.video) ? "supabase-mp4" : "other-mp4", found: !!p };
  if (p) { const words = strip(p.content).split(" ").filter(Boolean).length; const cats = (p.categories || []).join("|"); const hasPoster = /poster=/i.test(p.content || ""); Object.assign(row, { words, cats, title: (p.title || "").slice(0, 50), thumb: !!(p.thumb_url || p.image_url), poster: hasPoster, nVideos: ((p.content || "").match(/<video|<iframe/gi) || []).length });
    const videoCat = /וידאו|video|סרטון/i.test(cats + "|" + (p.tags || []).join("|"));
    row.klass = row.words <= 120 || (videoCat && row.words <= 300) ? "primary" : row.words >= 400 ? "complement" : "review"; }
  else row.klass = "review"; 
  row.asset = a ? { id: a.public_id, indexable: a.google_indexable, page: a.primary_page_url, generic: a.uses_generic_page, kind: a.primary_source_type, poster: !!(a.poster_url || a.thumb_url), placements: a.placement_count } : null;
  rows.push(row); }
fs.writeFileSync("/tmp/cls147.json", JSON.stringify(rows, null, 1));
const c = {}; for (const r of rows) { const k = r.klass + (r.found ? "" : " (post not found)"); c[k] = (c[k] || 0) + 1; }
console.log(JSON.stringify(c)); console.log("assets matched", rows.filter(r => r.asset).length, "not found", rows.filter(r => !r.found).length);
