// The truth guard and the short regular path (337, 25.12.2026). The failing sentences are the real ones from the isolated run of candidate 90403c63 and Gemini.
import test from "node:test";
import assert from "node:assert/strict";
import { computedSumClaim, unsupportedSourceClaim } from "../supabase/functions/_shared/readingGuard.js";
import { hebrewNumeral, labelPhrases, pickReadingVerses, insertVerses } from "../supabase/functions/_shared/readingVerses.js";
import { cleanNumberReading, filterNumberReading, numberReadingModelOptions, numberReadingStyle, parseNumberReadingRequest } from "../supabase/functions/_shared/numberReading.js";

const VERSE = "והיה צדק אזור מתניו והאמונה אזור חלציו";

test("a claim about a verse goes unless it quotes supplied words", () => {
  const wrong = "הביטוי \"אזור חלציו\" מזכיר את הפסוק על המשיח שהצדק יהיה אזור חלציו, ולכן הוא קרוב במיוחד למשיח עצמו.";
  assert.equal(unsupportedSourceClaim(wrong), true);
  assert.equal(unsupportedSourceClaim(wrong, [{ mark: "א", text: VERSE }]), true, "quoting a two-word phrase of the verse does not verify what is said about it");
  assert.equal(unsupportedSourceClaim(`כמו שנאמר בפסוק "${VERSE}".`, [{ mark: "א", text: VERSE }]), false);
  assert.equal(unsupportedSourceClaim("בפסוקים רבים \"צמח\" מכוון אל המשיח, כמו \"הנה איש צמח שמו\".", [{ mark: "א", text: VERSE }]), true);
  for (const plain of ["השם יהוה הוא השם הקדוש ביותר בתורה.", "זהו פירוש אפשרי ולא קביעה.", "שם שנתן ליעקב לפי המסורת."]) assert.equal(unsupportedSourceClaim(plain), false, plain);
});

test("a sum worked out in words goes, ordinary counting words stay", () => {
  assert.equal(computedSumClaim("חיבור הספרות שלוש ועוד חמש שווה שמונה."), true);
  assert.equal(computedSumClaim("שני חברים ושלוש זוויות, ועוד חיבור אחד."), false);
});

test("an answer that lost its opening and points back at it is not shown", () => {
  const rules = { supplied: "", blocked: (s) => s.includes("999") };
  const rest = "בעוד שחלקם עוסקים בקשר אנושי, אחרים נוגעים בציפייה. הקשר הזה משלים את התמונה הגדולה של העם.";
  assert.equal(cleanNumberReading(`המספר 999 הוא ישראל.\n${rest}`, rules), null);
  assert.ok(cleanNumberReading(`המספר הוא ישראל.\n${rest}`, rules).includes("בעוד שחלקם"));
});

test("the regular reading is short, without reasoning tokens; the deep reading is unchanged", () => {
  assert.deepEqual(numberReadingModelOptions({ mode: "regular" }).body.thinking, { type: "disabled" });
  assert.equal(numberReadingModelOptions({ mode: "deep" }).body.thinking, undefined);
  assert.ok(numberReadingStyle({ mode: "regular" }).includes("150") && !numberReadingStyle({ mode: "deep" }).includes("150"));
  const body = (mode) => ({ kind: "number", contract: "number-ai-v1", again: false, mode, surface: "number-page:ai-reading", subject: "משיח (358)",
    number_request: { root: 358, expression: "משיח", methods: [{ key: "רגיל", value: 358 }], parallels: ["א א", "ב ב", "ג ג", "ד ד", "ה ה", "ו ו"] } });
  assert.ok(!parseNumberReadingRequest(body("regular")).request.facts.includes("ה ה"));
  assert.ok(parseNumberReadingRequest(body("deep")).request.facts.includes("ו ו"));
});

test("supplied material stays quotable: a verse mark, and a digit sum that the research definition states", () => {
  assert.equal(unsupportedSourceClaim("כמו בפסוק {א} בספר.", [{ mark: "א", text: VERSE }]), false);
  assert.equal(unsupportedSourceClaim("כמו בפסוק {ב} בספר.", [{ mark: "א", text: VERSE }]), true);
  assert.equal(unsupportedSourceClaim("״הנה איש צמח שמו״ מתחבר לכאן.", []), true, "a quotation from memory");
  const definition = "358 = 3+5+8: תהליך ההתפתחות — שלוש ועוד חמש שווה שמונה";
  assert.equal(computedSumClaim("זהו תהליך: שלוש ועוד חמש שווה שמונה.", definition), false);
  assert.equal(computedSumClaim("חיבור הספרות מלמד על התפתחות.", definition), false);
  assert.equal(computedSumClaim("ארבע ועוד חמש שווה תשע.", definition), true);
});

