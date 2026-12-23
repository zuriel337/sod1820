import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { nameReadingViolations } from "../supabase/functions/_shared/nameReading.js";

const opts = { allowedQuotes: [], permittedNumbers: new Set(), labels: [] };
const keys = text => nameReadingViolations(text, opts);
const frame = w => `יש בשם רמז לכוח שמגיע ${w} ומחבר בין הביטויים.`;

test("ordinary Hebrew words that merely start with מת (or contain שקל) are no longer content violations", () => {
  for (const w of ["מתוך", "מתי", "מתאים", "מתחבר", "מתבונן", "מתנה", "מתמודד", "מתחיל", "מתאר", "מתקשר", "מתוק", "מתנדב", "המתחזים", "ומתוקה", "משקל", "המשקל", "ישקלו"])
    assert.deepEqual(keys(frame(w)), [], w);
});

test("the protection stays: death, money (currency) and the other categories still fail", () => {
  for (const w of ["מת", "מתה", "מתים", "המתות", "ומתים", "מוות", "נפטר"]) assert.ok(keys(frame(w)).includes("death"), w);
  for (const w of ["שקל", "שקלים", "בשקלים", "כסף", "עושר"]) assert.ok(keys(frame(w)).includes("money"), w);
  assert.ok(keys(frame("חולשה")).includes("health"));
  assert.ok(keys(frame("בעתיד הקרוב")).includes("dates"));
  assert.ok(keys(frame("נגזר")).includes("prediction"));
  assert.ok(keys(frame("הבנים")).includes("children"));
});

test("the deployable bundle carries exactly the same two precision changes as the module", () => {
  const bundle = readFileSync(new URL("../docs/reviews/name-reading-guard-fix-337-20261219/candidate-ai-analyze-v100.index.ts", import.meta.url), "utf8");
  assert.equal(bundle.split("{0,2}(?:${stems})(?![\\u05D0-\\u05EA])`").length - 1, 1);
  assert.equal(bundle.split("|כסף|משכורת|(?<![א-ת])[ובכלשה]{0,2}שקל(?:ים)?(?![א-ת])|דולר|").length - 1, 1);
  assert.equal(bundle.split("|כסף|משכורת|שקל|דולר|").length - 1, 0);
  // The bundle's stricter patterns behave like the module's: evaluate the two lines from the bundle itself.
  const w = bundle.match(/var W = \(stems\) => new RegExp\(`([^`]+)`, "u"\)/)[1].replaceAll("${stems}", "מת|מתה|מתים|מתות");
  const death = new RegExp(w.replaceAll("\\u05D0", "א").replaceAll("\\u05EA", "ת").replaceAll("\\u05D5", "ו").replaceAll("\\u05D1", "ב").replaceAll("\\u05DB", "כ").replaceAll("\\u05DC", "ל").replaceAll("\\u05DE", "מ").replaceAll("\\u05E9", "ש").replaceAll("\\u05D4", "ה"), "u");
  for (const t of ["מתוך", "מתי", "מתאים"]) assert.equal(death.test(t), false, t);
  for (const t of ["מת", "ומתה", "המתים"]) assert.equal(death.test(t), true, t);
});
