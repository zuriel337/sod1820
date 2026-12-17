# שינויי בדיקות מדויקים — מוחלים יחד עם שילוב המעטפת, לא לפני אישור

הבדיקות הקיימות נשארות כפי שהן ב־`main` עד האישור. אף שינוי כאן אינו מוריד ספים; הוא מתאים ציפייה לממשק שאושר (Design V2 §14.16), לפי סעיף «התאמת ציפייה אינה שינוי סף» ב־CLAUDE.md.

## 1. `test/dock-more-2029.test.mjs`

| מקום | היום | אחרי אישור |
|---|---|---|
| שורה 2 (הערת כותרת) | `Order כאן · שיתוף · רזיאל · עכשיו · עוד. "שיתוף" took the gimatria slot…` | `Order כאן · גימטריה · רזיאל · עכשיו · עוד (ZURIEL 17.12.2026, Design V2 §14.16). Share lives in עוד and in the content.` |
| שורה 10 (שם הבדיקה + `order`) | `<small>שיתוף</small>` במקום 2 | `at(/<small>גימטריה<\/small>/)` במקום 2; השם: `exactly five controls in the order כאן, גימטריה, רזיאל, עכשיו, עוד` |
| שורה 14 | `assert.match(global, /className="sod29-dock-share" onClick=\{openShare\}/);` | `assert.match(global, /onClick=\{openGimatria\}/); assert.doesNotMatch(global, /sod29-dock-share/, "share left the bar for עוד");` |
| שורה 16 | `doesNotMatch(global, /<small>גימטריה<\/small>/…)` | **מוסר** (הפוך: ראו שורה 14). |
| «each bar entry says whether its expansion is open» | `aria-expanded=\{barExpansion === "share"\}` על כפתור בסרגל | ההצהרה עוברת ללוח «עוד» (`shareOnly`) — הכפתור בסרגל מוסר; נשארות `here` ו־`more` |
| «gimatria stays open to everyone» | אריח ב־`MorePanel2029` (`onNumber`) | הכפתור בסרגל קורא `openGimatria` עם `numberLocked`; האריח ב־«עוד» יכול להישאר כקיצור. הבדיקה מאמתת את `numberLocked` ואת מצב `lock_number` בלבד |
| בדיקת «share-only panel» | נפתחת מכפתור הסרגל | נפתחת מ־«עוד» ומתוכן הדף; הכפתור הקנוני היחיד נשמר (v8 §1) |

## 2. `test/els-native-ui-browser.test.mjs` שורה ~4978

```diff
-  for(const label of ['כאן','שיתוף','עכשיו','עוד'])assert.ok(...)
+  for(const label of ['כאן','גימטריה','עכשיו','עוד'])assert.ok(...)
```

## 3. `.github/workflows/route-seo-decision-2029.yml`

להוסיף צעד אחרי `test-2029-server-seo-ai-parity` (fetch-depth 0 כבר נדרש ל־base diff):

```yaml
      - name: Royal parity gate (no SEO / functionality regression)
        run: node --test test/royal-parity-337.test.mjs
```

## 4. נוספו בחבילה (קיימים ב־patch, ירוקים מקומית)

- `test/preview-budget-report-only-337.test.mjs` — מנגנון report-only לפריוויו + הוכחת אי־הגעה לייצור (§ README 4).
- `test/royal-parity-337.test.mjs` + `scripts/royal-parity-2029.mjs` — פער מהמוצר החי חוסם שחרור; רשימת החריגה הריקה נבדקת.
- `docs/reviews/royal-unified-preview-20261217/parity-approvals.json`.

## 5. מה לא משתנה

ספי CLS ≤ 0.1, 15,000ms קנרית, `2029-shell-budget-baseline.json`, `test/shell-budget-2029.test.mjs`, בדיקות SEO, בדיקות המנועים וההרשאות.
