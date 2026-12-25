import test from "node:test";
import assert from "node:assert/strict";
import { descriptionLines2029, sharedExpressions2029, treasuryCredit2029, treasuryRecord2029 } from "../src/lib/research/treasuryRecord2029.js";
import { riverFallsNear2029 } from "../src/lib/research/riverWater2029.js";
import {
  admittedView2029, parseCombination2029, treasuryCompanions2029, treasuryPairs2029, treasuryRiverOffered2029, treasuryArrival2029, treasuryChosen2029, treasuryDay2029, treasuryFaces2029,
  TREASURY_TOPICS_2029, buildTreasuryDocs2029, familyFromEdges2029, familyMatch2029, filterTreasury2029,
  headingDates2029, imageDate2029, topicMatch2029, treasuryAdvancedCount2029, treasuryDate2029, treasuryFace2029, treasuryFilters2029,
  treasuryGate2029, treasuryTopicGates2029, treasuryYears2029,
} from "../src/lib/research/realityTreasury2029.js";

const lotto = TREASURY_TOPICS_2029.find((t) => t.key === "lotto");
const gallery = { id: "g1", wp_gallery_id: 7, name: "גלרית 14" };
const second = { id: "g2", wp_gallery_id: 8, name: "רמזים תשפא" };
// מזהי מקור אמיתיים הם UUID; הקישור למקור נבנה רק להם.
const names = new Map();
const uid = (id) => names.get(id) ?? names.set(id, `00000000-0000-4000-8000-${String(names.size + 1).padStart(12, "0")}`).get(id);
const short = (uuid) => [...names].find(([, value]) => value === uuid)?.[0] ?? uuid;
const row = (id, extra = {}) => ({ id: uid(id), gallery_id: "g1", wp_gallery_id: 7, image_url: `https://x.test/${id}.jpg`,
  published: 1, min_tier: 0, curator_hidden: false, name: "", description: "", all_values: [], source: "hugeit_migration", ...extra });

test("family comes only from the tree's ×10 edges", () => {
  const edges = [{ a: 14, b: 140 }, { a: 140, b: 1400 }, { a: 16, b: 160 }, { a: 140, b: 14 }];
  assert.deepEqual(familyFromEdges2029(14, edges), [14, 140, 1400]);
  assert.deepEqual(familyFromEdges2029(16, edges), [16, 160]);
  assert.deepEqual(familyFromEdges2029(41, edges), [41]);
});

test("hidden, unpublished and paid rows never enter; one file in two galleries is one document", () => {
  const docs = buildTreasuryDocs2029({
    gals: [gallery, second],
    imgs: [row("a"), row("hidden", { curator_hidden: true }), row("draft", { published: 0 }), row("paid", { min_tier: 1 }),
      row("copy", { gallery_id: "g2", wp_gallery_id: 8, image_url: "https://x.test/a.jpg", primary_value: 45 }),
      row("orphan", { gallery_id: "zz" })],
  });
  assert.equal(docs.length, 1);
  assert.deepEqual(docs[0].galleries.map((g) => g.wp), [7, 8]);
  assert.deepEqual(docs[0].primaries, [45]);
});

