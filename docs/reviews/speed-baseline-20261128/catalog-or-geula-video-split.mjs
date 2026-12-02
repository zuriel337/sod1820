import { publicOrGeulaItem2029 } from "/tmp/devwt/src/lib/publicContinuityReaders2029.js";
import { orGeulaVideoObject2029 } from "/tmp/devwt/src/lib/orGeulaVideoObject2029.js";
const ANON = process.env.SOD_ANON; const U = "https://linswmnnkjxvweumprav.supabase.co/rest/v1/channel_updates";
let rows = [], from = 0; for (;;) { const r = await fetch(U + "?select=*&channel=eq.or-geula&status=eq.live&order=created_at.desc", { headers: { apikey: ANON, Authorization: "Bearer " + ANON, Range: from + "-" + (from + 999) } }); const j = await r.json(); if (!Array.isArray(j)) { console.log("ERR", JSON.stringify(j).slice(0, 200)); break; } rows = rows.concat(j); if (j.length < 1000) break; from += 1000; }
const c = { rows: rows.length, admitted: 0, notAdmitted: 0, held: 0, video_local: 0, video_youtube: 0, other_image: 0, other_text: 0, other_other: 0 };
const noThumbVideo = [];
for (const row of rows) { const item = publicOrGeulaItem2029(row); if (!item) { c.notAdmitted++; continue; } c.admitted++; if (item.seoHeld) c.held++;
  const o = orGeulaVideoObject2029(item, { site: "https://sod1820.co.il", canonical: "https://sod1820.co.il" + item.href });
  if (o && o.contentUrl) c.video_local++; else if (o && o.embedUrl) c.video_youtube++; else if (item.mediaKind === "video") { noThumbVideo.push(item.id); c.other_other++; } else if (item.mediaKind === "image") c.other_image++; else if (item.mediaKind === null) c.other_text++; else c.other_other++; }
console.log(JSON.stringify({ ...c, withVideoObject: c.video_local + c.video_youtube, withoutVideoObject: c.admitted - c.video_local - c.video_youtube - 0, noThumbVideo: noThumbVideo.length }));
