# חיבור לקליטה · הצעה לבעלי הקבצים

> 25.12.2026: החיבור ב־`wa-channel-ingest` נכתב בענף ונבדק (`test/gematria-intake-wa-337.test.mjs`). הוא נקרא רק אחרי הוכחת השולח, ולא לתגובות. שאר הסעיפים כאן עדיין הצעה.

הקבצים האלה שייכים לחבילות אחרות ולא נערכו כאן. `wa-channel-ingest` מוחזק בידי סשן הסטטיסטיקה ב־#1808, ולכן החיבור נעשה על הנוסח שלו ואחריו. ה־SQL חייב לחול קודם. עד החיבור, החלת ה־SQL לבדה אינה מפעילה פרסום אוטומטי.

**`supabase/functions/wa-channel-ingest/index.ts`** · אחרי `record_channel_update_group_proof_v1/v2` שהחזיר `ok`, ואחרי `waProveAndPublishGroupMedia`:

```ts
const admitted = await admitMessage((n, a) => sb.rpc(n, a), ins.data.id, text);
if (admitted.ok !== true || admitted.claims?.length) trace.push({ msgId, step: "gematria-intake", ok: admitted.ok, reason: admitted.reason, results: admitted.claims?.map((c) => c.result) });
```

- `text` חייב להיות הטקסט שנשמר בשורה. כשל כאן אינו מפיל את הקליטה.
- `admitMessage` מגיע מ־`supabase/functions/_shared/gematriaIntake.source.js`. נדרש bundle כמו זה של `expression-extract`, עם בדיקת זהות למקור.
- לתגובות: `ins` של תגובה נשמר פרטי, והשער ידחה אותו. זו ההתנהגות הרצויה.

**`wa-process`, `wa-webhook`** · להעביר ל־`wa_add_word` גם `p_value` ו־`p_method` כשנכתבו בהודעה. בלעדיהם הקריאה ממשיכה לעבוד, והמילה ממתינה בלי שיטה ואינה מתפרסמת.

**`src/lib/supabaseApi2029.js`** · `adminReviewWord(id, action, method, value)` ו־`adminAddWord(phrase, vals, method, value)`. תשובה שמתחילה ב־`method_check:`, ותשובת `method_missing`, צריכות להופיע למנהל כסיבה ולבקש שיטה, לא כהצלחה. לפני החיבור הזה מנהל יכול לאשר רק מילה שהשיטה שלה כבר רשומה.

`expression-extract`: `analysisFlow.js` השתנה (קריאת שיטה שנכתבה אחרי המספר). הפונקציה החיה לא תשתנה עד בנייה ופריסה נפרדות.
