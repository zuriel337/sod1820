import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cleanNowText, shortNowTitle, nowRowModel, nowModels, availableNowLenses, defaultNowLens, collapseSourceRuns, latestRunAt, buildNowEntries, isRabbiBoxModel, isOrGeulaBoxModel, nowTodayBand, nowLensCounts, nowExcerpt, nowSecondaryChoices, filterNowModels, nowSeriesHref, nowSeriesLabel, filterNowBySource, nowPinUntilLabel, nowPinnedMessage, nowSourceChoices } from "../src/lib/nowPublications2029.js";
import { feedRows, mergeSystemFeedItems } from "../src/lib/systemFeed2029.js";
import { redactGroupText, groupRowToWorldUpdate } from "../src/lib/research/worldGroupSource.js";
import { postRowToWorldUpdate } from "../src/lib/research/worldDiscoveryStream.js";
import { approvedSeriesToSystemItem, publicChannelToSystemItem, seriesCatalogToSystemItems } from "../src/lib/research/systemFeedPublicSources2029.js";

const MP4 = "https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/clip.mp4";
const post = (id, o = {}) => ({ id, slug: `p${id}`, title: `פוסט ${id}`, excerpt: "", author: "כותב", source: "wordpress", link: null, wp_id: id, categories: [], tags: [], home_hidden: false, date: `2026-11-0${id}T10:00:00Z`, modified: `2026-11-0${id}T10:00:00Z`, created_at: "2026-10-01T00:00:00Z", ...o });
const rows = items => feedRows(items, { now: Date.parse("2026-11-04"), limit: 160, caps: { post: 40, group: 40, gallery: 10, "channel:or-geula": 12, "channel:reality-code": 12 } });

test("raw MP4/storage addresses never reach reading text; titles are short and cut at a word", () => {
  assert.equal(cleanNowText(`צפו ${MP4} עכשיו`), "צפו עכשיו");
  assert.equal(cleanNowText(`${MP4}`), "");
  const long = "מילה ".repeat(60).trim();
  const short = shortNowTitle(long, 40);
  assert.ok(short.length <= 41 && short.endsWith("…") && !/\s…$/.test(short));
  assert.equal(shortNowTitle("שלום https://sod1820.co.il/post/x [קישור] עולם"), "שלום עולם");
  assert.equal(shortNowTitle("שורה ראשונה\nשורה שניה"), "שורה ראשונה");
});

test("public redaction keeps dates and exact public links but still hides phones, e-mail and foreign/credentialed links", () => {
  assert.equal(redactGroupText("ב-03.11.2026 וגם 2026-11-03 וגם 3/11"), "ב-03.11.2026 וגם 2026-11-03 וגם 3/11");
  assert.equal(redactGroupText("ראו https://sod1820.co.il/post/abc."), "ראו https://sod1820.co.il/post/abc.");
  assert.equal(redactGroupText("https://www.youtube.com/watch?v=abc&t=5"), "https://www.youtube.com/watch?v=abc&t=5");
  for (const text of ["https://example.com/x", "https://chat.whatsapp.com/INVITE", "https://sod1820.co.il/x?token=1", "https://user:pw@sod1820.co.il/", "www.sod1820.co.il/x"]) assert.equal(redactGroupText(text), "[קישור]", text);
  assert.equal(redactGroupText("050-123-4567"), "[מספר]");
  assert.equal(redactGroupText("0501234567 ב 3.11.2026"), "[מספר] ב 3.11.2026");
  assert.equal(redactGroupText("+972 50 123 4567"), "[מספר]");
  assert.equal(redactGroupText("a@b.com"), "[דוא״ל]");
  assert.equal(redactGroupText("050-03.11.2026"), "[מספר]", "a phone glued to a date-like tail stays hidden");
});

test("unverified source rows: opening words, source, time, 'מקור · טרם נבדק' and the exact raw source anchor", () => {
  const g = groupRowToWorldUpdate({ id: "20000000-0000-4000-8000-000000000001", body: `פתיחה ארוכה מאוד ${"מילה ".repeat(40)}`, created_at: "2026-11-03T08:00:00Z", contributor_slug: "tzvi-opoc", contributor_name: "צבי", group_proof: true, proof_basis: "verified_phone_unique" });
  const [model] = nowModels(rows([g]));
  assert.equal(model.typeLabel, "מקור · טרם נבדק"); assert.equal(model.unverified, true);
  assert.ok(model.title.length <= 85 && model.title.startsWith("פתיחה ארוכה מאוד"));
  assert.deepEqual(model.byline, ["קבוצת מקור", "צבי"], "the group (source) is named; the live reader returns no channel yet, so the neutral label");
  assert.equal(model.href, "/world#group-source-20000000-0000-4000-8000-000000000001");
  assert.ok(model.canExpand && model.fullText.length > model.title.length);
  assert.equal(model.lenses.has("series"), false, "no series/tree attribution is implied");
});

