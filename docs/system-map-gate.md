# System Map Gate

For program order, use the [existing Master Roadmap](../SOD1820_MASTER_ROADMAP.md#program-order).

Before changing navigation, system-map labels, destinations, or public build-state:

1. Resolve the domain in the [Owner Index](../SOD1820_MASTER_OWNER_INDEX.md) and read the relevant active law or project_codex item.
2. Verify the canonical DB owner/source of truth.
3. Verify live routes in src/App2029.jsx and the implementing page/component.
4. Classify the surface as LIVE, BUILT_NOT_PUBLIC, or FUTURE.
5. Never infer “missing” from UI absence or a narrow code search.
6. Never create a parallel destination when a canonical route/data owner already exists.

<a id="capability-check"></a>

## בדיקת יכולת לפני כתיבה ובקבלה

במשימה משמעותית, וגם כשהוראת המשך משנה תוצר, קבצים, הרשאה או הנחה, מתחילים ב־`EXTEND_EXISTING`. משתמשים במסירת BEFORE הקיימת ובמקורות הישירים הבאים. לשאלת מצב קצרה מספיק לרענן את הראיה הנחוצה להחלטה.

| החלטה | מקור לבירור |
|---|---|
| מה כבר נבנה | [מפת הפעולות הנגזרת](site-action-map-2029.json) מפנה לנתב, לקוד ולבדיקות. [מרשם יכולות הצופן](els-capability-register.json) כולל בעלים, תלות וסוג הראיה. בגימטריה מזהים שיטה לפי `public.gematria_methods` ו־`canonical_methods_registry_law`. [רישום המשטחים](../src/lib/systemSelfModel2029.js) בודק מה המשטח מצהיר. |
| מה פתוח למשתמש מסוים | משווים מקור פריסה ושיוך דומיין, דגלים והרשאת שרת. מאמתים את הפעולה ב[נוהל בדיקת האתר](site-check-2029.md) לפי גרסה ותפקיד. מסמנים בנפרד מקור פרוס, פעולה שאומתה, ענף, פריוויו, תוכנית, הקפאה ופרישה. |
| מי מוסמך ומה כבר בתהליך | מאמתים את החוזה הפעיל דרך [מפת הבעלים](../SOD1820_MASTER_OWNER_INDEX.md) ואת החלטת המוצר המתוארכת במסמך 37 לפי הצורך. בודקים הקצאה ומסירה אחרונה ב־`work_log_current`, נתיבים בבקשות פתוחות ושינויים מאז הראיה הקודמת. סתירת מקור, חוסר במידע חיוני או חפיפת בעלות עוצרים כתיבה לפני העריכה הראשונה. |
| מה יש לשמר ומה תלוי בשינוי | מציינים יכולת ותיקה וראיית בדיקה לפני ואחרי. לפי [מפת התלויות](2029-implementation-dependency-plan-v1.md) והחוזה הפעיל מבדילים בין גבול שחייב להישמר עכשיו, התאמה שנבדקת עם השינוי ומימוש עתידי שאפשר לדחות. בוחרים רק תלות שמשנה החלטה, כגון זהות ושפה, פרטיות וזכאות, מדיה, קול, מרחב, ערוץ, תקציב טעינה או החלפת ספק. בתכנון הדרכה מקשרים פעולה וצרכן לפי [מרשם קישורי האתר](../supabase/functions/_shared/siteLinkRegistry.js) ובדיקת דפדפן של התפקיד המתאים. |

לשלמות כל האתר פותחים את [מטריצת השימור והקבלה](reviews/royal-unified-preview-20261217/ACCEPTANCE_MATRIX.md): מה הוכח בכל חדר, מה פתוח, ובאיזו חבילה כל יכולת נסגרת. חדר, כתובת או יכולת חדשים מקבלים שורה באותו שינוי. הבדיקה: `node scripts/royal-parity-2029.mjs matrix`.

שימור שמות וזהות: ההשוואה כוללת שמות ממשק, H1, תפריטים, כותרות SEO וכרטיסי שיתוף של המשטחים שבתחום; הנוסח הקנוני בסעיף ״Name and identity preservation״ של [חוזה העיצוב V2](../SOD1820_DESIGN_CONTRACT_V2.md) (החלטת ZURIEL 8.12.2026), בלי שכפול נוסח.

ב־AFTER מתעדים את היכולת החדשה והוותיקה שנבדקו, הגרסה, התפקיד, העדות והפערים. מאמתים שוב בעלות לפני כתיבה אם ההיקף או הראש השתנו. עבור תשתית נוספת מציגים מה הבעלים הקיים אינו יכול לספק ומבקשים אישור מפורש. ההנחיה המקומית היא התנהגותית. CI בודק קוד, קישורים, עדכניות ושימור שנכללו בשער; הוכחה לגבי סשן דורשת תצפית בסדר הפעולות שלו.

## Historical route evidence (2026-09-04)
- ELS tool: /code
- Canonical cipher library: /codes
- Canonical cipher detail: /codes/:slug
- Research cipher collection: /codes/מחקר (public but intentionally unlisted)
- ELS Work Area: /lab/els
- Sources/texts: no dedicated canonical public index confirmed in this pass; system map must show BUILDING rather than redirecting to Beit Midrash.

This file is a guardrail/crosswalk, not a new source of truth. Canonical contracts remain in project_codex and domain contracts; routes/data owners remain authoritative for implementation.