test("verses: shortest whole-word match, glued words are not quoted, numerals in letters", () => {
  const rows = [
    { book: "זכריה", chapter: 6, verse: 12, text: "הנה איש צמח שמו ומתחתיו יצמח", ragil: 1 },
    { book: "בראשית", chapter: 32, verse: 24, text: "ויקחם ויעברם אתהנחל ויעבר אתאשרלו", ragil: 2212 },
    { book: "שמות", chapter: 1, verse: 20, text: "וייטב אלהים למילדת וירב העם ויעצמו מאד", ragil: 2212 },
  ];
  const picked = pickReadingVerses(rows, { phrases: ["צמח", "איש צמח"], root: 2212 });
  assert.deepEqual(picked.map((v) => [v.mark, v.ref]), [["א", "זכריה ו, יב"], ["ב", "שמות א, כ"]], "the single word brings none; the two-word phrase does");
  assert.deepEqual([hebrewNumeral(15), hebrewNumeral(16), hebrewNumeral(176)], ["טו", "טז", "קעו"]);
  assert.equal(insertVerses("ראו ״{א}״ כאן", picked), "ראו ״הנה איש צמח שמו ומתחתיו יצמח״ (זכריה ו, יב) כאן");
  assert.deepEqual(labelPhrases(["ב ב", "א א"], [{ phrase: "ב ב", method: "גדול" }, { phrase: "א א", method: "רגיל" }]), ["א א", "ב ב (בשיטת גדול)"]);
});

test("a one-letter term in quotes does not break the pairing, and an abbreviation is not a quotation", () => {
  assert.equal(unsupportedSourceClaim('כשמפרקים את המילה ל"נ" ו"חש" אפשר לשמוע בה את רעיון הקירוב, ערך המופיע בשם "נחש".', []), false);
  assert.equal(unsupportedSourceClaim("בשנת תשפ\"ו כמו בשנת תשפ\"ז חוזר אותו רעיון של התחדשות.", []), false);
});

test("a sentence that only points to the verses stays when the answer cites one; an attribution still needs the verse itself", () => {
  const verses = [{ mark: "א", text: "ואיבי תתה לי ערף משנאי ואצמיתם" }];
  const lead = "ויש גם פסוק שלם באותו ערך, מתוך שירתו של דוד:";
  assert.equal(unsupportedSourceClaim(lead, verses, "", true), false);
  assert.equal(unsupportedSourceClaim(lead, verses, "", false), true);
  assert.equal(unsupportedSourceClaim("כשקוראים את הפסוקים יחד, עולה הבחנה.", verses, "", true), false);
  assert.equal(unsupportedSourceClaim("הפסוק אומר שהצדק ינצח.", verses, "", true), true, "what one verse says needs its mark");
  assert.equal(unsupportedSourceClaim("פסוק בתהלים מבטיח שהקץ קרוב.", verses, "", true), true);
  assert.equal(unsupportedSourceClaim("שנאמר שהגאולה תבוא בחודש הזה.", verses, "", true), true);
});

test("a lead-in that ends with a colon right before a supplied verse stays; a saying of the sages, or a lead-in before nothing, does not", () => {
  const verses = [{ mark: "א", ref: "איוב ה, ב", text: "כי לאויל יהרג כעש" }];
  const run = (text) => filterNumberReading(text, { supplied: "2212", verses }).text;
  assert.match(run("ויש גם פסוק מדברי אליפז בספר איוב:\n\n{א}"), /אליפז בספר איוב:/);
  assert.doesNotMatch(run("על זה אמרו חז״ל במדרש:\n\n{א}"), /חז״ל/);
  assert.doesNotMatch(run("ויש גם פסוק בספר איוב:\n\nוהוא חשוב מאוד."), /ספר איוב/);
});

test("commentary on a verse already shown stays; another verse, a book attribution or an unsupplied quote does not", () => {
  const verses = [{ mark: "א", ref: "שמות לד, ד", text: "ויקח בידו שני לחת אבנים" }];
  const run = (tail) => filterNumberReading(`הביטוי מופיע כאן: {א}. ${tail}`, { supplied: "541", verses }).text;
  assert.match(run("לפי לשון הפסוק, משה נוטל את הלוחות בידו."), /לשון הפסוק/);
  assert.match(run("בפסוק הזה הנתינה היא ביד."), /בפסוק הזה/);
  assert.doesNotMatch(run("בפסוק אחר נאמר שהלוחות נשברו."), /נשברו/);
  assert.doesNotMatch(run("הפסוק בתהלים מבטיח ישועה."), /מבטיח/);
  assert.doesNotMatch(run("כפי שהפסוק אומר ״ויתן לו את התורה״."), /ויתן/);
  assert.doesNotMatch(filterNumberReading("הפסוק אומר שהצדק ינצח. {א}.", { supplied: "541", verses }).text, /ינצח/, "nothing shown yet");
});
