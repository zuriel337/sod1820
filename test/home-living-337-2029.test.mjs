// "הבית החי" (ZURIEL 4.12.2026, round 5): the living Home is built on the existing Home data; nothing is removed, nothing is written, the default Home is unchanged.
// FUNCTION tests run the real model and reader code; the SOURCE tests pin wiring (gate, lazy chunk, no shell import, preserved capabilities). Browser acceptance: real-acceptance/ACCEPTANCE.md.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { treasureMarks, treasureCards, treasureHeadline, verifyMark, gematriaIntakes, streamEntries, numberThread, orbRanks, layersOfValue, STREAM_KINDS } from "../src/lib/research/homeLiving2029Model.js";
import { fetchMarkedTreasures2029, fetchLatestGematriaWords2029, fetchProcessedOrGeula2029, OR_GEULA_PROCESSED } from "../src/lib/research/homeLiving2029Readers.js";
import { homeLivingRequested, HOME_LIVING_DEFAULT } from "../src/lib/homeLivingGate2029.js";
import { HOME_LIVING_COPY_HE } from "../src/lib/homeLivingCopy2029.js";

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const living = read("src/components/experience2029/HomeLiving2029.jsx");
const composition = read("src/components/experience2029/HomeComposition2029.jsx");
const page = read("src/pages/Home2029Page.jsx");
const readers = read("src/lib/research/homeLiving2029Readers.js");
const css = read("src/components/experience2029/homeLiving2029.css");

// the three real treasure notes (gallery_images.treasure = true), as written by the curator
const NOTES = [
  { id: "t1", description: "מתי היום הזה ?? יום = 1820 - עת = 1820 במשולש... יום הגאולה הוא יום אשר הוא לא יום ולא לילה הוא יום ארוך כנאמר בנבואת זכריה י\"ד (14) קָרֵב יוֹם, קָרֵב יוֹם, אֲשֶׁר הוּא לֹא יוֹם וְלֹא לַיְלָה בנוסף יש לנו 66 = בן דוד ", primary_value: 1820, occurred_at: "2019-04-01", href: "/world?x=1", thumb_url: "https://x/t1.jpg" },
  { id: "t2", description: "הגאולה מעל הזמן. שכותבים השנה נקבל 1820", primary_value: 1820, occurred_at: "2015-12-01", href: "/world?x=2", thumb_url: "https://x/t2.jpg" },
  { id: "t3", name: "הנני עושה חדשה", description: "הנבואה המפורסמת בדיוק בגימטריה 1820 = סוד הויה... 358 = משיח... הבורא אומר לנו שצמיחת הגאולה תעשה דרך החדשות ודרך המספר הקדוש 1820 מהות ושם האתר הזה\n", primary_value: 1820, occurred_at: "2023-07-01", href: "/world?x=3", thumb_url: "https://x/t3.jpg" },
];

test("treasure marks: only numbers the curator wrote (phrase = number, number = phrase, the image's own value) - nothing invented", () => {
  const first = treasureMarks({ description: NOTES[0].description, primaryValue: 1820 });
  assert.deepEqual(first.map(mark => [mark.number, mark.phrase]), [[1820, "יום"], [1820, "עת"], [66, "בן דוד"]]);
  assert.equal(first[1].methodNote, "במשולש");
  assert.deepEqual(treasureMarks({ description: NOTES[1].description, primaryValue: 1820 }).map(mark => [mark.number, mark.phrase]), [[1820, null]], "the image's own value stands alone when the note names no phrase");
  assert.deepEqual(treasureMarks({ description: NOTES[2].description, primaryValue: 1820 }).map(mark => [mark.number, mark.phrase]), [[1820, "סוד הויה"], [358, "משיח"]]);
  assert.deepEqual(treasureMarks({ description: "שלום עולם", primaryValue: null }), [], "no number written: no mark");
});