test("the authored date wins; upload folder, arrival and stream times are never a date", () => {
  const on = (extra, more) => { const d = treasuryDate2029(row("a", extra), more); return [d.label, d.year, d.basis]; };
  assert.deepEqual(on({ name: "עדכון 4.10.2017", occurred_at: "2017-07-01" }), ["04.10.2017", "2017", "התאריך שנרשם בכותרת"]);
  // כותרת גוברת גם על תאריך האירוע השמור, גם כשהנוסח חופשי וגם כשהיא חוזרת על מועד ההקפצה.
  assert.equal(on({ name: "עדכון 18-7-24 נוספו 2 תמונות", source: "update", occurred_at: "2024-07-01" })[0], "18.07.2024");
  assert.equal(on({ name: "תמונה שצולמה ב 28/8/2019" })[0], "28.08.2019");
  assert.equal(on({ name: "עדכון 8/6/2021 נוספה תמונה #הקפצה ב26.1.22" })[0], "08.06.2021");
  assert.equal(on({ description: "11/08/2019 03:45 מסר מספר 279" }, { ocrText: "פורסם: 01.02.19" })[2], "התאריך שנרשם בראש התיאור");
  assert.equal(on({ description: "צילום מרוטר, אשכול 970555, מאת יוסריאן, 03.11.2026 16:44: קן נמלים" })[0], "03.11.2026");
  assert.equal(on({ source: "update", occurred_at: "2026-12-16" })[2], "תאריך האירוע");
  for (const archive of [{ occurred_at: "2017-07-01" }, { occurred_at: "2017-07-01", date_derived: "path" }, { occurred_at: "2021-03-04", date_derived: "name" },
    { source: "update", occurred_at: "2024-07-01", date_derived: "path" }, { created_at: "2026-06-12T10:00:00Z", stream_at: "2026-06-23T10:00:00Z" }])
    assert.deepEqual(on(archive), ["", null, null]);
  // תאריך שלא קיים בלוח אינו מתוקן, ושנה שלא נרשמה אינה מומצאת.
  assert.deepEqual(on({ name: "עדכון 20.30.2017" }), ["", null, null]);
  assert.deepEqual(on({ name: "עדכון 19.6", occurred_at: "2016-06-01" }).slice(0, 2), ["19.06", null]);
});

test("a date inside the picture counts only when it is single, and never a forum join date", () => {
  assert.equal(imageDate2029("תוצאות הגרלה מס' 3058\nמתאריך 22/09/2018 | 23:14"), "2018-09-22");
  assert.equal(imageDate2029("Mr W\nחבר מתאריך 31.1.17\n31879 הודעות, 296 מדרגים"), null);
  assert.equal(imageDate2029("29.6.13 · 222 נקודות\n25610 הודעות\nפורסם: 30.11.21 , 08:10"), "2021-11-30");
  assert.equal(imageDate2029("פורסם 20.10.22, עודכן 21.10.22"), null);
  assert.equal(imageDate2029("זום 14:12 ותוצאה 3-2, מחיר 1.4.5"), null);
  const date = treasuryDate2029(row("a"), { ocrText: "פורסם: 05.10.20 11:25" });
  assert.deepEqual([date.label, date.inImage], ["05.10.2020", true]);
});

test("an update heading dates exactly the pictures it counted, from the same period only", () => {
  const at = (id, ordering, extra) => row(id, { ordering, occurred_at: "2020-03-01", ...extra });
  const found = headingDates2029([
    at("h1", 0, { name: "עדכון 25/3/2020 התקבלו 3 מסרים חדשים" }), at("h2", 1), at("old", 2, { occurred_at: "2015-12-01" }), at("beyond", 3),
    at("open", 4, { name: "עדכון 20/3/2020" }), at("open2", 5),
    at("undated", 6, { name: "עדכון ערב פסח נוספו 2 תמונות" }), at("undated2", 7),
    at("elsewhere", 1, { gallery_id: "g2" }),
  ]);
  assert.deepEqual([...found].map(([id, iso]) => [short(id), iso]), [["h2", "2020-03-25"]]);
});

test("a topic is a gate over its own stored pictures, counted once per document", () => {
  const docs = buildTreasuryDocs2029({ gals: [gallery, second], imgs: [row("t1"), row("t2"),
    row("t1copy", { gallery_id: "g2", wp_gallery_id: 8, image_url: "https://x.test/t1.jpg", name: "עדכון 1.2.2020" })] });
  const cards = [{ slug: "eliyahu", title: "אליהו הנביא — 120", numbers: [120], image_ids: [uid("t1copy"), uid("t1")] },
    { slug: "empty", title: "424 — משיח בן דוד", numbers: [424], image_ids: [] }];
  assert.deepEqual(treasuryTopicGates2029(docs, cards), [{ slug: "eliyahu", title: "אליהו הנביא — 120", value: 120, short: "אליהו הנביא", count: 1 }]);
  const result = filterTreasury2029(docs, treasuryFilters2029("card=eliyahu"), { cards });
  assert.deepEqual(result.items.map((d) => [short(d.id), d.date.label]), [["t1", "01.02.2020"]]);
  assert.equal(filterTreasury2029(docs, treasuryFilters2029("card=missing"), { cards }).items.length, 0);
});

