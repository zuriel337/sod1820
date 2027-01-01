// "מימד חמש" (337): the site's marked addition to a Post, the five rooms, and the newest videos, on synthetic rows only.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { postSystemAdditionHtml, withPostSystemAddition } from "../src/lib/research/postSystemAddition.js";
import { postArticleProofKey2029, postArticleSourceHtmlFromRow2029, postArticleSourceKey2029 } from "../src/lib/research/postArticlePipeline2029.js";
import { postVoiceFor } from "../src/lib/postVoice2029.js";
import { DIMENSION_FIVE_CHAPTERS_HREF, DIMENSION_FIVE_FILM, DIMENSION_FIVE_ROOMS, dimensionFiveChapters, dimensionFiveChaptersFromHash, dimensionFiveCounts, dimensionFiveRoomFromHash, dimensionFiveRoomHref,
  dimensionFiveRoomOf, dimensionFiveShelf, dimensionFiveVideos, fetchDimensionFiveVideos, withDimensionFiveRoomMark } from "../src/lib/research/dimensionFiveRooms.js";
import { saveDimensionFiveRoom } from "../src/lib/admin2029/dimensionFiveRoomSave.js";
import { postTagItems2029 } from "../src/lib/research/postClassification2029.js";
import { base, bodies, marked, quiet, steps, uuid } from "./fixtures/dimension-five-337.mjs";
import { POST_DOCUMENT_SELECT, POST_READER_SELECT } from "../src/lib/postReaderColumns.js";

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const addition = '<section dir="rtl" data-origin="system-interpretation"><h2>מי בדלת?</h2><p>פסקה של המערכת.</p></section>';
const count = (html, text) => html.split(text).length - 1;

test("a marked addition is shown once, named as the system's, between the source and the closing \"ראו גם\"", () => {
  const body = "<p>המקור.</p><h2>תרגום</h2><p>התרגום.</p><h3><strong>ראו גם</strong></h3><p>קישור</p>";
  const html = withPostSystemAddition(body, addition);
  assert.equal(count(html, "פסקה של המערכת."), 1); assert.equal(count(html, "תוספת המערכת"), 1);
  assert.ok(html.indexOf("התרגום.") < html.indexOf("post-system-addition") && html.indexOf("פסקה של המערכת.") < html.indexOf("ראו גם"));
  assert.equal(html.replace(postSystemAdditionHtml(addition), ""), body, "the source and its translation stay letter for letter");
  assert.equal(withPostSystemAddition(html, addition), html, "a body that already holds it does not get it twice");
  assert.ok(withPostSystemAddition("<p>המקור.</p>", addition).endsWith("</section>"), "without a closing part it stands at the end");
  // the last closing title is the one that closes the article
  const two = withPostSystemAddition("<h2>ראו גם</h2><p>א</p><h2>להמשך הקריאה</h2><p>ב</p>", addition);
  assert.ok(two.indexOf("<p>א</p>") < two.indexOf("post-system-addition") && two.indexOf("post-system-addition") < two.indexOf("להמשך הקריאה"));
});

test("an addition that names itself is not named again, and anything unmarked stays unseen", () => {
  assert.equal(count(postSystemAdditionHtml('<section data-origin="system-editorial"><p><strong>הערת המערכת</strong></p><p>א</p></section>'), "post-system-addition-name"), 0);
  for (const hidden of [null, "", "<p>הערה פנימית</p>", "<section><p>בלי סימון</p></section>", '<section data-origin="owner"><p>א</p></section>', '<section data-origin="system-interpretation"> <p> </p> </section>',
    `${addition}<p>זנב</p>`, `${addition}${addition}`]) {
    assert.equal(postSystemAdditionHtml(hidden), "", String(hidden)); assert.equal(withPostSystemAddition("<p>מקור</p>", hidden), "<p>מקור</p>");
  }
});

test("an addition that speaks of our own approval process waits until its text is rewritten", () => {
  const says = text => `<section dir="rtl" data-origin="system-interpretation"><p>${text}</p></section>`;
  for (const internal of ["הקשרים כפופים למקור ולאישור.", "כפופים לעוצמת הראיות ולאישור הנדרש.", "ממתין <b>לאישור</b>"]) assert.equal(postSystemAdditionHtml(says(internal)), "", internal);
  assert.ok(postSystemAdditionHtml(says("זו פרשנות לתוכן, לא ציטוט נוסף מן המקור.")));
});

