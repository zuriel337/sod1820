import test from "node:test";
import assert from "node:assert/strict";
import { publicOrGeulaItem2029 } from "../src/lib/publicContinuityReaders2029.js";
import { orGeulaVideoObject2029, orGeulaVideoThumbnail2029, orGeulaYouTubeId2029 } from "../src/lib/orGeulaVideoObject2029.js";

// Search Console 26.11: 48 pages "no thumbnail URL provided"; the watch page carried no VideoObject. Rows below have the shape of the two live items in the report
// (a029c826 a YouTube link, 6abe9313 a text message) and of a live local video (a51b61d3). Source-level; the live pages are checked by docs/reviews/speed-baseline-20261128/check-video-page.mjs.
const SITE = "https://sod1820.co.il";
const base = { channel: "or-geula", status: "live", priority: 0, is_urgent: false, expires_at: null, source: "whatsapp", credit: null, speaker: null, page_only: false };
const yt = { ...base, id: "a029c826-05e7-4831-b0de-06dbc8dbbb24", text: "https://youtu.be/XkyRUFU2jOg\nשיחה מרתקת מצילת חיים", seo_title: "מסר מטלטל מהרבנית אודליה לוי לגבי האיום הטורקי על שמי ישראל", image_url: null, thumb_url: null, created_at: "2026-07-08T07:47:23+00:00" };
const textOnly = { ...base, id: "6abe9313-999e-49ba-9bb0-17b82800142b", text: "הודעה מטליה קרולין שחלמה על ה 3 שעות אחרונות לפני הגאולה", seo_title: "הודעה מטליה קרולין שחלמה על ה 3 שעות אחרונות לפני הגאולה", image_url: null, thumb_url: null, created_at: "2026-10-27T14:49:12+00:00" };
const SB = "https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public";
const local = { ...base, id: "a51b61d3-afab-4f38-b137-41ab4bd0bc0a", text: "הזוהר על גלות ישמעאל: אפשר להביא את הגאולה לפני גוג ומגוג", seo_title: "הזוהר על גלות ישמעאל: אפשר להביא את הגאולה לפני גוג ומגוג", image_url: `${SB}/media/sod1820/2029/video/2026/11/e28bfb09-0465-5c9e-b272-3f0d2dafbe35/original.mp4`, thumb_url: `${SB}/gallery/sod1820/channel-thumbs/a51b61d3-afab-4f38-b137-41ab4bd0bc0a.jpg`, created_at: "2026-11-26T14:02:16+00:00" };
const ld = row => { const item = publicOrGeulaItem2029(row); return item && orGeulaVideoObject2029(item, { site: SITE, canonical: SITE + item.href }); };

test("a YouTube link item: the video's own YouTube thumbnail and embed address", () => {
  const item = publicOrGeulaItem2029(yt); assert.ok(item, "admitted");
  const o = orGeulaVideoObject2029(item, { site: SITE, canonical: SITE + item.href });
  assert.equal(o["@type"], "VideoObject"); assert.deepEqual(o.thumbnailUrl, ["https://i.ytimg.com/vi/XkyRUFU2jOg/hqdefault.jpg"]);
  assert.equal(o.embedUrl, "https://www.youtube.com/embed/XkyRUFU2jOg"); assert.equal(o.url, `${SITE}/or-geula/video/${yt.id}`); assert.match(o.uploadDate, /^2026-07-08T/);
  assert.equal(orGeulaVideoThumbnail2029(item), "https://i.ytimg.com/vi/XkyRUFU2jOg/hqdefault.jpg");
});
test("an item's own video: its stored thumbnail and the file", () => {
  const o = ld(local); assert.ok(o);
  assert.deepEqual(o.thumbnailUrl, [local.thumb_url]); assert.equal(o.contentUrl, local.image_url);
});
test("a text message and a held item claim no video", () => {
  assert.equal(ld(textOnly), null);
  const item = publicOrGeulaItem2029(yt); assert.equal(orGeulaVideoObject2029({ ...item, seoHeld: true }, { site: SITE, canonical: SITE + item.href }), null);
});
test("a video without a stored thumbnail claims nothing (never a VideoObject without a thumbnail)", () => {
  const item = publicOrGeulaItem2029(local); assert.equal(orGeulaVideoObject2029({ ...item, posterHref: null }, { site: SITE, canonical: SITE + item.href }), null);
});
test("the YouTube id reader accepts watch, shorts, embed and youtu.be and nothing longer", () => {
  for (const u of ["https://youtu.be/XkyRUFU2jOg", "https://www.youtube.com/watch?v=XkyRUFU2jOg", "https://www.youtube.com/watch?feature=x&v=XkyRUFU2jOg", "https://youtube.com/shorts/XkyRUFU2jOg", "https://www.youtube.com/embed/XkyRUFU2jOg"]) assert.equal(orGeulaYouTubeId2029(u), "XkyRUFU2jOg", u);
  assert.equal(orGeulaYouTubeId2029("https://youtu.be/XkyRUFU2jOgEXTRA1"), null); assert.equal(orGeulaYouTubeId2029("no link"), null);
});

test("the server document writes it into the first HTML of the watch page (api/og.js) and keeps the existing image pin", async () => {
  const { readFileSync } = await import("node:fs");
  const og = readFileSync(new URL("../api/og.js", import.meta.url), "utf8");
  assert.match(og, /orGeulaLd = orGeulaVideoObject2029\(result\.item, \{ site: SITE, canonical \}\)/);
  assert.match(og, /else if \(orGeulaLd && documentStatus === 200\) \{\s*jsonLd = /);
  assert.match(og, /image = result\.item\.posterHref \|\| image;/);
  assert.match(og, /if \(!result\.item\.posterHref\) image = orGeulaVideoThumbnail2029\(result\.item\) \|\| image;/);
});
