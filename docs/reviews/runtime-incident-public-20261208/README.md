# ניטור תקלות ריצה בגרסה הציבורית (337, 8.12.2026)

**מצב: BRANCH-ONLY. לא מוזג, לא נפרס, לא הוחל שינוי במסד.** חוזה: `traffic_intelligence_law` v14 (אירועים ו־`ingest_event`), EXTEND_EXISTING.

## הפער
בגרסה הציבורית `track("runtime_error")` כותב רק ל־`console.warn` של הגולש (`src/lib/tracking.js`). אירוע `runtime_error` האחרון ב־`events` הוא מ־4.11.2026, ולכן עמוד שקרס לכל המבקרים (תקלת `/number/*` מ־8.12.2026) לא נראה במדידה. `docs/reviews/measurement-coverage-20261127/coverage.json` כבר תיעד זאת: ״app_health/runtime_error הוחל בשרת; אין פולט בקוד: עיוורון״.

## התיקון (מצומצם, בלי מנגנון חדש)
הדרך הקיימת: `emit()` ← משפחת `app_health` הסגורה ← `ingest_event`. המשפחה כבר חיה ב־`v_spec` של `ingest_event` (`supabase/proposed/ingest-event-app-health-20261126/PROPOSAL.sql`, הוחלה 27.11): אירועים `save_started … runtime_error`, שדות `reason` ו־`stage` מסוג token בלבד.

- `src/lib/publicReadingAppHealthSpec2029.js`: הכניסה ברשימת המשפחות הציבורית, באותו מנגנון של nav/video/story: אינה חלק מהקוד שכל עמוד טוען, נרשמת באירוע הראשון, והעובד (`public-reading-deploy/transport.js`) נושא אותה מזמן הבנייה.
- `src/lib/appHealthIncident2029.js`: נטען רק כשקרתה תקלה (`import()` מתוך `tracking.js`). שולח אירוע אחד `app_health/runtime_error` עם שני tokens מקבוצות סגורות: `reason` (מחלקה לפי שם השגיאה: `type_error`, `reference_error`, `chunk_error`, `network`, `render_error`…) ו־`stage` (`render` / `runtime` / `promise`). כל תקלה נחסמת: מחלקה אחת פעם אחת בטעינה, עד 6 בטעינה, עד 3 בדקה.
- **פרטיות:** ההודעה, ה־stack, ה־component stack, הכתובת עם query, כל זהות וכל טקסט שהוקלד אינם יוצאים מהדפדפן. נשארת הקונסולה המקומית כמו קודם. תווית המסלול היא התווית הציבורית שכל אירוע אחר כבר נושא (`/number/:value`), ומסלול פרטי אינו נמדד.
- **ללא שינוי במסד:** `ingest_event` כבר מכיר את המשפחה.

## בדיקות
`test/runtime-incident-public-2029.test.mjs` (7): הכניסה בלקוח זהה לכניסה החיה; אינה מובנית; נרשמת באירוע; טקסט חופשי נופל בהקרנה; הגוף עובר את ה־validator ורק הוא; חסמי קצב; אין import סטטי. עודכנו שני שומרי סחף קיימים (`site-coverage-2029`, `story-2029-measurement`) לרשימה החדשה. בנייה ציבורית: שער ה־shell budget עבר.

## הוכחה בדפדפן (בנייה מקומית, ללא פנייה לאתר החי)
כניסה ל־`/number/631` בענף זה (ללא תיקון הרצועה) הפיקה, בנוסף לקונסולה, בקשת `ingest_event` אחת:
`p_surface:"app_health"`, `p_event_type:"runtime_error"`, `p_props:{ action_version:1, reason:"type_error", stage:"render", measurement:{…} }`, `p_path:"/number/:value"`: בלי הודעה ובלי stack.

## מה לא נבדק
- קבלת השרת בפועל של האירוע (לא נכתב דבר במסד; נקרא רק טקסט ההגדרה החיה).
- הופעת האירוע בדוחות ובגלאי `runtime_error_incident` אחרי פריסה.
- `coverage.json` לא עודכן (שורת ״עיוורון״ נשארת עד פריסה ואימות).
