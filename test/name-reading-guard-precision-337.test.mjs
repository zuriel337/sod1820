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
