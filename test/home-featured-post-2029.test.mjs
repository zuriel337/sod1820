import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { HOME_FEATURED_POST_2029, projectHomeFeaturedPost } from "../src/lib/research/homeFeaturedPost2029.js";

// ZURIEL 8.11.2026: one existing Post first on Home, linked to its own address, the tree note beneath it, the on-screen numbers labelled.
const row = (extra = {}) => ({ id: 5107, slug: "sharshar-elections-redemption-hints-draft", title: "הבחירות לכנסת ה־26 — כשהמספרים מתחילים להתחבר", image_url: "https://x.test/p.jpg", thumb_url: "https://x.test/t.jpg", tags: [], categories: ["בחירות"], home_hidden: false, source: "sod1820", wp_id: 5107, ...extra });

test("the card links to the existing Post itself (no copy), with the exact approved note and the on-screen numbers", () => {
  const card = projectHomeFeaturedPost(row());
  assert.equal(card.id, 5107); assert.match(card.href, /sharshar-elections-redemption-hints-draft/); assert.equal(card.poster, "https://x.test/t.jpg");
  assert.equal(card.note, "הבורא מדבר דרך כל המציאות. התיעוד הזה הוא חלק מעץ המציאות שנבנה בימים אלה — מערכת המחברת בין אירועים, מקורות, מספרים ורמזים. החיבורים המוצגים כאן הם חלק מתהליך הגילוי והם עשויים להתפתח ככל שיתגלו עוד חיבורים. זה רק חלק — היכנסו לפוסט לראות.");
  assert.deepEqual(HOME_FEATURED_POST_2029.numbers.map(item => item.value), ["14", "1,437", "140", "396", "78", "6:18", "14"]);
  assert.ok(HOME_FEATURED_POST_2029.numbers.every(item => item.label), "every number says what it is");
});

test("a different, hidden or suppressed Post is never featured; nothing is invented", () => {
  assert.equal(projectHomeFeaturedPost(row({ id: 5108 })), null);
  assert.equal(projectHomeFeaturedPost(row({ home_hidden: true })), null);
  assert.equal(projectHomeFeaturedPost(row({ tags: ["טיוטה"] })), null);
  assert.equal(projectHomeFeaturedPost(row({ slug: null })), null);
  assert.equal(projectHomeFeaturedPost(row({ title: "  " })), null);
  assert.equal(projectHomeFeaturedPost(null), null);
});

test("the featured editorial card appears once in the Royal Treasury, separate from recent updates and Now pins", async () => {
  const home = await readFile(new URL("../src/components/experience2029/HomeComposition2029.jsx", import.meta.url), "utf8");
  const body = home.slice(home.indexOf('data-experience-capability="home-composition"'));
  const recent = body.indexOf("<PostLatestUpdates2029 home"), treasury = body.indexOf('title="אוצר המלוכה"');
  assert.ok(recent > 0 && recent < treasury);
  assert.match(body.slice(treasury), /<HomeFeaturedPost2029 state=\{featured\} mediaFor=\{homeMediaProps2029\} \/>/);
  assert.equal((body.match(/<HomeFeaturedPost2029 /g) || []).length, 1);
  assert.match(home, /featured\.post\?\.slug,/);
  const css = await readFile(new URL("../src/components/experience2029/homeComposition2029.css", import.meta.url), "utf8");
  assert.match(css, /\.h29-featured\.h29-skel \{ min-height: 1140px; \}/);
});

