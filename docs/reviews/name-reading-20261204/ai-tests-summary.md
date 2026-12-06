# ריצת בדיקות — כל הקבצים שנוגעים ב־`ai-analyze` / `getAiAnalysis` / `aiAnalysis` / `nameReading` (4.12.2026, העץ הסופי)

הרצה אחת (לא חוזרת), אותה פקודה על שני עצים: `node --test --test-concurrency=4 <קבצים>`; קבצים שמפעילים דפדפן (7) לא נכללים (יש להם קבלה משלהם).

| עץ | קבצים | בדיקות | עברו | נכשלו |
|---|---|---|---|---|
| `main` נקי `0204641cbe32` (בלי קבצי קריאת השם, שאינם קיימים שם) | 54 | 464 | 458 | 6 |
| ענף #1660 (העץ הסופי, לפני הקומיט) | 57 | 504 | 498 | 6 |

**הכשלים: אותם 6 בדיוק בשני העצים** (`comm` על שמות הבדיקות: אין כשל שקיים בראש ואינו קיים ב־`main`, ולהפך). הם אינם קשורים לקריאת השם: `els-guided-discovery` ×3, ״Isolation browser guard…״, ״candidate installed-app metadata…״, `public-reading-production-artifact`. תוספת ענף: +40 בדיקות, כולן עוברות.

בנוסף (אותו עץ): `scripts/test-server-capability-gate.mjs` PASS · `npm run build` (כולל `prebuild`/`postbuild`: Legacy retired, one-tree content, 2029 shell budget) exit 0 · בדיקת מוטציה של זהות האורח (החזרת האמון ב־`x-forwarded-for` ⇒ הבדיקה החדשה נכשלת) · אימות SQL של `release-package/` על PostgreSQL זמני (`validate-sql.sh`).

**מה זה לא:** לא CI (ריצה מקומית; Node 22 המותקן בסשן ולא 24.21.0 שב־`.nvmrc`); CI לפי SHA נרשם בדוח המסירה.
