# דפי מספר ריקים: 200 עם `noindex, follow` במקום 403 לזחלן מורשה (9.12.2026)

החלטת ZURIEL (9.12.2026, אישור המסירה של #1692/#1693): דפי מספר פתוחים לקריאה ציבורית ולזחלנים מורשים. דף ציבורי עם חומר מקבל `index`. דף ריק נענה 200 עם `noindex, follow`. ההגנות על משאבים ופרטיות נשמרות. הרקע: `docs/reviews/number-page-acceptance-notes-20261209/README.md` (13f230f8).

## מה השתנה

- `edge-big-number-eligibility.js`: פונקציה חדשה `bigNumberNoIndexResponse(digits)` — מסמך HTML קבוע וקל (כותרת, פסקה אחת, שני קישורים), `status 200`, `x-robots-tag: noindex, follow`, `<meta name="robots" content="noindex, follow">`, `cache-control: no-store`. תלוי רק בספרות הכתובת: בלי רינדור, בלי קריאת מסד, בלי סקריפט ובלי canonical.
- `middleware-core.js`: בהחלטה `not_eligible` של מספר מעל 4 ספרות (בוט מורשה בלבד) מוחזרת התשובה הזאת במקום `403 Access denied`. `crawl_daily` סופר אותה כמוגשת (`p_blocked=false`).
- הדף עם חומר לא השתנה: `api/og.js` ממשיך לקרוא `is_number_indexable` ולהחזיר `index` כשיש חומר (ובדף Discover גם `max-image-preview:large`, #1693).

## מה לא השתנה (ההגנות)

- בוט רע/גנרי, מסלול יקר או פרטי (`EXPENSIVE_PATH`) ומדינה חסומה נחסמים לפני ההחלטה, ללא שינוי (בדיקות קיימות נשארו: 403 ללא פנייה למקור הזכאות).
- מקור הזכאות לא זמין וללא עותק אמין: נשאר 503 קל עם `Retry-After` (לא מעבר חופשי).
- בדפדפן אדם אין שינוי: הוא מגיע לדף עצמו.
- מקור הזכאות הוא `public.sitemap_numbers()` דרך `content_big_numbers()`. אין רשימה חדשה.

## למה `no-store`

התשובה ניתנת רק לזחלן מורשה, והכתובת זהה לזו של הדפדפן. עותק ב־CDN היה מגיע לאדם. לכן אין מטמון, והעלות קטנה כי המסמך קבוע והרשימה מוחזקת בזיכרון הקצה (60 דקות).

## בדיקות

- `test/edge-big-number-eligibility.test.mjs`: Googlebot על מספר לא זכאי → 200, `x-robots-tag`, meta, `no-store`, מסמך קל בלי script ובלי canonical, ללא עבודת דף או מסד מעבר ל־log_edge/log_crawl/זכאות; התשובה תלויה רק בספרות; בוט רע ומסלול פרטי נשארים 403.
- `test/public-reading-middleware-entry.test.mjs`: `/number/123456789` לזחלן → 200 עם `noindex, follow`; `/research` נשאר 403.
- 22 + 8 + 58 בדיקות קשורות עוברות מקומית; `route-legitimacy-2029` ו־`2029 route SEO decisions` עוברים. הרצה מקומית אינה CI.

## מצב

BRANCH-ONLY. לא נפרס. שינוי בקצה (middleware) מחייב אישור פריסה מדויק נפרד. מדידה אחרי פריסה: `crawl_daily` לדלי `/number` (חסימות מול הגשות של Googlebot), וכניסות Googlebot לכתובות `/number/NNNNN` בלי 403.