test("the whole message is ONE feed item for 'עכשיו': same post:<id> identity, headline + note + numbers + connections + interpretation as one body", async () => {
  const { featuredFeedItem, featuredBodyText } = await import("../src/lib/research/homeFeaturedPost2029.js");
  const { postRowToWorldUpdate } = await import("../src/lib/research/worldDiscoveryStream.js");
  const { mergeSystemFeedItems } = await import("../src/lib/systemFeed2029.js");
  const { nowModels } = await import("../src/lib/nowPublications2029.js");
  const { feedRows } = await import("../src/lib/systemFeed2029.js");
  const inPin = Date.parse("2026-11-12T12:00:00Z"), afterPin = Date.parse("2026-11-14T06:00:00Z");
  const item = featuredFeedItem(row({ date: "2026-09-30T08:55:00Z", excerpt: "תקציר ישן" }), postRowToWorldUpdate, HOME_FEATURED_POST_2029, inPin);
  assert.equal(item.id, "post:5107"); assert.equal(item.label, HOME_FEATURED_POST_2029.headline);
  for (const part of ["הבורא מדבר דרך כל המציאות", "התיעוד הזה הוא חלק מעץ המציאות", "המסר:", "46 הוא היפוך של 64, דין", "מה שנראה דין מתגלה כרחמים", "סוד הבינה, 67", "1,437 (לייקים)", "618 = משיח צדקינו", "396 = הישועה = דויד בן ישי", "78 = מחל", "64 = דין", "פ״ז", "שרשר = 1000"]) assert.ok(item.fullText.includes(part), part);
  assert.equal(item.at, "2026-11-08T04:18:00.000Z"); assert.equal(item.pinned, true); assert.equal(item.liveDot, "עדכון חדש בפוסט");
  // The pin is ONE window of at most 72 hours (System Frame v2 §10.8 addendum, 11.11.2026): it expires by itself, the Post keeps its place by time.
  assert.equal(item.pinUntil, "2026-11-14T06:00:00.000Z"); assert.equal(item.central.groups.map(group => group.value).join(","), "1011,1234");
  // The short central message is the item's summary while pinned (the same words on Home, in "עכשיו" and in the World).
  assert.equal(item.central.lead, "הבורא פועל בהפוך על הפוך דרך כל המציאות"); assert.equal(item.summary, "הבורא פועל בהפוך על הפוך דרך כל המציאות. אין כאן שום ימין ושום שמאל. הכול — אין עוד מלבדו.");
  const expired = featuredFeedItem(row({}), postRowToWorldUpdate, HOME_FEATURED_POST_2029, afterPin);
  assert.equal(expired.pinned, false); assert.equal(expired.pinUntil, null); assert.equal(expired.liveDot, null);
  assert.equal(featuredFeedItem(row({ home_hidden: true }), postRowToWorldUpdate), null);
  // The stream's own item for the same Post can never make a second row: ours is listed first and wins.
  const streamItem = postRowToWorldUpdate(row({ date: "2026-11-07T00:00:00Z" }));
  const merged = mergeSystemFeedItems([item], [streamItem]);
  assert.equal(merged.length, 1); assert.equal(merged[0].label, HOME_FEATURED_POST_2029.headline);
  const [model] = nowModels(feedRows(merged, { now: Date.parse("2026-11-08T12:00:00Z"), limit: 10 }));
  assert.equal(model.title.startsWith("ממשלת אייזנקוט"), true); assert.ok(model.fullText.includes("חיבורים במספרים"));
  assert.ok(!featuredBodyText().includes("608"), "only what 618 is, not the other spelling");
  assert.equal(featuredBodyText().split("\n").length, 8, "headline, message, statement, 1234, 1011, note, numbers, connections");
  assert.match(featuredBodyText(), /ממשלת משיח בן דוד = 1234 · התגלות השכינה = 1234/);
  assert.match(featuredBodyText(), /המשיח פועל במעשים = 1011 · הגאלה תבא בהיסח הדעת = 1011 · קץ זוהמת הנחש = 1011/);
  assert.match(featuredBodyText(), /אין עוד מלבדו/);
});