test("the filter button counts only what the panel holds", () => {
  assert.equal(treasuryAdvancedCount2029(treasuryFilters2029("family=14&topic=lotto&view=river")), 0);
  assert.equal(treasuryAdvancedCount2029(treasuryFilters2029("family=14&wide=1&year=2024&from=2024-01-01&to=2024-02-01")), 3);
});

test("core family match is stored value, family gallery or tag; a mere mention needs the wide switch", () => {
  const docs = buildTreasuryDocs2029({ gals: [gallery, second], galleryExtras: [{ id: "g1", anchor_number: 14 }], imgs: [
    row("anchor"),
    row("primary", { gallery_id: "g2", wp_gallery_id: 8, primary_value: 140 }),
    row("mention", { gallery_id: "g2", wp_gallery_id: 8, all_values: [14] }),
  ] });
  const by = Object.fromEntries(docs.map((d) => [short(d.id), familyMatch2029(d, [14, 140])]));
  assert.deepEqual(by, { anchor: "core", primary: "core", mention: "mentioned" });
  const families = { 14: [14, 140] };
  assert.equal(filterTreasury2029(docs, treasuryFilters2029("?family=14"), { families }).items.length, 2);
  assert.equal(filterTreasury2029(docs, treasuryFilters2029("?family=14&wide=1"), { families }).items.length, 3);
});

test("topic: tag or explicit word is included, a weak word is only a suggestion", () => {
  assert.equal(topicMatch2029({ tags: ["מספרי לוטו"], name: "", description: "" }, lotto), "core");
  assert.equal(topicMatch2029({ tags: [], name: "", description: "זכה בלוטו" }, lotto), "core");
  assert.equal(topicMatch2029({ tags: [], name: "", description: "בהגרלה של אתמול" }, lotto), "suggested");
  assert.equal(topicMatch2029({ tags: [], name: "המספר היומי שיצא היום בפיס", description: "787 = תשפ\"ז" }, lotto), "core");
  assert.equal(topicMatch2029({ tags: [], name: "", description: "עלון מפעל הפיס" }, lotto), "core");
  for (const text of ["הודעה בקבוצת הפיסבוק", "הפיסקה האחרונה"]) assert.equal(topicMatch2029({ tags: [], name: "", description: text }, lotto), null);
  assert.equal(topicMatch2029({ tags: [], name: "רכבת", description: "" }, lotto), null);
});

test("filters combine, order newest first, group by year and show one face value", () => {
  const docs = buildTreasuryDocs2029({ gals: [gallery], extras: [{ id: uid("new"), tags: ["לוטו"], importance: 5 }], imgs: [
    row("old", { name: "עדכון 1.1.2018", description: "לוטו", primary_value: 14 }),
    row("new", { name: "עדכון 1.1.2022", primary_value: 54, all_values: [14, 54] }),
    row("other", { name: "עדכון 1.1.2022", primary_value: 14 }),
  ] });
  const result = filterTreasury2029(docs, treasuryFilters2029("?topic=lotto&family=14&wide=1"), { families: { 14: [14] } });
  assert.deepEqual(result.items.map((d) => short(d.id)), ["new", "old"]);
  assert.deepEqual(treasuryYears2029(result.items).map((y) => y.year), ["2022", "2018"]);
  // המספר המרכזי של התיעוד הוא 54 גם בתוך נהר 14: הנהר אינו מחליף את מה שנרשם
  assert.equal(treasuryFace2029(result.items[0], [14]), 54);
  assert.equal(treasuryFace2029(result.items[0], null), 54);
  assert.equal(filterTreasury2029(docs, treasuryFilters2029("?important=1")).items.length, 1);
  const gate = treasuryGate2029(result.items, [{ slug: "t", title: "ציר", numbers: [14], image_ids: [uid("new")] }, { slug: "u", title: "אחר", numbers: [9] }], [14]);
  assert.deepEqual([gate.documents, gate.from, gate.to, gate.topics.map((t) => t.slug)], [2, "2018", "2022", ["t"]]);
});

