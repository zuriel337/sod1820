# איחוד כפתורי המעקב · בית ופוסט · 337 · 2.12.2026

**מצב: BRANCH-ONLY · IMPLEMENTED · לא מוזג · לא נפרס · לא אומת בייצור.** בסיס `3634cbb7a` (main אחרי #1633).
הוראה: ZURIEL 2.12.2026 (איחוד השפה החזותית והפעולות, #1470, Design V2 §14.4/§14.12, חוק הרכיבים האחידים v13, חוק המעקבים v22).

## מה שונה (תצוגה בלבד)
| קובץ | שינוי |
|---|---|
| `followCenter2029/WatchControl2029.jsx` + `watchControl2029.css` | כפתור המעקב הוא משפחת `.r29-btn` (ראשי כשלא עוקבים, שקט כשעוקבים) עם פעמון `BellGlyph` אחד. המצב הוא מילה ופעמון מלא, לא צבע בלבד. הוסרו הציור המקומי `.sod29-watch-btn` וצבעי `--tr-*`. בתוך חלונית Royal הקבוצה ממורכזת (§14.3). |
| `experience2029/SeriesBell2029.jsx` + `homeComposition2029.css` | פעמון הסדרה בבית הוא `r29-btn is-quiet is-icon` (נעול: `disabled` עם הסיבה בשם ובמילה שלידו). החלונית משתמשת בווריאנט `2029` במקום `mini`; כפתור הסגירה בקבוצה. הוסרו כללי `.h29-bell`. |
| `experience2029/PostActionBar2029.jsx` | ה־SVG המקומי של הפעמון הוחלף ב־`BellGlyph` (מקור יחיד לצורה). |
| `experience2029/PostFollowInvite2029.jsx` | אותו פעמון ואותו `aria-pressed` כמו בשורת הפעולות. |
| `scripts/button-family-baseline-2029.json` | חריג אחד הוסר (`watchControl2029.css`): 314 → 313. הבסיס ירד ולא עלה. |

לא שונו: `WatchButton.jsx` (נעוץ), המנוע, `watchToggle`, זכאות, אימות אורח, גבולות הנעילה, הנתונים, הווריאנט `mini` של נגן ה־Shorts (בבעלות מימד חמש).
`test/world-gallery-entry-follow-chain-2029.test.mjs`: שתי נעיצות (`WatchControl2029.jsx`, `watchControl2029.css`) עודכנו במכוון, עם רישום מקור בגוף הבדיקה. **קבלת בעל המעקבים להתנהגות נשארת רשומה נפרדת.**

## ראיות (הרצה מקומית, לא CI)
- `test/follow-actions-unified-337-2029.browser.test.mjs` מרנדר את הרכיבים האמיתיים (פעמון סדרה + חלונית, מעקב זרם המציאות, שורת הפעולות של פוסט, ההזמנה, חלונית המעקב) על `royal2029.css` האמיתי ומשתני הפלטה האמיתיים, עם I/O מדומה בלבד. 3 ערכות × 320/390/1440.
  נמדד: אותה צורת פעמון בכל הכניסות · `r29-btn` · יעד ≥44×44 · מעגל מלא · טקסט 14–16px · ראשי = ראשי הייחוס, שקט = שקט הייחוס (סגנון מחושב) · מצב עוקב = מילה + פעמון מלא · בקשה אחת למנוע · טבעת מיקוד · חלונית נסגרת ב־Escape והמיקוד חוזר · שורות בחירה ≥44 · אין גלישה אופקית.
  **בקרה שלילית:** על הרכיבים הישנים הבדיקה נכשלת (`series: the Royal family`).
- צילומים: `actions-*`, `series-sheet-*`, `post-panel-*` בתיקייה זו.
- בניית `npm run build` על העץ: שער המעטפת עבר. בהשוואה לבנייה של `origin/main` באותה סביבה: eager gzip +2 בייט (175836→175838), frame JS −1, frame CSS 0 (34357).
- בדיקות ממוקדות שעברו: button-family-guard, watch-button, series-bell, post-follow-panel, world-gallery-entry-follow-chain, home-updates-preview, home-featured-post, royal-connected-assets, research-save-storage-faults.
- נכשלות גם בבסיס `3634cbb7a` (לא קשורות): home-follow-and-links, doc37-closed-side-effects, doc37-post-follow-admission (חסר `react-test-renderer` בסביבה), home-below-fold-cls, reading-flow-restore, reality-map-home-card.

## לא נבדק
קבלה בדפדפן מול האתר החי; אימות אורח בפועל; אישור שרת; מכשיר אמיתי; מדידת LCP/INP/CLS לפי מפת המהירות (S-59/S-65) בין בניות זהות; `worldComposition2029.css` מראה בבסיס 5→4 (שינוי שאינו שלי, לא נגעתי).