test("the first document and the page read the same addition, and a changed addition needs a new proof", () => {
  for (const columns of [POST_DOCUMENT_SELECT, POST_READER_SELECT]) assert.ok(columns.split(",").includes("ai_addition"));
  const row = { id: 1, content: "<p>מקור</p>" }, plain = `${postArticleSourceKey2029(row.content)}:${postVoiceFor(row).voice}`;
  assert.equal(postArticleProofKey2029(row), plain); assert.equal(postArticleProofKey2029({ ...row, ai_addition: "<p>הערה פנימית</p>" }), plain, "a hidden note changes no proof");
  const shown = postArticleProofKey2029({ ...row, ai_addition: addition });
  assert.notEqual(shown, plain); assert.notEqual(shown, postArticleProofKey2029({ ...row, ai_addition: addition.replace("מי", "מה") }));
});

test("the letters of המשיח are five rooms, each at its own address on the one page", () => {
  assert.equal(DIMENSION_FIVE_ROOMS.map(room => room.letter).join(""), "המשיח");
  assert.deepEqual(DIMENSION_FIVE_ROOMS.map(room => room.name), ["התעוררות", "מחשבה", "שפה", "יקום", "חיבור"]);
  for (const room of DIMENSION_FIVE_ROOMS) assert.equal(dimensionFiveRoomFromHash(new URL(dimensionFiveRoomHref(room.key), "https://x.test").hash), room);
  assert.equal(dimensionFiveRoomFromHash("#other"), null);
});

const show = rows => dimensionFiveVideos(rows, bodies(rows));
const ids = videos => videos.map(video => video.id);

test("the order, the rooms and the numbers follow the Posts by themselves: new, edited, kept by hand, unclear, removed, private", () => {
  for (const step of steps) {
    const videos = show(step.rows), { lead, rest } = dimensionFiveShelf(videos), counts = dimensionFiveCounts(videos);
    assert.equal(lead.id, step.lead, step.what); assert.ok(!ids(rest).includes(lead.id), "the leading video is not repeated below");
    assert.equal(new Set(ids(videos)).size, videos.length); assert.ok(!ids(videos).includes("911"), "a private Post is nowhere");
    assert.deepEqual(videos.map(video => Date.parse(video.date)), videos.map(video => Date.parse(video.date)).sort((a, b) => b - a));
    // every video with a room stands in exactly one, its newest leads there, and the numbers are the rows themselves
    const inRooms = DIMENSION_FIVE_ROOMS.flatMap(room => { const shelf = dimensionFiveShelf(videos, { room: room.key }), all = shelf.lead ? [shelf.lead, ...shelf.rest] : [];
      assert.equal(all.length, counts[room.key]); return ids(all); });
    assert.deepEqual([...inRooms].sort(), ids(videos.filter(video => video.room)).sort());
    if (step.room) assert.equal(dimensionFiveShelf(videos, { room: step.room }).lead.room, step.room);
  }
  const at = key => show(steps.find(step => step.key === key).rows).find(video => video.id === "909");
  assert.deepEqual(["new", "edited", "manual", "kept"].map(key => [at(key).room, at(key).by]), [["awakening", "words"], ["universe", "words"], ["mind", "manual"], ["mind", "manual"]]);
  const waiting = show(steps.find(step => step.key === "unclear").rows).filter(video => !video.room);
  assert.deepEqual(ids(waiting), ["910"]);
});

test("the room is decided by the words of the Post, gives its reason, and does not guess", () => {
  const of = (title, tags = [], excerpt = "") => dimensionFiveRoomOf({ title, tags, excerpt });
  assert.deepEqual([of("כוכב חמה").room, of("הירח").room, of("סליחה").room, of("אותיות וסמלים").room, of("וּבַמַּחֲשָׁבָה").room], ["universe", "universe", "connection", "language", "mind"]);
  assert.deepEqual(of("כוכב חמה").words, ["כוכב"]);
  assert.equal(of("אורח בתאורה").room, null, "a word inside another word is not a word");
  const tie = of("אור ומחשבה"); assert.equal(tie.room, null); assert.equal(tie.by, "unclear"); assert.deepEqual([...tie.near].sort(), ["awakening", "mind"]);
  assert.equal(of("ערב שקט", ["התעוררות"]).room, null, "a tag most of the videos carry does not decide alone");
  assert.equal(of("אור ונשמה", ["מעבר לכוכבים"]).room, "universe"); assert.equal(of("אור", ["מעבר לכוכבים"]).by, "chapters");
  for (const empty of [null, {}, { tags: "x" }]) assert.equal(dimensionFiveRoomOf(empty).room, null);
});

