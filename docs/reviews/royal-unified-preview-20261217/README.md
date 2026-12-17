# 337 · Royal Foundation — פריוויו מוצר מאוחד (מצב מסירה)

TO=ZURIEL · ענף מועמד `claude/royal-unified-preview-337-20261217` · ענף פריוויו בלבד `claude/royal-unified-337-preview-20261217` · בסיס `origin/main` `b9a90ea0c` (= ייצור לפי hook השער, קנרית עברה).
**ייצור לא שונה. אין PR. אין מיזוג. אין החלת חוזים. הפריוויו המוגן עדיין לא נוצר (ראו "חסם").**

## 1. בסיס השוואה מוגן (חידוד השימור)
- המוצר החי = `origin/main` `b9a90ea0c`. הסוכן אינו יכול לגשת לאתר החי (`BAD_BOT` 403, בכוונה; §0.6), ולכן הבסיס נבנה מקומית מאותו SHA והושווה בדפדפן.
- חוזים שאותרו: number_page_law v1, gematria_engine_law v2, gematria_db_first_and_enrich_law v3, gematria_auto_registry_law v3, canonical_methods_registry_law v6, canonical_ui_components_law v13, canonical_colors_law v3, mobile_acceptance_law v1, no_row_without_number_law v1, research_workspace_law v5, els_*, sod1820_canonical_identity_law v6, traffic_intelligence_law v14, live_state_resolution_law v3; חוק אינדוקס פתוח וחוק מהירות ב־CLAUDE.md; Design V2 §12.1.1/§14; שערי CI קיימים (route-seo-decision, observability-seo, g4-public-core, release-visual, post-deploy-canary).

## 2. שער ההתאמה (`royal-parity-337`) — מנגנון קיים מורחב, לא מערכת מקבילה
- `test/royal-parity-337.test.mjs` (נכשל סגור ב־CI כשהבסיס חסר): קבצי בעלי SEO/מנועים זהים לבסיס; בדיקות הקבלה הקיימות לא נערכות/נמחקות (תוספות בלבד); שורות ה־SEO של דף המספר והמחשבון זהות; אישור חריג = רשומה מדויקת (קובץ + מזהה החלטה + ZURIEL) ב־`parity-approvals.json` (ריק).
- `scripts/royal-parity-2029.mjs capture|compare`: כותרת, תיאור, robots, canonical, og, JSON-LD, H1, כותרות, קישורים פנימיים, כרטיסי שיטות, ערכי מחשבון, בקשות/בתים/LCP/CLS, ב־390 וב־1440; כתיבות נחסמות.

## 3. תוצאות (מקומי, לא CI)
- **SEO/תוכן/מנועים:** אפס הבדלים — head, canonical, H1, JSON-LD, קישורים, 6 כרטיסי שיטות, ערכי מחשבון (משיח 358, ישראל 541, אברהם יצחק ויעקב 644, Hello 52).
- שערי שרת: route-seo-behavior PASS (71 נתיבים, 143 בדיקות; ההפרש מהבסיס = נתיב הספרייה `/2029/royal-foundation`, מוכרז `missing`, מקומפל החוצה בציבורי), route-seo-decisions PASS, server-seo-ai-parity PASS. שער תקציב המעטפת PASS (frameCssGzip ללא שינוי, +502/+512).
- בדיקות: royal-unified 7/7, royal-fusion 8/8, royal-parity 5/5, כל בדיקות number/calculator/gematria/seo/sitemap/canonical ירוקות, **פרט ל־`gematria-clickable-everywhere` (נכשל זהה גם על `main`, `4 !== 3`) ול־`public-reading-protected-review #11` (דורש artifact בנוי; נכשל גם על `main`)**. `react-test-renderer` לא מוצהר ב־package.json (הותקן מקומית ללא שמירה).
- **פערי ביצועים שנחסמו (חוסמי שחרור עד אישורך; הספים לא הועלו):**
  - בקשות +4 בכל דפי המספר (212→216, 202→206): `RoyalMethods2029` (js+css), `MethodTraceExplanation2029` ו־`hebrewGlyphAssets` הם עכשיו chunks נפרדים (קודם התמזגו ב־NumberCore). בתים +≈1.25% (בתוך 5%).
  - CLS ב־/number/358 נייד 0.0106→0.0255 (עדיין <0.1, מעל סבילות ההשוואה +0.01).
  - ניסיון lazy ל־MethodTrace לא הועיל (ייבוא סטטי דרך SpatialMethodStage) ובוטל. פתרון אפשרי: איחוד chunks ב־manualChunks או lazy ל־TraceFamilyStage — דורש החלטה.

## 4. מה מומש בפריוויו
מצב חוויה מלכותי/תצפית (גלובלי, `sod2029:experience-mode`, CSS עצל), תאורה לילה/יום/קלף, "הארמון שלי" בלוח "עוד", דף המספר והמחשבון קוראים את המצב הגלובלי, ספריית רכיבים חיה `/2029/royal-foundation` (פריוויו בלבד, noindex, מקומפלת החוצה בייצור). העדפות מקומיות בלבד.

**לא מומש עדיין (מדווח, לא הוסתר):** גרסת שער סגור מלכותי, בדף ההיכל מעבדת הגימטריה המלכותית כמוצר ראשון + "בבנייה" לשאר, שדרוג חזותי לחיפוש/עכשיו, מצבי פריסה מסתגלים, העדפות נגישות, סנכרון ענן להעדפות (אין בעלים — דורש החלטה ו־SQL מאושר), יישור רזיאל/כאן/טיקר/נהר.

## 5. הצעות חוזים — לאישור בלבד, לא הוחלו
1. Design V2 §12.1.1: "שער ההתאמה לבסיס החי" (royal-parity-337 + approvals).
2. canonical_ui_components_law v13→v14: Royal Foundation = הספרייה הקנונית, רישום חי, בדיקת בעלים לפני רכיב חדש, ללא ספרייה שנייה.
3. כלל עבודה 7 (AGENTS/CLAUDE/AGENT_HANDOFF/prompt-master, ≤1,500 תווים): "7. **Royal Foundation:** רכיב קיים בספרייה החיה לפני חדש. עיצוב מאושר אינו אישור לשנות SEO, כתובות, תוכן נגיש, מנועים או תוצאות; כל פער מהמוצר החי (royal-parity-337) חוסם שחרור עד אישור ZURIEL מדויק."
4. חיבור CI: `node --test test/royal-parity-337.test.mjs` ב־route-seo-decision-2029.yml עם fetch-depth 0.

## 6. חסם: יצירת הפריוויו המוגן
ה־Ignored Build Step של פרויקט Vercel מבטל בנייה של ענפים שאינם main (ניסיון קודם `dpl_AX7f3BKEzPmwpEybM2u9exqxNpix` בוטל). עקיפה = `projectSettings.commandForIgnoringBuildStep` שנשמר בפרויקט, והערך הנוכחי אינו קריא לי ולכן אינני יכול להבטיח שחזור. לא בוצע. לאישורך: `create_deployment` (target preview, ref הענף `claude/royal-unified-337-preview-20261217`, SHA ראש הענף, rootDirectory `public-reading-deploy`, `--protected-review`, פקודת ignore המתירה רק preview+SHA מדויק ושומרת main→exit 0), ואחריו שחזור הפקודה. עד אז: צילומי מסך מקומיים (נייד 390 ומחשב 1440 × מלכותי/תצפית × יום/קלף/לילה: מספר, מחשבון, ספרייה — 36 שילובים, ללא גלישה אופקית וללא שגיאות).