test("series, messages and hints are separate lenses; series is not inferred from author or channel name", () => {
  const items = [
    postRowToWorldUpdate(post(1, { author: "בדרך לנצח", categories: ["מימד חמש", "וידאו"] })),
    postRowToWorldUpdate(post(2, { author: "אלון לוי", tags: ["מה קורה הבורא"] })),
    postRowToWorldUpdate(post(3, { author: "אחר", tags: ["מה קורה הבורא"] })),        // wrong author: not a member
    postRowToWorldUpdate(post(4, { categories: ["סוד החשמל"] })),
    postRowToWorldUpdate(post(5, { categories: ["מסרים"] })),
    postRowToWorldUpdate(post(6, { categories: ["רמזים חזקים"] })),
    postRowToWorldUpdate(post(7, { categories: ["רמזים מצדיקים"] })),
    postRowToWorldUpdate(post(8, { author: "בדרך לנצח" })),                              // author alone is not membership
    publicChannelToSystemItem({ id: "30000000-0000-4000-8000-000000000003", channel: "reality-code", status: "live", page_only: false, created_at: "2026-11-02T10:00:00Z", text: "קוד" }),
    publicChannelToSystemItem({ id: "30000000-0000-4000-8000-000000000002", channel: "or-geula", status: "live", page_only: false, created_at: "2026-11-02T09:00:00Z", text: "אור" }),
  ];
  const models = nowModels(rows(items)); const by = id => models.find(m => m.id === id);
  assert.equal(by("post:1").seriesKey, "dimension-five"); assert.equal(by("post:1").video, true);
  assert.equal(by("post:2").seriesKey, "mah-kore-habora");
  assert.equal(by("post:3").seriesKey, null); assert.equal(by("post:8").seriesKey, null);
  assert.equal(by("post:4").seriesKey, "sod-hashmal");
  assert.equal(by("post:5").seriesKey, null); assert.ok(by("post:5").lenses.has("messages"));
  assert.equal(by("post:7").seriesKey, "messages-from-righteous"); assert.equal(by("post:7").seriesLabel, "מסרים");
  assert.ok(by("post:6").lenses.has("hints")); assert.ok(by("channel:30000000-0000-4000-8000-000000000003").lenses.has("hints"));
  const orGeula = by("channel:30000000-0000-4000-8000-000000000002");
  assert.equal(orGeula.seriesKey, null, "channel name alone never joins a series"); assert.equal(orGeula.lenses.has("messages"), true, "Or HaGeula belongs to the messages path (ZURIEL 5.11.2026), as a lens only");
  assert.deepEqual(availableNowLenses(models).map(l => l.id), ["all", "messages", "reality", "series", "hints"], "all first (the opening lens), then the primary sources → messages → reality, then series/hints");
  // ZURIEL 6.11.2026: the window opens on "all" (time order), whatever lenses have rows; it no longer opens on the first populated primary lens.
  assert.equal(defaultNowLens(models), "all"); assert.equal(defaultNowLens([by("post:8")]), "all"); assert.equal(defaultNowLens([]), "all");
  // Counts are entries already loaded per lens, derived from the same filter the chips apply (never a separate tally).
  const counts = nowLensCounts(models);
  assert.equal(counts.all, models.length);
  for (const lens of availableNowLenses(models)) assert.equal(counts[lens.id], filterNowModels(models, { lens: lens.id }).length, `count matches the filter for ${lens.id}`);
  assert.equal(counts.messages, 3); assert.equal(counts.reality, 1);
  assert.equal(nowLensCounts([]).all, 0); assert.equal(nowLensCounts(null).series, 0);
  assert.equal(filterNowModels(models, { lens: "reality" }).length, 1);
  assert.deepEqual(availableNowLenses([by("post:8")]).map(l => l.id), ["all"], "lenses appear only when they have rows");
  assert.equal(filterNowModels(models, { lens: "messages" }).length, 3);
  assert.equal(filterNowModels(models, { series: "dimension-five" }).length, 1);
  assert.equal(filterNowModels(models, { media: "video" }).length, 1);
  assert.equal(filterNowModels(models, { lens: "hints", source: "קוד המציאות" }).length, 1);
  assert.deepEqual(nowSecondaryChoices(models).series.map(s => s.id).sort(), ["dimension-five", "mah-kore-habora", "messages-from-righteous", "sod-hashmal"]);
  assert.equal(nowSeriesHref(by("post:2")), "/2029/posts?series=mah-kore-habora");
  assert.equal(nowSeriesLabel("messages-from-righteous", "מסרים"), "מסרים");
});

test("'הכול' is chronological newest first, with a stable tie-break", () => {
  const models = nowModels(rows([1, 3, 2].map(id => postRowToWorldUpdate(post(id)))));
  assert.deepEqual(models.map(m => m.id), ["post:3", "post:2", "post:1"]);
});

test("one publication = one row: the approved Or HaGeula video enriches the same channel row (no second notice)", () => {
  const id = "9d4e6b80-f52b-4461-9231-ca30f37f0db9";
  const channel = publicChannelToSystemItem({ id, channel: "or-geula", status: "live", page_only: false, created_at: "2026-11-03T09:49:00Z", text: "מסר מאור הגאולה", image_url: MP4 });
  const approved = approvedSeriesToSystemItem({ sourceRef: `channel_updates:${id}`, kind: "channel_update", title: "מסר מאור הגאולה", excerpt: "מסר מאור הגאולה", channel: "or-geula",
    publishedAt: "2026-11-03T09:49:00Z", mediaUrl: MP4, imageUrl: MP4.replace("clip.mp4", "t.png"), href: "/video/25e378462b55298219e5f7562698bfa7" }, { key: "messages-from-righteous", label: "מסרים" });
  assert.equal(approved.id, channel.id);
  const merged = mergeSystemFeedItems([approved], [channel]);
  assert.equal(merged.length, 1);
  const [model] = nowModels(rows(merged));
  assert.equal(model.seriesKey, "messages-from-righteous"); assert.deepEqual(model.byline, ["מסרים", "אור הגאולה"]);
  assert.equal(model.video, true); assert.equal(model.href, "/video/25e378462b55298219e5f7562698bfa7");
  assert.equal(model.item.publication.href, `/or-geula/video/${id}`);
  assert.equal(model.typeLabel, "סרטון");
  assert.ok(!/\.mp4/.test(model.title + model.fullText));
  assert.equal(approvedSeriesToSystemItem({ ...approved, sourceRef: "channel_updates:bad" }, { key: "x" }), null);
});

test("no activity/personal features are modelled as active: the projection exposes no follow/timeline/meter fields", () => {
  const [model] = nowModels(rows([postRowToWorldUpdate(post(1))]));
  assert.deepEqual(Object.keys(model).filter(k => /follow|timeline|meter|personal|activity/i.test(k)), []);
});

