# קהילת הרמז כשער הממצאים — תכנון, מיפוי ופריוויו (337, 24.12.2026)

**מצב:** BRANCH-ONLY · פריוויו פרטי לקבלה. אין שינוי חוק, SQL, Edge, הרשאה, דגל, מיזוג או פריסה. ענף: `claude/royal-community-hub-337-1797618461`.
**לא אומת:** חבילת Palace v7 (401 אליי) והאתר החי (403 `BAD_BOT` מהמכולה). הראיות כאן הן קוד, בדיקות וצילומי פריוויו מקומי של build.

## 1. החלטת הבעלים
כל ממצא חדש, מכל מקור, עובר דרך שכבת הקהילה הקיימת, בכפוף להרשאות ופרטיות. ממצא פרטי נשאר בתור קליטה מוגן. נשמרות שלוש החלופות (נהר הגילויים, כיכר החוקרים, הרשת המלכותית). תוכנית 37 C.1: COMM-INTAKE-01/02/03, COMM-TICKER-01, COMM-BOUNDARY-01 (EXTEND_EXISTING בלבד).

## 2. חמישה שלבים נפרדים (`communityGateway2029.js`)
קליטה · אימות חישוב · אישור מחקרי · שילוב בעץ · אישור פרסום או הבלטה. לכל שלב רשומת ראיה משלו; שלב חסר הוא "לא נרשם", לא נגזר. מצב מחקרי = השלב הגבוה ברצף ללא פער מהקליטה. סימון "שולב בעץ" רק עם קישור פנימי אמיתי. קידום: לבעל האתר בלבד, אחרי שילוב בעץ, לפריט ציבורי בלבד, אישור נפרד לכל יעד (טיקר, העת הזאת, זרם המציאות, נהר, טופיק, מסע) — אין קידום גורף. בפריוויו השבבים אינם פעילים.

## 3. מיפוי כל יכולת לתשתית קיימת (`GATEWAY_READERS`)
| יכולת | קורא קיים | הערה |
|---|---|---|
| ממצאים חדשים | `discovery_center_feed_v1`, `community_mail_arrivals_v1`, `channel_updates` | בפריוויו: קטעי מייל ציבוריים אמיתיים + דוגמאות מסומנות |
| דופק | `research_pulse_2029` | **לא נבנה כאן**; חבילה 20 |
| סכומים | `discovery_center_stats_v1` | חבילה 20 |
| ספירת חוקרים | `entity_collective_count` בלבד | חבילה 7; עדיין לא ברשימת הקריאה הציבורית. `top_collective` מחסיר מחברי צופן (358: 30 מול 28) — לא משתמשים בו |
| מספרים לחיצים | קישור רגיל `/number/N` | `RoyalMotion2029` + `shownGematria2029` פותחים את החלונית הקנונית; אין רכיב חדש |
| תגובות, לייקים, שמירה, שיתוף | `ReactionBar`, `ResearchProvider` togglePin, `FindingShare2029` | סימנים לא פעילים בפריוויו |
| בבית ובחלונית עכשיו | `useSystemFeed2029`, `NowPublications2029` | הרכיב המשותף `CommunityFindings2029` (compact); החיבור לבית הוא של המנהל הראשי עם סשן העולם |

## 4. מה נבנה
- `communityGateway2029.js` (מודל תצוגה טהור), `communityGatewaySnapshot2029.json` (שלבים לקטעי המייל האמיתיים + 5 דוגמאות מסומנות + 2 פריטי קנדרו מנהל־בלבד, ללא טקסט הביטויים).
- `CommunityGatewayLayer2029.jsx` — סולם חמשת השלבים (גם מסנן), סינון לפי חוקר, מספר, מקור, תאריך גילוי ומצב מחקרי; שורה מתחת לכל קול (מצב, תור מוגן למנהל, סימון עץ וקישור מדויק).
- `CommunityFindings2029.jsx` — **רכיב משותף**: `variant="full"` לקהילה, `variant="compact"` לבית ולחלונית עכשיו. מפריד: **תאריך גילוי** (מהמקור) מ**תאריך קליטה** (null כשהמקור אינו אומר — לא ממלאים), זהות החוקר, אימות חישוב ואישור מחקרי, אישור פרסום (ליעדים), סימון שולב בעץ + קישור מדויק. מקבל רק props; `latestFindings` מחזיר פריטים ציבוריים בלבד ואינו חושף `queue`/`openQuestions`, גם אם הקורא העביר פריט מנהל.
- `CommunityRoyalFigures2029.jsx` — שלוש ציורים מספריית Royal Statistics (`a9214ab6…`, גרסה `1798048263-e97a`): שעון השבוע (`pulse-week`), לוח ארבע השנים (`people-nights`), ספירלת השיחות (`people-spiral`). נתון **אמיתי, ציבורי, קפוא ל־23.12.2026**, מספרים בלבד (ללא שמות וטקסט), מסומן כך על המסך. הציור ב־SVG טהור (בלי D3) מגיאומטריה ב־`communityGateway2029.js`, צבעים מתפקידי `.r29`. הוא מלווה את הממצאים (מתחתם), לא לוח בקרה. שאר הציורים — חבילה 20. מעבר מלא ל־`mount()` של הספרייה נשאר להחלטת בעלי הספרייה.

## 5. מקרה הקבלה — קנדרו 573 ו־1237
פריטי דוגמה **מנהל בלבד** (task `KANDRO_573_1237_INTAKE_337_20261224`, יומן `8eacf97f`), ללא טקסט הביטויים. אורח וחבר אינם מקבלים אותם (בדיקה). 573: ההודעה נרשמה 14.12 15:04 UTC (17:04 ישראל) לעומת 15:17–15:18 שצוין; אין מקור ל־1237 (כרטיס טופיק מאושר קיים, צומת לא פעיל); איות הנחש פתוח (578/568/573). פער ידוע: אישור ב־terminal מסמן "verified" ואינו קובע `is_published`. לא פורסם דבר.

## 6. תלויות — חוסמות פריסה
חבילה 7 (`entity_collective_count` ציבורי) · 12 (אישור/פרסום) · 18, 19 (בעלות עץ וזהות ממצא) · 20 (`supabase/proposed/research-activity-layers-337-20261224/`, סשן `01H7739K2vDE3SBmdSBqr6oB` — לא נכתב בה דבר). הפריוויו עצמו אינו תלוי באף אחת.

## 7. מה לא נבנה
מאגר, עץ, זרם עדכונים או מערכת מדידה מתחרים; מונה חוקרים; פולס ומגמות חיים; כתיבה, שליחה, קריאה חיה.

## 8. בעלות ותיאום
קבצים חדשים בלבד + עריכת חיווט ב־`CommunityRoyalPreview2029.jsx` ושורת gate ב־`communityConnections2029.js`. ענף העולם `wonderful-pascal-fgxmvz` מכיל גרסה מאוחרת של קבצי הקהילה המלכותית — המיזוג לפני כל מיזוג ל־main הוא של ZURIEL ושל מנהל השחרורים. לא נגעתי ב־`SystemFrame2029`, `RoyalMotion2029`, בבית, או בחבילת ה־AI.

## 9. בדיקות
`test/community-gateway-337.test.mjs` (11) + hub/royal: 38/38. `npm run build`: exit 0, shell-budget PASS. צילומי דף מלא דחוסים (JPEG) ב־`shots/` (מחשב 1440: חבר/מנהל + כיכר ורשת; נייד 390: אורח/מנהל; נבדקו כל 10 הצירופים, כולל אורח וחבר): אין גלישה אופקית, אין שגיאות קונסול, תור מוגן מופיע רק למנהל. אמולציית דפדפן, לא מכשיר אמיתי.

