// 337 · ציר ההתגלות: מה נכנס, למה, ובאיזו דרגה. הנושא, הביטויים והתאריכים כאן הם חומר ציבורי של ציר 2212 ודוגמאות שנכתבו לבדיקה; אין כאן מילים של תובנה שלא פורסמה.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { pictureSums2029 } from "../src/lib/research/pictureSums2029.js";
import { REVELATION_KINDS_2029, REVELATION_LENSES_2029, buildRevelation2029, hebrewDay2029, insightFocus2029, revelationCalendar2029, revelationFocus2029, revelationGrowth2029, revelationLens2029, revelationMeetings2029, revelationRays2029, revelationWhen2029 } from "../src/lib/research/revelation2029.js";
import { loadTreasury2029 } from "../src/lib/research/realityTreasury2029.js";
import { readRevelation2029, readRevelationInsight2029, revelationPassages2029 } from "../src/lib/research/revelationRead2029.js";

const read = (path) => fs.readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const NOW = Date.parse("2026-12-25T12:00:00Z"), uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const CARD = { id: "c1", slug: "tevet-axis", title: "עשרה בטבת · 2212", subtitle: "", numbers: [2212, 1237], status: "approved", approved_at: "2026-07-21T10:00:00Z", created_by: "system", image_ids: [],
  findings: [{ n: 2212, method: "משולש", phrase: "זמן גאולתנו" }, { n: 2212, phrase: "התאריך 22.12, עשרה בטבת" }, { n: 1, phrase: "הצופן «משיח טבת עשירי»" }] };
const gallery = { id: "g", name: "עדכונים", wp_gallery_id: 10001 };
const picture = (n, more) => ({ id: uuid(n), gallery_id: "g", wp_gallery_id: 10001, gallery, image_url: `https://example.test/uploads/2015/11/${n}.jpg`, thumb_url: null, published: 1, min_tier: 0, curator_hidden: false, occurred_at: null, name: "", description: "", ordering: n, primary_value: null, all_values: [], related_values: [], source: "import", image_type: "gematria", tags: [], importance: null, ocr_text: "", ...more });
const post = (id, title, date, more = {}) => ({ id, wp_id: String(id), slug: `p-${id}`, title, date, tags: [], author: null, source: "sod1820", ...more });
const message = (n, more) => ({ id: uuid(n), text: "", image_url: null, thumb_url: null, channel: "or-geula", status: "live", page_only: false, group_source_intake_public: false, expires_at: null, created_at: "2026-12-23T08:00:00Z", link_url: null, credit: null, seo_title: null, topics: [], ...more });
const cipher = (id, more) => ({ id, slug: id, title: "משיח טבת עשירי", search_term: "משיח טבת עשירי", skip_distance: 1820, primary_number: 1820, anchor_numbers: [2212], author_name: null, description: "", image_url: null, created_at: "2026-07-21T10:00:00Z", library_published_at: null, ...more });
const axis = (more = {}) => buildRevelation2029({ number: 2212, cards: [CARD], now: NOW, ...more });
const item = (made, id) => made.items.find((one) => one.id === id);
const kinds = (one) => one.why.map((why) => why.kind);

test("the focus of an axis is read from its approved topic: phrase, method, civil day, Hebrew day and cipher", () => {
  const focus = revelationFocus2029(2212, [CARD]);
  assert.equal(focus.title.phrase, "זמן גאולתנו");
  assert.deepEqual(focus.title.methods, ["קדמי"]);
  assert.equal(focus.day.text, "22.12");
  assert.deepEqual([focus.hebrew.day, focus.hebrew.month], [10, "Tevet"]);
  assert.deepEqual(focus.codes, ["משיח טבת עשירי"]);
  // נושא שרק מזכיר את המספר אינו מביא איתו את היום והצופן שלו
  const other = revelationFocus2029(1237, [CARD]);
  assert.deepEqual([other.day, other.hebrew, other.codes], [null, null, []]);
});

test("the calendar says when the two days are one day, and when they are not", () => {
  assert.deepEqual(hebrewDay2029("2015-12-22"), { day: 10, month: "Tevet" });
  const rows = revelationCalendar2029(revelationFocus2029(2212, [CARD]), ["2015", "2023", "2026"]);
  assert.deepEqual(rows.map((row) => [row.year, row.same, row.hebrew]), [["2015", true, "2015-12-22"], ["2023", true, "2023-12-22"], ["2026", false, "2026-12-20"]]);
});