test("verification uses the calculator engine's methods; a phrase the engine does not hit, or no phrase, stays 'unverified' with its reason", () => {
  const compute = phrase => (phrase === "משיח" ? [{ displayLabel: "רגיל", computedValue: 358 }] : [{ displayLabel: "רגיל", computedValue: 56 }]);
  assert.equal(verifyMark({ number: 358, phrase: "משיח" }, compute).state, "verified");
  assert.equal(verifyMark({ number: 358, phrase: "משיח" }, compute).method, "רגיל");
  assert.equal(verifyMark({ number: 1820, phrase: "יום" }, compute).state, "unverified");
  assert.equal(verifyMark({ number: 1820, phrase: null }, compute).state, "unverified");
  assert.equal(verifyMark({ number: 1820, phrase: "יום" }, null).state, "unverified", "no engine loaded is never a pass");
});

test("treasure cards and headline: three marked treasures, 1820 the number they share, links to the number page and the exact gallery image", () => {
  const cards = treasureCards(NOTES, { compute: () => [] });
  assert.equal(cards.length, 3);
  assert.equal(cards[2].title, "הנני עושה חדשה");
  assert.equal(cards[1].title, "הגאולה מעל הזמן", "an unnamed image is titled by the first clause of the note");
  assert.ok(cards.every(card => card.marks.every(mark => /^\/number\/\d+$/.test(mark.href) || /^\/2029\/number\/\d+$/.test(mark.href))));
  const headline = treasureHeadline(cards);
  assert.equal(headline.number, 1820);
  assert.equal(headline.count, 3);
  assert.equal(headline.total, 3);
  assert.equal(treasureCards([{ id: "x", description: "בלי מספר", primary_value: null }]).length, 0, "a row without a mark is not a treasure card");
});

test("gematria stream: published phrases grouped by day of entry, newest first, no duplicate phrase, links to the expression on its number page", () => {
  const rows = [
    { phrase: "אור", ragil: 207, created_at: "2026-11-26T15:32:54Z" }, { phrase: "אור", ragil: 207, created_at: "2026-11-26T15:30:00Z" },
    { phrase: "גאולה", ragil: 50, created_at: "2026-11-26T10:00:00Z" }, { phrase: "משיח", ragil: 358, created_at: "2026-11-20T10:00:00Z" },
    { phrase: "", ragil: 5, created_at: "2026-11-20T10:00:00Z" }, { phrase: "ללא ערך", ragil: null, created_at: "2026-11-20T10:00:00Z" },
  ];
  const groups = gematriaIntakes(rows);
  assert.deepEqual(groups.map(group => group.items.map(item => item.phrase)), [["אור", "גאולה"], ["משיח"]]);
  assert.equal(groups[0].count, 2);
  assert.match(groups[0].items[0].href, /^\/(?:2029\/)?number\/207/);
});

test("the stream merges the site's updates, outside sources, gematria intakes and PROCESSED Or HaGeula items newest first; the filters cover every kind", () => {
  const own = [
    { id: "post:1", title: "פוסט", href: "/post/a", at: "2026-12-03T10:00:00Z", typeLabel: "פוסט", item: { sourceKind: "post", categories: [] } },
    { id: "post:2", title: "סרטון", href: "/post/b", at: "2026-12-02T10:00:00Z", typeLabel: "פוסט", item: { sourceKind: "post", categories: ["וידאו"] } },
    { id: "gallery:1", title: "תמונה", href: "#x", at: "2026-12-01T10:00:00Z", typeLabel: "נוסף לזרם", item: { sourceKind: "gallery_update" } },
  ];
  const external = [{ id: "ext:1", title: "מקור", href: "/world", at: "2026-12-03T12:00:00Z", typeLabel: "מקור" }];
  const gem = gematriaIntakes([{ phrase: "אור", ragil: 207, created_at: "2026-11-26T15:00:00Z" }]);
  const orGeula = [{ id: "u1", title: "שיעור", href: "/or-geula/video/u1", at: "2026-12-04T08:00:00Z", processing: "ai" }, { id: "u2", title: "כותרת", href: "/or-geula/video/u2", at: "2026-12-02T08:00:00Z", processing: "source" }];
  const rows = streamEntries({ own, external, gem, orGeula });
  assert.deepEqual(rows.map(row => row.id), ["or-geula:u1", "ext:1", "post:1", "post:2", "or-geula:u2", "gallery:1", gem[0].id]);
  assert.deepEqual(new Set(rows.map(row => row.kind)), new Set(["ext", "post", "video", "src", "gem"]));
  assert.match(rows[0].label, /עובד ב־AI/);
  assert.match(rows.find(row => row.id === "or-geula:u2").label, /כותרת מהמקור/);
  assert.deepEqual(STREAM_KINDS.map(([key]) => key), ["all", "post", "video", "gem", "ext", "src"]);
});

