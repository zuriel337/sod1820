# 337 — רציפות הגילויים ודפי הכותבים · מסירה ל־Codex (29.11.2026)

מצב: **BRANCH-ONLY**. לא מוזג, לא נפרס, ה־SQL המוצע **לא הוחל**. Production לא שונה.
ענף: `claude/writer-continuity-20261129` · בסיס `origin/main` 3b12dbc · ראש: הקומיט שמכיל את המסמך הזה (ראו `git log`).
יומן: `work_log` a37f8c98, fd6370de (מסירה מעודכנת, בעלות הכתיבה שוחררה).

## חוזים
`writer_material_home_law` v7 §2, §7, §17 · `gematria_auto_registry_law` v2 §1, §7 · מרכז הגילויים הקיים (`discovery_center_feed_v1`, `discovery_center_stats_v1`) · CLAUDE.md 0.4, חוק מהירות, חוק שורה מלאה.

## החלטות ZURIEL בסשן
1. **עוגנים** (29.11): "שניהם יחד" — מספר עוגן = כל ערך ב־`number_anchors`, או `primary_value` / `zero_shift_values` של `anchor_families` בסטטוס `approved_anchor` / `featured`. נקרא בשרת בלבד (`number_anchors` סגור לקריאת לקוח). אין רשימת עוגנים בקוד.
2. **סדר במרכז הגילויים ובסטטיסטיקה**: חלון 10 הגילויים האחרונים; קיבוץ לפי מספר + כותב עם ספירה והרחבה; עוגנים קודם, ובתוך כל דרגה מהחדש לישן; היסטוריה מלאה בסדר הזמן המקורי; אין הסתרה ואין שינוי תאריכים.
3. **שם תצוגה משותף ("חוקר")**: חשבונות נפרדים; כל אדם רואה רק חומר של זהותו הקנונית; אין שיוך לפי שם משותף, אין חשיפת פרטים, אין איחוד; מצב ריק תקין בלי הודעת "מידע חסר"; רוחבי לכל הכותבים. הצעה לבחור שם אישי — בהמשך, **לא מומשה**.

## מה בוצע (קוד, בענף)
- `src/lib/research/contributorPublicationCatalog.js` — משפחת `gematria` מהקורא הקנוני `writer_public_material_v1` (keyset), `writerGematriaDiscovery`; שם משותף/חסר = תשובה ריקה ומלאה (`NO_NAME_ATTRIBUTION`).
- `public-reading-deploy/transport.js` — `writer_public_material_v1` ברשימת ה־GET של האתר הציבורי.
- `src/components/contributor2029/loadPublicContributor2029.js` — משפחת gematria לכל הכותבים (כולל tzvi-opoc); קורא הנושאים שנכשל תמיד הוחלף ב־`[]` (הנושאים מגיעים מהקטלוג).
- `src/components/contributor2029/publicContributor2029Model.js` — פריטי גימטריה בממצאים; `not_applicable` אינו "חלקי".
- `src/components/contributor2029/writerDiscoveries2029.js`, `WriterDiscoveryFocus2029.jsx`, `src/pages/publicContributor2029.css` — "הגילויים האחרונים" בראש דף הכותב.
- `src/lib/research/contributorFindingsProjection.js` — `uniqueContributorAliases`: קריאה לפי שם רק לשם שהוא של הזהות לבדה.
- `src/lib/research/discoveryCenter2029.js`, `DiscoveryCenter2029.jsx`, `discoveryCenter2029.css`, `src/pages/Stats2029Page.jsx` — הצגת `latest_groups` כשהשרת שולח; אחרת הרשימה הקיימת.

## SQL מוצע (לא הוחל, דורש אישור ZURIEL לפי 0.4)
`discovery_center_feed_v1_latest_groups.sql` — מוסיף מפתח `latest_groups` ל־`discovery_center_feed_v1` הקיים; המפתחות הקיימים לא השתנו. תצוגת קריאה־בלבד על נתונים חיים: `previews/latest_groups_preview_20261129.json` (566, 1237×2 עוגנים; אחריהם 2368, 718, 1073×4, 5787).

## ראיות
- `previews/writer-shachar-1440.png`, `previews/writer-shachar-390.png` — דף שחר, מקומי מול נתונים חיים.
- `previews/stats-groups-1440.png`, `previews/stats-groups-390.png` — /stats עם `latest_groups` מוזרק (ה־SQL לא הוחל).
- `previews/writer_pages_audit_32_20261129.json` — 32 דפי כותבים ציבוריים: 0 הודעות "חלק מהמידע", 0 שגיאות; 7 עם גילויים; 6 ריקים במצב ריק רגיל; שלושת "חוקר" מציגים רק את חומר חשבונם.
- `npm run build` + שער מסגרת PASS (מול main: eager −42B, frame +5B, CSS זהה).
- בדיקות: `test/writer-discovery-continuity-2029.test.mjs` 9/9; בדיקות הכותבים 236 עוברות, 4 נכשלות **גם ב־main** (publicContributorPerson2029 36–39); `test/public-reading-contributor-interactions-writable.test.mjs` נכשל גם ב־main.

## לא בוצע / פתוח
- PR, מיזוג, החלת ה־SQL, פריסה, `/check-site` מול האתר החי (לא ממוזג).
- הצעה לבחירת שם תצוגה אישי.
- תיאום מעקבים: לא נגעתי בקוד המעקבים (Codex #1604 / #1605).
- סתירות לעבודת הדגל (רשומה af68fe25): dim5_upload_law בהפניות, ייצוג סדרה (תג/קטגוריה) במסמכים, `ai_addition` שאינו מוצג, טבלת `tags` שאינה בשימוש.