test("a sum is called verified only when the engine gets exactly the written number", () => {
  const made = axis({ pictures: [
    picture(1, { name: "זמן גאולתנו = 2212 (משולש)", all_values: [2212] }),
    picture(2, { name: "זמן גאולתינו = 2212 (משולש)", all_values: [2212] }), // הכתיב הזה יוצא 2267
  ] });
  assert.ok(kinds(item(made, uuid(1))).includes("sum"));
  const other = item(made, uuid(2));
  assert.ok(!kinds(other).includes("sum"));
  assert.match(other.why.find((why) => why.kind === "link").text, /2267/);
});

test("a table inside a screenshot is read, and only a line the engine confirms becomes a sum", () => {
  assert.equal(pictureSums2029("", 2212).length, 0);
  assert.equal(pictureSums2029("טקסט כללי 2212 בלי ביטוי", 2212).length, 0);
  const made = axis({ pictures: [picture(3, { name: "עדכון", all_values: [2212], ocr_text: "2212 משולש" })] });
  assert.ok(!made.items.some((one) => kinds(one).includes("sum")));
});

test("a missing date stays missing: an upload month is said to be an upload month", () => {
  const made = axis({ pictures: [picture(4, { name: "עשרה בטבת", all_values: [2212] }), picture(5, { name: "עשרה בטבת", all_values: [2212], image_url: "https://example.test/x/5.jpg" })] });
  const month = revelationWhen2029(item(made, uuid(4)));
  assert.equal(month.text, "הועלה בנובמבר 2015");
  assert.match(month.basis, /תאריך התיעוד לא נרשם/);
  assert.equal(month.civil, undefined);
  assert.equal(revelationWhen2029(item(made, uuid(5))).text, "תאריך לא נרשם");
  // תאריך שכתוב בתמונה ומאוחר מהתיקייה פוסל אותה
  assert.equal(item(axis({ pictures: [picture(6, { name: "עשרה בטבת", description: "נרשם ב־3.1.2023", all_values: [2212] })] }), uuid(6)).iso.slice(0, 7) === "2015-11", false);
});

test("every item says why it is here, once, in its strongest rank", () => {
  const made = axis({ posts: [post(7, "המשך לצופן משיח טבת עשירי", "2020-12-20"), post(8, "משהו אחר לגמרי", "2020-12-21")], ciphers: [cipher("mine"), cipher("other", { search_term: "אחר", title: "אחר", skip_distance: 5, primary_number: 7 })] });
  assert.ok(item(made, "post-7").why.some((why) => why.kind === "link" && why.code));
  assert.equal(item(made, "post-8"), undefined, "no reason, no place on the axis");
  assert.ok(item(made, "cipher-mine"));
  assert.equal(item(made, "cipher-other"), undefined, "a shared anchor alone is not a connection");
  const placed = revelationRays2029(made).flatMap((ray) => ray.rows.flatMap((row) => [row.item.id, ...row.more.map((one) => one.id)]));
  assert.equal(new Set(placed).size, placed.length);
  assert.deepEqual(REVELATION_KINDS_2029.map((kind) => kind.name), ["עובדה", "גימטריה מאומתת", "התאמה לתאריך", "קשר מחקרי מוצע", "פרשנות"]);
  for (const one of made.items) for (const why of one.why) assert.ok(REVELATION_KINDS_2029.some((kind) => kind.key === why.kind) && why.text);
});

