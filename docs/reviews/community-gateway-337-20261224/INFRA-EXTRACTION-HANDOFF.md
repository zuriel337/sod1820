# מסירה למנהל השחרורים — חילוץ תשתית הקהילה (חבילה 18) מענף העיצוב

אישור צוריאל, 24.12.2026: מאשר את פיצול התשתית מהעיצוב. **מנהל השחרורים מכין את ה־PR המצומצם מתוך `main` העדכני.** מאושרים: הכנת PR ובדיקות בלבד. מיזוג, SQL ופריסה — אישור נפרד.
מקור: ענף `claude/royal-community-hub-337-1797618461`, ראש `b948a1330a1fc2c7c9e208363519b6e6e4c7d6e4` (מוזג לתוכו `main` `2331de23d`). 76 קומיטים לא־מיזוג מול `main`; **הענף אינו עיצוב טהור**: הוא נושא גם עבודת העולם (אוצר המציאות, נהר, דף הבית, ספרים) שמוזגה אליו בסבבים קודמים. החילוץ הוא לפי קומיטים וקבצים מהטבלה למטה, לא לפי הענף כולו. כל הסיווג כאן נעשה לפי נושאי קומיטים ורשימות קבצים של כל קומיט, לא לפי הרצה; מי שמכין את ה־PR מאמת בבניית `main`+חילוץ.

## 1. מה נכנס (לפי היכולות שצוריאל פירט)

| יכולת | קומיטים | קבצים עיקריים (לא עיצוב) |
|---|---|---|
| **קוראים משותפים** (זרם קבוצות, מייל, כל ההודעות המוכחות) | `33edd84f6`, `9a92cfc48`, `9667f910b`, `93001d19b`, `5fbf841b5`, `f8570c7cf`, `c1a34d08c`, `7d4f42c5a`, `d340c636b`, `20cc5992a`, `f2eaab413` | `src/lib/community/communityGroupStream2029.js`, `communityStreamLocation2029.js`, `communityWriterActivity.js`, `communityHub2029.js`, `communityDiscussion2029.js`, `src/lib/research/worldGroupSource.js`, `src/lib/publicContinuityReaders2029.js` |
| **קורא רשימת ממצאים לפי מספר** | `f57b309c5` (+ `72eda8156`, `b948a1330`) | `src/lib/research/entityHubProjection.js` (תוספת בלבד: `fetchResearchFindingsListForEntity`), `src/lib/community/communityFindingsList2029.js`, `communityFindingIdentity2029.js` |
| **מניעת כפילויות וזהות הממצאים** | `72eda8156`, `d656361d7`, `f2eaab413` (הוספה ידנית ללא כפילות) | `communityFindingIdentity2029.js` (תאום `fn_research_claim_uid`, מפתח = claim_uid בלבד), `communityFindingsList2029.js` (`cards`: כרטיס = ראיות באותה זהות; אישור לפי ראיה), בדיקות `test/community-findings-list-337.test.mjs` |
| **תשתית חלונית "עכשיו"** | `9667f910b`, `7d3ae579b`, `c458f06d7` (חלקו) | `src/components/experience2029/NowPublications2029.jsx`, `src/lib/nowPublications2029.js`, `communityStreamLocation2029.js`, `src/pages/CommunityChatTransition2029Page.jsx`, `src/components/community2029/CommunityWithStream2029.jsx` |
| **מונה אחד של כל הודעות הקהילה** | `c458f06d7` | `src/components/community2029/CommunityStats2029.jsx`, `src/lib/community/communityStats2029.js` |
| **חיבור למדדי 20א (התפר)** | `f4c1f870e` | `src/lib/community/communityMetricsAdapter2029.js`, `communityMetricsSample2029.js`, `scripts/lib/pulse-shape-check.mjs`, `test/community-metrics-seam-337.test.mjs`. הקורא החי של 20א **טרם הוחל** — התפר נשאר על דגימה/תמונת מצב עד אז |
| **הפרדת פרסומי האתר מתרומות הקהילה** | `28aee38eb`, `d7166c35d` | הלוגיקה (`KINDS`, `kindOf`, `sourceOf`, `communityEntries`) חיה ב־`src/lib/community/communityRoyalTour2029.js`, שהוא קובץ **סיור עיצובי**. **לא חולץ**: החילוץ דורש הרמת הפונקציות לקובץ ניטרלי (ללא תלות בסיור) + בדיקה. אני מכין זאת אם תבקש |
| **אישור לפי ראיה / ליבת זכאות משותפת** | `72eda8156`, `b948a1330` | `supabase/proposed/research-findings-list-337-20261224/01-list-reader.sql` (+rollback, `verify-realpg.sh`) — הצעה בלבד |
| **מקרא קהילה: חיבורי שרשור למקורות/כותבים** | `0caffad15`, `656aaefa4`, `82c670ab5` | `CommunityDiscussion2029.jsx`, `communityDiscussion2029.js`, `CommunityLive2029.jsx` (חלקי), `CipherComments2029.jsx`, `PostCommentComposer2029.jsx`, `PublicSourceCatalog2029.jsx` |

### הצעות SQL (תיקיית `supabase/proposed`; הצעות בלבד — לא מחילים)
`20261219000000_community_group_source_arrivals_v1`, `…0100_community_mail_arrivals_v1` (+CHECKS, ISOLATED_TEST), `…0200_community_like_anchor_v1` (+ISOLATED_TEST), `20261222000000_community_mail_reader_speed`, `20261223000000_community_writer_activity_v1`, `COMMUNITY_PACKAGE_337_ISOLATED_TEST.sql`, `APPLY-BEFORE-DEPLOY.json`, והרוללבקים. **לא להכניס** `research-findings-list-337-20261224/02-finding-identity.sql` כהצעה פעילה: הוא הוחלף (SUPERSEDED).

