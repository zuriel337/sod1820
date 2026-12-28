import { arrowsInOrder2029 } from "../src/lib/research/treasuryRecord2029.js";
import test from "node:test";
import assert from "node:assert/strict";
import { buildTreasuryDocs2029, recordSourceHref2029 } from "../src/lib/research/realityTreasury2029.js";
import { galleryNote2029, gallerySeat2029, recordContext2029 } from "../src/lib/research/galleryHistory2029.js";

const GALS = [{ id: "g1", name: "גלרית דוד המלך מספר 1", wp_gallery_id: 11 }, { id: "g2", name: "גלרית דוד 2", wp_gallery_id: 12 }, { id: "g3", name: "עדכוני גלריה", wp_gallery_id: 13 }];
const ID = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const pic = (n, gallery_id, ordering, name = "", more = {}) => ({ published: 1, min_tier: 0, curator_hidden: false, wp_gallery_id: GALS.find((one) => one.id === gallery_id).wp_gallery_id, id: ID(n), gallery_id, ordering, name, description: "", image_url: `https://x.example/2020/0${(n % 8) + 1}/picture-number-${n}.jpg`, created_at: "2026-06-01T00:00:00Z", ...more });
const docsOf = (imgs) => buildTreasuryDocs2029({ gals: GALS, imgs });
const at = (docs, n) => recordContext2029(docs.find((one) => one.id === ID(n)), docs);

test("הערת העדכון נקראת כפי שנכתבה: יום ומספר תמונות, בלי להמציא מה שלא נכתב", () => {
  assert.deepEqual(galleryNote2029("עדכון 10-11-2021 נוספו 3 תמונות חדשות"), { text: "עדכון 10-11-2021 נוספו 3 תמונות חדשות", what: "תמונות", iso: "2021-11-10", count: 3 });
  assert.equal(galleryNote2029("עדכון 1/2/2020 נוספו 5 מסרים חדשים").what, "מסרים", "מסר אינו תמונה");
  const vague = galleryNote2029("עדכון ערב שמחת תורה נוספו תמונות חדשות");
  assert.equal(vague.iso ?? null, null); assert.equal(vague.count ?? null, null);
  assert.equal(galleryNote2029("דוד המלך = 144"), null, "כותרת רגילה אינה הערת עדכון");
});

test("התמונות שנוספו יחד נשארות יחד, עם היום שנכתב ועם המקום בגלריה", () => {
  // הגלריה מסודרת מהחדש לישן; ההערה כתובה על התמונה העליונה של הקבוצה
  const docs = docsOf([pic(1, "g1", 0, "עדכון 10/11/2021 נוספו 3 תמונות חדשות"), pic(2, "g1", 1), pic(3, "g1", 2), pic(4, "g1", 3, "עדכון 1/11/2021 נוספה תמונה אחת"), pic(5, "g1", 4)]);
  for (const n of [1, 2, 3]) { const seat = at(docs, n); assert.equal(seat.group.length, 3, `תמונה ${n}`); assert.equal(seat.note.iso, "2021-11-10"); assert.equal(seat.total, 5); }
  assert.deepEqual(at(docs, 2).group.map((one) => one.id).sort(), [ID(1), ID(2), ID(3)]);
  assert.ok(at(docs, 5).group.length <= 1, "תמונה שלא נרשם עם מי נוספה אינה מצורפת לקבוצה");
  assert.notEqual(at(docs, 1).number, at(docs, 5).number);
});

test("נאמר איך ידוע שהן יחד: כמות שנכתבה, רק חלק שמוצג, או אותו יום עדכון בלי כמות", () => {
  const counted = docsOf([pic(1, "g1", 0, "עדכון 10/11/2021 נוספו 2 תמונות חדשות"), pic(2, "g1", 1), pic(3, "g1", 2)]);
  assert.equal(at(counted, 1).how, "all"); assert.equal(at(counted, 3).how, null);
  const part = docsOf([pic(1, "g1", 0, "עדכון 10/11/2021 נוספו 4 תמונות חדשות"), pic(2, "g1", 1), pic(3, "g1", 5)]);
  assert.equal(at(part, 1).how, "part"); assert.equal(at(part, 1).group.length, 2);
  const day = docsOf([pic(1, "g1", 0, "עדכון 10/11/2021"), pic(2, "g1", 1, "עדכון 10/11/2021"), pic(3, "g1", 2)]);
  assert.equal(at(day, 1).how, "day", "אותו יום בלי כמות אינו 'נוספו יחד'"); assert.equal(at(day, 1).note.count, null);
});

