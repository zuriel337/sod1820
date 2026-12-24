# חיבור מסכים למדדים המשותפים

מודול אחד: `src/lib/research/researchMetrics2029.js`. נטען ב־`import()` כשהמסך מתקרב או נפתח, לא בייבוא סטטי מהמסגרת.
כל מודל מחזיר `null` כשהקורא עוד לא הוחל, כשהקריאה נכשלה או כשהמספרים אינם מסתדרים. `null` פירושו: להשאיר את מה שמוצג היום. לא אפס ולא אומדן.

```js
const { readFindings, findingsModel } = await import("../../lib/research/researchMetrics2029.js");
const model = findingsModel(await readFindings("number", 358));   // "all" · "number" · "researcher" (slug)
```

## מה כל משטח מקבל

| משטח | קריאה | מה מוכן |
|---|---|---|
| קהילה | `readFindings()` | סך הממצאים, חמשת המצבים, מקורות, נוספו היום, השבוע והחודש, רשימת חוקרים |
| קהילה, הציורים | `readCommunityRhythm(frozenAt)` ואז `continueRhythm(snapshot, live)` | אותו מבנה של הקובץ הקפוא |
| בית | `readFindings()` | סך, מאושרים, נוספו החודש |
| עולם | `readFindings()` ו־`activityLayers(pulse)` | שלוש השכבות, מסמכים, טופיקים וקשרים מאושרים |
| דף מספר | `readFindings("number", n)` | ממצאי המספר לפי מצב ומקור |
| דף חוקר | `readFindings("researcher", slug)` | ממצאי החוקר לפי מצב ומקור |

## קהילה: בלי בנייה מחדש

- **הסולם והמסננים:** `RESEARCH_STAGES` משתמש במזהים של `GATEWAY_STAGES`: `intake`, `calc`, `research`, `tree`, `promo`. `model.stages` נכנס לסולם הקיים לפי `id`.
- **הציורים:** `weekClockView`, `fourYearBoardView` ו־`spiralView` מקבלים את תוצאת `continueRhythm` במקום הקובץ הקפוא. אין שינוי ברכיב. לפני ההחלה חוזר הקובץ הקפוא עצמו, ולכן אפשר לחבר מראש.
- **סימון חי:** `provenance.live === true` רק כשנוספו ימים חיים. בלי זה הכיתוב "קפוא" נשאר.
- **יום הקפאה:** הקובץ הוקפא במהלך 23.12, ולכן חסרה בו הודעה אחת מאותו יום. הקפאה מחדש על יום שלם תסגור את הפער.
- **הבדל אחד לשים לב אליו:** בשער, `researchState` הוא רצף ללא פער. כאן כל מצב נספר בנפרד. לכן סינון לפי רצף יכול להחזיר פחות מהמונה. ליד המונה כותבים "אושרו מחקרית", ולא "הגיעו לשלב".
- **פרסום:** `promo` סופר מה שכבר מוצג לציבור. בחירת יעד הבלטה נשארת של השער ואינה נספרת כאן.

## כללי הצגה

- לא מחברים מצבים, לא מחברים מקורות ולא מחברים פעילות בחלון זמן עם מצטבר.
- אנשים וסוכנים באותה שורה רק עם החלוקה. שכבה שהיא `null` אינה מוצגת.
- מספר החוקרים שעסקו במספר, בביטוי או בנושא בא רק מ־`entity_collective_count` (חבילה 7). `researchers` כאן עונה על שאלה אחרת: כמה ממצאים הביא כל חוקר.

## שורת ההיתר, רק אחרי אישור

ב־`public-reading-deploy/transport.js`, לצד ההיתרים הקיימים. לא נכתבה ולא נבדקה בקובץ:

```js
if (rpc === "research_findings_v1" && !url.search) {
  const body = await jsonBody(req), keys = Object.keys(body).sort().join(",");
  const ok = keys === "p_ref,p_scope" && ((body.p_scope === "all" && body.p_ref === null)
    || (body.p_scope === "number" && /^[1-9]\d{0,9}$/.test(body.p_ref)) || (body.p_scope === "researcher" && /^[^\s/?#]{1,120}$/u.test(body.p_ref)));
  return ok ? readFetch(req) : denied();
}
if (rpc === "community_rhythm_v1" && !url.search) {
  const body = await jsonBody(req);
  return Object.keys(body).join(",") === "p_after" && /^\d{4}-\d\d-\d\d$/.test(body.p_after) ? readFetch(req) : denied();
}
```
