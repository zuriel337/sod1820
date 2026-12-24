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
2. **רשימת ממצאים למספר (רמז אוטומטי):** הרחבת `community_tree_hints_by_number` עצמה, כך שתקרא גם מ־`research_objects`, עם עמודת `basis` (`manual_hint` או `approved_finding`). תנאים מחייבים: `status` ב־approved או canonical; `privacy_scope=public` ולא `person_only`; מקור פתוח (הודעה live ובתוקף, או פוסט ותמונה שמוצגים), כי `privacy_scope` לבדו אינו מספיק; ושילוב בעץ (`promoted_node_id`) רק אם ZURIEL רוצה שרמז ייגזר גם משילוב. זה קורא SQL עם בדיקת פרטיות ואישור משלו; הכפילות מול הרמז הידני ומול הספירה אינה נפתרת בחבילה 20א ודורשת כלל בקורא עצמו.
   - **עובדות לשיקול (24.12):** 371 מספרים עם ממצא מאושר וציבורי; רק ל־265 מהם יש שילוב בעץ. למספר 1237 יש ממצא מאושר ציבורי אחד ואף אחד אינו משולב בעץ. תנאי "משולב בעץ" ישאיר מספרים רבים ללא רמז, ובהם 1237.
   - **הבחנה:** אישור מחקרי, פרסום ציבורי ושילוב בעץ נשארים שלושה מצבים נפרדים, ורמז לא מחליף אף אחד מהם.

### ב. הקורא הרחב לקבוצות (`community_group_source_arrivals_v1`) לפני אישור SQL
- **מה חסר היום:** הפונקציה לא קיימת במסד (PGRST202); הקהילה נופלת ל־`world_group_source_arrivals_v2` שמקבל ארבעה כותבים בלבד.
- **מה ייפתח (ספירת שורות בלבד, ללא קריאת תוכן, 24.12):** 197 הודעות: gilui-yomi 89 (73 לא מאומתות ו־16 מאומתות), torat-haremez 108 (101 ו־7). ב־30 הימים האחרונים: 10 מהגילוי היומי, 61 מתורת הרמז. ki-la-hamelucha-gematria: 0.
- **הגנות בהצעה:** קבוצת מקור מותרת ומופעלת בלבד (`@g.us`, לא `__ALL__`); הוכחת מקור קיימת והודעה לא מוחזקת; `group_source_intake_public` נדרש; טקסט בלבד; קישורים, דוא״ל ומספרי טלפון מוחלפים; הודעות מקשר הזמנה, כרטיס איש קשר ומציין מדיה ריק נשמטות; כותב עם פרופיל פרטי, נעול, לא פעיל או ממוזג מוחרג, גם כשההוכחה לא אומתה; הארבעה הקיימים לא כפולים; `world_feed=false` שומר שעכשיו והעולם מתעלמים משורות אלה.
- **שאלות להכרעה לפני אישור:** האם להציג הודעות של כותב לא מאומת בשם (בהצעה: ללא שם); ו"תעודת הזהות" של כל קבוצה שנכנסת.

### ג. הבחנת המקורות בפריוויו
`kindOf`: **פרסום האתר** (פוסט, אור הגאולה, עדכוני האתר, סוד החשמל, זרם המציאות), **תרומה** (קבוצות, מכתבים, חוקרים, צפנים, שיחה), **בעץ האחד** (התכנסות). זרם הקהילה, כיכר החוקרים ודפי החוקרים מציגים תרומות ומקומות בעץ בלבד; פרסומי האתר אינם נכנסים ואינם נספרים כתרומה. חלונית עכשיו (חזית הבית) מאחדת הכול ומסמנת "פרסום האתר". לחצן "פרסומי האתר בזרם" בשורת "חלופות" מציג אותם מסומנים להשוואה. הקרדיט והקשר למקור של פוסט שמבוסס על גילוי חוקר: לא קיימים בשורות הקפואות; פער פתוח, לא נבנה מנגנון.