test("אותו קובץ בשתי גלריות: כל קישור מגיע למקום המדויק בגלריה שלו", () => {
  const same = { image_url: "https://example.com/one-picture.jpg" }, docs = docsOf([pic(1, "g1", 0, "", same), pic(2, "g1", 1), pic(3, "g2", 4, "", same), pic(4, "g2", 5)]), doc = docs.find((one) => one.ids.length === 2);
  assert.ok(doc, "קובץ אחד הוא תיעוד אחד");
  assert.ok(recordSourceHref2029(doc, 11).includes(`image=${ID(1)}`)); assert.ok(recordSourceHref2029(doc, 12).includes(`image=${ID(3)}`));
  const seat = recordContext2029(doc, docs);
  assert.deepEqual([[seat.wp, seat.id], ...seat.also.map((one) => [one.wp, one.id])].sort(), [[11, ID(1)], [12, ID(3)]]);
});

test("גלריה שסדר התמונות בה לא נשמר אינה מקבלת קבוצות", () => {
  const docs = docsOf([pic(1, "g1", 0, "עדכון 10/11/2021 נוספו 3 תמונות חדשות"), pic(2, "g1", 0), pic(3, "g1", 0), pic(4, "g1", 0)]), seat = at(docs, 2);
  assert.ok(!seat || seat.group.length <= 1); assert.ok(!seat?.number);
});

test("הגלריות נפתחו זו אחר זו: הרצף נקרא מהשם, ושם יחיד אינו רצף", () => {
  assert.equal(gallerySeat2029("גלרית דוד המלך מספר 19").index, 19);
  assert.equal(gallerySeat2029("עדכוני גלריה"), null);
  const docs = docsOf([pic(1, "g1", 0), pic(2, "g1", 1), pic(3, "g2", 0), pic(4, "g2", 1), pic(5, "g3", 0)]), first = at(docs, 1), second = at(docs, 3);
  assert.equal(first.series.after.wp, 12); assert.ok(!first.series.before);
  assert.equal(second.series.before.wp, 11); assert.ok(!second.series.after);
  assert.ok(!at(docs, 5)?.series);
});

test("a chain of numbers with arrows keeps its direction inside Hebrew, and no word changes", () => {
  const said = arrowsInOrder2029("ציר הבבואה · 16→160→216");
  assert.equal(said, "ציר הבבואה · \u206616→160→216\u2069");
  assert.equal(said.replace(/[\u2066\u2069]/gu, ""), "ציר הבבואה · 16→160→216");
  assert.equal(arrowsInOrder2029("משה → אהרן"), "משה → אהרן");
});

import { treasuryResearchContext2029 } from "../src/lib/research/treasuryNumbers2029.js";
test("an admitted seat, including a repeat within one gallery, keeps its own evidence and one document", () => {
  const same = { image_url: "https://example.com/three-seats.jpg" };
  const docs = docsOf([pic(1, "g1", 1, "", same), pic(2, "g1", 1, "", same), pic(3, "g2", 2, "", same)]);
  assert.equal(docs.length, 1);
  const [doc] = docs;
  for (const seat of doc.seats) {
    const selected = recordContext2029(doc, docs, seat.id);
    assert.equal(selected.id, seat.id);
    assert.equal(selected.wp, seat.wp);
    if (seat.wp === 11) assert.equal(selected.number, null);
    assert.deepEqual([selected, ...selected.also].map(s => s.id).sort(), [ID(1), ID(2), ID(3)]);
    const href = "/reality#doc=" + seat.id + "&focus=76";
    const ctx = treasuryResearchContext2029(doc, { value: 76 }, { href, occurrenceId: seat.id });
    assert.equal(ctx.subject.id, doc.id);
    assert.equal(ctx.subject.href, href);
    assert.equal(ctx.selection.occurrenceId, seat.id);
    assert.equal(ctx.selection.sourceRef, "gallery_images:" + seat.id);
  }
  const unknown = ID(9);
  assert.deepEqual(recordContext2029(doc, docs, unknown), recordContext2029(doc, docs));
  const safe = treasuryResearchContext2029(doc, null, { href: "/reality", occurrenceId: unknown });
  assert.ok(!JSON.stringify(safe).includes(unknown));
});
