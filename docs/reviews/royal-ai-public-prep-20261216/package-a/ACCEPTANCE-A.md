# תנאי קבלה מוקפאים · חבילה א׳ (שיקום קריאת השם)

משימה `royal-ai-public-prep-337-20261216` · בסיס `origin/main` `b9a90ea0cd79d46d3f9edac9897ba0a5afe9f73b`. מקור: `../ACCEPTANCE.md` §A, §B. תנאי אלה (והגיבוב שלהם) הם `acceptance` בתכנית. אין בהם שינוי דגל, פתיחה לציבור או הוצאה מעבר לארבע קריאות ספק כמנהל.

## חובה אחרי כל צעד
| # | תנאי | קריטריון |
|---|---|---|
| A1 | טבלת זהב של מכסות: עמוק (ברירת מחדל `ai_quota_check`), `:f`, `:g`, `:n` 1/1 + תקרת כתובת 3, אדמין ללא הגבלה | זהה לפני ואחרי; כל שינוי = FAIL |
| A2 | `ai_quota_check` ו־`fn_capability_execution_gate_v1` מול קלטים סינתטיים | פלט JSON זהה |
| A3 | מסלולים שלא נגעים (`number`, `compare`, `verse`, `notarikon`, `daily_verse`, `research`, `discovery`, רזיאל, EXP-27, `contact_triage`, `journey-message`) | מעטפות זהות לחי, ספק מדומה |
| A4 | חבילת בדיקות מקומית: `name-reading-server-2029` (PostgreSQL כמשתמש לא־root), `name-reading-account-switch-2029`, `ai-analyze-*`, `raziel-*`, `research-run-*` | כל מה שלא תלוי בדפדפן או ארטיפקט בנייה — PASS |
| A6 | תאימות: לקוח ישן מול Edge חדש ולהפך | נפילה בחן, ללא חיוב |
| A7 | `lock_name_reading` נשאר `enabled=true, mode=all`; `verify_jwt=true` נשמר; גרסת הקוד החי = המועמד (גיבוב) | נקרא חי אחרי הפריסה |

## קריאת השם
| # | תנאי |
|---|---|
| B1 | ארבע העדשות (`name_lab`, `name_destiny`, `name_domain` זוגיות, `name_domain` דרך ופרנסה) כמנהל, בשני המחשבונים: `reading_contract`, `reading_kind`, `reading_domain` תואמים, `analysis` לא ריק (ארבע קריאות ספק אמיתיות, עלות רשומה ב־`ai_token_log`) |
| B2 | דחיית מבנה: טקסט לא תקין / מספר שלא סופק / ציטוט לא מהראיות — נפסל, ניסיון תיקון אחד, ללא חיוב |
| B3 | מכסה: יחידה אחת לבקשה, תקרת כתובת 3, פתיחה חוזרת חינם |
| B4 | שריון ופקיעה: בקשות מקבילות, פקיעה אחרי עשר דקות, סגירה ליום הישראלי של השריון |
| B5 | זליגת חשבון: תשובה מאוחרת נזרקת |
| B6 | פרטיות: אין שם בטלמטריה, ב־URL או ב־`ai_analysis_log`; `persistAnalysis:false`; ראיות מהשרת בלבד |
| B8 | `rollback.sql` מסרב בנוכחות שריון |

## עצירה וחזרה
כשל באחד מ־A1, A2, A7 או B6 = עצירה ודיווח. חזרה: Edge — פריסת `rollback/ai-analyze.v96-live.index.ts` (גיבוב `7353b3e4…20fa0`); SQL — קובצי ה־rollback שבתיקייה; אין חזרה אוטומטית (`rollbackOn: null`).