test("the newest comes first by arrival alone; rating, family, topic and a missing date never push it back", () => {
  const docs = buildTreasuryDocs2029({ gals: [gallery], extras: [{ id: uid("starred"), importance: 5 }], imgs: [
    row("archive", { name: "עדכון 1.1.2025", primary_value: 14 }),
    row("starred", { name: "עדכון 1.1.2026", primary_value: 14, source: "update", stream_at: "2026-11-01T10:00:00Z" }),
    row("newnumber", { primary_value: 750, source: "update", stream_at: "2026-12-21T10:00:00Z" }),
    row("oldpicture", { name: "עדכון 1.1.2019", primary_value: 45, source: "update", stream_at: "2026-12-20T10:00:00Z" }),
  ] });
  const ids = (q) => filterTreasury2029(docs, treasuryFilters2029(q)).items.map((d) => short(d.id));
  assert.deepEqual(ids(""), ["newnumber", "oldpicture", "starred", "archive"]);
  assert.deepEqual(ids("important=1"), ["starred"]);
  // לפי שנים: תאריך התיעוד קובע. תיעוד חדש בלי תאריך עומד ביום שבו נוסף, ותאריך עצמו לא הומצא לו.
  assert.deepEqual(ids("view=years"), ["newnumber", "starred", "archive", "oldpicture"]);
  const fresh = docs.find((d) => short(d.id) === "newnumber");
  assert.deepEqual([fresh.date.iso, treasuryDay2029(fresh)], ["", "2026-12-21"]);
  assert.equal(treasuryArrival2029({ created_at: "2026-06-12T10:00:00Z" }), null);
});

test("chosen means a person chose it: the automatic rating of every new picture is not a choice", () => {
  const cards = [{ slug: "meron", title: "אסון מירון", numbers: [45], image_ids: [uid("intopic")] }];
  const docs = buildTreasuryDocs2029({ gals: [gallery], cards, imgs: ["auto", "low", "rated", "top", "intopic"].map((id) => row(id, { primary_value: 14, all_values: [14, 45] })),
    extras: [["auto", 20], ["low", 3], ["rated", 4], ["top", 30]].map(([id, importance]) => ({ id: uid(id), importance })) });
  assert.deepEqual(docs.filter(treasuryChosen2029).map((d) => short(d.id)), ["rated", "top", "intopic"]);
  // תמונה שנבחרה לנושא של 45 היא ממצא נבחר של 45, גם כשהמספר עצמו רק מוזכר בה
  const chosen = filterTreasury2029(docs, treasuryFilters2029("family=45&important=1"), { families: { 45: [45] } });
  assert.deepEqual(chosen.items.map((d) => short(d.id)), ["intopic"]);
});

test("a set reads two families together, each alone, and the pictures where both numbers meet; nothing is counted twice", () => {
  const families = { 14: [14, 140], 45: [45, 450] };
  const docs = buildTreasuryDocs2029({ gals: [gallery], imgs: [row("only14", { primary_value: 140 }), row("only45", { primary_value: 45 }),
    row("both", { primary_value: 14, all_values: [14, 45] }), row("neither", { primary_value: 16 })] });
  const run = (q) => filterTreasury2029(docs, treasuryFilters2029(q), { families });
  const ids = (q) => run(q).items.map((d) => short(d.id)).sort();
  assert.deepEqual(ids("set=14-45"), ["both", "only14", "only45"]);
  assert.deepEqual(ids("set=14-45&family=14"), ["both", "only14"]);
  assert.deepEqual(ids("set=14-45&family=45"), ["only45"]);
  assert.deepEqual(ids("set=14-45&meet=1"), ["both"]);
  assert.equal(treasuryFilters2029("set=14-99").set, null);
  const { sets, items } = run("set=14-45");
  assert.deepEqual(treasuryFaces2029(items.find((d) => short(d.id) === "both"), sets), [{ value: 14, mentioned: false }, { value: 45, mentioned: true }]);
});