test("a manual room is one internal mark in the Post's tags: it wins, it is replaced and removed, and a reader never sees it", () => {
  const tags = withDimensionFiveRoomMark(["ירח", "2029-dim5-room-language"], "mind");
  assert.deepEqual(tags, ["ירח", "2029-dim5-room-mind"]); assert.deepEqual(withDimensionFiveRoomMark(tags), ["ירח"]); assert.deepEqual(withDimensionFiveRoomMark(null, "none"), []);
  assert.deepEqual(dimensionFiveRoomOf({ title: "ירח", tags }), { room: "mind", by: "manual", words: [] });
  assert.equal(dimensionFiveRoomOf({ title: "ירח", tags: [...tags, "2029-dim5-room-language"] }).by, "unclear", "two decisions wait for a person");
  assert.equal(dimensionFiveRoomOf({ title: "ירח", tags: ["2029-dim5-room-other"] }).room, "universe", "an unknown room is not a decision");
  assert.ok(marked.tags.includes("2029-dim5-room-mind")); assert.deepEqual(postTagItems2029(marked).filter(tag => /2029|dim5/.test(tag.name)), []);
});

test("a Post with two videos gives two, each with a lasting name, and the chapters stand in their order", () => {
  const videos = show(base), two = videos.filter(video => video.postId === "907");
  assert.deepEqual(two.map(video => [video.id, video.title, video.room]), [["907", "לב אחד ושני קולות", "connection"], [`907:${uuid(907, 1)}`, "הקול השני", "connection"]]);
  assert.match(two[1].href, new RegExp(`#video-${uuid(907, 1)}$`)); assert.notEqual(two[0].image, two[1].image);
  assert.match(postArticleSourceHtmlFromRow2029(base.find(row => row.id === 907)), new RegExp(`<section[^>]* id="video-${uuid(907, 1)}"|<section id="video-${uuid(907, 1)}"`), "the address of the second video exists in the Post");
  assert.equal(dimensionFiveCounts(videos).connection, 3); assert.deepEqual(ids(dimensionFiveChapters(videos)), ["904", "905"]);
  assert.equal(dimensionFiveChaptersFromHash(new URL(DIMENSION_FIVE_CHAPTERS_HREF, "https://x.test").hash), true); assert.equal(dimensionFiveChaptersFromHash("#dim5-universe"), false); assert.equal(dimensionFiveChaptersFromHash(""), false);
  assert.equal(dimensionFiveRoomFromHash("#dim5-universe-chapters").key, "universe");
});

test("a Post taken off the Home does not lead the entrance and stays in its room; a guest keeps the credit; another category is not here", () => {
  const rows = base.map(row => row.id === 908 ? { ...row, home_hidden: true } : row), videos = show([...rows, { ...quiet, categories: ["אחר"] }]);
  assert.equal(dimensionFiveShelf(videos).lead.id, "907"); assert.equal(dimensionFiveShelf(videos, { room: "mind" }).lead.id, "908");
  assert.equal(videos.find(video => video.id === "908").author, "guest-sample • TikTok"); assert.ok(!ids(videos).includes("910"));
});

