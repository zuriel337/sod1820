import test from "node:test";
import assert from "node:assert/strict";
import { buildTreasuryDocs2029 } from "../src/lib/research/realityTreasury2029.js";
import { readUnitPosts2029, recordUnit2029, unitPostFilters2029 } from "../src/lib/research/recordUnit2029.js";

const GALS = [{ id: "g1", name: "גלרית 14 - 7", wp_gallery_id: 70 }];
const [DOC] = buildTreasuryDocs2029({ gals: GALS, imgs: [{ published: 1, min_tier: 0, curator_hidden: false, wp_gallery_id: 70, id: "00000000-0000-4000-8000-000000000001", gallery_id: "g1", ordering: 0, name: "", description: "כדורי לוטו = 1400", image_url: "https://x.example/wp-content/uploads/2021/11/lotto-balls.jpg", created_at: "2026-06-01T00:00:00Z", tags: { primary: 1400 } }] });
const row = (list, key) => list.find((one) => one.key === key);

test("יחידה אחת, וכל מקום שלה נאמר בשמו; מה שאין לו קשר רשום אומר זאת", () => {
  const list = recordUnit2029(DOC, { value: 1400, routes: { tree: "/world?number=1400", topics: [] }, posts: [], map: [] });
  assert.deepEqual(list.map((one) => one.key), ["post", "tree", "axis", "map", "talk", "news"]);
  assert.match(row(list, "post").say, /לא נמצא פוסט/); assert.match(row(list, "map").say, /אין עדיין/);
  assert.equal(row(list, "axis").links[0].to, "/timeline?number=1400"); assert.equal(row(list, "talk").links[0].to, "/number/1400");
  assert.match(row(list, "news").say, /מהארכיון/, "תמונה מהארכיון אינה מוצגת כעדכון חדש");
});

test("הפוסט שהתמונה עצמה מופיעה בו קודם לפוסט שהגלריה כולה שובצה בו, וכל אחד עם השנה שלו", () => {
  const posts = [{ id: 1, href: "/a", title: "הגלריה כולה", date: "2020-12-01", by: "gallery" }, { id: 2, href: "/b", title: "חמישה כדורי לוטו", date: "2021-11-10", by: "picture" }];
  assert.deepEqual(row(recordUnit2029(DOC, { value: 1400, posts, map: [] }), "post").links, [{ to: "/b", text: "חמישה כדורי לוטו, 2021" }, { to: "/a", text: "הגלריה כולה, 2020" }]);
  assert.equal(row(recordUnit2029(DOC, { value: 1400, posts: posts.slice(0, 1), map: [] }), "post").name, "הגלריה פורסמה בפוסט");
});

test("תובנה שעוד לא פורסמה אינה מוצגת כמי שכבר נכנסה לעדכונים", () => {
  assert.match(row(recordUnit2029(DOC, { value: 1400, posts: [], map: [], draft: true }), "news").say, /עם הפרסום/);
});

test("מספר הגלריה ומספר הפוסט אינם מתערבבים, ושם קובץ כללי אינו ראיה", () => {
  const [gallery, picture] = unitPostFilters2029(DOC);
  assert.equal(gallery.by, "gallery"); assert.match(gallery.or, /\(70\)\[0-9\]\{5\}/); assert.match(gallery.or, /wp_id\.gte\.10000/);
  assert.equal(picture.by, "picture"); assert.match(picture.or, /2021\/11\/lotto-balls/);
  assert.equal(unitPostFilters2029({ ...DOC, url: "https://x.example/files/image1.jpg", galleries: [] }).length, 0);
});

test("פוסטים שאינם ציבוריים או שהם טיוטת מערכת אינם מוצגים, וכשל נקרא מחדש", async () => {
  let fail = true;
  const chain = { select: () => chain, or: () => chain, order: () => chain, limit: async () => (fail ? { data: null, error: new Error("down") } : { data: [{ id: 5, wp_id: 5, slug: "x", title: "טיוטה", date: "2021-01-01", source: "gpt-draft" }], error: null }) };
  await assert.rejects(readUnitPosts2029({ from: () => chain }, DOC)); fail = false;
  assert.deepEqual(await readUnitPosts2029({ from: () => chain }, DOC), []);
});

test("תמונה שהמספר היחיד שלה הוא יום מתוך תאריך אינה מתחברת לעץ, לציר או לקהילה", () => {
  const [doc] = buildTreasuryDocs2029({ gals: GALS, imgs: [{ published: 1, min_tier: 0, curator_hidden: false, wp_gallery_id: 70, id: "00000000-0000-4000-8000-000000000002", gallery_id: "g1", ordering: 0, name: "", description: "16/12/2019 מסר חדש", primary_value: 16, all_values: [12, 16, 2019], image_url: "https://x.example/wp-content/uploads/2019/12/december-message.jpg", created_at: "2026-06-01T00:00:00Z" }] });
  assert.deepEqual([doc.primaries, doc.calendar], [[], [16]]);
  const keys = recordUnit2029(doc, { posts: [], map: [] }).map((one) => one.key);
  assert.deepEqual(keys.filter((key) => ["tree", "axis", "map", "talk"].includes(key)), []);
});