test("circles: every stored central number, the chosen ones recorded beside it, and never a river number the record does not carry", () => {
  const docs = buildTreasuryDocs2029({ gals: [gallery], galleryExtras: [{ id: "g1", anchor_number: 14 }], imgs: [row("two", { primary_value: 14, all_values: [14, 1237, 1472] }), row("other", { primary_value: 360, all_values: [360] }),
    row("anchor", { all_values: [14, 77] }), row("tagged", { primary_value: 1472, all_values: [1472] })], extras: [{ id: uid("tagged"), tags: ["16", "14"] }] });
  const at = (id, watched = []) => { const doc = docs.find((d) => short(d.id) === id); return treasuryCircles2029(doc, treasuryNumbers2029(doc), { watched }); };
  const values = (list) => list.map((entry) => entry.value);
  docs.find((d) => short(d.id) === "two").primaries.push(1237); // אותו קובץ נשמר בשתי גלריות, עם מספר מרכזי בכל אחת
  assert.deepEqual(values(at("two").central), [14, 1237]);
  const far = at("other", [14]);
  assert.deepEqual([values(far.central), values(far.chosen), far.through], [[360], [], [14]]);
  const day = { ...docs.find((d) => short(d.id) === "other"), name: "עדכון 16.1.2018", description: "", primaries: [14], values: [14, 16], tags: [], anchors: [14] };
  const dayAt = treasuryCircles2029(day, treasuryNumbers2029(day), { watched: [14, 16] });
  assert.deepEqual([values(dayAt.central), values(dayAt.chosen), dayAt.through, dayAt.dated], [[14], [], [], [16]], "a day of the month is told as a date and never becomes a circle");
  assert.deepEqual(at("anchor").central.map((e) => [e.value, e.basis]), [[14, "gallery"]]);
  assert.deepEqual([values(at("tagged").central), values(at("tagged").chosen).sort()], [[1472], [14, 16]]);
  assert.deepEqual(values(at("two", [1472]).chosen), [1472]);
  assert.deepEqual(values(at("two").seen), [1472]);
});

test("category is the stored image type, and a date range keeps only verified dates", () => {
  const docs = buildTreasuryDocs2029({ gals: [gallery], imgs: [
    row("g", { name: "עדכון 5.5.2022", image_type: "gematria" }),
    row("h", { name: "עדכון 5.5.2020", image_type: "hint" }),
    row("n", { image_type: "hint", occurred_at: "2022-05-01" }),
  ] });
  const ids = (q) => filterTreasury2029(docs, treasuryFilters2029(q)).items.map((d) => short(d.id));
  assert.deepEqual(ids("?kind=hint"), ["h", "n"]);
  assert.deepEqual(ids("?from=2022-01-01&to=2022-12-31"), ["g"]);
  assert.deepEqual(ids("?year=none"), ["n"]);
  assert.equal(treasuryFilters2029("?kind=other&from=yesterday").kind, null);
});

test("unknown query values are ignored", () => {
  const f = treasuryFilters2029("?topic=secret&family=abc&year=99&view=x");
  assert.deepEqual([f.topic, f.family, f.year, f.view], [null, null, null, "new"]);
});

// ── מוקדי המחקר בתוך תיעוד אחד ─────────────────────────────────────────────
const { treasuryCircles2029, treasuryNumbers2029, treasuryFocus2029, treasuryRole2029, treasuryRoutes2029, treasuryResearchContext2029 } = await import("../src/lib/research/treasuryNumbers2029.js");
const { buildResearchPathStep, contextFromResearchPathStep, continueResearchPathContext } = await import("../src/lib/research/researchPathRuntime.js");
const oneDoc = (extra, more = {}) => buildTreasuryDocs2029({ gals: [gallery], imgs: [row(more.id || "n1", extra)] })[0];
const roles = (doc, ocrText) => { const n = treasuryNumbers2029(doc, { ocrText }); return { n, primary: n.primary?.value ?? null, related: n.related.map((x) => x.value), mentions: n.mentions.map((x) => x.value), dates: n.dates.map((x) => x.iso) }; };