test("the lenses look at the same material, and a convergence is told by years, sources and writers without a score", () => {
  const made = axis({ posts: [post(7, "המשך לצופן משיח טבת עשירי", "2020-12-20"), post(9, "עשרה בטבת מאת: חיים שדה", "2015-12-22")], ciphers: [cipher("mine")], messages: [message(10, { text: "היום 22.12\nזמן גאולתנו = 2212 (משולש)\nמאת: יעקב בן" })] });
  assert.deepEqual(REVELATION_LENSES_2029.map(([key]) => key), ["time", "number", "topic", "cipher", "source", "author", "verse"]); // פסוק נוסף רק כשהוא כתוב בחומר
  assert.deepEqual(revelationLens2029(made, "time").map((row) => row.key), ["2015", "2020", "2026"]);
  assert.ok(revelationLens2029(made, "author").some((row) => row.key === "יעקב בן"));
  const { meetings } = revelationMeetings2029(made);
  assert.ok(meetings.length);
  const ids = meetings.flatMap((one) => one.items.map((two) => two.id));
  assert.equal(new Set(ids).size, ids.length, "an item is counted in one convergence");
  for (const one of meetings) assert.equal(one.score, undefined);
  assert.deepEqual(revelationGrowth2029(made).map((year) => year.year), ["2015", "2020", "2026"]);
});

test("a writer is a person: a channel, a number or the system is never presented as one", () => {
  const said = (credit) => item(axis({ messages: [message(11, { text: "זמן גאולתנו = 2212 (משולש)", credit })] }), uuid(11)).people;
  assert.deepEqual(said("יעקב בן"), ["יעקב בן"]);
  for (const credit of ["אור הגאולה", "מספר 1237", "רזיאל · AI", null]) assert.deepEqual(said(credit), []);
});

test("the daily revelation joins the axis from its own broadcast address, and hidden rows never do", () => {
  const text = "זמן גאולתנו = 2212 (משולש)", made = axis({ messages: [message(12, { text, channel: "gilui-yomi" }), message(13, { text, page_only: true }), message(14, { text, status: "off" }), message(15, { text, group_source_intake_public: true }), message(16, { text, channel: "site-news" })] });
  assert.equal(item(made, uuid(12)).href, `/broadcasts?c=gilui-yomi&u=${uuid(12)}`);
  for (const n of [13, 14, 15, 16]) assert.equal(item(made, uuid(n)), undefined);
});

// תובנה שנכתבה לבדיקה
const KASE = { original: "ראינו כבר את ״לב אחד״ בימים האלה.\n\nשיר שלום בגימטריה 886, שזה בהיפוך 688 — חיים כתר.", name: "לבדיקה", status: "לבדיקה בלבד", event: { iso: "2026-12-22", say: "אירוע לבדיקה", sources: [] },
  whys: [{ kind: "sum", sum: ["אשר", 501] }, { kind: "sum", sum: ["אשר", 502] }, { kind: "read", text: "קריאה מוצעת" }], near: [{ id: "post-7", why: [{ kind: "link", text: "הוצע במפורש" }] }] };

test("an insight stands in the centre word for word, and what the system adds stands outside its words", () => {
  const made = buildRevelation2029({ insight: KASE, posts: [post(7, "פוסט קרוב", "2026-12-24")], now: NOW }), own = item(made, "insight");
  assert.equal(own.words, KASE.original);
  assert.deepEqual(insightFocus2029(KASE).numbers, [886, 688]);
  assert.deepEqual(insightFocus2029(KASE).codes, ["לב אחד"]);
  assert.ok(own.why.some((why) => why.text === "אשר = 501"));
  assert.ok(!own.why.some((why) => why.text === "אשר = 502"), "a sum the engine rejects is not added, whoever proposed it");
  assert.ok(item(made, "post-7").why.some((why) => why.text === "הוצע במפורש"));
  assert.ok(!revelationMeetings2029(made).meetings.some((one) => one.items.some((two) => two.id === "insight")));
});

test("a published insight without a picture is an item of the axis, whole and with its permanent address", () => {
  const row = picture(17, { image_url: null, source: "update", description: "זמן גאולתנו = 2212 (משולש)", all_values: [2212], occurred_at: "2026-12-22" }), one = item(axis({ pictures: [row] }), uuid(17));
  assert.deepEqual([one.type, one.picture, one.words, one.href], ["insight", null, row.description, `/reality#look=book&doc=${uuid(17)}`]);
  assert.equal(item(axis({ pictures: [{ ...row, source: "import" }] }), uuid(17)), undefined, "a picture row that lost its picture is not an insight");
  assert.equal(item(axis({ pictures: [{ ...row, published: 0 }] }), uuid(17)), undefined);
});

