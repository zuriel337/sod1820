# הערה לשילוב עתידי של המעטפת המלכותית — `NumberAiAnalysis2029.jsx` (PR #1759)

משימה 337 · 19.12.2026. החלטת ZURIEL: הכרעת חפיפה נקודתית ל־#1759 בקובץ אחד בלבד, מול טענת `royal-integration-337-20261217` (שורת יומן `e439c3ad`). אין שחרור בעלות ואין שינוי בעבודת העיצוב המלכותית. אישור רשום: `96ec7705-e0a6-4a29-895b-d9e227131d03`.

## מה #1759 משנה בקובץ

קובץ: `src/components/number2029/NumberAiAnalysis2029.jsx`. שינוי לוגי בלבד, **בלי שינוי בסימון, ב־className, בסגנון או בפריסה**:

1. ייבוא `useAuth` מ־`../../lib/AuthContext.jsx`.
2. `const longMode = Boolean(user?.id);`
3. ב־`run`: `const long = longMode && engine === "claude";`
4. מפתח הזיכרון: `${engine}|${long ? "long" : "short"}|${packKey}` (ובאפקט האיפוס אותו מפתח, עם `longMode` ברשימת התלויות).
5. קריאת `analyze({ subject, kind: "number", engine, fast: true, again, facts, ...(long ? { long: true } : {}) })`.

בנוסף `src/lib/aiAnalysis.js` מעביר `long` הלאה ל־`getAiAnalysis` רק כשהוא true.

## מה לשמר כשהמעטפת המלכותית משתלבת

- אם העיצוב המלכותי מחליף את סימון הרכיב: לשמר את חמש הנקודות לעיל כלשונן. אין להחזיר קריאה קצרה למשתמש רשום.
- `long` נשלח רק למשתמש רשום (`user.id`) ולמנוע Claude. אורח וגם Gemini נשארים במצב הקצר.
- הבדיקה שמגינה: `test/number-ai-analysis-2029.test.mjs` (בדיקת הדפוסים של מצב long). שינוי עיצובי שמשבר אותה הוא סימן שאבדה היכולת.
- אין בקובץ שינוי ב־CSS. אם המעטפת המלכותית משנה את `sod29-number-ai-analysis`, אין צורך בתיאום עם #1759.
- תקרת הפלט בשרת (1,200 / 3,200) תלויה ב־v101 שטרם נפרס; הלקוח אינו תלוי בה.