test("primary, related, mentioned and date stay four different things", () => {
  const doc = oneDoc({ name: "עדכון 8/8/2019 נוספו 5 תמונות", description: "09/08/2019 00:33 מסר מספר 275", primary_value: 2701, all_values: [2701, 6581, 913, 2019, 8] });
  const { n, ...got } = roles(doc, "רגיל 2701\nגדול 6581\nבראשית 913\n14:55");
  assert.deepEqual(got, { primary: 2701, related: [275, 6581], mentions: [913], dates: ["2019-08-09", "2019-08-08"] });
  assert.equal(n.related.find((x) => x.value === 6581).method, "גדול");
  // מספר שרק נראה בתמונה נושא את המילים "לא נבדק", ואינו מקבל מעמד אחר.
  assert.match(treasuryRole2029(n, treasuryFocus2029(n, 913)), /לא נבדק/);
  assert.match(treasuryRole2029(n, treasuryFocus2029(n, 6581)), /שמופיע בתמונה/);
});

test("a year saved as the value of a dated picture is a date, but a year the writer wrote as a number stays", () => {
  assert.deepEqual(roles(oneDoc({ name: "עדכון 5/6/2024", primary_value: 2024, all_values: [2024, 358] })).primary, null);
  assert.deepEqual(roles(oneDoc({ name: "עדכון 5/6/2024 · 2024 זה הרמז", primary_value: 2024, all_values: [2024] })).primary, 2024);
  assert.deepEqual(roles(oneDoc({ name: "רמז ב 10.10", description: "10/10/2023", all_values: [10, 45] })).mentions, [45]);
});

test("switching the focus keeps the document; an unknown focus falls back to the primary", () => {
  const n = treasuryNumbers2029(oneDoc({ primary_value: 14, all_values: [14, 45] }));
  assert.equal(treasuryFocus2029(n, 45).value, 45);
  assert.equal(treasuryFocus2029(n, 999).value, 14);
  const place = treasuryFilters2029("family=14&doc=" + uid("n1") + "&focus=45");
  assert.equal(place.doc, uid("n1")); assert.equal(place.focus, 45); assert.equal(place.family, 14);
  assert.equal(treasuryFilters2029("doc=<script>&focus=-3").doc, null);
});

test("routes point only at places that exist: number, tree, topics, rivers", () => {
  const doc = oneDoc({ primary_value: 160, all_values: [160] });
  const cards = [{ slug: "tzir-bavua", title: "ציר הבבואה", numbers: [16, 160] }, { slug: "x", title: "אחר", numbers: [7], image_ids: [doc.id] }];
  const routes = treasuryRoutes2029(doc, 160, { cards, families: { 16: [16, 160, 1600], 14: [14, 140] }, docs: [doc] });
  assert.match(routes.number, /\/number\/160$/);
  assert.match(routes.tree, /^\/world\?view=number-material&number=160/);
  assert.deepEqual(routes.topics.map((t) => t.slug), ["tzir-bavua", "x"]);
  assert.deepEqual(routes.families, [16]); assert.equal(routes.more, 0);
});