test("language (public_language_revelation_geula_law): discovery/hint voice, no research voice, the owner's framing kept as framing; the video sits where earlier post videos live", async () => {
  const { existsSync } = await import("node:fs");
  const all = [HOME_FEATURED_POST_2029.note, HOME_FEATURED_POST_2029.messageTitle, ...HOME_FEATURED_POST_2029.message, HOME_FEATURED_POST_2029.connectionsTitle, HOME_FEATURED_POST_2029.connectionsFootnote, HOME_FEATURED_POST_2029.numbersTitle].join(" ");
  assert.doesNotMatch(all, /מחקר|ממצא/, "'מחקר' is not the public default voice");
  assert.match(HOME_FEATURED_POST_2029.message[0], /משויך לגוש הימין.*ולא תיאור של חלוקת המנדטים הרשמית/, "the bloc numbers are framed as a reading, not as the official seat split; same wording as the Post's own block (ZURIEL 10.11.2026)");
  assert.doesNotMatch(HOME_FEATURED_POST_2029.message[0], /כביכול/, "no repeated 'כביכול' on Home: the Post says it once, plainly");
  assert.ok(HOME_FEATURED_POST_2029.message.some(line => line.includes("46") && line.includes("64") && line.includes("67")));
  assert.doesNotMatch(all, /הוכיח|ודאי|בוודאות|המשיח הוא/, "no certainty, no messianic identification of a person");
  for (const path of [HOME_FEATURED_POST_2029.video.src, HOME_FEATURED_POST_2029.video.poster]) assert.ok(existsSync(new URL("../public" + path, import.meta.url)), path);
});

test("the approved cipher post strip uses only its public category, near the library entry", async () => {
  const { HOME_SECTIONS_2029 } = await import("../src/lib/research/homeSections2029.js");
  assert.equal(HOME_SECTIONS_2029.ciphers, true);
  const home = await readFile(new URL("../src/components/experience2029/HomeComposition2029.jsx", import.meta.url), "utf8");
  assert.match(home, /HOME_SECTIONS_2029\.ciphers[^]*?<LatestCipherRowSlot2029/);
  const shelf = await readFile(new URL("../src/components/experience2029/LatestCipherRowSlot2029.jsx", import.meta.url), "utf8");
  assert.match(shelf, /category=צפונות בתורה/);
  assert.match(shelf, /src=\{NOW_SOURCE_LOGOS\.els\.src\}/);
  assert.doesNotMatch(home, /getTzofonStories/);
});

test("no single stray numbers, and Home shows words only: the numbers live inside the Post (the feed body keeps them)", async () => {
  assert.ok(!HOME_FEATURED_POST_2029.numbers.some(item => item.value === "6"), "the lone '6' (friends badge) was removed at the owner's request");
  const home = await readFile(new URL("../src/components/experience2029/HomeFeaturedPost2029.jsx", import.meta.url), "utf8");
  assert.doesNotMatch(home, /post\.numbers|post\.connections/, "the Home card renders no number strip and no connections");
  assert.match(home, /data-home-featured-note="true"/);
  assert.equal((HOME_FEATURED_POST_2029.note.match(/בבנייה|נבנה/g) || []).length, 1, "'under construction' is said once, not twice");
  assert.match(HOME_FEATURED_POST_2029.note, /^הבורא מדבר דרך כל המציאות\./); assert.match(HOME_FEATURED_POST_2029.note, /רק חלק/);
  assert.doesNotMatch(home, /bridge/, "no second line");
});

test("the Home numbers (ZURIEL 11.11.2026: 1011 first, then 1234), each phrase read from the canonical regular method (engine, 10.11.2026), plus the owner's sentence; no caption line", () => {
  const [g1011, g1234] = HOME_FEATURED_POST_2029.highlights;
  assert.deepEqual([g1011.value, g1234.value], [1011, 1234]);
  assert.ok(!JSON.stringify(HOME_FEATURED_POST_2029.highlights).includes("אירן ארהב"), "the spelling the engine reads as 1010 is never listed under 1011");
  assert.ok(!JSON.stringify(HOME_FEATURED_POST_2029).includes("1437"), "1437 lives only in the Post itself (ZURIEL 10.11.2026), not on Home");
  assert.deepEqual([...g1234.phrases], ["ממשלת משיח בן דוד", "התגלות השכינה"]);
  assert.deepEqual([...g1011.phrases], ["10.11.2026 — יום השבעת הכנסת ה־26", "המשיח פועל במעשים", "הגאלה תבא בהיסח הדעת", "קץ זוהמת הנחש", "איראן ארהב ישראל"]);
  assert.equal(HOME_FEATURED_POST_2029.statement, "מה שאנחנו רואים בעיניים הכול פעולות של הבורא, שפועל בהפוך על הפוך דרך כל המציאות. אין כאן שום ימין ושום שמאל. הכול — אין עוד מלבדו.");
  assert.ok(!JSON.stringify(HOME_FEATURED_POST_2029.highlights).includes("תתאה גבר"));
  const card = projectHomeFeaturedPost(row(), HOME_FEATURED_POST_2029);
  assert.equal(card.highlights.length, 2); assert.equal(card.statement, HOME_FEATURED_POST_2029.statement);
});