## 10. החלטות ZURIEL, 24.12.2026 (אחרי הסבב הראשון)
- **מיון "חדש" לפי מועד הקליטה**, ותאריך הגילוי המקורי מוצג בנפרד. מייל אינו מצהיר תאריך גילוי: מועד הקליטה שלו הוא יצירת שורת המייל, והגילוי "לא נרשם" (לא נשאל מההגעה). פריט בלי מועד קליטה נכנס אחרי הרשומים, לפי תאריך הגילוי. סינון התאריך הולך לפי אותו תאריך מיון.
- **שם החוקר מהזהות הקנונית ב־`contributors`** (slug → `display_name`), לא מטקסט חופשי. הפריוויו קפוא על ארבעה שדות ציבוריים בלבד (slug, display_name, kind, active) שנקראו 24.12.2026; שם שאינו מזהות קנונית מסומן "זהות לא אומתה". בחי הקורא מספק זאת.
- **קנדרו, בדיקה בקריאה בלבד** (מנוע: `src/lib/gematria.js`; בסיס הנתונים נקרא בלבד, לא נכתב דבר): גדי איזנקוט הכריז עלה בידי, אחמד טיבי מנסור עבאס, אסמאעיל עבד אלסלאם אחמד הניה, נבוכדראצר = 573; הפגנת קפלן כביש איילון = 1237. **"הנחש הקדמוני" = 578 במנוע, לא 573** ("נחש הקדמוני" ו"הנחש קדמוני" = 573). כפילויות: "נבוכדראצר" קיים וציבורי (ffb33e2c) ו"הנחש הקדמוני" קיים וציבורי כ־578 (0e6e2e63); ארבע השורות האחרות כבר ממתינות, לא ציבוריות, בכתיב המדויק שנמסר. לא נכתב דבר, לא נקבע `is_verified` ולא `is_published`. בפריוויו שלב החישוב "הושלם" בלבד; אישור מחקרי, עץ ופרסום נשארים לא נרשמו. טקסט הביטויים אינו במאגר הקוד (הוא רק בתור המוגן).
- **חלונית המספר:** נבדק בדפדפן על build פרופיל הקריאה הציבורי (390 ו־1440): לחיצה על מספר (קישור `/number/573`) פותחת את חלונית "מחשבון גימטריה" עם 573, הכתובת אינה משתנה ואין מעבר לדף המספר. אין שגיאות קונסול. הקישור נשאר קישור רגיל, ולכן פתיחה בלשונית חדשה (לחיצה אמצעית) עדיין מגיעה לדף המספר.
- **פריוויו מוגן לטלפון:** `preview-community-gateway-337/` — אותו מנגנון של `preview-community-337` (בנייה סטטית חד־פעמית, אורח בלבד, ענף מדויק, SHA מדויק, פרויקט הסקירה, מארח עם SSO) בלי שינוי הגדרות פרויקט משותפות. הכתובת: `/community?view=royal&alt=river|square|network` (בפרופיל הציבורי `/2029?preview=community` מנתב ל־`/community/chat`).
- **קריאת "העדכונים האחרונים" (`fetchLatestGematriaWords2029`)** — מנהל השחרורים קובע בעל כתיבה יחיד ומוודא שהבית, הקהילה ועכשיו קוראים מאותו מקור. לא נגעתי בו.

## 11. סיור קבלה אינטראקטיבי (ZURIEL, 24.12.2026) — פריוויו בלבד

**כתובת:** `/community?view=tour` (בבניית הסקירה המבודדת בלבד, אותו שער של `?view=royal`). שישה פרקים וחלופות בכל פרק; ה־★ שומר את הבחירה בכתובת הדף. שלוש החלופות הקודמות (נהר, כיכר, רשת) נשמרו ומקושרות מפרק "שמורות".

| פרק | חלופות | מקור הנתונים |
|---|---|---|
| נהר הגילויים | הנהר · הפנינה · הזרמים | 18 שורות ציבוריות אמיתיות, קפואות ב־24.12.2026 (`communityTourSnapshot2029.json`) |
| כיכר החוקרים | הקשת · פנקס התרומות | ספירות הקורא הציבורי (תפקיד anon) + שלושת הציורים של ספריית הסטטיסטיקה |
| מן הקהילה אל העץ | סולם האור · העץ | ארבעה מצבים נפרדים. **"שולב בעץ" הוא דוגמה לעיצוב בלבד** (אין היום ממצא חדש ששולב בעץ); הקישור `/number/1237` אמיתי |
| חזית הבית | פס · חלונית עכשיו | אותה הקרנה (`latestFindings`), בלי עותקי תוכן. החיבור לבית ול"עכשיו" אינו נעשה כאן |
| דף החוקר | ההיכל · המגילה | רק נתון ציבורי קיים; מה שאין עליו נתון (התמחות, מסעות) אינו מוצג |
| סטטיסטיקות | מאזני השלבים · מגמה ופעילות | חמישה מדדים נפרדים לפי ראיה; סיכומים ומגמות מ־`research_pulse_2029` ו־`discovery_center_stats_v1` |

**כללי אמת:** שום שלב אינו מוסק (אישור מחקרי, עץ ופרסום עומדים על 0); אימות חישוב נדלק רק בשורה המסומנת `is_verified`; לממצא בלי תאריך גילוי מקורי כתוב "לא נרשם" ולא מועד הקליטה; `research_public` אינו מוצג כ"אומת"; תור הקליטה המוגן (קנדרו 573 ו־1237) מוצג למנהל בלבד, כמספר, בלי טקסט הביטויים.

**שינוי בבניית הפריוויו:** `preview-community-gateway-337/build.mjs` מפעיל את שער הסקירה (`OWNER_REVIEW`) דרך המתגים הקיימים שלו, ורק על המארח של הפריסה עצמה (`VERCEL_URL`). בלעדיו `?view=royal` ו־`?view=tour` מקומפלים החוצה והכתובת פותחת את הקהילה החיה. אין שינוי בהגדרות פרויקט משותפות.

**לא בוצע:** כתיבה, SQL, מיזוג, פריסה לייצור. **חלון "עכשיו" החדש דרך הקהילה** טרם הוגדר בחוזה ולכן לא נקלט. בקורא הציבורי של הקבוצות מופיעה רק "תורת הרמז"; "הגילוי היומי" מופיעה בו כמייל בלבד.
**כלים:** Frontend Design נטען ויושם; Three.js ו־D3 אינם בשימוש (D3 אינו מותקן; גאומטריית SVG ורכיבי הסטטיסטיקה הקיימים); Superpowers, Taste Skill ו־Test Skill אינם זמינים בסביבה.
**בדיקות:** `test/community-tour-337.test.mjs` (15) + קיימות: 172/172. `npm run build` ובניית הפריוויו: תקציב המעטפת PASS.

## 12. Tour v2 — royal redesign and the "now" content map (24.12.2026, preview only)

Address: `/community?view=tour2` (the first tour stays at `?view=tour`). Visitor view by default; `&v=admin` adds the manager view. Nothing merged, no SQL, no production deploy.