test("a picture with its focus becomes one station of the existing journeys, and comes back to the same place", () => {
  const doc = oneDoc({ name: "רמז", primary_value: 14, all_values: [14, 45] });
  const entry = treasuryFocus2029(treasuryNumbers2029(doc), 45), href = `/reality#doc=${doc.id}&focus=45`;
  const context = treasuryResearchContext2029(doc, entry, { href, role: "seen" });
  const step = buildResearchPathStep(context);
  assert.equal(step.entity_type, "image"); assert.equal(step.entity_ref, doc.id); assert.equal(step.href, href);
  assert.equal(step.selection.resultValue, 45); assert.equal(step.selection.sourceRef, `gallery_images:${doc.id}`);
  // התחנה מפנה לתמונה ואינה מעתיקה אותה: לא כתובת קובץ, לא טקסט התמונה.
  assert.doesNotMatch(JSON.stringify(step), /x\.test|ocr/);
  const back = contextFromResearchPathStep(step, null);
  assert.equal(back.subject.href, href); assert.equal(back.selection.resultValue, 45);
  // שני מוקדים באותה תמונה הם שתי תחנות; אותו מוקד פעמיים הוא אחת.
  const first = continueResearchPathContext(context), again = continueResearchPathContext(first.context);
  const other = continueResearchPathContext({ ...first.context, ...treasuryResearchContext2029(doc, treasuryFocus2029(treasuryNumbers2029(doc), 14), { href: `/reality#doc=${doc.id}&focus=14` }) });
  assert.equal(first.context.journey.pendingSteps.length, 1); assert.equal(again.context.journey.pendingSteps.length, 1); assert.equal(other.context.journey.pendingSteps.length, 2);
});

test("a river that was not accepted is offered only where candidates are shown for acceptance", () => {
  for (const key of ["family:14", "family:45", "topic:aviation"]) {
    assert.equal(treasuryRiverOffered2029(key, false), false);
    assert.equal(treasuryRiverOffered2029(key, true), true);
  }
  for (const key of ["family:16", "set:14-45", "topic:lotto"]) assert.equal(treasuryRiverOffered2029(key, false), true, key);
});

test("a combination of numbers follows the gallery filter: at least one, or all in one picture", () => {
  const docs = buildTreasuryDocs2029({ gals: [gallery], galleryExtras: [{ id: "g1", anchor_number: 36 }], imgs: [
    row("both", { primary_value: 14, all_values: [36, 360] }), row("one", { primary_value: 36 }), row("other", { primary_value: 360, all_values: [45] }), row("none", { primary_value: 36000 })] });
  const read = (search) => filterTreasury2029(docs, treasuryFilters2029(search)).items.map((d) => short(d.id)).sort();
  assert.deepEqual(read("nums=36,360"), ["both", "one", "other"]);
  // עוגן הגלריה (36) אינו הופך כל תמונה בה לחיתוך
  assert.deepEqual(read("nums=36,360&mode=and"), ["both"]);
  assert.deepEqual(read("nums=36,360&primary=1"), ["one", "other"]);
  assert.deepEqual(read("nums=36"), ["both", "one"]);
  const result = filterTreasury2029(docs, treasuryFilters2029("nums=36,360"));
  assert.deepEqual(result.sets, [[36], [360]]);
  assert.equal(new Set(result.items.map((d) => d.id)).size, result.items.length);
  assert.deepEqual(treasuryPairs2029(docs, [36, 360, 45]), [{ nums: [36, 360], count: 1 }, { nums: [360, 45], count: 1 }]);
});

test("numbers typed together are a combination, words stay a search", () => {
  for (const text of ["36 360", "36, 360", "36 ו־360", "36+360"]) assert.deepEqual(parseCombination2029(text), { nums: [36, 360], q: "" });
  assert.deepEqual(parseCombination2029("משיח 358"), { nums: [], q: "משיח 358" });
  assert.deepEqual(parseCombination2029(""), { nums: [], q: "" });
  assert.deepEqual(treasuryCompanions2029([{ primaries: [14], values: [36, 2023, 7] }, { primaries: [], values: [14, 36, 2023, 7] }], [36]), [{ value: 14, count: 2 }]);
});

test("the original description is kept word for word, and nothing is invented for a missing credit", () => {
  const text = "פתיחה\n\nדוד = 14\nצמח = 75 · אתבש\n108 = חק\nסוף";
  assert.equal(descriptionLines2029(text).map((line) => line.text).join("\n"), text);
  assert.deepEqual(descriptionLines2029(text).filter((line) => line.value != null).map((line) => line.value), [14, 75, 108]);
  assert.equal(treasuryCredit2029({ description: "תיאור" }, { ocr_text: "כתבה" }), null);
  assert.deepEqual(treasuryCredit2029({ description: "" }, { ocr_text: "כותרת\nצילום: ראובן קסטרו | בארץ" }), { name: "ראובן קסטרו", basis: "כפי שנקרא מהתמונה" });
  assert.deepEqual(treasuryCredit2029({ description: "רמז\nמאת דוד כהן" }, {}), { name: "דוד כהן", basis: "כפי שנכתב בתיאור" });
  assert.equal(treasuryRecord2029({ name: "", description: "", primaries: [], values: [], tags: [], date: {}, ids: ["x"] }, { source: "user_screenshot_comments", source_url: "javascript:alert(1)" }).source, "");
});

