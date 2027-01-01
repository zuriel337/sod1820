# number-researcher · מועמד פריסה · 1.1.2027

**מצב: בענף בלבד. לא נפרס. המסד לא שונה.** פריסה דורשת אישור מדויק של ZURIEL דרך מנהל השחרורים.

## מה נפרס אם יאושר
- `number-researcher/index.ts` ← `candidate-v15-admin.index.ts`
  sha256 `de8605d7436a7fe2fe80ae1cfb3693b2789495ee7753e072860d2c1fbfa85389`
- `_shared/materialGate.js` ← כמו ב־main (זהה לפרוס)
  sha256 `1f60200076d3d653d4bf09dd1772de94b3c9bb2545949c0283cc7690ff2fa8fb`
- `verify_jwt` נשאר `false`. אין SQL, דגל, סוד או שינוי מודל.

## היקף מול הגרסה הפרוסה (v15)
ההפרש המלא: `deployed-v15-to-candidate.diff`.
- כל פעולה דורשת מנהל מאומת.
- הזהות נלקחת מהאימות היחיד.
- ההיסטוריה היא החילופים האחרונים. כשל קריאה או שורה פגומה מוחזרים כ־`history_unavailable` (503), בלי קריאה למודל.
- `persisted` מדווח לפי תגובת המסד.

ראיון רזיאל אינו במועמד. המקור שבענף כולל אותו כפי שהוא ב־main, עם אותם תיקונים.

## נסיגה
פריסה חוזרת של v15 (ezbr `c94555c1a7be5081d06eb00dfe9bc8ed597de66c4c5bfb4da7e61fab844e7175`).

## בדיקות (מקומיות, לא CI)
`node --test test/number-researcher-admin-only-337.test.mjs test/raziel-interview-pilot.test.mjs`
`node scripts/test-g3-d2-public-material-path.mjs`
טיפוסים: `deno check --no-config --no-remote` (Deno 2.9.10) במבנה הפריסה. המועמד: 7 שגיאות, אותם קודים כמו v15 הפרוסה. המקור בענף: 8, כמו `main`.
כולן נובעות מכך ש־`materialGate.js` ו־`razielInterview.js` הם JavaScript ללא טיפוסים (ברירת מחדל `null` נקראת כטיפוס `null`). בדיקת טיפוסים אינה שער בפריסה הקיימת; לא שונה קובץ משותף כדי להשתיק אותן.
לא נבדק: שירות חי, ספק בתשלום.

## בקבלה אחרי פריסה
אורח: 401. משתמש רשום: 403. מנהל: `op: "history"` מחזיר את החילופים האחרונים.

## פתיחה עתידית
החלטה נפרדת: `REQUIRED_ACCESS` ודגל זמינות (`flagKey`) ב־`runGate`. לפני פתיחה יש לטפל גם ב־`loadResearcherThread` ב־`src/lib/visits.js`, שמציג כשל כהיסטוריה ריקה (אין לו היום קורא בממשק).