test("the Home 1234 block links to the number's own window; each phrase to the same number focused on it", async () => {
  const { numberExpressionFocusHref } = await import("../src/lib/research/numberExpressionFocus.js");
  const { readFile } = await import("node:fs/promises");
  assert.equal(numberExpressionFocusHref(1234, { method: "רגיל" }), "/2029/number/1234?method=%D7%A8%D7%92%D7%99%D7%9C");
  assert.match(numberExpressionFocusHref(1234, { expression: "התגלות השכינה", method: "רגיל" }), /\/number\/1234\?focus=/);
  const jsx = await readFile(new URL("../src/components/experience2029/HomeFeaturedPost2029.jsx", import.meta.url), "utf8");
  assert.match(jsx, /data-home-featured-spot-link="number"/); assert.match(jsx, /data-home-featured-spot-link="phrase"/);
});

test("the Now band is carried by the featured feed item and holds the WHOLE update from the one config: both groups, every phrase, the sentence; three days from 10.11.2026", async () => {
  const { featuredFeedItem } = await import("../src/lib/research/homeFeaturedPost2029.js");
  const { postRowToWorldUpdate } = await import("../src/lib/research/worldDiscoveryStream.js");
  const item = featuredFeedItem(row({ date: "2026-09-30T08:55:00Z" }), postRowToWorldUpdate);
  assert.deepEqual({ from: item.band.from, days: item.band.days }, { from: "2026-11-10", days: 3 });
  assert.deepEqual(item.band.groups.map(g => g.value), [1011, 1234]);
  assert.deepEqual(item.band.groups.flatMap(g => g.phrases), HOME_FEATURED_POST_2029.highlights.flatMap(g => [...g.phrases]));
  assert.equal(item.band.statement, HOME_FEATURED_POST_2029.statement);
});

test("a later edit of the featured elections Post is ranked in Now by edit time, without a fake unit addition", async () => {
  const { featuredFeedItem } = await import("../src/lib/research/homeFeaturedPost2029.js");
  const { postRowToWorldUpdate } = await import("../src/lib/research/worldDiscoveryStream.js");
  const { nowModels } = await import("../src/lib/nowPublications2029.js");
  const { feedRows } = await import("../src/lib/systemFeed2029.js");
  // The edit must be LATER than the newest registered unit/station of the Post (29.12.2026 13:23Z, the Yaakov Asher unit), otherwise the newest registered
  // update correctly leads (seriesLatestFace2029); this keeps the test's premise, a Post edit newer than every unit addition, true.
  const now = Date.parse("2026-12-31T08:00:00Z");
  const edited = featuredFeedItem(row({ date: "2026-09-30T08:55:06Z",
    modified: "2026-12-30T10:00:00Z", tags: ["מפת המציאות"] }),
    postRowToWorldUpdate, HOME_FEATURED_POST_2029, now);
  const [model] = nowModels(feedRows([edited], { now, limit: 10 }), now);
  assert.equal(model.id, "post:5107");
  assert.equal(model.title, row().title, "the current Post title replaces the fixed featured headline after a later edit");
  assert.equal(model.at, "2026-12-30T10:00:00.000Z");
  const { publicPostHref } = await import("../src/lib/publicPostUrls.js");
  assert.equal(model.href, publicPostHref(row()), "the Post's own canonical address");
  assert.equal(model.href, "/sharshar-elections-redemption-hints-draft");
  assert.equal(model.typeLabel, "פוסט · נערך");
  assert.equal(model.item.sourceUpdate, null);
});
