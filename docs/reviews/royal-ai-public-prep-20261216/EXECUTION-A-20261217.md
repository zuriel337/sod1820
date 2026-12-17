# ביצוע חבילה א׳ · 17.12.2026 · TO=ZURIEL

אישור: `985ed19e-e7f3-4a4f-8fce-25bc3526d3fb` (digest `4b4e4f87…82e3`, בסיס `b9a90ea0`, תקף עד 2026-12-18T00:00:00Z). לא שונו דגלים, דומיינים, Production או קוד חי.

| צעד | מצב | ראיה |
|---|---|---|
| שערים לפני | עברו | בסיס זהה; Edge חי v96 תוכן `7353b3e4…` (זהה לקובץ החזרה); CI של main: 6 הצלחות; שער בעלות `CONTINUE_EXISTING`; 34/34 בדיקות שם; `SHA256SUMS` 0 אי־התאמות; `PACKAGE_STEP_VERIFIED` לפני כל צעד |
| א1.1 `ai_quota_law` v4→v5 | בוצע | v5 פעיל, אורך 4588, md5 הבלוק `e09e67b7…` = הקובץ, חלק v4 `cec7a326…`, ללא `rule_guard`. יומן `b235caae` |
| א1.2 `ai_analyze_contract` v4→v5 | בוצע | v5 פעיל, אורך 7700, md5 הבלוק `a597f6e0…` = הקובץ, חלק v4 `27cfe2da…`, ללא `rule_guard`. יומן `d1d20ed1` |
| א2 החזקה וסגירה | בוצע | `name_holds`, `name_reading_hold_v1`, `name_reading_finish_v1`: security definer, EXECUTE ל־service_role בלבד, md5 גופי הפונקציות = המקור |
| א3 Edge `ai-analyze` | **לא בוצע** | חסם כלי: `deploy_edge_function` דורש את תוכן הקובץ (676,046 בתים) בתוך הקריאה. אין זה כשל שער |
| קבלה א4 / קריאות מנהל | ממתינה | תלויה בא3 |

**מצב ביניים בטוח:** Edge חי נשאר v96; קריאות השם נדחות כמקודם; החוקים v5 והפונקציות תוספתיים ובלתי בשימוש. אין חזרה אוטומטית (לפי האישור). חזרה אם תידרש: קובצי `package-a/*.rollback.sql` (חזרה קדימה) ו־`settlement-337/rollback.sql`.

**להשלמת א3** (בלי שינוי היקף): הקובץ המאושר הוא `package-a/candidate-ai-analyze-focused.index.ts` (`d235492a…b676`), `verify_jwt=true`. אחרי הפריסה: קריאה חוזרת של התוכן החי והשוואת גיבוב, ואז קבלה לפי `ACCEPTANCE-A.md`.