test("the permanent address of a words-only insight opens in the reality book, which asks for it beside the pictures", async () => {
  const words = picture(22, { image_url: null, source: "update", description: "זמן גאולתנו = 2212 (משולש)", all_values: [2212], occurred_at: "2026-12-22" }), asked = [];
  const client = { from: (table) => { const said = [table], chain = new Proxy({}, { get: (_, key) => (key === "then" ? (done) => done({ data: table === "gallery_images" && said.includes("is image_url null") ? [words] : [], error: null }) : (...args) => { said.push([key, ...args.map(String)].join(" ")); if (key === "select") asked.push(said); return chain; }) }); return chain; } };
  const book = await loadTreasury2029({ client, readOverview: async () => ({ gals: [gallery], imgs: [picture(23, { name: "תמונה" })] }) });
  const one = book.docs.find((doc) => doc.id === uuid(22));
  assert.deepEqual([one.url, one.description, one.href, one.date.iso], [null, words.description, `/reality#look=book&doc=${uuid(22)}`, "2026-12-22"]);
  assert.equal(book.docs.length, 2);
  const own = asked.find((said) => said.includes("is image_url null"));
  for (const rule of ["eq published 1", "eq min_tier 0", "not curator_hidden is true", "eq source update"]) assert.ok(own.includes(rule), rule);
});

test("the reader asks only for public rows, names a source that failed, and opens with the rest", async () => {
  const paths = [], rows = async (path) => { paths.push(decodeURIComponent(path.replace(/\+/g, " "))); if (path.startsWith("channel_updates")) throw new Error("down"); return path.startsWith("topic_cards_public") ? [CARD] : path.startsWith("posts") ? [post(7, "המשך לצופן משיח טבת עשירי", "2020-12-20"), post(18, "טיוטה של משיח טבת עשירי", "2020-12-20", { tags: ["טיוטה"] })] : []; };
  const made = await readRevelation2029(rows, 2212);
  assert.deepEqual(made.missing, ["ההודעות"]);
  assert.ok(item(made, "post-7"));
  assert.equal(item(made, "post-18"), undefined);
  await readRevelationInsight2029(rows, KASE);
  for (const path of paths) {
    if (path.startsWith("gallery_images")) assert.match(path, /published=eq\.1&min_tier=eq\.0&curator_hidden=not\.is\.true/);
    if (path.startsWith("channel_updates")) assert.match(path, /status=eq\.live&page_only=eq\.false&group_source_intake_public=eq\.false/);
    if (path.startsWith("topic_cards_public")) assert.match(path, /status=eq\.approved/);
    if (path.startsWith("els_records")) assert.match(path, /status=eq\.published&visibility=eq\.public/);
  }
  assert.ok(paths.every((path) => !/rpc\/|insert|update=/.test(path)));
});

test("a post that speaks of the research only inside its text is on the axis, and says exactly that", async () => {
  const paths = [], rows = async (path) => { const said = decodeURIComponent(path.replace(/\+/g, " ")); paths.push(said); return path.startsWith("topic_cards_public") ? [CARD] : !path.startsWith("posts") ? [] : /content\.match/.test(said) ? [post(19, "אירועי הקיץ", "2021-07-30")] : /content\.like/.test(said) ? [post(20, "קובץ שמע", "2015-07-28"), post(21, "טיוטה פנימית", "2015-07-29", { source: "gpt-draft" })] : []; };
  const made = await readRevelation2029(rows, 2212);
  assert.deepEqual(item(made, "post-19").why.filter((why) => why.kind !== "fact").map((why) => [why.kind, why.text]), [["link", "בתוך הפוסט זמן גאולתנו כתוב ליד 2212"]]);
  assert.deepEqual(item(made, "post-20").why.filter((why) => why.kind !== "fact").map((why) => [why.text, why.code]), [["הצופן משיח טבת עשירי נזכר בתוך הפוסט", "משיח טבת עשירי"]]);
  assert.equal(item(made, "post-21"), undefined);
  assert.equal(paths.filter((path) => /content\.(?:like|match)/.test(path)).length, 2);
  // פוסט שנמצא גם בשמו נרשם פעם אחת
  const both = axis({ posts: [post(7, "המשך לצופן משיח טבת עשירי", "2020-12-20", { said: [{ code: "משיח טבת עשירי" }] })] });
  assert.equal(item(both, "post-7").why.filter((why) => why.code).length, 1);
});