test("number thread: tags that return across posts (a hint, not a proof); 1820 always shown", () => {
  const posts = [
    { slug: "a", title: "א", tags: ["631", "14", "מפת המציאות"], date: "2026-12-03" }, { slug: "b", title: "ב", tags: ["631", "1820"], date: "2026-12-01" },
    { slug: "c", title: "ג", tags: ["386"], date: "2026-11-01" },
  ];
  const beads = numberThread(posts);
  assert.deepEqual(beads.map(bead => [bead.number, bead.count]), [[631, 2], [1820, 1]]);
  assert.equal(beads[0].posts.length, 2);
  assert.match(beads[0].posts[0].href, /^\/post\//);
  assert.deepEqual(orbRanks([5, 7, 9]).map(orb => orb.rank), [0, 1, 2]);
  assert.ok(orbRanks([5, 7, 9])[0].intensity > orbRanks([5, 7, 9])[2].intensity, "size by rank, never by a count");
});

test("1237 layers: a phrase appears once per layer where it reaches the value", () => {
  const rows = [{ phrase: "משיח בן דוד", ragil: 1237, misratar: null, gadol: null }, { phrase: "התגלות", ragil: 844, misratar: 1237, gadol: null }, { phrase: "משיח בן דוד", ragil: 1237 }];
  const layers = layersOfValue(rows, 1237);
  assert.deepEqual(layers.map(layer => [layer.key, layer.items.map(item => item.phrase)]), [["ragil", ["משיח בן דוד"]], ["misratar", ["התגלות"]]]);
});

test("readers are read-only and bounded: treasure = gallery_images.treasure, gematria = published tier 3 not encrypted, Or HaGeula = existing collection reader + enrichment filter", async () => {
  assert.doesNotMatch(readers, /\.(insert|update|upsert|delete|rpc)\(/);
  const calls = [];
  const b = new Proxy({}, { get: (_, name) => name === "then" ? undefined : (...args) => { calls.push([name, ...args]); return name === "limit" || name === "range" ? Promise.resolve({ data: [], error: null }) : b; } });
  await fetchMarkedTreasures2029({ api: { from: table => { calls.push(["from", table]); return b; } } });
  assert.deepEqual(calls.find(call => call[0] === "from"), ["from", "gallery_images"]);
  assert.ok(calls.some(call => call[0] === "eq" && call[1] === "treasure" && call[2] === true), "only the curator's marked treasures");
  assert.ok(calls.some(call => call[0] === "eq" && call[1] === "min_tier" && call[2] === 0));
  assert.ok(calls.some(call => call[0] === "not" && call[1] === "curator_hidden"));
  calls.length = 0;
  await fetchLatestGematriaWords2029({ api: { from: table => { calls.push(["from", table]); return b; } } });
  assert.ok(calls.some(call => call[0] === "eq" && call[1] === "visibility_tier" && call[2] === 3));
  assert.ok(calls.some(call => call[0] === "eq" && call[1] === "is_published" && call[2] === true));
  assert.ok(calls.some(call => call[0] === "or" && /is_encrypted\.is\.null,is_encrypted\.eq\.false/.test(call[1])), "never an encrypted phrase");
  calls.length = 0;
  const result = await fetchProcessedOrGeula2029({ api: { from: table => { calls.push(["from", table]); return b; } } });
  assert.deepEqual(result.items, []);
  const processed = calls.find(call => call[0] === "in");
  assert.deepEqual(processed.slice(1), ["enrichment_status", ["enriched", "done", "source_title"]], "only items that completed processing; pending and seo_held never");
  assert.deepEqual(OR_GEULA_PROCESSED, { enriched: "ai", done: "ai", source_title: "source" });
});

test("gate: on by default for everyone (one constant); ?home=classic / ?home=living are honoured in dev and preview builds only, never in production", () => {
  assert.equal(HOME_LIVING_DEFAULT, true);
  assert.equal(homeLivingRequested({ search: "" }), true);
  assert.equal(homeLivingRequested({ search: "?home=classic" }), true, "a production build ignores the parameter");
  assert.equal(homeLivingRequested({ search: "?home=classic", dev: true }), false);
  assert.equal(homeLivingRequested({ search: "?home=classic", build: true }), false);
  assert.equal(homeLivingRequested({ search: "?home=living", dev: true }), true);
  assert.equal(homeLivingRequested({ search: "", build: true }), true);
  assert.match(page, /homeLivingRequested\(\{ search: location\.search, build: import\.meta\.env\.VITE_HOME_LIVING_2029 === "true", dev: Boolean\(import\.meta\.env\.DEV\) \}\)/);
  assert.match(page, /living=\{living\}/);
});

test("Speed Law: the living layout is a lazy chunk; no static import joins the shell or the Home route", () => {
  assert.match(composition, /const HomeLiving2029 = lazy\(\(\) => import\("\.\/HomeLiving2029\.jsx"\)\)/);
  assert.doesNotMatch(composition, /^import .*HomeLiving2029/m);
  assert.doesNotMatch(page, /HomeLiving2029/);
  for (const shell of ["src/components/experience2029/Sod2029Shell.jsx", "src/components/experience2029/SystemFrame2029.jsx"]) assert.doesNotMatch(read(shell), /HomeLiving2029|homeLiving2029/);
  assert.match(living, /import\("\.\.\/\.\.\/lib\/research\/homeLiving2029Readers\.js"\)/, "readers load when a section is admitted");
});

test("no existing Home capability is removed: the classic layout is intact, and the living layout draws each capability once, in its own order", () => {
  const classic = composition.slice(composition.lastIndexOf('data-experience-capability="home-composition"'));
  const livingReturn = composition.slice(composition.indexOf("if (living) {"), composition.lastIndexOf('data-experience-capability="home-composition"'));
  for (const kept of ["<HomeEntryBand", "<HomeStreamVideo2029", "<SiboniGate50HomeCard2029", "<HomeStandalonePosts", "<DimensionFiveRow2029", "<HomeExternalIntake2029", "<HomeAvailabilityMap", "{newsletterEnd}", "{pulseSection(", "{moreDetails}", "data-home-user-area=\"open\"", "data-home-life-journey"]) assert.ok(composition.includes(kept), kept);
  assert.match(classic, /<div className="h29-band" data-home-band="true">/, "the classic band is intact");
  assert.match(classic, /<HomeTools2029 calculator=\{calculator\} now=\{now\} showNow/);
  assert.match(classic, /<HomeStandalonePosts exclude=\{standaloneExclude\}/, "the classic layout keeps its separate recent-posts list");
  // the living layout carries what it replaced, in slots of the one living chunk
  for (const carried of ["<PostLatestUpdates2029 home postsOnly firstCount={HOME_LATEST_LIVING}", "<HomeTools2029", "<HomeEntryBand", "<SiboniGate50HomeCard2029", "<DimensionFiveRow2029", "<HomeAvailabilityMap", "{moreDetails}", "pulseSection(", "signup={newsletterEnd}", 'data-home-dimension-five="true"', "<HomeOtherSeries", "stripVideos"]) assert.ok(livingReturn.includes(carried), carried);
  // ... and leaves out what would repeat: the separate recent-posts list, the classic hero, the second stream/outside-source blocks, the second number tile
  for (const dropped of ["<HomeStandalonePosts", "<HomeHeroMotion2029", "<HomeExternalIntake2029", "<HomeOrGeulaStories2029", "<HomeStreamVideo2029"]) assert.ok(!livingReturn.includes(dropped), dropped);
  // the default path keeps the exact old treasure block
  assert.match(composition, /<HomeFeaturedPost2029 state=\{featured\} mediaFor=\{homeMediaProps2029\} \/>\s*\{!corePublic \? <Suspense fallback=\{null\}><HomeTreasureGematria2029 enabled=\{treasuryAdmitted\} \/>/);
  for (const carried of ["HomeSearch2029", "SeriesBell2029", "data-home-open-now=\"living\"", "buildingNote", "HomeFeaturedPost2029", "LatestCipherRowSlot2029", "continuity", "otherSeries", "families", "midrashOpen", "journeyLocked", "latestUpdates", "dimensionFive", "moreOnSite", "pulseTail", "signup"]) assert.ok(living.includes(carried), carried);
});

test("the living page order (ZURIEL 7.12.2026): opening, latest updates, reality map, this time, videos, treasure, numbers, stream, cipher, Or HaGeula, Dimension Five, world, more, pulse, signup", () => {
  const jsx = living.slice(living.indexOf("export default function HomeLiving2029"));
  const tags = ["<Opening", "{latestUpdates || buildingNote}", "<RealityMap", "<ThisTime", "{nowConnections}", "<Videos", "<InlinePlayer", "<Treasure", "data-home-living=\"featured\"", "<Calculator", "{numberOfDay}", "<Revelation", "<Thread", "<Stream", "<Ciphers", "<OrGeula", "{dimensionFive}", "<World", "{worldExtras}", "{otherSeries}", "<Gate", "{moreOnSite}", "<Pulse", "{pulseTail}", "data-home-living=\"continuity\"", "{signup}", "<Contact"].map(tag => jsx.indexOf(tag));
  assert.ok(tags.every(index => index > 0), `every slot present: ${tags}`);
  assert.deepEqual([...tags], [...tags].sort((a, b) => a - b), "in the owner's order");
  for (const name of ["opening", "reality-map", "discovery", "videos", "treasure", "stream", "thread", "calculator", "pulse", "or-geula", "1237", "world", "continuity", "ciphers", "research-gate", "featured", "contact"]) assert.ok(living.includes(`data-home-living="${name}"`), name);
  // the opening no longer draws a second card of the map's first item
  assert.match(jsx, /<Opening lead=\{null\}/);
});

test("ONE latest list: seven public Posts, whatever author/category/series (Dimension Five aside), \"פתח עוד\" with its count, and no separate recent-posts list in the living Home", () => {
  const latestSource = read("src/components/experience2029/PostLatestUpdates2029.jsx");
  assert.match(latestSource, /export const HOME_LATEST_LIVING = 7;/);
  assert.match(latestSource, /home \? `פתח עוד \(\$\{models\.length - first\}\)` : "פתח עוד"/, "the count shows on the Home only; the Post's own list keeps its label");
  assert.match(latestSource, /filter\(model => model\.seriesKey !== "dimension-five"\)/);
  assert.match(composition, /const postsOnlyList = living \|\| postsOnly;/);
  const livingReturn = composition.slice(composition.indexOf("if (living) {"), composition.lastIndexOf('data-experience-capability="home-composition"'));
  assert.ok(!livingReturn.includes("HomeStandalonePosts"));
});

test("one duplicate rule for the page: identity by Post (slug, id), video, gallery item and finding; a picture alone is never an identity", async () => {
  const { homeIdentityKeys, createHomeShown, withoutShown, shownSlugs, HOME_STREAM_VIDEO_GALLERY_ID } = await import("../src/lib/research/homeIdentity2029.js");
  // the same Post reached through four different shapes answers to one key
  const row = { id: "post:5107", href: "/post/hello#station", item: { postHref: "/post/hello", sourceUpdate: { eventKey: "post:5107:2026-12-06", targetHref: "/post/hello#station" } } };
  const mapItem = { id: 5107, sourceRef: "post:5107", href: "/post/hello" };
  const card = { slug: "hello", id: 5107 };
  for (const other of [mapItem, card]) assert.ok(homeIdentityKeys(row).some(key => homeIdentityKeys(other).includes(key)), JSON.stringify(other));
  assert.ok(homeIdentityKeys(row).includes("finding:post:5107:2026-12-06"), "an independent finding of the Post has its own identity");
  assert.deepEqual(homeIdentityKeys({ href: "/post/x", imageUrl: "https://x/cover.jpg" }).filter(key => key.startsWith("media")), [], "a cover image is not an identity");
  // videos: the YouTube id, whichever address or row it comes in
  const video = { slug: null, yt: "abcDEF12345" };
  assert.ok(homeIdentityKeys({ sourceRef: "video:abcDEF12345" }).some(key => homeIdentityKeys(video).includes(key)));
  assert.ok(homeIdentityKeys({ href: "https://www.youtube.com/watch?v=abcDEF12345" }).some(key => homeIdentityKeys(video).includes(key)));
  // the gallery item the inline player shows
  assert.ok(homeIdentityKeys({ id: `gallery:${HOME_STREAM_VIDEO_GALLERY_ID}` }).some(key => homeIdentityKeys({ galleryId: HOME_STREAM_VIDEO_GALLERY_ID }).includes(key)));
  // page order: what an earlier section claimed never reaches a later one, after any expansion
  const shown = createHomeShown().claim([row]);
  assert.deepEqual(shown.fresh([mapItem, { id: 5108, href: "/post/other" }]).map(item => item.id), [5108]);
  assert.equal(shown.has(card), true);
  assert.deepEqual(withoutShown([mapItem, { id: 5109, href: "/post/third" }, { id: 5110, href: "/post/fourth" }], [row], 1).map(item => item.id), [5109]);
  assert.deepEqual([...shownSlugs([row, { href: "/post/other" }])].sort(), ["hello", "other"]);
});

test("the living plan wires the rule in page order: list first, then map, videos, featured; the stream carries no Post; the tail of the list gives way to what the page shows by default", () => {
  const plan = composition.slice(composition.indexOf("const livingPlan"), composition.indexOf("const navigate = useNavigate()"));
  const order = ["claim(updatesShown)", "withoutShown(items, updatesShown)", "shown.claim(mapVisible)", "shown.fresh(homeVideoModels2029", "HOME_STREAM_VIDEO_GALLERY_ID", "shown.has(featured.post)", "tailExclude: elsewhere.snapshot()", "withoutShown(livingOwnAll.filter(model => model.item?.sourceKind !== \"post\"), livingPlan.listed)", "stripVideos: withoutShown(data.videos || [], livingPlan.listed)"].map(marker => plan.indexOf(marker));
  assert.ok(order.every(index => index >= 0), order.join(","));
  assert.deepEqual([...order], [...order].sort((a, b) => a - b));
  assert.match(plan, /seen\.fresh\(series\.items\)/, "the other series' rows never repeat a card either");
  const stream = living.slice(living.indexOf("function Stream("), living.indexOf("/* ───────────────────────── number thread"));
  assert.match(stream, /orGeula: \[\]/, "Or HaGeula has its own section; the stream does not repeat it");
});

test("follow bells: stream, series, Or HaGeula channel and each marked number go through the one WatchButton and the one shared follow I/O; no write of their own", () => {
  for (const topic of ["stream:reality", "channel:or-geula", "`number:${mark.number}`"]) assert.ok(living.includes(topic), topic);
  assert.match(living, /WatchButton variant="check2029" topic=\{topic\} source=\{source\} publicFollow noPush followIO=\{sharedFollowIO\}/);
  assert.match(living, /<SeriesBell2029 seriesKey=\{spec\.key\}/);
  assert.doesNotMatch(living, /watchToggle|getNotificationPrefs|\.from\(|\.rpc\(/);
});

test("SEO and readiness: real text in the DOM, the contract h1, internal links, Hebrew dates, copy in one dictionary, lang/dir on the root, logical CSS", () => {
  assert.match(living, /<h1>\{HOME_FIRST_WORDS\.heading\}<\/h1>/, "contract #1470: the document's h1 words stay");
  assert.match(living, /HOME_FIRST_WORDS\.lead/);
  assert.match(living, /recordTimeLabel\(at, "bilingual", ""\)/, "Hebrew + Gregorian date on every item");
  assert.match(living, /lang=\{T\.lang\} dir=\{T\.dir\}/);
  assert.equal(HOME_LIVING_COPY_HE.lang, "he");
  assert.doesNotMatch(living.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, ""), />\s*[א-ת][^<{]*</, "no literal Hebrew text node in the JSX: every word comes from the dictionary or from data");
  assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}\b|rgba?\(/, "colors only from the palette tokens");
  assert.doesNotMatch(css, /\b(?:margin|padding)-(?:left|right)\b|\b(?:left|right):/, "logical properties only");
  assert.match(css, /prefers-reduced-motion/);
  assert.equal((living.match(/<Link /g) || []).length > 25, true, "internal links are real anchors");
});

test("the Home's inline player (ZURIEL 4.12.2026): the one canonical player inside the living flow, click-to-play, one slot, never a map station", () => {
  assert.match(living, /const HomeStreamVideo2029 = lazy\(\(\) => import\("\.\/HomeStreamVideo2029\.jsx"\)\)/, "the canonical player, loaded lazily - no second player");
  assert.match(living, /function InlinePlayer\(\) \{[\s\S]*useApproach2029\(true\)[\s\S]*className="hl29-player h29-stream-slot"/, "admitted on approach, in the slot that keeps its CLS space");
  assert.doesNotMatch(living.slice(living.indexOf("function InlinePlayer"), living.indexOf("royal treasure")), /<section|aria-label/, "a plain wrapper: no station of the Home map");
  const livingReturn = composition.slice(composition.indexOf("if (living) {"), composition.lastIndexOf('data-experience-capability="home-composition"'));
  assert.ok(!livingReturn.includes("streamVideoRef") && composition.slice(composition.lastIndexOf('data-experience-capability="home-composition"')).includes('<div ref={streamVideoRef} className="h29-stream-slot">'), "the default slot is not rendered twice");
  const player = read("src/components/experience2029/HomeStreamVideo2029.jsx");
  assert.match(player, /\{playing \? <video controls playsInline autoPlay preload="none"/, "the player exists only after a click");
  assert.match(player, /setPlaying\(true\)/);
  assert.doesNotMatch(living.slice(living.indexOf("function InlinePlayer"), living.indexOf("royal treasure")), /autoPlay|preload="auto"|<video/, "the living layout adds no player of its own");
});

test("gematria stream: a busy day keeps the 6-card default and exposes the rest of the SAME day on demand for every writer, with the verified method the row records", () => {
  const day = "2026-11-26T";
  const rows = [
    ...Array.from({ length: 13 }, (_, i) => ({ phrase: `ביטוי ${i}`, ragil: 100 + i, created_at: `${day}${String(20 - i).padStart(2, "0")}:00:00Z` })),
    { phrase: "ימין ושמאול תפרצי", ragil: 1273, other_value: 2026, other_method: "מילוי", created_at: `${day}15:03:47Z` },
    { phrase: "תפרצי בתשפז", ragil: 1569, other_value: 5787, other_method: "ריבוע", created_at: `${day}15:03:47Z` },
    { phrase: "ללא שיטה", ragil: 77, other_value: 77, other_method: "רגיל", created_at: `${day}05:00:00Z` },
  ];
  const [group] = gematriaIntakes(rows);
  assert.equal(group.count, 16);
  assert.equal(group.items.length, 6, "the collapsed card still shows six");
  assert.equal(group.items.length + group.rest.length, 16, "the expansion exposes every phrase of that day");
  const all = [...group.items, ...group.rest];
  assert.deepEqual(all.find(item => item.phrase === "ימין ושמאול תפרצי").method, { label: "מילוי", value: 2026 });
  assert.deepEqual(all.find(item => item.phrase === "תפרצי בתשפז").method, { label: "ריבוע", value: 5787 });
  assert.equal(all.find(item => item.phrase === "ללא שיטה").method, null, "ragil is never shown as an extra method; nothing is computed or inferred");
  assert.equal(gematriaIntakes(rows, { maxPerGroup: 8 })[0].items.length + gematriaIntakes(rows, { maxPerGroup: 8 })[0].rest.length, 8, "the expansion is bounded");
});

test("treasure card: a product of two engine-computed regular values is its own state, never counted as a direct engine verification", () => {
  const values = { סוד: 70, הויה: 26, משיח: 358 };
  const compute = phrase => (phrase in values ? [{ displayLabel: "רגיל", computedValue: values[phrase] }, { displayLabel: "מילוי", computedValue: 1 }] : [{ displayLabel: "רגיל", computedValue: 96 }]);
  const product = verifyMark({ number: 1820, phrase: "סוד הויה" }, compute);
  assert.equal(product.state, "product");
  assert.equal(product.equation, "סוד (70) × הוי״ה (26) = 1820");
  assert.notEqual(product.state, "verified");
  assert.equal(verifyMark({ number: 1820, phrase: "סוד הויה" }, () => []).state, "unverified", "no engine values is never a pass");
  assert.equal(verifyMark({ number: 1819, phrase: "סוד הויה" }, compute).state, "unverified", "a wrong product stays unverified");
  assert.equal(verifyMark({ number: 358, phrase: "משיח" }, compute).state, "verified", "a direct hit stays a direct verification");
});

test("the other finding/series surfaces step aside in the living Home: the discovery block keeps activity/totals/writers/contributions, the pulse list skips drawn Posts, Dimension Five is drawn once", () => {
  const center = read("src/components/experience2029/DiscoveryCenter2029.jsx");
  assert.match(center, /export default function DiscoveryCenter2029\(\{ findings = true \}\)/);
  assert.match(center, /\{findings \? <DiscoveryFeatured/);
  assert.match(center, /const left = findings && Boolean/);
  assert.match(composition, /<DiscoveryCenter2029 findings=\{false\} \/>/, "the living Home draws it once, without the findings it already shows");
  assert.match(composition, /pulseSection\("סטטיסטיקה שבועית", \{ center: false \}\)/);
  assert.match(composition, /series\.key === "dimension-five" && !corePublic/, "the Dimension Five series card does not repeat its own row");
  assert.match(living, /homeIdentityKeys\(\{ href: item\?\.href \}\)\.some\(key => shownKeys\.has\(key\)\)/, "the pulse's page list skips Posts drawn above");
  assert.match(read("src/pages/Stats2029Page.jsx"), /DiscoveryLatest/, "/stats keeps the full finding set");
});