test("a draft topic quotes bounded expressions from the descriptions only", () => {
  const docs = [{ id: "1", description: 'רמזי ה36 "עזר כנגדו = 360" ועוד' }, { id: "2", description: "עזר כנגדו = 360" }, { id: "3", description: "משפט ארוך בלי גבול ברור = 360 ועוד" }];
  assert.deepEqual(sharedExpressions2029(docs, [360]), [{ expression: "עזר כנגדו", value: 360, docs: ["1", "2"] }]);
});

test("only the falls near the drawn part of the river are painted", () => {
  const falls = [{ from: 0, to: 200 }, { from: 2000, to: 2200 }, { from: 9000, to: 9200 }];
  assert.deepEqual(riverFallsNear2029(falls, 1500, 3000), [falls[1]]);
});


test("the book keeps the choice inside a set, and lands at the top of its own page", async () => {
  const { readFile } = await import("node:fs/promises");
  const read = (file) => readFile(new URL(`../src/components/research/${file}`, import.meta.url), "utf8");
  const [treasury, palace] = await Promise.all(["RealityTreasury2029.jsx", "RealityPalace2029.jsx"].map(read));
  assert.equal(treasury.match(/מה רואים מתוך הסט/g).length, 1, "one switch, shared by the wall and the book");
  assert.match(treasury, /within=\{within\}/);
  assert.match(palace, /\{within\}/);
  assert.match(treasury, /!place\.doc && filters\.look !== "book"/);
});

test("the rooms lead on to the topics and to the tree, and coming back knows which of two equal links was pressed", async () => {
  const { readFile } = await import("node:fs/promises");
  const read = (path) => readFile(new URL(`../src/${path}`, import.meta.url), "utf8");
  const palace = await read("components/research/RealityPalace2029.jsx");
  const row = palace.slice(palace.indexOf("const onward"), palace.indexOf("</nav>", palace.indexOf("const onward")));
  assert.equal(row.match(/<Link /g).length, row.match(/data-world-return-control=/g).length);
  assert.match(row, /numberWorldHref\(\{ value: n, kind: "findings" \}\)/);
  assert.match(row, /view: "topic"/);
  assert.match(await read("components/research/RealityTopicGate2029.jsx"), /numberWorldHref\(\{ value: n, kind: "findings" \}\)/);
});

test("a public address opens the book, the treasury and the accepted river; a candidate opens the same choice in the treasury", () => {
  const open = (hash) => admittedView2029(treasuryFilters2029(hash.slice(1)), false);
  assert.equal(open("#look=book").look, "book");
  assert.equal(open("#look=book&family=16&view=river").view, "river");
  for (const hash of ["family=14", "family=45", "topic=aviation", "topic=lotto&family=14", "nums=36,360&mode=and", "family=16&nums=14", "card=1237"]) assert.equal(open(`#look=book&view=river&${hash}`).view, "years", hash);
  for (const hash of ["topic=lotto", "set=14-45&important=1", "set=14-45"]) assert.equal(open(`#look=book&view=river&${hash}`).view, "river", hash);
  assert.equal(open("#look=book&view=river&family=14").family, 14);
  assert.equal(open("#look=hall").look, null);
  const topic = open("#look=book&view=topic&card=1237&page=dawn&manage=1");
  assert.deepEqual([topic.view, topic.card, topic.page, topic.manage], ["topic", "1237", null, false]);
  assert.equal(open("#look=book&view=topic&nums=36,360").view, "years");
  const all = treasuryFilters2029("look=hall&view=river&family=14"); assert.equal(admittedView2029(all, true), all);
});
