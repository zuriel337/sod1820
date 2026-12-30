// A WhatsApp message in Now and in the community (ZURIEL 25.12.2026): its words once, its emphasis without asterisks, its gematria pressable.
import test from "node:test";
import assert from "node:assert/strict";
import { plainWhatsappText, whatsappPieces, whatsappRuns } from "../src/lib/community/whatsappFormatting2029.js";
import { publicChannelToSystemItem } from "../src/lib/research/systemFeedPublicSources2029.js";
import { nowOpenedText, nowRowModel } from "../src/lib/nowPublications2029.js";

const ID = "550ea0d6-03b8-4b10-9069-fcb37025f211";
const TEXT = "🍬🍭🍬\n  *ממתק לשבת קודש*\n         *פרשת \"ויחי\"*\nבפרשת ויחי יעקב מברך את יוסף\n*\"בן פרת יוסף, בן פרת עלי עין\" = 1860*\nובאותה גימטריה בדיוק...\n*יעקב מברך את יוסף ביראה ואהבה לפני מותו = 1860*\n    שבת שלום ומבורך";
const model = text => { const item = publicChannelToSystemItem({ id: ID, channel: "reality-code", status: "live", page_only: false, text, created_at: "2026-12-25T12:32:23Z" }); return nowRowModel({ id: item.id, item, title: item.label, at: item.at, kind: "source" }); };
const controls = text => whatsappPieces(text).filter(p => p.kind).map(p => [p.kind, p.value, p.phrase]);

test("the marks become emphasis, and what is not a mark stays as it was written", () => {
  assert.deepEqual(whatsappRuns("א *ב ג* ד"), [{ text: "א ", marks: [] }, { text: "ב ג", marks: ["bold"] }, { text: " ד", marks: [] }]);
  assert.deepEqual(whatsappRuns("*_א_* ~ב~").map(r => r.marks), [["bold", "italic"], [], ["strike"]]);
  for (const same of ["2 * 3 = 6", "3*4*5", "* פריט\n* פריט", "snake_case_name", "https://x.example/_a_/*b*", "", "**"]) assert.equal(plainWhatsappText(same), same);
  assert.equal(plainWhatsappText("🕯️*נר ראשון*🕯️ *7* = *8*, *ישראל*."), "🕯️נר ראשון🕯️ 7 = 8, ישראל.");
  for (const [was, seen] of [["*לא נסגר", "לא נסגר"], ["*שורה\nשנייה* ", "שורה\nשנייה "], ["וברוך שמו *", "וברוך שמו "], ["מחיר 50*", "מחיר 50*"]]) assert.equal(plainWhatsappText(was), seen);
  assert.equal(whatsappRuns(null).length, 0);
});

test("a gematria the writer marked is two controls, the expression and the number; a sentence is never cut by guesswork", () => {
  assert.deepEqual(controls("*\"בן פרת יוסף, בן פרת עלי עין\" = 1860*"), [["phrase", 1860, "בן פרת יוסף, בן פרת עלי עין"], ["value", 1860, "בן פרת יוסף, בן פרת עלי עין"]]);
  assert.deepEqual(controls("*39 = אח יהודה*").map(c => c[2]), ["אח יהודה", "אח יהודה"]);
  assert.deepEqual(controls("*יוסף בגימטריה = 156*")[0], ["phrase", 156, "יוסף"]);
  assert.deepEqual(controls("משיח בן דוד = *424*").map(c => c[2]), ["משיח בן דוד", "משיח בן דוד"]);
  assert.deepEqual(controls("ולכן אחרי כל מה שראינו כאן היום יוצא לנו שהסוד של יוסף = 561"), [["value", 561, null]]);
  assert.deepEqual(controls("*156 + 163 = 319*").map(c => c[2]), [null, null, null]);
  assert.deepEqual(controls("בתאריך 10.11.2026"), []);
  for (const t of [TEXT, "*א = 22* ב (2+2)= *4*"]) assert.equal(whatsappPieces(t).map(p => p.text).join(""), plainWhatsappText(t));
});

test("the channel keeps the writer's lines; the title and the preview carry no asterisk", () => {
  const m = model(TEXT);
  assert.equal(m.fullText.split("\n").length, 8);
  assert.ok(!/\n/.test(m.item.label));
  assert.ok(!m.title.includes("*") && !m.excerpt.includes("*"));
});

test("the words of an opened message stand once", () => {
  const once = (text) => { const m = model(text), { headline, body } = nowOpenedText(m); const flat = s => plainWhatsappText(s).replace(/\s+/g, " ").trim(); assert.equal(flat(`${headline} ${body}`), flat(m.fullText)); return { headline, body }; };
  assert.equal(once(TEXT).headline, "", "it opens with a line of pictures: the whole message is the body");
  assert.equal(once("*בית המקדש השלישי*\nמאז חורבן הבית\n*בית המקדש = 861*").headline, "בית המקדש השלישי");
  assert.equal(once("*צום עשרה בטבת = 1124*\nועוד").headline, "", "a gematria is never locked inside the headline");
  assert.deepEqual(nowOpenedText({ title: "כותרת", fullText: "" }), { headline: "כותרת", body: "" });
  assert.deepEqual(nowOpenedText({ title: "כותרת הפרסום", fullText: "מילים אחרות" }), { headline: "כותרת הפרסום", body: "מילים אחרות" });
});
