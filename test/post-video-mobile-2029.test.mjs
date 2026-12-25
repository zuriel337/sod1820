// Post video on a phone (ZURIEL 29.11.2026, S-64 video sample): the player keeps its own ratio, a <video> without an opening image gets the
// image of the same video, a VideoObject only for verified video Posts, and no site-updates window opens by itself on a Post.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";

const { window } = new JSDOM("<!doctype html><body></body>");
globalThis.document = window.document;
const { postReadingHtml2029, postVideoSourceKey2029 } = await import("../src/lib/research/postArticleCore2029.js");
const { postVideoObject2029 } = await import("../src/lib/postVideoObject2029.js");
const { guestNewsletterRoute2029 } = await import("../src/components/experience2029/useGuestNewsletterInvite2029.js");
const facts = JSON.parse(readFileSync(new URL("../src/lib/research/postVideoFacts2029.json", import.meta.url), "utf8"));
const parse = html => { const t = document.createElement("template"); t.innerHTML = html; return t.content; };

test("an embedded player keeps its own picture ratio (no 150px frame)", () => {
  const out = parse(postReadingHtml2029('<iframe src="https://www.youtube.com/embed/abcdefghijk" width="1209" height="681"></iframe><iframe src="https://player.vimeo.com/video/1"></iframe><iframe src="https://example.org/widget"></iframe><iframe src="https://www.youtube.com/embed/x" style="aspect-ratio:4/3"></iframe>'));
  const [yt, vimeo, other, own] = out.querySelectorAll("iframe");
  assert.match(yt.getAttribute("style"), /aspect-ratio:1209 \/ 681/);
  assert.match(vimeo.getAttribute("style"), /aspect-ratio:16 \/ 9/, "a known video host without size: 16:9");
  assert.equal(other.getAttribute("style"), null, "an unknown frame is left as it was");
  assert.equal(own.getAttribute("style"), "aspect-ratio:4/3", "an authored ratio is kept");
});

test("a <video> with no opening image gets the image of the same video; one with its own is untouched", () => {
  const src = "https://x.supabase.co/storage/v1/object/public/media/uploads/a.mp4?_=11";
  const html = `<video controls preload="none"><source src="${src}"></video><video src="https://x/b.mp4" poster="https://x/own.jpg"></video><video src="https://x/c.mp4"></video>`;
  const out = parse(postReadingHtml2029(html, { videoPosters: { [src]: "https://x/a.jpg", "https://x/b.mp4": "https://x/other.jpg" } }));
  const [a, b, c] = out.querySelectorAll("video");
  assert.equal(a.getAttribute("poster"), "https://x/a.jpg"); assert.equal(a.getAttribute("data-poster-source"), "video-asset");
  assert.equal(b.getAttribute("poster"), "https://x/own.jpg", "an authored poster wins");
  assert.equal(c.getAttribute("poster"), null, "no image of its own: nothing invented");
  assert.equal(postVideoSourceKey2029(src), "https://x.supabase.co/storage/v1/object/public/media/uploads/a.mp4");
  assert.equal(postReadingHtml2029(html), postReadingHtml2029(html, {}), "without facts nothing changes");
});

test("the facts: images are stored image files of the same video, never shared by two videos of one Post", () => {
  for (const [postId, map] of Object.entries(facts.posters)) {
    const images = Object.values(map);
    for (const image of images) assert.match(image, /\.(jpe?g|png|webp|avif|gif)([?#]|$)/i, `post ${postId}: ${image}`);
    assert.equal(new Set(images).size, images.length, `post ${postId}: one image per video`);
  }
});

test("VideoObject only for a verified video Post, with the player's own image", () => {
  const ids = Object.keys(facts.videoObjects);
  assert.ok(ids.length >= 1 && ids.length <= 61, `verified video Posts: ${ids.length}`);
  for (const id of ids) {
    const ld = postVideoObject2029({ id: Number(id) }, { canonical: `https://sod1820.co.il/x${id}` });
    assert.equal(ld["@type"], "VideoObject"); assert.ok(ld.thumbnailUrl[0]); assert.ok(ld.uploadDate); assert.ok(ld.embedUrl || ld.contentUrl);
    if (ld.embedUrl) assert.equal(ld.thumbnailUrl[0], `https://i.ytimg.com/vi/${ld.embedUrl.split("/").pop()}/hqdefault.jpg`, "YouTube: its own thumbnail");
  }
  assert.equal(postVideoObject2029({ id: 5062 }, { canonical: "https://sod1820.co.il/post/x" }), null, "the Post left for review gets none");
  assert.equal(postVideoObject2029({ id: 999999 }, { canonical: "https://sod1820.co.il/x" }), null, "any other Post gets none");
});

test("no site-updates window opens by itself on a Post; other reading pages keep the invitation", () => {
  for (const path of ["/post/universe-size", "/2029/post/abc"]) assert.equal(guestNewsletterRoute2029(path), false, path);
  for (const path of ["/", "/world", "/number/26", "/2029/posts", "/post"]) assert.equal(guestNewsletterRoute2029(path), true, path);
  const frame = readFileSync(new URL("../src/components/experience2029/SystemFrame2029.jsx", import.meta.url), "utf8");
  assert.match(frame, /eligible: GUEST_NEWSLETTER_ASKS && !authLoading && !user && surface !== "post" && guestNewsletterRoute2029\(location\.pathname\)/, "an original Post address (surface post) is excluded too");
});

test("verified viewing sibling is the only automatic source, including the first document", async () => {
  const { postArticleSourceHtml2029 } = await import("../src/lib/research/postArticlePipeline2029.js");
  const original = "https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/sod1820/2029/video/2026/12/a3ca89c1-8456-4d9c-a708-33f9d58165db/original.mp4";
  const markup = (src, mode="view") => `<video controls preload="metadata" data-sod-playback="${mode}"><source src="${src}" type="video/mp4"></video><a href="${src}">מקור</a>`;
  const doc = parse(postArticleSourceHtml2029(markup(original)));
  assert.equal(doc.querySelector("video").preload, "none");
  assert.equal(doc.querySelectorAll("source").length, 1);
  assert.equal(doc.querySelector("source").src, original.replace("original.mp4","derivatives/view.mp4"));
  assert.equal(doc.querySelector("a").href, original);
  for (const src of [original+"?version=1", original.replace("media/","gallery/"), original.replace("linswmnnkjxvweumprav","other")]) {
    assert.equal(parse(postReadingHtml2029(markup(src))).querySelector("source").src, src);
  }
  assert.equal(parse(postReadingHtml2029(markup(original,"h264"))).querySelector("source").src, original);
});