## 2. מה לא נכנס (עיצוב שטרם אושר, או עבודה של סשן אחר)
- כל סיורי העיצוב והקבלה: `CommunityRoyalTour2029.jsx`, `CommunityRoyalTour3.jsx`, `CommunityTour*`, `RoyalTour*`, `RoyalT3*`, `communityRoyalTour*.css`, `communityRoyalTour3.css`, `communityRoyalTourSnapshot2029.json`, `communityTour2029.js`, `communityRoyal2029.js`, `communityGateway*`, `CommunityRoyalPreview2029.jsx`, `CommunityRoyalFigures2029.jsx`, `CommunitySquare2029.jsx`, `communityTour2029.css`.
- `preview-community-gateway-337/`, `scripts/build-community-royal-snapshot-337.mjs`, `public-reading-deploy/review-admission.js` ו־`transport.js` (מנגנון הפריוויו המוגן; אינו חלק מהתשתית).
- עבודת העולם וצד העיצוב של הבית שמוזגה לענף: אוצר המציאות (`RealityTreasury*`, `realityTreasury2029.js`, `riverWater2029.js`, `treasury*`), `WorldRealm2029.jsx`, `worldRealm2029.js`, `RiverWater*`, `River16*`, `DiscoverySequence2029.jsx`, `TimeWindow2029.jsx`, `SourceAddition2029.jsx`, `timeDiscoveries2029.js`, `src/components/books2029/*`, ו־CSS של הבית (`royalHome337.css`, `homeLiving2029.css` ועוד). סשן העולם בעלים שלהם.
- **`CommunityHub2029.jsx` (תצוגת `view=hub`) — לא להכניס כפי שהוא**: מכיל נתוני דוגמה (`example:*`) שבהם `credit: "צוריאל"` ו"חומר שהכנסתי". זה בניגוד לחוק אי־הצגת שמו בציבור, גם אם הנתיב מוגן בפריוויו. נדרש להסיר/להחליף לפני כל כניסה ל־`main`.
- `docs/…` (README ודוחות הענף) — לפי החלטת מנהל השחרורים.

## 3. אי־השמטה: יכולות שכבר נבנו ואסור שייפלו בחילוץ
בדיקות הרגרסיה שחייבות לעבור על `main`+חילוץ: `test/community-group-stream-337.test.mjs`, `community-discussion-337.test.mjs`, `community-hub-337.test.mjs`, `community-stats-337.test.mjs`, `community-sql-package-337.test.mjs`, `community-metrics-seam-337.test.mjs`, `community-findings-list-337.test.mjs`, `home-now-unified-2029.test.mjs`, `public-reading-protected-review.test.mjs` (רק אם נוגעים בקבצי הפריוויו), וכן `scripts/run-community-package-337-sql-test.sh` (מסד מבודד) ו־`verify-realpg.sh` (דורש `P20A_DIR` לחבילת 20א).
הרצה מקומית אחרונה בראש `b948a1330`: `node --test test/community-*.test.mjs test/shown-gematria-window-337.test.mjs` → 221 עוברות. בנייה: `npm run build` מלא **לא** הורצה על הענף; שער מעטפת עבר בבניית הפריוויו בלבד.

## 4. תלויות וחוקים שנשמרים
- **20א המתוקנת:** רשימת הממצאים תלויה ב־`fn_research_open_findings_v1` וב־`fn_research_claim_uid` (חבילת 20א, ראש `d97549539`, טרם הוחלה). `01-list-reader.sql` אינו מחיל כלום עד אישור SQL נפרד של צוריאל אחרי השלמת 20א. עד אז הקורא נופל חזרה לקורא הישן (`via:"rows"`), בכוונה.
- **חוק אי־הצגת שמו של צוריאל בציבור:** מנהל השחרורים הרחיב את `src/lib/publicIdentity.js` ב־#1804 והעביר דרכו את הקוראים המשותפים. החפיפה איתי: `CommunityLive2029.jsx`, `communityGroupStream2029.js`, `publicContinuityReaders2029.js`, `entityHubProjection.js`, `worldGroupSource.js`, `HomeLiving2029.jsx`, `royalHome337.css`. **אם #1804 נכנס קודם — לקחת את שני הצדדים**; בדיקת הרגרסיה שלו תיפול אם שורה אבדה. ממצא פתוח אחד: נתוני הדוגמה ב־`CommunityHub2029.jsx` (סעיף 2).
- **רענון אוטומטי:** לא זיהיתי בענף הזה מנגנון רענון אוטומטי רוחבי נפרד שנוסף על ידי הקהילה. נמצאו רק `refreshToken` בשרשורי `CommunityLive2029.jsx` (קיים ב־main) והמונה `readNewMessageCount` (`c458f06d7`). אם צוריאל מתכוון למנגנון אחר — הוא לא בענף הזה, ושמו/מיקומו נדרשים ממנו.
- **גבולות:** אין שינוי בדגלי חוקרים, ב־`lock_name_reading`, במכסות, בהרשאות. "מאומת" בחותם החוקר הוא `contributors.trusted`, וקנוניות השדה טרם אומתה — **לא חלק מהחילוץ** (עיצוב בלבד).