- **Why content in "עכשיו" was missing in tour v1.** v1 read a small frozen sample of four readers. The "now" window also reads `channel_updates` for gilui-yomi, or-geula, site-news and sod-hachashmal, `gallery_images` (reality stream), `posts` and series, and `els_records`; the community readers read only reality-code among the channels and only the four proved writers among groups (`world_group_source_arrivals_v2` returns torat-haremez / Tzvi only; the הגילוי היומי group is not public through it, and its channel rows stop at 21.11). Full table: manager desk in the tour (`NOW_SOURCE_MAP`).
- **Material.** `scripts/build-community-royal-snapshot-337.mjs` freezes the public rows of those sources (anonymous role, same filters, public-bucket media only) into `communityRoyalTourSnapshot2029.json`; mail, gematria and community rows come from the v1 snapshot. No new reader, no write.
- **Design.** One sapphire room; gold only as a line, a numeral and a glow; fills are azure, violet, teal. Three complete alternatives (river, scroll, dome) plus the researchers' square, the researcher page, the Home miniature and the numbers. Visitor: the finding at the centre. Manager only: stages, readers, queue, 20A status.
- **Metrics (package 20A).** Stage counters are drawn as "not available yet" (manager view), never as zero; frozen figures say they are frozen.
- **Not verified.** Hosted rendering and a real phone (the preview needs the owner's Vercel sign-in); the tree mark is a labelled design example.

## 13. Tour v2, second pass — content map completed and the 20A seam (24.12.2026, preview only)

- **Content map.** The "now" window's sources are all held in the photograph now: the five channels, the reality stream, posts (series occurrences are posts and channel rows), published ciphers, the proved group writers, and approved convergences (`topic_cards_public`, 3 rows). The manager desk lists each source, its reader, and what the community reads today. Nothing is a new reader: `scripts/build-community-royal-snapshot-337.mjs` is a dated photograph; the production readers remain `systemFeedPublicSources2029.js`, `worldDiscoveryStream.js` and the group readers.
- **Seam to package 20A.** `communityMetricsAdapter2029.js` turns the output of `findingsModel()` into one `metrics` prop. Components take `metrics` or null; null is never drawn as a zero. The single connection point is `useMetrics` in `RoyalTourMetrics2029.jsx`. It does not import the proposed module (it still lives under `supabase/proposed/...`); connecting is the "צעד המעבר" in that package's `CONNECT.md` plus one function body. A manager-only switch (`&v=admin&m=sample`) draws the connected look with a **structure-only sample** (round placeholders, no person named, labelled on screen).
- **Not done, by design.** No per-researcher number is drawn before the answer exists (the adapter and `HeldCounts` are ready and tested with fixtures); no `research_findings_v1`, no SQL, no transport allow-list line.
- **Tests.** `test/community-metrics-seam-337.test.mjs` (6) and `test/community-royal-tour-337.test.mjs` (10): 189/189 with the first tour's.

## 14. ניקיון חזותי, שלוש חלופות לסטטיסטיקה, וחיבור הגילוי היומי והערוצים (24.12.2026)

**ניקיון.** מהחזית הוסרו: משפט הפתיחה, שורת ה"שאלה" של החלופה, הערת התחתית, תאריכי הצילום, הערות המדגם, מספר הכיכר המסוכם, ספירות הצ'יפים ומשפטי המצב הריק. תאריך ממצא מוצג כיום בלבד. מה שהוסר נמצא בחלונית ⓘ (`RoyalTourInfo2029.jsx`) לפי דרישה, ובתצוגת מנהל. בורר החלופות והסיור הקודם נאספו לשורת "חלופות" מתקפלת.

**סטטיסטיקה מלכותית, שלוש חלופות (`&st=crown|plates|observatory`).** כולן משתמשות ב־`CommunityRoyalFigures2029` (שעון השבוע, לוח ארבע השנים, ספירלת השיחות) מעל `communityGateway2029.js` הקיים, בלי ספירה חדשה. הרכיבים קיבלו `quiet` (בלי הערות) ו־`marks` (טבעות זהב על ימי החוקר, מתוך תאריכי פריטים שכבר מוחזקים במסך).
1. **עטרה:** שורת מטבעות דקה ומדליון "הקהילה בשעות" שפותח את שלוש הדמויות בחלונית. בדף חוקר: ימיו על הלוח.
2. **לוחיות:** הדמויות כלוחיות בתוך הזרם (נהר, מגילה, כיפה), בכיכר ובדף החוקר.
3. **מצפה:** פרק נפרד עם לשוניות; בעטרה אין סטטיסטיקה בקהילה, רק "דלת" למצפה.

לא נלקחו `people-river` ו־`people-path` (טיוטות JS בארטיפקט פרטי; הנתונים בהן מדומים). לא נוצר מונה.

**הגילוי היומי והערוצים מול הקוראים הקנוניים (המלצה, ללא קורא מתחרה).**
- **קבוצות, כולל הגילוי היומי:** הקורא `world_group_source_arrivals_v2` מקבל ארבעה כותבים בלבד, ולכן הגילוי היומי כקבוצה אינו מגיע. ההצעה `supabase/proposed/20261219000000_community_group_source_arrivals_v1_PROPOSAL.sql` (החלטות 6d29b53a, 295ba439, 7a384e3a) מרחיבה זאת לקהילה בלבד (torat-haremez, gilui-yomi, ki-la-hamelucha-gematria; טקסט בלבד; אותה הוכחת מקור, טיוח והחזקה). `communityGroupStream2029.groupsPage` כבר קורא אותה תחילה ונופל ל־v2, ולכן החיבור הוא אישור SQL בלבד, בלי שינוי קוד. נבדק חי: הפונקציה עדיין לא קיימת (PGRST202).
- **ערוצים, זרם המציאות, פוסטים, צפנים והתכנסויות:** להרחיב את `fetchSystemFeedPublicSources2029` / `useSystemFeed2029` (אותו מסנן, אותו `sourceRef`) ולצרוך בקהילה דרך המתאם הקיים. לא נוספת קריאה למסד, מטמון או עותק תוכן.
- **פתוח:** ערוץ gilui-yomi ללא שורות ציבוריות חדשות מאז 21.11 (ההמשך שלו הוא בקבוצה); מדיה של כותבים נוספים דורשת עותק ציבורי נפרד; מגבלת ארבעת הכותבים בעולם נשארת בכוונה.
- אין החלה של SQL ואין שינוי סטטוס של הודעה 808af881.

**לא נבדק:** מכשיר אמיתי, רינדור מאוחסן, סשן הסטטיסטיקה (לא אותר ברשימות הסשנים שנקראו; לא נשלחה הודעה). `npm run build` מלא לא הורץ, רק `preview-community-gateway-337/build.mjs` (שער המעטפת PASS).

## 15. פער "ממצא מאושר ← רמז של המספר", הקורא הרחב לקבוצות, והבחנת המקורות (24.12.2026)

**הערה:** הודעת "כללי ספירה" (עשרה סעיפים) נשלחה בטעות לפי הבעלים ולכן לא יושמה: לא נכתבו כללי ספירה ולא נשלחו לסשנים. ההבחנה בין פרסומי האתר, תרומות ועץ היא עיצוב בפריוויו בלבד.

### א. הפער בין ממצא מאושר לרמז (קריאה בלבד במסד, 24.12.2026)
| מאגר | מה יש | מי כותב |
|---|---|---|
| `community_tree_hints` (הקורא `community_tree_hints_by_number`) | **0 שורות.** מקשר רק `research_contributions` מאושרות מסוג `openweb` או `community_2029`, לפי מספרים שמנהל הקליד | מנהל, ידנית, לכל הודעה |
| `research_contributions` | 25,590 openweb מאושרות, 294 community_2029; גם `auto-post` (121), `post` (21), `auto-core` (68), `broadcast` (10) שהם פרסומי האתר | קליטה |
| `research_objects` (הממצאים) | 12,477: 6,907 אושרו, 981 קנוניים; 967 מהם עם צומת בעץ (`promoted_node_id`); 4,268 מאושרים עם ערך ובהיקף ציבורי; 7,817 מאושרים מקורם ב־`channel_updates` | אישור מחקרי |
| `research_findings_v1` | טיוטה בחבילה 20א, לא הוחלה | — |

לשני המאגרים הראשונים אין קשר: ממצא מאושר אינו נקשר לרמז, והרמז אינו מזהה ממצא. לכן כל אזור "מסמן מחדש". שלושה מצבים נפרדים: **אישור מחקרי** (`research_objects.status`), **פרסום ציבורי** (`privacy_scope` ופתיחות המקור), **שילוב בעץ** (`promoted_node_id` או קשר קנוני). הם לא יתחברו למספר אחד.

**תיקון להמלצה (תשובת סשן המדדים 20א, 24.12; נבדק גם במסד):** `research_findings_v1` מחזיר סכומים בלבד, בלי רשימה, בלי דגל לממצא בודד ובלי מזהי הודעה או ממצא. מניעת הכפילות נעשית בתוכו. לכן אי אפשר לבסס עליו רשימת רמזים ולא לסנן באמצעותו את `community_tree_hints_by_number`. המלצה קודמת שלי, שהסתמכה עליו לרשימה, בטלה.

**המלצה מעודכנת (שתי דרכים, החלטה של ZURIEL, ללא SQL כרגע):**
1. **סכומים בלבד:** ממשיכים בתפר הקיים (`research_findings_v1` דרך `communityMetricsAdapter2029`). הקהילה מציגה כמה ממצאים יש למספר ובאיזה מצב, בלי רשימה. אין SQL חדש מעבר לחבילה 20א.
2. **רשימת ממצאים למספר (רמז אוטומטי) — הוחלף בסעיף 16:** (הנוסח המקורי: הרחבת `community_tree_hints_by_number` עצמה, כך שתקרא גם מ־`research_objects`, עם עמודת `basis` (`manual_hint` או `approved_finding`). תנאים מחייבים: `status` ב־approved או canonical; `privacy_scope=public` ולא `person_only`; מקור פתוח (הודעה live ובתוקף, או פוסט ותמונה שמוצגים), כי `privacy_scope` לבדו אינו מספיק; ושילוב בעץ (`promoted_node_id`) רק אם ZURIEL רוצה שרמז ייגזר גם משילוב. זה קורא SQL עם בדיקת פרטיות ואישור משלו; הכפילות מול הרמז הידני ומול הספירה אינה נפתרת בחבילה 20א ודורשת כלל בקורא עצמו.) ההחלטה של ZURIEL: להרחיב את `fetchResearchObjectsForEntity`, ולהשאיר את `community_tree_hints_by_number` והרמזים הידניים כפי שהם.
   - **עובדות לשיקול (24.12):** 371 מספרים עם ממצא מאושר וציבורי; רק ל־265 מהם יש שילוב בעץ. למספר 1237 יש ממצא מאושר ציבורי אחד ואף אחד אינו משולב בעץ. תנאי "משולב בעץ" ישאיר מספרים רבים ללא רמז, ובהם 1237.
   - **הבחנה:** אישור מחקרי, פרסום ציבורי ושילוב בעץ נשארים שלושה מצבים נפרדים, ורמז לא מחליף אף אחד מהם.

### ב. הקורא הרחב לקבוצות (`community_group_source_arrivals_v1`) לפני אישור SQL
- **מה חסר היום:** הפונקציה לא קיימת במסד (PGRST202); הקהילה נופלת ל־`world_group_source_arrivals_v2` שמקבל ארבעה כותבים בלבד.
- **מה ייפתח (ספירת שורות בלבד, ללא קריאת תוכן, 24.12):** 197 הודעות: gilui-yomi 89 (73 לא מאומתות ו־16 מאומתות), torat-haremez 108 (101 ו־7). ב־30 הימים האחרונים: 10 מהגילוי היומי, 61 מתורת הרמז. ki-la-hamelucha-gematria: 0.
- **הגנות בהצעה:** קבוצת מקור מותרת ומופעלת בלבד (`@g.us`, לא `__ALL__`); הוכחת מקור קיימת והודעה לא מוחזקת; `group_source_intake_public` נדרש; טקסט בלבד; קישורים, דוא״ל ומספרי טלפון מוחלפים; הודעות מקשר הזמנה, כרטיס איש קשר ומציין מדיה ריק נשמטות; כותב עם פרופיל פרטי, נעול, לא פעיל או ממוזג מוחרג, גם כשההוכחה לא אומתה; הארבעה הקיימים לא כפולים; `world_feed=false` שומר שעכשיו והעולם מתעלמים משורות אלה.
- **שאלות להכרעה לפני אישור:** האם להציג הודעות של כותב לא מאומת בשם (בהצעה: ללא שם); ו"תעודת הזהות" של כל קבוצה שנכנסת.

### ג. הבחנת המקורות בפריוויו
`kindOf`: **פרסום האתר** (פוסט, אור הגאולה, עדכוני האתר, סוד החשמל, זרם המציאות), **תרומה** (קבוצות, מכתבים, חוקרים, צפנים, שיחה), **בעץ האחד** (התכנסות). זרם הקהילה, כיכר החוקרים ודפי החוקרים מציגים תרומות ומקומות בעץ בלבד; פרסומי האתר אינם נכנסים ואינם נספרים כתרומה. חלונית עכשיו (חזית הבית) מאחדת הכול ומסמנת "פרסום האתר". לחצן "פרסומי האתר בזרם" בשורת "חלופות" מציג אותם מסומנים להשוואה. הקרדיט והקשר למקור של פוסט שמבוסס על גילוי חוקר: לא קיימים בשורות הקפואות; פער פתוח, לא נבנה מנגנון.

## 16. רשימת ממצאים לפי מספר — הרחבת הקורא המשותף (ZURIEL, 24.12.2026; הכנה בלבד)

**מצב (סולם §12):** IMPLEMENTED + COMMITTED + BRANCH-ONLY (קוד לקוח ופריוויו); ההצעה ל־SQL היא DOCUMENTED בלבד: לא הוחלה בשום מסד חי.

1. **הצעת SQL (לאישור נפרד):** `supabase/proposed/research-findings-list-337-20261224/01-list-reader.sql` (+ `rollback`). פונקציה אחת, `research_findings_list_v1(p_number, p_limit, p_after)`, קריאה בלבד (`stable`), ללא טבלה, מונה או כתיבה. היא תלויה בחבילה 20א (`research_findings_v1`) ומשתמשת בזהות הממצא `fn_research_claim_uid` ובאותה זכאות: ציבורי, לא `person_only`, מקור פתוח לגולש (הודעה חיה ובתוקף, פוסט או תמונה מוצגים). **לא נדרשים** אישור מחקרי ושילוב בעץ. ממצא שטרם אושר מוצג כ"גילוי ציבורי, טרם אושר".
2. **כפילות:** שורה אחת לזהות ממצא. הודעה שמחזיקה כמה ממצאים היא ראיה לכל אחד מהם; ממצא שמופיע בכמה הודעות הוא שורה אחת ששומרת את כולן כראיה. הרמז הידני שהוא ראיה לממצא מסומן `hinted`, כדי שהלקוח יציג אותו פעם אחת.
3. **שדות לכל ממצא:** תוכן, מספר, שיטת חישוב, חוקר (בשם רק לפרופיל ציבורי), מקור וקישור למקור, מדיה אם קיימת, מצב אימות (`calc`), מצב אישור (`research`), פרסום (`published`) וקשר לעץ (`tree`). ארבעת המצבים נפרדים. עימוד keyset (`next`), 12 כברירת מחדל, עד 40.
4. **בדיקה במסד מבודד (PostgreSQL 16 מקומי, ללא כתובת חיה):** `verify-realpg.sh` מריץ את מערך הבדיקות של 20א עד היישום של `research_findings_v1`, ואז מחיל את הקורא החדש ומריץ: רשימה = בדיוק ספירת הממצאים של הסכום לכל אחד מחמישה מספרים; פרטי/אישי/נדחה/מקור סגור/פרופיל נסתר לא מופיעים; מועמד עם מקור פתוח מופיע, וכשהמקור נסגר יוצא; עימוד לפי שניים מכסה הכול פעם אחת; סמן שגוי מחזיר null; הרמז הידני נשמר ומסומן; הרשאות (anon ו־authenticated קוראים, ללא PUBLIC); `research_findings_v1` ללא שינוי; החזרה (rollback) מסירה רק אותו. **632 בדיקות עברו (כולל בדיקות 20א עצמן).** הרצה מקומית בלבד, לא CI.
5. **לקוח:** `fetchResearchFindingsListForEntity` ב־`src/lib/research/entityHubProjection.js` מרחיב את `fetchResearchObjectsForEntity`: קורא את `research_findings_list_v1` כשהוא קיים, ונופל (PGRST202) לקורא השורות הישן, **שכלליו צרים יותר** (ציבורי + approved/canonical, כי הוא אינו יודע אם מקור פתוח), ומסמן זאת ב־`via`. אין קורא מתחרה ואין מנגנון ספירה.
6. **פריוויו:** פרק "ממצאים לפי מספר" (`?view=tour2&c=findings&n=<מספר>`), עם 1237, 358, 45, 16 ו־14. הנתונים: צילום קפוא וקריאה־בלבד של אותם כללים על שורות ציבוריות חיות (24.12.2026), לא קריאה חיה. בנייד 12 הממצאים הראשונים ו"עוד ממצאים"; "פרטי מחקר" נפתח בלחיצה (שיטה, אימות, אישור, מקור, ניסוחים נוספים). קישור העץ מוביל לדף המספר (`/number/<n>`), כי קישור ישיר לצומת אינו נגזר בצד הלקוח.
7. **מה שנמצא בפועל (ויש להכריע):**
   - **ניסוחים רבים לאותה הודעה.** זהות הממצא היא לפי הניסוח (`fn_research_claim_uid(statement)`), לא לפי המשמעות; הודעה אחת של «שבנו ↔ משיח» מניבה שלושה ממצאים בניסוחים שונים. הפריוויו מקבץ אותם לכרטיס אחד לפי הודעת המקור ושומר את האחרים מאחורי לחיצה; **הספירה של הקורא לא משתנה**. אם רוצים לצמצם גם את הספירה, זו החלטה על כלל זהות, בבעלות 20א.
   - **כפילות הכלל.** גוף הזכאות בהצעה הוא עותק של זה שב־`research_findings_v1`. לפני החלה יש להוציא ליבה פנימית אחת ששניהם קוראים (בעלים: 20א). עד אז הבדיקה מוכיחה שוויון בין הרשימה לסכום.
   - **1237:** בסריקה לפי הכללים נמצאו 13+ ממצאים פתוחים (שלושה ממילון הגימטריה, השאר מתורת הרמז והגילוי היומי); אף אחד אינו מחובר לעץ. הממצא המאושר היחיד ב־`research_objects` נשאר מחוץ לרשימה, כי מקורו טקסט חופשי שאינו נפתח לציבור.
   - **אור הגאולה** הוא ערוץ של האתר; ממצא שמקורו בו מסומן "פרסום האתר" ואינו נספר כתרומת קהילה.
8. **לא נבדק:** הצגה מארח אמיתי ומטלפון אמיתי; `npm run build` מלא (רק בניית הפריוויו, שער המעטפת PASS); ביצועי הקורא על הנתונים החיים (הצעה בלבד; יש להריץ `EXPLAIN` אחרי אישור); ממצאי טופיקים ועולם (הקורא משותף, אך החיבור שלהם לא נבנה כאן).

## 17. סיור 3 — שלוש חלופות מלכותיות, זהות ממצא, זמן יחסי (24.12.2026, BRANCH-ONLY, לא נפרס לייצור)

**מה נבנה** (`?view=tour3`, בענף הפריוויו בלבד; סיור 1 וסיור 2 נשמרו להשוואה):
- **שלוש חלופות** שמחליפים ביניהן מהטלפון בשורת כפתורים קבועה (`look=hall|dome|scroll`): היכל הכתר (נהר + טבעת + לוח), כיפת הכוכבים (כל חוקר הוא קבוצת כוכבים; מספר ששני חוקרים מחזיקים מחבר ביניהם), המגילה המוזהבת (פס מדליונים להחלקה, ובדף החוקר סרט חודשים).
- **כיכר → דף חוקר → ממצאים, מספרים ותחומי מחקר**, עם מעבר בין חוקרים. שם ציבורי מוצג תמיד; חותם זהב רק ל־`contributors.trusted`, חוקר ציבורי שטרם אומת מקבל טבעת מקווקווה שקטה.
- **זמן יחסי** (`Ago`, טיימר משותף אחד כל 30 שניות): לפני 5 דקות / שעתיים / 3 ימים / חודש / שנה. לחיצה פותחת מועד פרסום מדויק, ורק כשהאירוע המקורי שונה ביותר מיום, גם אותו.
- **פרסומי האתר**: מוצגים כברירת מחדל, מתג גלוי (`site=0` מסתיר), פס ופס כחול־כסוף נפרדים מזהב הקהילה, ואינם נספרים כתרומות הקהילה (הכיכר ודפי החוקרים רק מתרומות).
- **זהות ממצא** (`communityFindingIdentity2029.js`): ממצא הוא קבוצת הביטויים שהוא מדבר עליהם; ניסוחים, מקורות, חוקרים וקרדיטים נשמרים בכרטיס אחד; גימטריה זהה בלבד לא ממזגת. 1237: 13→11, 358: 13→8, 14: 9→7, 45: 5, 16: 1.
- **הצעת SQL** `02-finding-identity.sql` (+ rollback + `verify-identity.sh`): שלוש פונקציות טהורות ו־immutable, בדיקת PG16 מבודדת, 10 בדיקות עוברות, כולל שוויון מלא לתאום ה־JS על כל משפט שבתמונת המצב. **לא הוחלה.** הבעלים של זהות הוא חבילה 20א (מושהית); ההצעה משמשת להכרעה משותפת.
- **תצוגת מנהל** (`v=admin`): דוגמאות, סוגי תוכן והיקף של בלייז 888, כי לה׳ המלוכה ושפות וחקר (נטען לפי דרישה, ללא קישורים, כתובות דוא״ל, טלפונים ושמות). לא נפתח לציבור.
- ניקוי פני הצופה: נמחקו טקסט הפונה לבעלים, ההסברים הטכניים ותוויות תאריך הצילום; הכול עבר לשולחן המנהל.

**כלים:** frontend-design ו־dataviz שימשו בפועל (עקרונות: צבע סמנטי בלבד, ללא תיבות מיותרות, תנועה רק בתגובה למגע). Superpowers, Taste Skill, Test Skill ו־D3 אינם זמינים בסביבה; תחליף: בדיקות node + צילומי Playwright + SVG/React רגילים.

**לא נבדק:** מכשיר אמיתי, רינדור מאורח ב־Vercel (נדרש SSO), `npm run build` מלא, נתונים חיים (התצוגה על תמונת מצב קפואה). "מאומת" = `trusted` — דורש אישור צוריאל. לא בוצע: מיזוג, SQL, הרשאות, פריסה לייצור.

## 18. יישור זהות וליבת הזכאות ל־20א, אישור לפי ראיה, NumberLink2029 (24.12.2026, BRANCH-ONLY)

החלטת צוריאל (24.12): בלי זהות מתחרה; אישור של ראיה אחת לא מאשר אחרות; ערכים ושיטות חישוב שונים נשארים נפרדים.
- **סוכמה ההחלפה:** `02-finding-identity.sql` (וה־`verify-identity.sh`) **הוחלפו** ואין להחילם. ביקורת קריאה בלבד של סשן הסטטיסטיקה על 10,292 רשומות: 124 קבוצות מיזגו ערכים שונים, 98 ערבבו מאושר וממתין. הקבצים נשארים כהיסטוריה עם כותרת SUPERSEDED.
- **זהות:** `communityFindingIdentity2029.js` הוא עכשיו התאום של `fn_research_claim_uid` (lower, מקפים, הסרת מירכאות וגרשיים, הסרת רווחים) + שיטת החישוב, בתוך מספר אחד. כרטיס = ראיות עם אותה זהות ואותה שיטה; כל המקורות והקרדיטים נשמרים.
- **אישור לפי ראיה:** מצב הכרטיס `open | partial | approved` ("אושר חלקית · 1 מתוך 2"); בפרטי המחקר כל ראיה עם מצבה, מקורה, אימות המנוע והשיטה; החזית נשארת נקייה.
- **לפני ואחרי (תמונת מצב קפואה, תקרת 13 שורות לכל מספר):**

| מספר | לפני (קבוצות לפי הודעה) | כלל הביטויים (הוחלף) | קנוני (עכשיו) |
|---|---|---|---|
| 1237 | 13 | 11 | 12 |
| 358 | 13 | 8 | 13 |
| 14 | 9 | 7 | 9 |
| 45 | 5 | 5 | 5 |
| 16 | 1 | 1 | 1 |

  המספרים מתמונת מצב בלבד; הספירה החיה לפי `fn_research_open_findings_v1` (ב־1237: 12 → 18 רשומות לפי 20א) טרם נבדקה כאן. השפעה על ספירות האתר כולו תובא על ידי סשן הסטטיסטיקה לפני ואחרי, והחלפת זהות היא החלטת בעלים נפרדת.
- **ליבת הזכאות:** `01-list-reader.sql` קורא עכשיו את `fn_research_open_findings_v1()` ואינו מעתיק תנאי זכאות; נוסף `research_n`/`records_n` לכל ממצא. **לא נבדק מחדש במסד מבודד** מול חבילה 20א בראש `d97549539` (הבדיקה המבודדת הקודמת רצה מול הכלל הישן); נדרש לפני אישור SQL.
- **NumberLink2029:** כל מספר בסיור 3 משתמש ברכיב הקנוני (קישור אמיתי, לחיצה רגילה פותחת את חלונית המספר). חותם "בעץ האחד" מוביל ל־`numberWorldHref(findings)` ולא לדף המספר.
- **יישור ל־main:** `main`=`2331de23d` מוזג לענף. `docs/site-action-map-2029.json` נלקח מ־main והורץ מחדש המחולל; `posts2029.css` שומר את שני הצדדים (גבולות כרטיס מ־main, `contain` מהענף). `Topic2029Page.jsx` אוחד אוטומטית; הכתיבה בו מתואמת עם סשן העולם.

### 18.1 הרצה מבודדת מול 20א (24.12.2026)
`verify-realpg.sh` (PG16 זמני, שורות מומצאות, בלי כתובת חיה) הורץ מול חבילת 20א בראש `d97549539` (01 + 03 שלהם, אחר כך `01-list-reader.sql`): **28 בדיקות עוברות** (לא כולל הבדיקות הפנימיות של 20א עצמה, שהסקריפט שלהם מריץ בנפרד), ובהן אורך הרשימה שווה לסך של `research_findings_v1('number', n)` לכל מספר שנבדק. נדרש תיקון אחד בציפייה שלי, לפי הכלל החדש של 20א: הודעה במצב `private` בקבוצה שנפתחה (ממתינה לעיבוד) נשארת ברשימה, וקבוצה שפתיחתה לא הוכרעה (`blaze-888`) מוציאה אותה. הערה של 20א: במדד ממצא נספר כמאושר אם ראיה אחת אושרה, ובקהילה יש גם "חלקית"; בהצגה משותפת יש להסביר את ההבדל. לא נבדק: מול נתונים חיים, ומול הרשימה המדופדפת של 20א בשלבים הבאים. לא הוחל דבר.

## 19. חותם החוקר: `contributors.trusted` — אישור, ואימות קנוניות פתוח (24.12.2026)

צוריאל אישר את `contributors.trusted` לחותם הזהב "לאחר אימות שזהו השדה הקנוני לפי החוקים הקיימים". **האימות לא הושלם**: בקריאה בלבד נמצא שהשדה קיים (`boolean`, ברירת מחדל `false`, ללא הערת עמודה), ושאין חוק פעיל ב־`public.nodes` (type=rule) שמגדיר אותו כ"חוקר מאומת". בקוד הוא משמש להכללה בדף הנחיתה של העולם (`worldContributorLens.js`, "live trusted contributors") ולנראות אוטומטית של תרומות של מחבר מהימן בפורום (`contributions.js`). החותם קורא את השדה הזה בלבד, דרך `factsOf()`, כך שאפשר להצביע מחדש במקום אחד. הכרעת קנוניות — אצל הבעלים של טבלת `contributors` ואצל סשן העולם.
- ארבעה סימונים נפרדים: מעמד החוקר (חותם), אימות חישובי (`החישוב אומת`), אישור מחקרי (`אושר`/`אושר חלקית`/`טרם אושר`), שילוב בעץ האחד (`בעץ האחד`).
- חוקר ציבורי ללא חותם מציג את כל תרומותיו הציבוריות, ללא תווית שלילית (רק טבעת מקווקווה שקטה בכיכר).
- **אושר חלקית:** בחזית רק "אושר חלקית"; בפרטי המחקר "הראיות · 1 מתוך 2 אושרו" ומצב כל ראיה.
- **דף חוקר:** כל מראה כולל המחשה אחת או שתיים של סשן הסטטיסטיקה (לוח ארבע השנים עם הימים של החוקר, ספירלת השיחות, שעון השבוע), בנוסף לכוכבים או לסרט החודשים.
- לא שונו דגלי חוקרים. לא הוחל SQL.

### 19.1 טבלת הזהות החיה של 20א (24.12.2026, קריאה בלבד, כ־15:30 UTC, על הכלל והקוראים של 20א ב־`d97549539`, שטרם הוחלו)
רשומות ← ממצאים אחרי `fn_research_claim_uid`: כל האתר 10,646 ← 10,013; 1237: 21 ← 19; 358: 52 ← 46; 14: 11 ← 9; 45: 5 ← 5; 16: 1 ← 1 (ארבעה מקורות: חומרי מחקר, ביטויים, צפנים ותרומות). מחומרי מחקר בלבד: 1237: 18 ← 16; 358: 41 ← 35; 14: 9 ← 7; 45: 4; 16: 1. "אושר חלקית" חל על 40 ממצאים באתר, אחד מהם ב־358.
- תמונת המצב הקפואה של הפריוויו (12 / 13 / 9 / 5 / 1) נמוכה מהמציאות ונחתכת בתקרת 13 שורות לכל מספר. **יש להחליפה** בקריאה חיה אחרי שהקורא יוחל; עד אז הפריוויו אינו מציג מספר ממצאים לכל מספר שנחתך.
- לפי המלצת 20א מפתח הכרטיס הוא `claim_uid` בלבד (הוספת שיטה לא משנה אף מספר היום). השיטה מוצגת לכל ראיה בפרטי המחקר. אם צוריאל מבקש להפריד לפי שיטה כזהות, זו החלטה משותפת עם 20א לשני הצדדים.

## 20. סיור 4 — שלוש חלופות מלכותיות לחזית הקהילה ולכיכר החוקרים (24.12.2026)

`/community?view=tour4&alt=hall|atlas|codex&room=front|square|researcher` (פריוויו פרטי בלבד; סיורים 1–3 נשארים להשוואה). הנתונים זהים (תמונת מצב קפואה), פרסומי האתר מוצגים כברירת מחדל עם מתג (`site=0` מסתיר) ואינם נספרים כתרומות חוקרים.
- **היכל הכתרים:** עין־שמיים (שעון השבוע) מטילה קרן על הלוח הקשתי של הגילוי האחרון; מתחתיו רצפה משובצת של שאר הגילויים. הכיכר: קשתות, חותם זהב על אבן המפתח למאומת וטבעת שקטה לשם ציבורי בלי חותם.
- **אטלס הרקיע:** מפה קוטבית ל־30 ימים (זווית = שעה, מרחק = כמה זמן עבר); הכיכר: חוקרים על טבעת וגשר בין מי שדיברו באותו קול. בתמונה הקפואה אין מספר משותף בין שני חוקרים, ולכן הגשרים הם קולות משותפים (מספר משותף יצייר גשר משלו).
- **הקודקס:** דף מאויר; המספר הוא האות הראשונה, כותרת־יום, שוליים עם קול, זמן וקרדיט; הכיכר: ספר חוקרים עם נקודות מנחות ולוח ארבע השנים בפתיחת חוקר.
- ציורי סשן הסטטיסטיקה (שעון השבוע, ארבע השנים, ספירלת השיחות) מוצבים בכל חלופה.
- נבדק בצילומי מסך 390 ו־1440 מול בנייה מקומית; לא נבדק בטלפון אמיתי ולא מול הפריוויו המתארח. בדיקות: `test/community-royal-tour4-337.test.mjs` (8), כולל בדיקת קיום ייבוא (שגיאת חבילה שנחשפה כשחסר `treeHref`).

### 20.1 שינויי חילוץ שנוספו באותו סבב
`siteVsCommunity2029.js` (הפרדה ניטרלית משותפת), נתוני דוגמה דרך `publicAuthorName`, ארבעת מצבי המחקר (אושר · אושר חלקית · ממתין · ללא החלטה רשומה; בחזית מילה אחת, ובלי תווית ל"ללא החלטה"). הרענון האוטומטי: ממתין לתשובת מנהל השחרורים; המנגנון הקיים היחיד הוא `startCommunityRefresh`.

## 21. תיקון כיוון: הקהילה מציגה הודעות כפי שנכנסו (טור 5, ZURIEL 24.12.2026)

- **הכיוון:** הקהילה אינה דורשת אימות מחקרי ואינה מציגה כרטיסי ממצא. גימטריות ורמזים מוצגים כפי שהחוקר מסר, ללא מעמד של ממצא מאומת. ההפרדה מול מנגנון אישור החומר והעברתו לעץ נשמרת (שער חומר, העולם, חבילה 20א).
- **רכיב הודעה אחד:** `LiveThread` מ־`CommunityLive2029.jsx` (אותו רכיב של הצ׳אט: כותב, זמן, גוף, לייק, שיתוף, תגובות). אין מערכת הודעות חדשה.
- **תוספת קטנה לרכיב הקיים (לא שינוי התנהגות):** שדה אופציונלי `row.media` (תמונה/וידאו של הודעת מקור) שמוצג בנגן הקבוצה הקיים `GroupSourceMedia`, ושדה `row.shareHref` (כתובת ציבורית באתר) לשיתוף הודעת מקור. בהודעות צ׳אט רגילות אין שינוי.
- **שתי חלופות** (`/community?view=tour5&alt=chat|stream[&site=0][&who=<slug>]`): «סגנון הצ׳אט הקיים» (העמודה והסגנון של הצ׳אט) ו«זרם קהילתי מלכותי» (ציר ימים, שם הקול פעם אחת בכל רצף, פס זהב בצד, מסנן כותבים, שעון השבוע; בלי קופסאות).
- **מגבלות:** נתוני הפריוויו קפואים; תגובות ולייקים אינם נשלפים (קריאה בלבד); שיתוף מופיע רק להודעה עם כתובת ציבורית (פוסט, ציפור, צופן, נושא) - להודעות קבוצה אין עדיין דף משלהן.

## 22. סיור 6 — זרם מלכותי ותצוגת צ׳אט בשילוב, שרשורים אמיתיים (337, 24.12.2026)

`/community?view=tour6` (פריוויו בלבד, בענף הסקירה). נתונים: צילום קפוא של הקוראים הציבוריים הקיימים (קריאה בלבד, אנונימי). אין קורא, אחסון או כתיבה חדשים.

- **שני מצבים, אותם רכיבים:** `mode=stream` (ברירת מחדל) ו־`mode=chat`. שניהם בונים מאותה רשימת הודעות ומאותו רכיב הודעה (`LiveMessage`, יוצא עכשיו מ־`CommunityLive2029.jsx`).
- **שרשור רק מקישור מוכח:** מייל לפי `thread_key`/`parent_id` של `community_mail_arrivals_v1`; צ׳אט האתר לפי `parent_id`. ב־WhatsApp אין במסד קישור תשובה (`world_group_source_arrivals_v2`, `channel_updates`), ולכן כל הודעת קבוצה היא הודעה בודדת ולא מצוירת לה תשובה.
- **הרשאה לכל הודעה בנפרד** לפני בניית השרשור; הודעה שלא עברה אינה מופיעה, אינה נספרת, ואף תשובה אינה טוענת אליה.
- **פתיחת שרשור מלא** (חלון, `?thread=`), חזרה בדיוק למקום (עוגן על שורת השרשור, Esc / כפתור / אחורה).
- **ממצאים בתוך השיחה:** שורה שקטה אחת למספר, לא כרטיס; הרשימות לפי מספר/חוקר/נושא בחדר ״העמקה״.
- **כתיבת תגובה כמו בצ׳אט:** אותו עורך (`CommunityRichText2029`), אותה שורת ״תשובה ל…״, מונה 1500 ופעולות. **מה הכפתור עושה** מוכרע ב־`replyMode` (`communityRoyalTour6Reply.js`) לפי אותם כללי הצ׳אט: נעילת `communityActionsLocked`, התחברות, אימות, ״מילים משלכם״ ו־1500 תווים. בבניית הסקירה (קריאה בלבד) הנעילה דלוקה, ולכן התגובה נשארת טיוטה מקומית מסומנת; בארטיפקט המפורסם, לחבר מאומת, אותו קוד מפרסם דרך `publishCommunityMessage` הקיים (אין נתיב כתיבה שני). לא נבדק מול ייצור. מוצעת רק להודעת צ׳אט האתר (מייל נענה במייל; הודעת קבוצה בקבוצה).
- **לא נעשה:** מיזוג, SQL, פריסה לייצור, שינוי דגלים. פריסת פריוויו מוגן — נפרדת.

## 23. שילוב סיור 6 בעמוד הקהילה — הזרם החי (337, 24.12.2026, באישור ZURIEL: ״שילוב סיור 6 בעמוד הקהילה, ללא מיזוג״)

`/community?view=stream` — בכל הבניות, כחתיכה עצלה נפרדת (`CommunityRoyalStream6`). הצ׳אט הקלאסי נשאר ברירת המחדל ושלם (חיפוש, לייקים, עמודי כותבים, קישור להודעה, העלאת קבצים); מהזרם יש קישור אליו (`?view=classic` נופל לברירת המחדל).

- **פיצול:** `RoyalT6Front2029.jsx` הוא החזית (מצבי זרם/צ׳אט, שרשורים, חלון שרשור, תגובה) ומקבל שורות מבחוץ. סיור הסקירה (`CommunityRoyalTour6`) מוסיף נתונים קפואים, חדרי כיכר/העמקה, שעון שבוע ושורת ממצאים; הדף החי לא מכיל אף אחד מהם (נבדק: אין snapshot בחתיכה החיה).
- **קריאה חיה בלי קורא חדש:** צ׳אט האתר דרך `fetchCommunityArchivePage` / `fetchCommunityReplies` / `fetchCommunityReplyCounts`; מייל, קבוצות וערוץ ציבורי דרך `loadStreamPage` הקיים (קורא ממצאים לא נשאל). כל שורה עוברת קבלה בנפרד (`admitChat` / `liveStreamMessage`).
- **מה לא נכנס לדף החי ולמה:** כיכר החוקרים, העמקה, שעון השבוע ושורת הממצאים נשענים על נתונים קפואים עד שיש להם מקור חי (חבילה 20א).
- **הבדיקות:** 260 בדיקות מקומיות; בנייה מלאה `shell budget: PASS`; בדפדפן מקומי (בניית סקירה, קריאה בלבד) נטענו 12 שיחות חיות, 2 שרשורים, חלון שרשור ו״עוד שיחות״. לא נבדק מול ייצור ולא ב־CI.
- **לא נעשה:** מיזוג, החלפת ברירת המחדל של `/community`, SQL, פריסה. קישור כניסה מהצ׳אט הקלאסי לזרם שייך לקבצי 18ב של מנהל השחרור.

## 24. Switch between the chat and the royal stream, gradual loading, deep threads (24.12.2026, owner approval: protected preview of e36c7b656 + the list in the same message)

Branch-only, no merge/SQL/Production. Scope: the tour files and the `view` branch of `Community2029Page.jsx`.

- **Switch both ways with an exact return.** The classic chat has a sticky pill «זרם מלכותי» (in `Community2029Page.jsx`, wrapping the chat without touching it); the stream has the sticky bar with «לצ׳אט הקלאסי». Leaving saves, in the tab's own `sessionStorage` (position only, six hours, same-site `/community…` addresses only, nothing personal), the address with every filter (`mode`, `who`, `site`, `n`, `thread`), the scroll and the row in sight; the other view restores it. Stream: back to the same row at the same offset, loading older pages until the row exists (checked: top 70 → 70 with 36 units). Classic: the chat's own «load more» is pressed up to five times to bring the row back, then it settles for the old offset; **best effort**, not exact when the place was deeper than five pages or the chat re-orders rows.
- **Gradual loading.** The stream reads the next page when the end of the list is within 700px (IntersectionObserver); the button stays. First read: one chat page (24 roots, two reply levels) + two stream pages (groups with mail, public channel).
- **Deep threads on demand.** Opening a thread calls `completeThread` once: mail — older pages of the existing mail reader while a reply names a parent that is not loaded (≤6 pages); chat — the replies of the deepest messages level by level (≤12 levels, ≤60 requests, ≤20 parents per level when counts are unavailable). A thread that hit the budget says so. No new reader.
- **Review rooms kept, marked.** Square, researcher hall, depth (by number / researcher / topic) and the week clock live in `RoyalT6ReviewRooms2029.jsx`, compiled only in the owner-review build, loaded on demand, each marked «נתוני הדגמה» until package 20A.
- **WhatsApp reply links (finding, nothing changed).** `channel_update_group_proof.quoted_parent_ext_msg_id` exists live and `record_channel_update_group_proof_v2` exists; 37 proofs in `torat-haremez` (2.12–19.12.2026) carry a quoted parent (35 of them point at a proven parent). No public reader exposes it (`community_group_source_arrivals_v1` does not exist; the stream falls back to `world_group_source_arrivals_v2`). Showing these links needs a reader that returns only the parent of a message that is itself admitted, i.e. SQL → separate exact approval and the release manager's 18א owner. Until then WhatsApp rows stay single messages.

## 25. One comment system for the whole palace — client, transport, server proposal, buttons (24.12.2026, branch-only)

**Approval basis:** ZURIEL, 24.12.2026 (in principle, with three blockers to solve before activation). No SQL applied, no merge, no deploy, no permission change.

1. **Recognition is not permission** (`communityDiscussion2029.js`). `PLACE_ID` recognises `number / post / topic / book / journey` by each type's own address shape (journey allows `slug` or `slug#station`; `#` nowhere else; inherited names such as `constructor` never resolve). It grants reading only. `PLACE_WRITE` is frozen and **false for every type**; `submitDiscussion` refuses a place unless its entry is true; `ensureLikeAnchor / mergeLikeAnchor / readDiscussionAnchor` never touch a place (likes live on the real comments). Tests: `test/community-places-337.test.mjs`.
2. **Transport** (`public-reading-deploy/transport.js`). The worker's `add_contribution` rule is now a closed, default-deny place list (`communityPlaceProbe`): only a **verified public post** is admitted, exactly as before; every other type, and every id outside the type's shape, is refused before any lookup or write. Same strict keys and values. Owner of the file: the release manager. Test added to `test/public-reading-full-account-transport.test.mjs` (57 pass).
3. **Server proposal, NOT APPLIED** (`supabase/proposed/one-comment-places-337-20261224/`). A BEFORE INSERT trigger on `research_contributions` closes all write doors (the live `add_contribution`, md5 `8657d4a45fea813be9f993c7b1ce39c4`, validates no target): registered non-anonymous author, intent `תגובה` only, a **fail-closed** public-place resolver (only `post` bound; number/topic/book/journey return false until their owners bind a canonical public reader), reply stays in the same place. Legacy rows, other origins and `home/community` are untouched. Rollback file included. Verified on a throwaway local PostgreSQL 16 (`verify-realpg.sh`: 24 checks pass). Applying it needs a separate exact approval.
4. **Not yet built:** the shared room's display (one identity, one thread, shared likes, exact link under «נכתב ב…», a place-keyed reader). It depends on the room decision with the creative-lab and journeys sessions and on 18א.
5. **Buttons.** Review-tour buttons now use `.r29-btn / .r29-chip` (stream, tours 2–6, community tour rail). Two flagged selectors remain and the baseline was **not** raised: `.rt-chapters button[aria-current]::after` (a 2px underline pseudo-element, not a button look) and `.rt-beads button` (9px aria-hidden pagination dots). Proposed fix for ZURIEL's decision: teach the scanner to skip pseudo-elements and `aria-hidden` indicator dots, or approve a baseline entry of 2 for these files.

## 26. One comment experience: unified room, bar actions, one user journey (24.12.2026, preview only)

**Approval basis:** ZURIEL, 24.12.2026, "protected preview only". No SQL, contract, baseline, merge or production change.

**What exists (branch-only):**
- `UnifiedCommentRoom2029.jsx` + `unifiedCommentRoom2029.css`: the room of every place, modelled on the Community chat: flat rows on hairlines, a quiet action line (like · reply · «נכתב ב…»), replies under a thin line with "N more in the thread", ONE inline composer, Royal buttons (`r29-btn`). No panel, no boxed comment, no coloured edge, semantic tokens only. It writes nothing by itself: a place not enabled for writing (`PLACE_WRITE`) passes no `onSend` and the room says "writing is not open yet".
- `commentContextActions2029.js` (pure): the four actions the one Command Island offers per place: comment · save · share · continue (post, journey, station, cipher, number, book, topic). One id per action; each names its canonical owner (`usePersonalSave2029`, `openBarShare`, the room's composer, the place's own next step).
- Review journey `/community?view=comments` (owner-review build only, lazy): post → journey → station → cipher → number → book → the community, all demonstration data, marked on every room. One shared store: a like, reply or new comment made in a place appears in the community step with «נכתב ב…» and an exact link. `?old=1` on the post step shows the existing `PostComments2029` for side-by-side comparison.
- Bar registration now goes through the shell context (`registerToolDock`, 3 lines in `SystemFrame2029.jsx`), so a place does not import the dock module and the frame chunk count does not grow (shell budget PASS, frameJsFiles 3 → 2 in the preview profile).

**Remnants found in the existing comment systems (audit, nothing changed in files that are not mine):**
| File | Remnant |
|---|---|
| `experience2029/postComments2029.css` `.sod29-post-comments` | a bordered 16px panel around the whole room |
| same, `.sod29-post-comment-list li` | each comment boxed, with a 3px coloured start edge and a nested panel background |
| same, `.sod29-post-comment-verified` | literal hex colours (`#1d9bf0`, `#000`, `#fff`) |
| `community2029/communityDiscussion2029.css` `.discussion-body` | boxed 14px, 3px gold edge |
| `PostComments2029.jsx` | its own «רשום תגובה» button next to the bar's comment action |
| `CipherComments2029.jsx` | reads rows only; "sending is closed" note; no shared room |
Not audited: the journeys room (`journeyComments2029.js`, branch `claude/elegant-newton-yl529r`) — not in this branch.

**Proposal (needs the release manager, not done):** `PostComments2029` and `CipherComments2029` become thin views over `UnifiedCommentRoom2029` (their readers stay), their CSS blocks are removed, and the post page hides its in-page save/share row on mobile while the bar offers the same actions.

**Not verified:** hosted visual (SSO), a real signed-in writer, real canonical save from the bar (demonstration toggle only), CI.

## 27. הקהילה הקיימת נשארת כמו שהיא; המעבר חד־כיווני; תפריט עם סימונים (ZURIEL, 24.12.2026)

- **החלטה.** הצ׳אט והקהילה הקיימת לא משתנים. המעבר הוא רק מהדף החדש אל הצ׳אט, ולא להפך. הכפתור «זרם מלכותי» ועטיפת החזרה הוסרו מדף הצ׳אט. `Community2029Page.jsx` בנתיב ברירת המחדל ו־`community2029.css` זהים ל־`main`.
- **מה הוחזר.** כללי המדיה של הצ׳אט חזרו לערכיהם ב־`main`. המראה המרובע של המדיה נשאר, ממוקד בזרם בלבד (`.t6`). בקובץ ההודעה המשותף (`CommunityLive2029.jsx`) כל התנהגות חדשה מותנית ב־`instance`, שמוגדר רק בזרם. הצ׳אט מצויר כמו קודם.
- **התפריט בדף החדש.** שני אזורים כמו בתפריט הקהילה: «צ׳אט הקהילה» (קישור אל הצ׳אט בכתובת הפשוטה, בלי פרמטר חזרה) ו־«קהילת הרמז» (הדף עצמו). סימון על כל אזור שבו נכנסה הודעה מאז ההסתכלות האחרונה. «צ׳אט הקהילה» סופר הודעות צ׳אט, «קהילת הרמז» סופר כל שאר המקורות. נשמרים רק שני חותמות זמן במכשיר, ללא מידע אישי, ובביקור ראשון אין סימון.
- **רשימת הכותבים.** מי שכותב רק דרך דלתות אחרות (מייל, קבוצות, ערוצים) ראשון, לפי כמות ההודעות; אחריהם מי שכותב גם בצ׳אט.
- **שורת הסטטיסטיקה.** לא נערכה כאן. נמסרה לסשן הסטטיסטיקה, שבדק בקריאה בלבד שהמונה בדף החי קפוא על תמונת המצב מ־31.10 (134,856).
- **לא נבדק.** CI; הפריוויו המתארח (מאחורי כניסת Vercel); פרשנות «התפריט» כתפריט הדף החדש בלבד (סימון בתפריט המשותף של הדף הקלאסי לא נוסף).

## 28. דפי החוקרים והכותבים, שורת גימטריה אחת, וישור צבעים (24.12.2026, בהוראת ZURIEL)

חוזה: Design V2 §14.17 (חופש אמנותי) · `writer_material_home_law` (חומר כותב: בלי מאגר חדש) · `canonical_colors_law` v4 (תפקידים, בלי ערך מקומי) · `graph_privacy_foundation_law` v2. מצב: IMPLEMENTED בענף, פריוויו בלבד. לא נכתב SQL, לא מוזג, לא נפרס לייצור.

**מה נבנה (הרחבה של הקיים, בלי מאגר חדש):**
- דף הכותב (`PublicContributor2029Page`, וגם דף מקורות כמו OPOC) נקרא כחדר מלכותי: הקרקע והלוחות נגזרים מתפקידי החדר הקנוניים (`royalRoomVars` דרך `contributorRoyalVars2029`), בלילה ספיר עמוק וזהב מואר, ביום ובקלף בערכיהם. אין צבע מקומי ואין ערך גיבוי ישן בקובץ החדש.
- "במספרים": ספירות אמיתיות בלבד מתוך החומר שהעמוד כבר מחזיק, ורק כשהספירה שלמה (חלקית נשמטת, לא מוצגת כאפס); התפלגות החומר מאותן ספירות. ההמחשות המתקדמות (לוח, ספירלה, שעון) ממתינות לסשן הסטטיסטיקה.
- "הגילויים האחרונים": כל גימטריה בשורה (`GematriaLine2029`), מהחדשה לישנה, הערך המדויק במדליון והשיטה לצדו; ההיסטוריה המלאה נפתחת ונציירת רק בפתיחה.
- "חיבורים": מספרי הכותב (דפי מספר), נושאים עם כתובת, וקישור לעץ האחד מסונן לכותב. רק קישורים שהחומר מוכיח.
- חיפוש בתוך חומרי הכותב (`?q=`), על השורות שנטענו בלבד, בלי קורא נוסף.
- כניסות: מהזרם, כותב עם שיוך ציבורי מקבל כפתור "הדף של …" ובצד קישור לכיכר החוקרים והכותבים; שורת גימטריה מקשרת לכותב.
- רכיב אחד לשורת גימטריה (`src/components/experience2029/GematriaLine2029.jsx`): זרם הקהילה ודף הכותב משתמשים בו. החילוץ לבית נשלח לסשן העולם (הבעלים של HomeNewGematria2029) כהצעה, ללא נגיעה בקבציו.
- שורות גימטריה בזרם הקהילה נקראות מהקורא של הבית (`readDiscoveryFeed` + `discoveryGroups`, בקשה משותפת), כל רשומה בשורה, בלי כפילות לפי ביטוי·שיטה·ערך; רק אדם עם שם ציבורי, שמו של הבעלים אינו מוצג.

**ישור צבעים:** נסרקו כל מסכי הקהילה המלכותיים (זרם, חדרי הסיור, כיכר החוקרים, דף הכותב, חדר התגובות, חבילה, חלופה מלכותית) בלילה ב־390 וב־1440 לחיפוש משטח חום. נשארו רק משטחים שבאים מהפלטה עצמה (`#211A13`, `#17120E`) ולכן יתוקנו עם #1811 של מנהל השחרורים: ריבועי אווטאר ריקים בכיכר, כרטיס וידאו, שדות קלט. חותם ההיסטוריה (חום מקומי בקובץ משותף לצ׳אט הקלאסי) נדרס רק בתחום המלכותי; קובץ הצ׳אט הקלאסי לא שונה.

**לא נבדק:** טלפון אמיתי, יום וקלף בדפדפן (הערכות נקראות מהפלטה, ללא ערך מקומי), האתר החי, CI.
**הלאה:** מסלול הפרסום האוטומטי של קנדרו ויניב לוי הוא של סשן העולם (`GEMATRIA_INTAKE_METHOD_337_20261224`, הכנה בלבד); בצד התצוגה אין מה לשנות, גימטריה שתפורסם תופיע בזרם מעצמה דרך הקורא של הבית.

## 29. ענף PR נקי לקהילה בלבד (24.12.2026, בהוראת ZURIEL: הכנת PR ובדיקות בלבד)

ענף: `claude/royal-community-337-clean-1798160000`, בסיס `origin/main` cc6b33b52. נבנה מחדש מהענף הישן (`claude/royal-community-hub-337-1797618461`, ראש d42dba9c4), שאליו מוזגו בעבר עבודות מסשן העולם (אוצר המציאות, חדרי העולם, חלונית המספר, הבית, ספרים). הענף הנקי מכיל רק קבצי קהילה, דפי כותבים ושורת הגימטריה המשותפת.

**לא נכלל (נשאר בענף הישן, לא נמחק, ממתין להחלטה):**
- `public-reading-deploy/transport.js` (רשימת המקומות הסגורה לתגובה) ו־`SystemFrame2029.jsx` (`registerToolDock`): בבעלות מנהל השחרורים.
- סקירת מסע התגובות (`CommentsJourneyReview2029`) שתלויה ב־`registerToolDock`; חדר התגובות המאוחד עצמו נכלל.
- כל `src/components/research`, `books2029`, `number2029`, `lib/research` של העולם, שינויי הבית, וטיוטות `docs/reviews` של העולם והקבלה החזותית.

**שלושה קבצים מהיסטוריית ענף העולם שהקהילה תלויה בהם (חפיפה אפשרית, מוזכרת לסשן העולם):** `src/lib/research/worldGroupSource.js` (הודעות קבוצות מוכחות בזרם), `src/lib/research/timeDiscoveries2029.js` ו־`SourceAddition2029.jsx` עם ה־css (תוספת מקור בזרם הקבוצות). `RoyalTourParts2029` משתמש עכשיו ב־`GemValue2029` הקיים, ולא ב־`NumberLink2029` של העולם.

**שיטה חסרה:** שורת הגימטריה אינה מציגה "רגיל" כברירת מחדל. הזרם קורא את ה־`method` הגולמי מ־`latest_groups`; בלעדיו מוצג "לא נרשמה שיטה". בדף הכותב השיטה באה מהקורא הקנוני (`writer_public_material_v1`), שרושם שם שיטה לכל שורה (ללא סיומת = המפתח "רגיל" של המנוע). הקורא המשותף `discovery()` בשורה 117 של `discoveryCenter2029.js` עדיין ממלא "רגיל"; תיקונו הוא של סשן העולם.

**סטטיסטיקות:** ספירה מוצגת רק כשהקריאה שלמה; גימטריות שהן חלון בלבד אינן מוצגות כסכום. החיבור לקוראים הקנוניים של #1808 (`research_findings_v1` החדש) ייעשה אחרי הפעלתו.

**מוכנות לפרסום אוטומטי:** `shachar-kandro` ו־`yaniv-levi` הם כותבים ציבוריים עם slug; גימטריה שלהם שתפורסם ותאומת מופיעה בזרם דרך הפיד בלי שינוי כאן. אין כאן כתיבה, SQL או שינוי דגל.

**לא נבדק:** CI (יורץ ב־PR), פריוויו מתארח מאחורי כניסת Vercel, יום וקלף בדפדפן, טלפון אמיתי.

### 30. Clean-PR corrections after the first CI run (24.12.2026)

- The classic community entry (`CommunityGroupStream2029.jsx`, its stylesheet, `CommunityChatTransition2029Page.jsx`) and the community counter (`CommunityStats2029.jsx`, `communityStats2029.js`) are equal to `main`. The tab-row entry and the counter change stay on the old branch for the statistics and world owners.
- World-side research and SQL files are not part of this request (`research-activity-layers-337-20261224`, `world-classification-337-20261224`, `research-metrics-2029` test equal `main`). The shared findings-list reader (`fetchResearchFindingsListForEntity`) and its proposal directory `research-findings-list-337-20261224` were left out: they overlap `04-findings-list.sql` of the 20A package; owner-first decision is theirs. The tour keeps its snapshot reader.
- The writer page keeps its grouping by number inside the history (`כל היסטוריית הגילויים`).
- Five preview components without an address are recorded in `unreached-decisions.json` for owner decision (not deleted).
