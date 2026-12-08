# max-image-preview:large לדפים שמקבלים index (337, 9.12.2026)

מקור: יומן `e7222bcd` (ב׳) והדרישה הקנונית `4f449608` (Discover: אימות `max-image-preview:large` ב־HTML ובכותרות HTTP).

**ממצא:** ב־`main` (`c632235b9`) הנוסח `max-image-preview` אינו מופיע בשום מקום בקוד; כל דף שהתקבל לאינדוקס נשלח עם `index, follow` בלבד. ב־Search Console (`gsc_metrics`, `discover:total`) 0 חשיפות ו־0 הקלקות ב־25 הימים 11.11–5.12.2026. אין הבטחה שהתיקון יכניס את האתר ל־Discover; הוא מסיר תנאי חסר אחד (גם תוכן, תמונה ומדיניות Google משפיעים).

**שינוי:** דף מותר לאינדוקס מקבל `index, follow, max-image-preview:large` ב־`<meta name="robots">` של השרת, ב־`X-Robots-Tag` של מסמכי זחלנים (`api/og.js`, פונקציית `robotsWithImagePreview`) ובתג של הדפדפן (`src/lib/seo.js`, מחרוזת בלבד, בלי ייבוא חדש לגרף הטעינה). `noindex` לא משתנה.

**בדיקות (מקומי):** שערי `test-2029-server-seo-ai-parity` ו־`test-2029-route-seo-behavior` עברו (70 נתיבים); 211 בדיקות שמזכירות את הנוסח עברו; בדיקה חדשה `test/discover-image-preview-2029.test.mjs`; בנייה ושער המעטפת עברו ללא שינוי baseline. 23 קבצי בדיקה ושער עודכנו מ־`index, follow` ל־`index, follow, max-image-preview:large`: עדכון ציפיות לנוסח שאושר, לא החלשה ולא שינוי סף.

**לא נעשה / לא נבדק:** פריסה; אימות חי ב־HTML ובכותרות; Search Console (הסריקה מחדש לוקחת ימים); רוחב תמונה מייצגת (≥1200) ומבנה Article לא נבדקו בסבב זה. מדידה: Discover/Web/Images/Video בנפרד ב־7/14/28 ימים אחרי פריסה.