test("no list of Posts is kept in the code, and the reading only reads: the public boundary, and a body only of a Post with more than one video", async () => {
  assert.doesNotMatch(read("src/lib/research/dimensionFiveRooms.js").replace(/^\/\/.*$/gm, ""), /\b5[01]\d\d\b/);
  const calls = [];
  const from = table => { const asked = [["from", table]]; calls.push(asked);
    const query = new Proxy({}, { get: (_, name) => name === "then" ? resolve => resolve({ data: asked.some(call => call[0] === "ilike") ? base.filter(row => row.id === 907).map(({ id, content }) => ({ id, content })) : base.map(({ content, ...row }) => row), error: null })
      : (...args) => { asked.push([name, ...args]); return query; } });
    return query; };
  const videos = await fetchDimensionFiveVideos({ client: { from } });
  assert.deepEqual(ids(videos), ids(show(base)));
  const [cards, several] = calls, step = (asked, name) => asked.filter(call => call[0] === name).map(call => call.slice(1));
  assert.equal(calls.length, 2); assert.ok(!step(cards, "select")[0][0].split(",").includes("content"));
  assert.deepEqual(step(several, "select"), [["id,content"]]); assert.deepEqual(step(several, "ilike"), [["content", "%<video%<video%"]]);
  for (const asked of calls) { assert.deepEqual(step(asked, "contains"), [["categories", ["מימד חמש"]]]); assert.ok(step(asked, "or").some(([filter]) => /tags\.not\.ov/.test(filter))); assert.ok(!asked.some(([name]) => /insert|update|upsert|delete|rpc/.test(name))); }
  await assert.rejects(fetchDimensionFiveVideos({ client: { from: () => { const failing = new Proxy({}, { get: (_, name) => name === "then" ? resolve => resolve({ data: null, error: new Error("x") }) : () => failing }); return failing; } } }));
});

test("the management control changes the tags only, through the existing save, and tells a failure as one", async () => {
  const store = { row: { id: 909, title: "אור", slug: "s", content: "<p>גוף</p>", excerpt: null, categories: ["מימד חמש"], tags: ["אור", "2029-other"], author: null, image_url: "i", source: "x", ai_touched: true } };
  const client = { from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { ...store.row }, error: null }) }) }) }) };
  const saves = [], save = async fields => { saves.push(fields); store.row = { ...store.row, tags: fields.tags }; };
  assert.deepEqual(await saveDimensionFiveRoom(909, "language", { client, save }), { room: "language", by: "manual", words: [] });
  const { tags, keepModified, ...same } = saves[0], { tags: old, ...before } = { ...store.row };
  assert.deepEqual(tags, ["אור", "2029-other", "2029-dim5-room-language"]); assert.equal(keepModified, true); assert.deepEqual(same, before);
  assert.notEqual((await saveDimensionFiveRoom(909, null, { client, save })).by, "manual"); assert.deepEqual(store.row.tags, ["אור", "2029-other"]);
  await assert.rejects(saveDimensionFiveRoom(909, "mind", { client, save: async () => {} }), /not_kept/);
  await assert.rejects(saveDimensionFiveRoom(909, "mind", { client, save: async () => { throw new Error("not_admin"); } }), /not_admin/);
});

test("the proposals are complete, can be taken back, and match the rule", () => {
  const folder = "supabase/proposed/dimension-five-rooms-337/", part = text => /\$dim5\$[\s\S]*\$dim5\$/.exec(text)[0], pairs = text => [...text.matchAll(/\((\d+), '(\w+)'\)/g)].map(match => match.slice(1));
  assert.equal(part(read(`${folder}01-publishing-conventions.sql`)), part(read(`${folder}01-publishing-conventions-ROLLBACK.sql`)));
  const marks = pairs(read(`${folder}02-manual-rooms.sql`)); assert.deepEqual(marks, pairs(read(`${folder}02-manual-rooms-ROLLBACK.sql`)));
  assert.equal(new Set(marks.map(([id]) => id)).size, 10); for (const [, key] of marks) assert.ok(DIMENSION_FIVE_ROOMS.some(room => room.key === key));
  assert.match(read("SOD1820_CONTENT_FOUNDATION_CONTRACT.md"), /### 5\.1 חדר במימד חמש/);
});

test("without a film there is no control for one, and what is chosen here never plays by itself", () => {
  assert.equal(DIMENSION_FIVE_FILM.src, "");
  const entrance = read("src/components/experience2029/DimensionFiveEntrance.jsx"), film = read("src/components/experience2029/DimensionFiveFilm.jsx");
  assert.match(entrance, /FILM_READY = Boolean\(DIMENSION_FIVE_FILM\.src\) \|\| import\.meta\.env\.VITE_DIMENSION_FIVE_FILM_PLACE === "true"/); assert.match(entrance, /\{FILM_READY \? <button/);
  assert.doesNotMatch(film, /autoPlay/i); assert.match(film, /preload="none"/);
  for (const file of ["public-reading-deploy/vercel.json", "scripts/build-public-reading-production.mjs"]) assert.doesNotMatch(read(file), /DIMENSION_FIVE_FILM_PLACE/);
});