test("series previews (same Home reader) keep every approved series present even when the shared recent window is full", () => {
  const recent = Array.from({ length: 45 }, (_, i) => postRowToWorldUpdate(post(1 + (i % 9), { id: 100 + i, slug: `r${i}`, date: `2026-11-03T${String(i % 24).padStart(2, "0")}:00:00Z`, modified: "2026-11-03T12:00:00Z" })));
  const catalog = { series: [{ key: "messages-from-righteous", label: "מסרים", items: [
    { kind: "post", id: "9001", title: "מסר ישן", excerpt: "תקציר", author: "כותב", publishedAt: "2026-10-01T10:00:00Z", href: "/old-message", sourceRef: "posts:9001", imageUrl: "https://example.test/t.webp" },
    { kind: "channel_update", id: "x", title: "לא פוסט", publishedAt: "2026-10-02T10:00:00Z", href: "/video/abc", sourceRef: "channel_updates:x" },
    { kind: "post", id: "9002", title: "ללא קישור", publishedAt: "2026-10-02T10:00:00Z", href: "", sourceRef: "posts:9002" },
  ] }] };
  const extra = seriesCatalogToSystemItems(catalog);
  assert.deepEqual(extra.map(i => i.id), ["post:9001"], "posts only, with an exact internal destination");
  const models = nowModels(rows(mergeSystemFeedItems(recent, extra)));
  const old = models.find(m => m.id === "post:9001");
  assert.ok(old, "an old series post survives the post-bucket cap");
  assert.equal(old.seriesKey, "messages-from-righteous"); assert.equal(old.seriesLabel, "מסרים"); assert.ok(old.lenses.has("messages"));
  assert.equal(old.thumb, "https://example.test/t.webp");
  // the same post arriving from the stream stays ONE row (stream copy wins, same identity)
  const dup = mergeSystemFeedItems([postRowToWorldUpdate(post(1, { id: 9001, slug: "old-message", categories: ["רמזים מצדיקים"] }))], extra);
  assert.equal(dup.length, 1);
  assert.equal(nowModels(rows(dup))[0].seriesKey, "messages-from-righteous");
});

