import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readHomeVideos2029, forgetHomeVideos2029, homeVideoModels2029, HOME_VIDEO_WINDOW, HOME_VIDEOS_READ } from "../src/lib/homeVideos2029.js";

// ZURIEL 2.12.2026: the videos uploaded to the system (the plane, "יום משיח בא", the ciphers) roll in the reality map's window, in the place of the sample.
// One shared reader; the window takes the first six, the strip below only the rest; a video that "עדכונים אחרונים" shows is not rolled again; the window's image
// is always a prepared small one and a slide that is not on show holds none.
const rows = [
  { yt: "Jp0pxGofPjQ", title: "צופן חותים בתורה", slug: "hotim", uploaded_at: "2024-01-04", pinned: true, poster_url: "" },
  { yt: "PAzHf6Flzsk", title: "צופן התורה \"יום משיח בא\"", slug: "yom-mashiach-ba", uploaded_at: "2026-05-19", pinned: true },
  { yt: "48XUKUXAveY", title: "רמזי גאולה מהתרסקות המטוס בהודו", slug: "35827-2", uploaded_at: "2025-06-12", poster_url: "https://x.supabase.co/storage/v1/object/public/media/p.jpg" },
  { yt: "bad id!", title: "", slug: null },
  { yt: null, title: "בלי יוטיוב ובלי כתובת", slug: null },
  { yt: null, title: "סרט שמור בפוסט", slug: "stored" },
];
const href = row => `/post/${row.slug}`;

test("rows become cards: title required, an address required, a prepared small image, the owner's order kept", () => {
  const models = homeVideoModels2029(rows, href);
  assert.deepEqual(models.map(m => m.title), ["צופן חותים בתורה", "צופן התורה \"יום משיח בא\"", "רמזי גאולה מהתרסקות המטוס בהודו", "סרט שמור בפוסט"]);
  assert.equal(models[0].imageUrl, "https://i.ytimg.com/vi/Jp0pxGofPjQ/hqdefault.jpg", "YouTube's ready hqdefault, not a larger original");
  assert.equal(models[2].imageUrl, "https://x.supabase.co/storage/v1/object/public/media/p.jpg", "the video's own poster is preferred");
  assert.equal(models[3].imageUrl, null);
  assert.equal(models[1].href, "/post/yom-mashiach-ba");
  assert.ok(models.every(m => m.id.startsWith("video:") && m.sourceRef === m.id));
  assert.deepEqual(homeVideoModels2029(null, href), []);
});

test("one shared read serves the window and the strip; an empty answer is not remembered; a failure is an empty list", async () => {
  forgetHomeVideos2029();
  const calls = [];
  const reader = async options => { calls.push(options); return rows; };
  const [a, b] = await Promise.all([readHomeVideos2029({ now: 1, reader }), readHomeVideos2029({ now: 2, reader })]);
  assert.equal(calls.length, 1); assert.deepEqual(calls[0], { limit: HOME_VIDEOS_READ }); assert.equal(a, b);
  await readHomeVideos2029({ now: 30_000, reader }); assert.equal(calls.length, 1, "inside the minute");
  await readHomeVideos2029({ now: 61_000, reader }); assert.equal(calls.length, 2, "after the minute");
  forgetHomeVideos2029();
  assert.deepEqual(await readHomeVideos2029({ reader: async () => { throw new Error("down"); } }), []);
  let again = 0; await readHomeVideos2029({ reader: async () => { again++; return []; } }); await readHomeVideos2029({ reader: async () => { again++; return []; } });
  assert.equal(again, 2, "an empty answer is read again");
  forgetHomeVideos2029();
});

test("the Home: the window is the map card's slot; the strip keeps only the rest; the movie-post window is gone", () => {
  const home = readFileSync(new URL("../src/components/experience2029/HomeComposition2029.jsx", import.meta.url), "utf8");
  assert.equal(HOME_VIDEO_WINDOW, 6);
  assert.match(home, /windowSlot=\{HOME_MAP_SAMPLE \? null : <HomeVideoWindow admitted=\{admitted\} exclude=\{exclude\} \/>\}/);
  assert.match(home, /readHomeVideos2029\(\)/, "window and strip read through the one shared reader");
  assert.doesNotMatch(home, /getHomeVideos\(/, "no second video request");
  assert.match(home, /\(data\.videos \|\| \[\]\)\.slice\(HOME_VIDEO_WINDOW\)/, "the strip is what the window does not show");
  assert.match(home, /\{!corePublic && stripVideos\.length \? <Section label="סרטים">/, "no empty strip");
  assert.doesNotMatch(home, /movies-cipher|HomeMovieCipher|windowFamily/, "the movie-post window is not part of the Home");
  assert.match(home, /postAddressSlug\(model\?\.href\)/, "a video that עדכונים אחרונים shows is not rolled again");
});

test("image law inside the window: one prepared image, no original fallback, hidden slides hold none", () => {
  const source = readFileSync(new URL("../src/components/experience2029/HomeRollingWindow2029.jsx", import.meta.url), "utf8");
  assert.match(source, /thumb\(item\.imageUrl, 480, 60\)/);
  assert.doesNotMatch(source, /,\s*url\]|\[item\.imageUrl\]\.flatMap|failed\.includes|sources\.find/, "no list of sources ending in the original");
  assert.match(source, /show=\{calm \|\| position === at \|\| position === \(at \+ 1\) % count\}/, "only the slide on show and the next one carry an image");
  assert.match(source, /width="480" height="300" loading="lazy"/);
});