test("passages of a post are its own sentences, never cut in the middle", () => {
  const focus = revelationFocus2029(2212, [CARD]), [only, ...rest] = revelationPassages2029("<p>שורה שאינה קשורה בכלל לעניין</p><p>המספר 2212 חוזר גם כאן.</p>", focus);
  assert.equal(only, "המספר 2212 חוזר גם כאן.");
  assert.equal(rest.length, 0);
});

test("the axis stands at the head of its existing address, and every existing link of the page still opens", () => {
  const page = read("src/pages/PublicHistory2029Page.jsx"), world = read("src/components/research/WorldRealm2029.jsx");
  assert.match(page, /RevelationPage2029 = React\.lazy/, "loaded on demand");
  assert.match(page, /path === "\/timeline" && !hash\.startsWith\("#ev-"\) && !new URLSearchParams\(search\)\.has\("page"\)/, "one event and a page of the list open the list itself");
  assert.match(page, /applySeo\(/);
  assert.match(world, /Axis2029 = React\.lazy/);
  assert.match(world, /<Room id="time"/, "the room keeps its address");
  for (const file of ["src/lib/research/revelation2029.js", "src/lib/research/revelationRead2029.js", "src/components/research/Revelation2029.jsx", "src/components/research/RevelationPage2029.jsx"]) assert.doesNotMatch(read(file), /\.(?:insert|upsert|rpc|invoke)\(|getSession|dangerouslySetInnerHTML/, file);
});

test("real data only, no sample insight, comparison, candidate river or extra reader admitted", () => {
  assert.match(read("src/components/contributor2029/hall/hallSwitch2029.js"), /RESEARCHER_HALLS_REVIEW = false/);
  assert.doesNotMatch(read("src/components/research/RevelationPage2029.jsx"), /insightDemo|InsightCase/);
  assert.match(read("src/components/research/Revelation2029.jsx"), /const way = RESEARCHER_HALLS_REVIEW \? pickOf.* : "whole"/);
  const realm = read("src/lib/research/worldRealm2029.js");
  assert.match(realm, /COMMUNITY_STREAM_ADMITTED_2029 = false/);
  assert.match(realm, /COLLECTIVE_READ_ADMITTED_2029 = false/);
  assert.match(realm, /CONTRIBUTIONS_STREAM_ADMITTED_2029 = false/);
  assert.match(read("src/lib/research/realityTreasury2029.js"), /TREASURY_SHOWS_CANDIDATES_2029 = false/);
});

test("one page: the convergence is its heart and the years follow, and the earlier designs are only a comparison", () => {
  const view = read("src/components/research/Revelation2029.jsx");
  assert.match(view, /pickOf\("as", REVELATION_WAYS_2029, "whole"\)/, "the plain address opens the axis with the convergence inside it");
  assert.ok(view.indexOf("<Meeting axis={axis}") < view.indexOf("<Axis {...props} whole={whole} />"), "the heart stands before the years");
  assert.match(view, /const ways = RESEARCHER_HALLS_REVIEW \? <nav/, "a release shows one design and no switch");
  // אותו רישום יכול לעמוד גם בלב וגם על הציר: לכל מקום מזהה משלו, והכתובת זוכרת איפה הוא נפתח
  assert.match(view, /id=\{`rv-\$\{place\}\$\{one\.id\}`\}/);
  assert.match(view, /id=\{`row-\$\{place\}\$\{one\.id\}`\}/);
  assert.match(view, /from: !shut && heart \? "heart" : null/);
  assert.match(view, /className="rv29-branches" role="group"/, "on a phone the five ranks stand in one row");
});

test("a list that was opened on the axis stays open on the way back, and a new visit starts closed", () => {
  const page = read("src/components/research/Revelation2029.jsx");
  assert.match(page, /if \(arrival !== "POP"\) openedLists\.clear\(\)/);
  assert.equal((page.match(/<Rest /g) || []).length, (page.match(/<Rest .*?keep=/g) || []).length, "every list has its own name");
  assert.equal((page.match(/<Ray /g) || []).length, (page.match(/<Ray .*?keep=/g) || []).length);
});