test("the words of the message are shown (Or HaGeula as text only, ZURIEL 19.11.2026); unverified source rows show the whole message (ZURIEL 25.12.2026)", () => {
  const gen = nowExcerpt({ unverified: false, title: "מסר מאור הגאולה", fullText: "מילות המסר עצמן שנמשכות הלאה", summary: "" });
  assert.equal(gen.excerpt, "מילות המסר עצמן שנמשכות הלאה"); assert.equal(gen.excerptIsLead, false);
  const lead = nowExcerpt({ unverified: false, title: "פתיחה של המסר…", fullText: "פתיחה של המסר ועוד המשך ארוך", summary: "" });
  assert.equal(lead.excerptIsLead, true, "text that starts with the title replaces it, no repetition");
  // ZURIEL 25.12.2026: the community's own messages are shown whole, an unverified group arrival included (it stays labelled unverified by its row).
  assert.deepEqual(nowExcerpt({ unverified: true, title: "t", fullText: "ארוך מאוד", summary: "" }), { excerpt: "ארוך מאוד", excerptIsLead: false });
  assert.equal(nowExcerpt({ title: "t", fullText: "א".repeat(2000), summary: "" }).excerpt.length, 1200);
  assert.equal(nowExcerpt({ unverified: false, title: "קצר", fullText: "קצר", summary: "" }).excerpt, "");
  const id = "9d4e6b80-f52b-4461-9231-ca30f37f0db9";
  const ch = publicChannelToSystemItem({ id, channel: "or-geula", status: "live", page_only: false, created_at: "2026-11-03T09:49:00Z", text: "הגאולה קרובה ויש להתחזק בכל יום", image_url: MP4 });
  // Or HaGeula in "עכשיו" and on Home: no picture of theirs (ZURIEL 19.11.2026: no poster, no image, no picture preview in the row), and
  // its own video plays right here on request (ZURIEL 24.11.2026), in the same on-demand player, without a poster.
  const [m] = nowModels(rows([ch])); assert.equal(m.previewKind, null); assert.equal(m.thumb, null); assert.equal(m.mediaHref, MP4, "the video plays in place");
  const now = readFileSync(new URL("../src/components/experience2029/NowPublications2029.jsx", import.meta.url), "utf8");
  assert.match(now, /model\.video && model\.mediaHref \? <VideoOnDemand model=\{model\}/, "the existing on-demand player, never autoplay on load");
  assert.match(now, /poster=\{model\.thumb \|\| undefined\}/, "the poster comes only from thumb, which stays null for Or HaGeula");
  assert.equal(m.video, true, "it is still known as a video"); assert.equal(m.canExpand, true, "its words still open in place");
  assert.equal(m.textOnly, true);
  // ZURIEL 30.11.2026: the OPENED Or HaGeula row shows its picture and its YouTube/Vimeo card in place, without leaving the page; the list row stays without a picture.
  assert.match(readFileSync(new URL("../src/components/experience2029/NowPublications2029.jsx", import.meta.url), "utf8"), /\{externalVideoLinksFromText\(model\.fullText \|\| model\.title\)\.map/, "the YouTube card is shown for Or HaGeula too");
  const JPG = MP4.replace("clip.mp4", "i.jpg");
  const [img] = nowModels(rows([publicChannelToSystemItem({ id, channel: "or-geula", status: "live", page_only: false, created_at: "2026-11-03T09:49:00Z", text: "טקסט", image_url: JPG })])); assert.equal(img.previewKind, null, "no picture preview in the list row"); assert.equal(img.thumb, null); assert.equal(img.mediaHref, JPG, "the picture opens in place"); assert.equal(img.image, true); assert.equal(img.canExpand, true);
  const [bare] = nowModels(rows([publicChannelToSystemItem({ id, channel: "or-geula", status: "live", page_only: false, created_at: "2026-11-03T09:49:00Z", text: "", image_url: JPG })])); assert.equal(bare.canExpand, true, "a picture without words still opens in place, never a link out");
  const zvi = groupRowToWorldUpdate({ id: "20000000-0000-4000-8000-000000000001", body: "פתיחה ".repeat(40), created_at: "2026-11-03T08:00:00Z", contributor_slug: "tzvi-opoc", contributor_name: "צבי", group_proof: true, proof_basis: "verified_phone_unique" });
  assert.equal(nowModels(rows([zvi]))[0].previewKind, null);
});

test("collapseSourceRuns: only consecutive unverified rows of one source collapse; order and rows are kept, nothing merged", () => {
  const m = (id, unverified, sourceName = "צבי") => ({ id, unverified, sourceName });
  const flat = es => es.flatMap(e => e.kind === "run" ? e.models.map(x => x.id) : [e.model.id]);
  const input = [m("a", true), m("b", true), m("c", true), m("d", false, "אור"), m("e", true), m("f", true), m("g", true, "מקור אחר"), m("h", true, "מקור אחר"), m("i", true, "מקור אחר")];
  const out = collapseSourceRuns(input);
  assert.deepEqual(flat(out), input.map(x => x.id), "same rows, same order");
  assert.deepEqual(out.map(e => e.kind), ["run", "row", "run", "run"]);
  assert.equal(out[0].models.length, 3); assert.equal(out[0].sourceName, "צבי"); assert.equal(out[3].sourceName, "מקור אחר"); assert.equal(out[2].models.length, 2);
  assert.deepEqual(collapseSourceRuns([m("a", true), m("b", true)]).map(e => e.kind), ["run"], "two consecutive rows already collapse");
  assert.deepEqual(collapseSourceRuns([m("a", true), m("d", false), m("b", true)]).map(e => e.kind), ["row", "row", "row"], "a single row never collapses");
  assert.deepEqual(collapseSourceRuns(null), []);
});

test("source logos mark OUR material only: system-byline posts and ELS findings (Or HaGeula: none, 19.11.2026); third-party series and named writers get none", () => {
  const sys = nowModels(rows([postRowToWorldUpdate(post(1, { author: "מערכת כי לה׳ המלוכה" }))]))[0];
  assert.equal(sys.logo?.label, "כי לה׳ המלוכה");
  const alon = nowModels(rows([postRowToWorldUpdate(post(2, { author: "אלון לוי", tags: ["מה קורה הבורא"] }))]))[0];
  assert.equal(alon.seriesKey, "mah-kore-habora"); assert.equal(alon.logo, null);
  const named = nowModels(rows([postRowToWorldUpdate(post(3, { author: "כותב" }))]))[0];
  assert.equal(named.logo, null);
  const orGeula = nowModels(rows([publicChannelToSystemItem({ id: "10000000-0000-4000-8000-000000000009", channel: "or-geula", status: "live", page_only: false, created_at: "2026-11-03T09:49:00Z", text: "מסר" })]))[0];
  assert.equal(orGeula.logo, null, "Or HaGeula shows no picture of theirs, not even the round logo (ZURIEL 19.11.2026)");
  const zvi = groupRowToWorldUpdate({ id: "20000000-0000-4000-8000-000000000002", body: "הודעה", created_at: "2026-11-03T08:00:00Z", contributor_slug: "tzvi-opoc", contributor_name: "צבי", group_proof: true, proof_basis: "verified_phone_unique" });
  assert.equal(nowModels(rows([zvi]))[0].logo, null);
});

test("a collapsed run reports its newest valid time, whatever the row order, and none when no row is dated", () => {
  const m = at => ({ at });
  assert.equal(latestRunAt([m("2026-11-03T08:00:00Z"), m("2026-11-03T10:00:00Z"), m("2026-11-02T10:00:00Z")]), "2026-11-03T10:00:00.000Z");
  assert.equal(latestRunAt([m(null), m("not a date"), m("2026-11-03T08:00:00Z")]), "2026-11-03T08:00:00.000Z");
  assert.equal(latestRunAt([m(null), m(undefined)]), null);
  assert.equal(latestRunAt(null), null);
});

test("Or HaGeula is a second tier: every update goes in ONE box; only the owner's featured update (or a series occurrence) stands outside; a first-tier row is never pushed out", () => {
  const or = (id, text, at, extra = {}, item = {}) => ({ id, title: text, fullText: text, summary: "", at, unverified: false, item: { sourceKind: "channel_update", channel: "or-geula", ...item }, row: {}, ...extra });
  for (const t of ["קריאת קודש של הרב אלבז", "סרטון פשוט", "חודש טוב שמח ומבורך", ""]) assert.equal(isOrGeulaBoxModel(or("x", t, "2026-11-01")), true, t || "media only");
  assert.equal(isOrGeulaBoxModel(or("x", "סרטון פופולרי", "2026-11-01", {}, { ownerFeatured: true })), false, "the owner's featured update stands outside");
  assert.equal(isOrGeulaBoxModel(or("x", "בסדרה", "2026-11-01", {}, { seriesKey: "s" })), false, "a series occurrence keeps its series row");
  assert.equal(isOrGeulaBoxModel({ ...or("x", "הרב אלבז", "2026-11-01"), item: { sourceKind: "channel_update", channel: "site-news" } }), false, "only the Or HaGeula channel");
  assert.equal(isOrGeulaBoxModel({ ...or("x", "הרב אלבז", "2026-11-01"), unverified: true }), false);
  assert.equal(isRabbiBoxModel, isOrGeulaBoxModel, "the old name is the same rule");
  const reality = { id: "r", title: "תמונה מזרם המציאות", at: "2026-11-09T10:00:00Z", unverified: false, item: { sourceKind: "gallery_update" }, row: {} };
  const models = [or("a", "חודש טוב", "2026-11-11T10:00:00Z"), or("b", "קריאת הרב", "2026-11-11T09:00:00Z"), or("p", "סרטון פופולרי", "2026-11-11T08:00:00Z", {}, { ownerFeatured: true }),
    or("c", "עוד סרטון", "2026-11-10T10:00:00Z"), or("d", "תמונה", "2026-11-10T09:00:00Z"), reality, or("e", "ישן", "2026-11-08T10:00:00Z")];
  const entries = buildNowEntries(models);
  assert.deepEqual(entries.map(e => e.kind === "box" ? "box" : e.model.id), ["box", "p", "r"], "five Or HaGeula updates take ONE entry; the reality image two days back stays");
  assert.deepEqual(entries[0].models.map(m => m.id), ["a", "b", "c", "d", "e"]);
  assert.equal(entries[0].latest, "2026-11-11T10:00:00.000Z");
  assert.ok(buildNowEntries(models).slice(0, 3).some(e => e.kind === "row" && e.model.id === "r"), "inside a short Home window the first-tier row survives");
  assert.deepEqual(buildNowEntries([reality]).map(e => e.model.id), ["r"], "no member: no box");
  assert.equal(buildNowEntries(models, { rabbiBox: false }).some(e => e.kind === "box"), false);
});

test("the owner's mark is read from channel_updates.priority (above the default 50) and never inferred", () => {
  const row = (priority) => ({ id: "10000000-0000-4000-8000-0000000000ab", channel: "or-geula", status: "live", page_only: false, created_at: "2026-11-11T08:00:00Z", text: "סרטון", image_url: null, priority });
  assert.equal(publicChannelToSystemItem(row(100)).ownerFeatured, true);
  for (const p of [50, 0, null, undefined, "x"]) assert.equal(publicChannelToSystemItem(row(p)).ownerFeatured, false, String(p));
  const source = readFileSync(new URL("../src/lib/research/systemFeedPublicSources2029.js", import.meta.url), "utf8");
  assert.match(source, /created_at,link_url,priority"\)/, "the public reader asks for the owner's mark");
});

test("a pinned item (the Home featured post) holds no priority in the Now window: time order only (D2, ZURIEL 25.11.2026)", () => {
  const mk = (id, at, pinned) => ({ id, title: "כותרת " + id, at, item: { sourceKind: "post", label: "כותרת " + id, pinned }, href: "/post/" + id });
  const models = nowModels([mk("a", "2026-11-10T10:00:00Z"), mk("b", "2026-11-01T10:00:00Z", true), mk("c", "2026-11-09T10:00:00Z")]);
  assert.deepEqual(models.map(x => x.id), ["a", "c", "b"]);
  assert.equal(models[2].pinned, true, "a model keeps its pin flag for the domains that still read it; the order ignores it");
});

test("an owner-flagged update carries a dot label; rows without the flag carry none", () => {
  const mk = (id, extra = {}) => ({ id, title: "כותרת " + id, at: "2026-11-10T10:00:00Z", item: { sourceKind: "post", label: "כותרת " + id, ...extra }, href: "/post/" + id });
  const [a, b, c] = nowModels([mk("a", { liveDot: "עדכון חדש בפוסט" }), mk("b"), mk("c", { liveDot: "" })]);
  assert.equal(a.dot, "עדכון חדש בפוסט"); assert.equal(b.dot, null); assert.equal(c.dot, null);
});

test("the update-of-the-day band carries the whole update, shows for exactly its days (Asia/Jerusalem), then disappears; no band, no output", () => {
  const band = { from: "2026-11-10", days: 3, title: "עדכון היום", groups: [{ value: 1234, phrases: ["א", "ב"] }, { value: 1011, phrases: ["ג"], numberOnly: ["ג"] }], statement: "משפט" };
  const models = [{ item: { band } }, { item: {} }];
  const at = iso => Date.parse(iso);
  assert.equal(nowTodayBand(models, at("2026-11-09T21:59:00Z")), null, "before the first Israeli day (23:59 on 9.11)");
  const first = nowTodayBand(models, at("2026-11-09T22:01:00Z"));
  assert.deepEqual(first.groups.map(g => g.value), [1234, 1011]); assert.deepEqual(first.groups[0].phrases, ["א", "ב"]); assert.deepEqual(first.groups[1].numberOnly, ["ג"]); assert.equal(first.statement, "משפט");
  assert.ok(nowTodayBand(models, at("2026-11-12T20:00:00Z")), "last day, 12.11 evening");
  assert.equal(nowTodayBand(models, at("2026-11-12T22:30:00Z")), null, "00:30 on 13.11 Israel time: gone");
  assert.equal(nowTodayBand([{ item: {} }], at("2026-11-11T10:00:00Z")), null);
  assert.equal(nowTodayBand(null), null);
  for (const bad of [{ ...band, days: 0 }, { ...band, from: "10.11.2026" }, { ...band, groups: [] }, { ...band, groups: [{ value: "1011", phrases: ["ג"] }] }]) assert.equal(nowTodayBand([{ item: { band: bad } }], at("2026-11-11T10:00:00Z")), null);
});

test("Now plays public storage audio from the shared media rule; a version key keeps the kind; signed and private audio never play", () => {
  const STORE = "https://linswmnnkjxvweumprav.supabase.co/storage/v1/object";
  const audio = `${STORE}/public/media/sod1820/2029/audio/2026/11/5d8e605b-5e32-4d79-a916-d4d13e989a1e/original.ogg`;
  const row = (image_url) => ({ id: "channel:x", at: "2026-11-11T08:00:00Z", item: publicChannelToSystemItem({ id: "10000000-0000-4000-8000-0000000000aa", channel: "or-geula",
    status: "live", page_only: false, created_at: "2026-11-11T08:00:00Z", text: "", image_url }) });
  for (const url of [audio, audio + "?v=2", `${STORE}/public/media/uploads/2024/09/a.wav?_=3`]) {
    const model = nowRowModel(row(url));
    assert.equal(model.audio, true, url); assert.equal(model.video, false); assert.equal(model.image, false);
    assert.equal(model.media, "audio"); assert.equal(model.typeLabel, "הקלטה"); assert.equal(model.thumb, null); assert.equal(model.previewKind, null);
    assert.equal(model.mediaHref, url);
  }
  for (const url of [`${STORE}/sign/media/a.ogg?token=x`, `${STORE}/public/submission-inbox/a.ogg`]) {
    const item = row(url).item;
    assert.ok(!item || !item.mediaHref, `${url} is not admitted as public media`);
  }
  const source = readFileSync(new URL("../src/components/experience2029/NowPublications2029.jsx", import.meta.url), "utf8");
  assert.match(source, /model\.audio && model\.mediaHref \? <audio ref=\{audioRef\} className="sod29-nowpub-audio" src=\{model\.mediaHref\} controls preload="none"/);
});

// ── "עכשיו · המרכז" (ZURIEL 11.11.2026): one pin of at most 72 hours, one source picker by a stable key ─────────────────────────────
test("the pin is a window for the domains that read it (the central message); the stream order ignores it before and after expiry (D2, 25.11.2026)", () => {
  const central = { title: "כותרת המסר", groups: [{ value: 1234, phrases: ["ממשלת משיח בן דוד"], numberOnly: [] }] };
  const mk = (id, at, extra = {}) => ({ id, title: "כותרת " + id, at, item: { sourceKind: "post", label: "כותרת " + id, ...extra }, href: "/post/" + id });
  const pinned = { pinned: true, pinUntil: "2026-11-14T08:00:00.000Z", central, liveDot: "עדכון חדש בפוסט" };
  const open = nowModels([mk("a", "2026-11-10T10:00:00Z"), mk("b", "2026-11-01T10:00:00Z", pinned)], Date.parse("2026-11-12T00:00:00Z"));
  assert.deepEqual(open.map(x => x.id), ["a", "b"], "an open pin does not lift the row");
  const message = nowPinnedMessage(open, Date.parse("2026-11-12T00:00:00Z"));
  assert.equal(message.model.id, "b"); assert.equal(message.central.title, "כותרת המסר"); assert.equal(message.href, "/post/b");
  assert.equal(nowPinnedMessage(open, Date.parse("2026-11-14T08:00:00Z")), null, "no pinned card at or after the expiry");
  const expired = nowModels([mk("a", "2026-11-10T10:00:00Z"), mk("b", "2026-11-01T10:00:00Z", pinned)], Date.parse("2026-11-15T00:00:00Z"));
  assert.deepEqual(expired.map(x => x.id), ["a", "b"]); assert.equal(expired[1].pinned, false); assert.equal(expired[1].dot, null, "no 'new' flag after the pin");
  assert.equal(nowPinUntilLabel("2026-11-14T08:00:00.000Z"), "עד 14.11 · 10:00", "Israel time");
});

test("source picker: a stable key per source kind (group / channel / series / the site), never the display name or a category; known groups always listed", () => {
  const groupRow = groupRowToWorldUpdate({ id: "20000000-0000-4000-8000-000000000001", body: "הודעת מקור", created_at: "2026-11-03T10:00:00Z", contributor_slug: "tzvi-opoc", contributor_name: "צבי", group_proof: true, proof_basis: "verified_phone_unique", group_channel: "torat-haremez" });
  const channel = { id: "channel:00000000-0000-4000-8000-0000000000aa", kind: "update", title: "עדכון", at: "2026-11-03T09:00:00Z", item: { sourceKind: "channel_update", channel: "or-geula", sourceLabel: "אור הגאולה", label: "עדכון" }, href: null };
  const sitePost = { id: "post:9", kind: "update", title: "פוסט", at: "2026-11-03T08:00:00Z", item: { sourceKind: "post", label: "פוסט", categories: ["תיעוד אירועים"], tags: [], author: "SOD1820" }, href: "/post/p9" };
  const models = nowModels([...rows([groupRow].filter(Boolean)), channel, sitePost]);
  const byId = Object.fromEntries(models.map(model => [model.id, model.sourceKey]));
  assert.equal(byId["channel:00000000-0000-4000-8000-0000000000aa"], "channel:or-geula");
  assert.equal(byId["post:9"], "site:posts", "a Post outside a series is the site's publication; its category never becomes the source");
  const groupKey = models.find(model => model.unverified)?.sourceKey;
  assert.match(groupKey, /^group:/);
  const choices = nowSourceChoices(models);
  // ZURIEL 19.11.2026: newest update first (rightmost in RTL): the group row (10:00), the channel (09:00), the site (08:00), then the empty known group.
  assert.deepEqual(choices.map(item => item.id), [groupKey, "channel:or-geula", "site:posts"], "ordered by the latest update, newest first");
  const later = nowSourceChoices(nowModels([...rows([groupRow].filter(Boolean)), channel, { ...sitePost, at: "2026-11-03T11:00:00Z" }]));
  assert.equal(later[0].id, "site:posts", "a source that receives a newer update moves to the front");
  assert.ok(!choices.some(item => item.id === "group:ki-la-hamelucha-gematria"), "«כי לה׳ המלוכה — גימטריות» is hidden from Now (ZURIEL 19.11.2026)");
  const hiddenRow = groupRowToWorldUpdate({ id: "20000000-0000-4000-8000-000000000002", body: "הודעה", created_at: "2026-11-03T12:00:00Z", contributor_slug: "tzvi-opoc", contributor_name: "צבי", group_proof: true, proof_basis: "verified_phone_unique", group_channel: "ki-la-hamelucha-gematria" });
  if (hiddenRow) assert.equal(nowModels(rows([hiddenRow])).length, 0, "a row of the hidden group does not show in Now");
  assert.equal(choices.find(item => item.id === "channel:or-geula").kindLabel, "ערוץ");
  assert.equal(choices.find(item => item.id === "site:posts").label, "פרסומי האתר");
  assert.deepEqual(filterNowBySource(models, "channel:or-geula").map(model => model.id), ["channel:00000000-0000-4000-8000-0000000000aa"]);
  // «הגילוי היומי» is one source (ZURIEL 19.11.2026): its channel update and its group arrival share the key group:gilui-yomi.
  const giluiChannel = { id: "channel:00000000-0000-4000-8000-0000000000bb", kind: "update", title: "עדכון יומי", at: "2026-11-03T07:00:00Z", item: { sourceKind: "channel_update", channel: "gilui-yomi", sourceLabel: "הגילוי היומי", label: "עדכון יומי" }, href: null };
  const giluiGroup = groupRowToWorldUpdate({ id: "20000000-0000-4000-8000-000000000003", body: "הודעה בקבוצה", created_at: "2026-11-03T06:00:00Z", contributor_slug: "tzvi-opoc", contributor_name: "צבי", group_proof: true, proof_basis: "verified_phone_unique", group_channel: "gilui-yomi" });
  const gilui = nowModels([giluiChannel, ...rows([giluiGroup].filter(Boolean))]);
  assert.ok(gilui.every(model => model.sourceKey === "group:gilui-yomi"), "channel and group of «הגילוי היומי» are one source");
  const giluiChoices = nowSourceChoices(gilui).filter(item => /gilui/.test(item.id));
  assert.equal(giluiChoices.length, 1); assert.equal(giluiChoices[0].label, "הגילוי היומי"); assert.equal(giluiChoices[0].count, gilui.length);
  assert.equal(filterNowBySource(models, "").length, models.length);
});

// ── "עכשיו · המרכז", second pass (ZURIEL 11.11.2026): almost every row opens in place; clear "חדש"/"עודכן"; one hue per source kind ────────
test("rows open in place on what exists (full text, or the published summary, or media) and never on nothing; 'עודכן' marks a source update; tones by kind", () => {
  const at = "2026-11-11T08:00:00Z";
  const postRow = (o = {}) => ({ id: "post:1", at, title: "פוסט", href: "/post/p1", item: { sourceKind: "post", label: "פוסט", ...o } });
  const withSummary = nowRowModel(postRow({ summary: "התקציר שפורסם" }));
  assert.equal(withSummary.canExpand, true, "a Post with its published summary opens in place");
  assert.equal(nowRowModel(postRow({})).canExpand, false, "nothing to show: no empty panel");
  assert.equal(nowRowModel(postRow({ summary: "x", sourceUpdate: { at } })).updated, true, "a source update reads 'עודכן'");
  assert.equal(withSummary.updated, false);
  const groupModel = nowRowModel({ id: "g", at, item: groupRowToWorldUpdate({ id: "20000000-0000-4000-8000-000000000001", body: "הודעה", created_at: at, contributor_slug: "tzvi-opoc", contributor_name: "צבי", group_proof: true, proof_basis: "verified_phone_unique" }) });
  assert.equal(groupModel.tone, "teal", "group sources are turquoise"); assert.equal(groupModel.unverified, true, "the group label stays");
  const source = readFileSync(new URL("../src/components/experience2029/NowPublications2029.jsx", import.meta.url), "utf8");
  assert.match(source, /data-now-label="new">חדש</); assert.match(source, /data-now-label="updated">עודכן</);
  assert.match(source, /data-now-detail="summary"/); assert.match(source, /data-now-detail="excerpt-note">זהו התקציר שפורסם; המשך הפרסום בעמוד המלא\./);
  assert.match(source, /data-now-action="source-all"/, "a row leads to every update from its source (the existing source picker)");
  assert.doesNotMatch(source, /autoPlay=\{true\}|autoplay=1/, "no autoplay");
  assert.match(source, /className="sod29-nowpub-label r29-badge is-new"/, "the shared Royal badge");
  const royal = readFileSync(new URL("../src/components/experience2029/royal2029.css", import.meta.url), "utf8");
  assert.match(royal, /\.r29-badge\.is-new\{[^}]*animation:r29-pulse 1\.4s ease-out 3\}/, "a finite pulse");
  assert.match(royal, /prefers-reduced-motion:reduce\)\{\.r29 \.r29-badge\.is-new\{animation:none\}/);
});

// ── ROYAL 2029 (ZURIEL 11.11.2026): one shared Royal layer; every hue is a canonical --s29-* role; "עכשיו" is its first adopter ─────────
test("the Royal layer defines no colour of its own: every hue resolves from the canonical 2029 palette roles, and the Now adapter defines none", () => {
  const royal = readFileSync(new URL("../src/components/experience2029/royal2029.css", import.meta.url), "utf8");
  const tokens = royal.slice(royal.indexOf(".r29{"), royal.indexOf("}", royal.indexOf(".r29{")));
  for (const [name, role] of [["gold", "--s29-brand-gold"], ["violet", "--s29-accent-secondary"], ["sapphire", "--s29-brand-sapphire"], ["azure", "--s29-accent-text"], ["teal", "--s29-discovery"], ["amber", "--s29-warm-accent"]])
    assert.match(tokens, new RegExp(`--r29-${name}:var\\(${role}\\)`), name);
  assert.doesNotMatch(royal.replace(/\/\*[\s\S]*?\*\//g, ""), /#[0-9a-fA-F]{3,8}\b|rgb\(/, "no hex or rgb hue; only canonical roles");
  const adapter = readFileSync(new URL("../src/components/experience2029/nowRoyalCenter2029.css", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  assert.doesNotMatch(adapter, /#[0-9a-fA-F]{3,8}\b|rgb\(/, "the Now adapter is layout only");
  assert.match(royal, /:where\(\.sod29-root\[data-frame-theme-preset="light"\],\.sod29-root\[data-frame-theme-preset="parchment"\]\) \.r29\{/, "Day and Parchment tune intensity only");
  const pin = readFileSync(new URL("../src/components/experience2029/NowRoyalCenter2029.jsx", import.meta.url), "utf8");
  assert.match(pin, /import "\.\/royal2029\.css";/); assert.match(pin, /className=\{`rc29-pin r29 r29-hall/);
});

// ZURIEL 17.11.2026: the Home's pinned lead before the shared feed arrives makes the same choice from the series catalog.
test("seriesLatestMember2029 / seriesLatestFace2029: the catalog member with the latest publication or registered update, shown as that update when newer", async () => {
  const { seriesLatestMember2029, seriesLatestFace2029 } = await import("../src/lib/nowPublications2029.js");
  const members = [{ id: "8", title: "פוסט 8", href: "/post/p-8", publishedAt: "2026-11-01T00:00:00Z" }, { id: "9", title: "פוסט 9", href: "/post/p-9", publishedAt: "2026-11-10T00:00:00Z" }];
  assert.equal(seriesLatestMember2029(members).id, "9");
  assert.equal(seriesLatestMember2029([]), null);
  assert.deepEqual(seriesLatestFace2029(members[1]), { title: "פוסט 9", postTitle: null, at: "2026-11-10T00:00:00Z", href: "/post/p-9" }, "no registered update: the Post itself");
  assert.equal(seriesLatestFace2029(null), null);
});

test("a מימד חמש Post plays inside its opened row in עכשיו (ZURIEL 30.11.2026): the series player's reader, on request, no link out", () => {
  const d5 = nowRowModel({ id: "post:4242", kind: "source", title: "פרק במימד חמש", at: "2026-11-29T10:00:00Z", href: "/d5-episode",
    item: { id: "post:4242", sourceKind: "post", seriesKey: "dimension-five", label: "פרק במימד חמש", categories: ["מימד חמש"], tags: [] } });
  assert.equal(d5.inlineSeriesPostId, "4242"); assert.equal(d5.canExpand, true, "opens in place even without an excerpt");
  const other = nowRowModel({ id: "post:7", kind: "source", title: "פוסט", at: "2026-11-29T10:00:00Z", href: "/p", item: { id: "post:7", sourceKind: "post", label: "פוסט", categories: [], tags: [] } });
  assert.equal(other.inlineSeriesPostId, null);
  const now = readFileSync(new URL("../src/components/experience2029/NowPublications2029.jsx", import.meta.url), "utf8");
  assert.match(now, /model\.inlineSeriesPostId \? <NowDimensionFive2029 postId=\{model\.inlineSeriesPostId\}/);
  const inline = readFileSync(new URL("../src/components/experience2029/NowDimensionFive2029.jsx", import.meta.url), "utf8");
  assert.match(inline, /import\("\.\.\/\.\.\/lib\/research\/dimensionFiveSeries2029\.js"\)\.then\(module => module\.readDimensionFiveSeries2029\(\)\)/, "the series' one reader, loaded only on request");
  assert.doesNotMatch(inline, /DimensionFiveFeed2029\.jsx"/, "the row never loads the full player or the frame");
  assert.doesNotMatch(inline, /^import .*dimensionFiveSeries2029/m, "no static import of the reader");
  assert.match(inline, /role="status"[^>]*>טוען את הסרטון[^<]*\{seconds\} שנ׳/, "live loading stage with elapsed seconds");
  const feed = readFileSync(new URL("../src/components/experience2029/DimensionFiveFeed2029.jsx", import.meta.url), "utf8");
  assert.match(feed, /export \{ dimensionFiveItem2029, dimensionFivePlayable2029, readDimensionFiveSeries2029 \} from "\.\.\/\.\.\/lib\/research\/dimensionFiveSeries2029\.js"/, "the player uses the same reader");
});

test("Now keeps the canonical title and source links even for equal media, including a link-only message", () => {
  const url = "https://youtu.be/dQw4w9WgXcQ";
  const title = "כותרת ארוכה ומדויקת ".repeat(5).trim();
  const sameImage = MP4.replace("clip.mp4", "picture.jpg");
  const items = [url, "כיתוב שונה לאותה תמונה"].map((text, i) => publicChannelToSystemItem({
    id: `10000000-0000-4000-8000-00000000000${i}`, channel: "or-geula", status: "live", page_only: false,
    created_at: "2026-11-03T09:49:00Z", text, seo_title: title, image_url: sameImage,
  }));
  const models = nowModels(rows(mergeSystemFeedItems(items, items)));
  assert.equal(models.length, 2);
  assert.notEqual(models[0].href, models[1].href);
  assert.equal(models[0].title, title);
  assert.equal(models[0].excerpt, "");
  assert.equal(models[0].fullText, url);
  assert.equal(models[1].excerpt, items[1].fullText);
});

test("the site's own publications stand above the community's raw group rows, nothing hidden and each part in its own order", async () => {
  const { buildNowEntries, ownFirst } = await import("../src/lib/nowPublications2029.js");
  const group = (id, source) => ({ id, unverified: true, sourceName: source, at: "2026-12-25T10:00:00Z" });
  const own = id => ({ id, unverified: false, sourceName: "site", at: "2026-12-25T09:00:00Z" });
  const models = [group("g1", "תורת הרמז"), group("g2", "תורת הרמז"), own("p1"), group("g3", "בלייז"), own("p2")];
  const entries = buildNowEntries(models);
  const ids = entries.flatMap(entry => entry.kind === "run" ? entry.models.map(model => model.id) : [entry.model.id]);
  assert.deepEqual(ids, ["p1", "p2", "g1", "g2", "g3"]);
  assert.equal(entries.filter(entry => entry.kind === "run").length, 1);
  assert.deepEqual(ownFirst([]), []);
});

test("a channel announcement links to a post only when that post is a loaded, published post (a draft is not a destination, ZURIEL 25.12.2026)", () => {
  const announce = (id, slug) => publicChannelToSystemItem({ id: `20000000-0000-4000-8000-00000000000${id}`, channel: "site-news", status: "live", page_only: false,
    created_at: "2026-11-03T12:00:00Z", text: `פוסט חדש: ${slug}`, link_url: `https://sod1820.co.il/post/${slug}` });
  const published = nowModels(rows([postRowToWorldUpdate(post(1)), announce(1, "p1"), announce(2, "draft-post")].filter(Boolean)));
  const byText = text => published.find(model => model.title?.includes(text) || model.fullText?.includes(text));
  const ok = byText("p1"), draft = byText("draft-post");
  assert.ok(ok && draft, "both announcements are in the stream");
  assert.equal(ok.href, "/post/p1", "the announcement keeps its link when the post (an older one at its own root path) is loaded and published");
  assert.equal(draft.href, null);
  assert.equal(draft.postUnproven, true);
  assert.ok(draft.fullText.includes("draft-post"), "the message text stays readable");
});
