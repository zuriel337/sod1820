# הכנת עולם, היכל וצבי לעץ אחד · 1.12.2026

בסיס ההכנה `e66e792e69a82973c6d42496b190c705c6b6700d`. המיפוי מיועד לביקורת. שני ענפים מוצעים למחיקה בכפוף לאישור נפרד ובדיקה חוזרת של הראש.

## זיהוי המשטח

[הפריוויו שנמצא בענף העולם המקורי](https://sod1820-ox4x8e08g-sod1820-s-projects.vercel.app/world) שויך ב־Vercel ל־`7e2c2a3213165a62d41266afea825233eee5df1e`. בראש זה קיימים סיפור המטוס, העיגול, האינדקס והניווט המאוחד. `6cc9dce6` חיבר לעולם את העיגול, האינדקס והמעבר להיכל. ב־1.12 אישר בעל האתר במפורש שזה העולם שבחר לפי הפריוויו הזה. ראש הענף נבדק שוב מול GitHub.

[מסירת האטלס](https://github.com/zuriel337/sod1820/blob/cf42ab8aac5f06cb6d98e20c2351b4496c5f547c/review/atlas337/handoff/HANDOFF.md) מיועדת לבחירת רכיבים. חוזרים לקוראי המוצר ולא מעבירים את שרת ההדגמה, קטלוג המנהל או גיבויי הפריוויו לציבור. [מסירת ההיכל וצבי](https://github.com/zuriel337/sod1820/blob/253c1fa9eebf3cf17f8d23a5ffa33e052cbf0d77/docs/reviews/heichal-one-tree-337-20261130.md) משמרת מקורות, הופעות ומדיה ואת הגנת הממצאים הפרטיים. ה־SQL המוצע ל־11 הודעות והתלויות של 52 ממצאים פרטיים כפוף להכרעה נפרדת.

## פרטיות לפני קבלת העולם הציבורי

במקור הנבחר `WorldCorpusReview2029.jsx` מייבא את `worldIntakeReviewStates.json` לשם הצגה וסינון לפי שלב. הקובץ מכיל מזהי הודעות ומצב קליטה מספרי. בהצלבה בקריאה בלבד ב־1.12 נמצאו כל 1,361 המזהים ב־`channel_updates`. לפי התנאי של מדיניות `cu_public_read`, 1,267 היו בעלי סטטוס חי ותוקף מתאים. 94 לא עמדו בתנאי זה. הספירה מתארת את הזכאות דרך הטבלה במועד הבדיקה. היא אינה קובעת שאותה הודעה מעולם לא פורסמה דרך מקור מורשה אחר.

במועמד המאוחד יש לשמר את מסנן השלבים באמצעות נתונים הנלווים למקורות שקורא השרת הקיים התיר בפועל. קובץ מצבים מלא ברכיב הדפדפן ועותק סטטי שסונן פעם אחת אינם מתאימים לשינויי זכאות או לפקיעת תוקף. בדיקת הקבלה תבדוק גם את תוצר הבנייה הציבורי וגם את תגובת הקורא אחרי שלילת זכאות. גופי הודעות ומזהי הרשומות לא הועתקו למסירה.

## קבלת המועמד המאוחד בענף

עיצוב העולם נלקח מ־`7e2c2a3213165a62d41266afea825233eee5df1e`. עמוד העולם, גיליון העיצוב שלו, העיגול, כרטיס העיגול וסיפור המטוס זהים בקבצי המקור. ממועמד צבי `04e9f3c0bf56f62203fa5486b287057ec7d8568f` הועברו קוראי הממצאים, הקשרים, המדיה והופעות המקור. הקוד משתמש בהקשר המחקר ובשער התפקיד הקיימים. תצלום מצבי הקליטה מעובד בשרת מאחורי קורא הכותב הציבורי ומוחזר רק עבור הודעות חיות, בתוקף ובבעלות החוקר. מיפוי כפילויות המדיה בדפדפן מכיל טביעות אימות במקום כתובות קבצים ומזהי הודעות. בבדיקה עם מסירת הקורפוס, 52 הופעות התכנסו ל־24 כרטיסי תמונה וכל 52 ההופעות נשמרו. החלפת קובץ באחת ההופעות הוסיפה כרטיס נפרד.

ב־Chromium מבודד ברוחב 390 ו־1440 נבדקו אורח, חבר ומנהל, מול תגובות רשת סינתטיות. בכל ששת התרחישים נפתחו העיגול, חוקרים ומקורות, החומר של צבי, רשימת הממצאים וממצא מסוים. למנהל נפתח אותו מזהה בהיכל. אצל אורח וחבר הכפתור הוסתר וכניסה ישירה להיכל החזירה לממצאים הציבוריים. תפקיד הבדיקה היה סינתטי וטרם אומתה כניסת חשבון מנהל בפריוויו מתארח. 112 בדיקות ממוקדות עברו, וכך גם בדיקת עדכניות מפת הפעולות, שער המעטפת ובניית פרופיל הקריאה הרדום. שער הענף לפריוויו משתמש בשם המדויק ובאימות המקור הקיים. יצירת הפריוויו מוגשת לאישור נפרד.

שני צילומי האורח הופקו מן הקוד בקומיט המכיל אותם, עם נתוני בדיקה, במצב לילה וברוחב 390. [העיגול](orbit-mobile.png) · [פתיחת ממצא](finding-mobile.png)

## בדיקת שילוב וסדר שחרור

בניסיון שילוב מלא מול הבסיס נרשמו 12 נתיבי התנגשות לעולם ו־9 להיכל. ענף העולם כולל גם רענון היסטורי של 113 קבצים. המועמד צריך להעביר רק את הדלתא המאושרת. בין השינויים המאוחרים בעולם לבין ענף ההיכל יש 16 קבצים משותפים, בהם קוראי מקורות צבי, עמוד העולם ועמוד ההיכל. יש לשמר את מעטפת המהירות והמסירה החזותית שכבר ב־main.

הכניסה באמצעות VITE_HEICHAL_REVIEW מאמתת תפקיד בפריוויו. נדרשת קבלה נפרדת בפרופיל הציבורי: כניסה מתפריט קבוע במחשב ובנייד למנהל מאומת, וחסימה בממשק ובקריאות הנתונים לאורח ולחבר, גם בקישור ישיר ובמעבר בין חשבונות. הקבלה כוללת קריאת עולם כאורח, הפעלת סיפור המטוס, עיון בנושא, חוקר, מספר, ממצא ומדיה, וחזרה לאותה הופעה. אין להקדים את מפקד הצפנים של #1619 או את שאילתות שיוך צבי.

ההכנה והבדיקות המבודדות יכולות להקדים את חלון המדידה. שחרור העולם מעל הבסיס המשותף ייבדק לאחר #1621, שתי הקבלות ו־#1622. חפיפת קבצים נמדדה, בין השאר, בקורא contributorFindingsProjection. בעת המסירה מחשבים מחדש מול main בפועל ושומרים על חלון Claude, המניפסט ונקודת החזרה שלו.

## ענפים למחיקה באישור בלבד

| ענף | ראש מדויק לשחזור | נקודת עיגון קבועה |
|---|---|---|
| `claude/world-source-depth-slice` | `7e86dacda0b8574d7338d8116c43d77e2373fbc0` | אב קדמון של `e66e792e69a82973c6d42496b190c705c6b6700d` |
| `gpt/world-golden-connected-live-v1` | `49ebb4914dd2a9714463066cc7ed35d72d227c49` | אב קדמון של `e66e792e69a82973c6d42496b190c705c6b6700d` |

בדיקת הקדם למחיקה תחזור על השוואת הראש, היעדר PR פתוח, הגנת הענף, תלות פריוויו ובעלות. שחזור שם הענף מתבצע ביצירתו מחדש בראש הרשום. ענפי ההיכל וצבי ההיסטוריים שנכללים ב־main נשמרים מחוץ לרשימת המחיקה המצומצמת.

## מלאי ענפים מדויק

נבדקו 1,697 ראשי GitHub. ל־125 שמות יש קשר מילולי לעולם, אטלס, היכל, צבי, עיגול, טיסה או העץ האחד. בנוסף נבדקו כל הראשיים לפי נתיבי החתימה של העיגול ושל מסירת האטלס ולפי צאצאות מהקומיטים המייצגים. לא נמצאו ענפים נוספים באותן חתימות. ענפים מקומיים מסשנים אחרים וגרסאות ששינו שם וגם מבנה אינם מזוהים בוודאות כך. בעמודת הקבצים מוצגת דגימה של עד שלושה נתיבי מוצר שהשתנו מאז האב המשותף עם main; זוהי ראיה להמשך, לא הוכחת כפילות.

| ענף | ראש | החלטה | קבצים בדלתא |
|---|---|---|---|
| `claude/2029-unified-review-5107-heichal-20261021` | `5f2ba3e8d950f0c98a12802ac39c4a0cb6e23d56` | שימור · מחוץ להרכבה | `src/components/heichal/HeichalDomainGates.jsx`, `src/components/heichal/HeichalEntryExamples.jsx`, `src/components/heichal/HeichalGuidedFirstStep.jsx` |
| `claude/community-calculator-atlas-menu-rx9z6k` | `888d57ffe0fc472d4973b4a5ee8cbca56bf1c116` | שימור · מחוץ להרכבה | `src/components/layout/Navbar.jsx`, `src/pages/CommunityCalculatorPage.jsx` |
| `claude/els-atlas-bridge-h5k9ww` | `5f61250a0f10cdd1afd89a803e3029fca7233f22` | שימור · מחוץ להרכבה |  |
| `claude/heichal-entry-stage2-20261020` | `37978247728369689484c5e6412a38956881846b` | שימור · מחוץ להרכבה | `src/components/heichal/HeichalDomainGates.jsx`, `src/components/heichal/HeichalEntryExamples.jsx`, `src/components/heichal/HeichalGuidedFirstStep.jsx` |
| `claude/heichal-gematria-capability-hook-v1` | `29e1029522100298846e94b6f24d90973c87aaf0` | היסטורי בתוך main |  |
| `claude/heichal-gematria-opening-ui-wiring-v1` | `db49af6b4540f6978f0592abbd8b9b1e707b993a` | היסטורי בתוך main |  |
| `claude/heichal-intent-first-stage1-20261020` | `dbcf50c4e25fc14198a55f5e9283521800f39579` | שימור · מחוץ להרכבה | `src/components/heichal/HeichalGuidedFirstStep.jsx`, `src/components/heichal/HeichalIntentUnderstanding.jsx`, `src/components/heichal/heichalIntentUnderstanding.css` |
| `claude/posts-system-world-perf-isolation-69xzly` | `abcfcba33a7348b35a646d3d8dcb602e47790bc4` | שימור · מחוץ להרכבה | `src/components/research/WorldFlightStory2029.jsx`, `src/lib/earlyWorld.js`, `src/lib/research/worldAllResearchProjection.js` |
| `claude/world-map-ui-shell-4m921y` | `d791f8cf31338bf7574ca38c5b449ae873bdbd1e` | שימור · מחוץ להרכבה | `api/world-corpus-triage-audit.js`, `api/world-finding-medium-match-continuation.js`, `api/world-finding-review.js` |
| `claude/world-return-exact-20261128` | `942d284014a58829ea72a58b62ce2845046bd4c4` | שימור PR 1595 | `src/components/research/WorldPublicUpdates2029.jsx`, `src/pages/World2029Page.jsx` |
| `claude/world-source-depth-slice` | `7e86dacda0b8574d7338d8116c43d77e2373fbc0` | מועמד למחיקה |  |
| `claude/zvi-full-corpus-dossier` | `796b3a3d62d63dffb5808d321f012a948e182725` | היסטורי בתוך main |  |
| `claude/zvi-human-gate-workflow` | `40ac430db247f8af28758460a1ebd452b9cb358e` | היסטורי בתוך main |  |
| `claude/zvi-image-ocr-pilot` | `58f8d93c789ef684e8e4bb6065ebcdf8e6d76b34` | היסטורי בתוך main |  |
| `codex/ahavat-parasha-letter-atlas-20261029` | `faf91d0b867bc4ea6e9e2b7d468378071569cb77` | שימור · מחוץ להרכבה | `api/world-finding-review.js`, `api/world-finding-triage-snapshot.js`, `src/components/books2029/AhavatParashaLetterAtlas2029.jsx` |
| `codex/atlas337-world-handoff` | `cf42ab8aac5f06cb6d98e20c2351b4496c5f547c` | שימור מסירת רכיבים |  |
| `codex/els-s5-one-tree-337` | `00f89891b4ff7cf70b726f1da900082acce89742` | שימור · מחוץ להרכבה | `src/components/number2029/NumberLivingWorld2029.jsx`, `src/components/research/WorldKnowledgeTypes2029.jsx`, `src/lib/research/worldKnowledgeContentProjection.js` |
| `codex/heichal-one-tree-337` | `253c1fa9eebf3cf17f8d23a5ffa33e052cbf0d77` | שימור מסירת היכל וצבי | `src/components/heichal/HeichalFindingAction2029.jsx`, `src/components/heichal/HeichalPreviewTools2029.jsx`, `src/components/heichal/HeichalTreeEvidence2029.jsx` |
| `codex/shared-executor-preflight-v1` | `39230b9cbbff9d0459845ce667cf104b218ec718` | שימור · מחוץ להרכבה |  |
| `codex/sod1820-beit-midrash-world-projections-20261022` | `c7ca4571407790a1f9e6864b5ec750699a04d27c` | שימור · מחוץ להרכבה | `api/world-finding-review.js`, `api/world-finding-triage-snapshot.js`, `src/components/research/WorldAllResearchTable.jsx` |
| `codex/world-beit-midrash-final-integration-20261023` | `bcdb4f43b1f3be3113da61498bba261156931142` | שימור · מחוץ להרכבה | `api/world-finding-review.js`, `api/world-finding-triage-snapshot.js`, `src/components/number2029/NumberLivingWorld2029.jsx` |
| `codex/world-beit-midrash-reader-integration-20261023` | `97ae6547c4b8f66e8044359acee8766a0ebe9fc8` | שימור · מחוץ להרכבה | `api/world-finding-review.js`, `api/world-finding-triage-snapshot.js`, `src/components/number2029/NumberLivingWorld2029.jsx` |
| `codex/world-bennett-integration-review` | `e10e5956d368a343ead578a9d1d7fa4e9be73710` | שימור PR 1478 | `src/pages/World2029Page.jsx` |
| `codex/world-source-home-stream-2029-v1` | `ef086b8e4e7b9876d8f0d692661f1ae124628423` | שימור · מחוץ להרכבה | `src/lib/research/worldDiscoveryStream.js`, `src/lib/research/worldDiscoveryStream.test.js`, `src/lib/research/worldGroupSource.js` |
| `gpt/2029-central-els-hint-media-world-integration-20261026` | `cf843c2a1abbbc4d46bc96e69accba2ffef6545b` | שימור · מחוץ להרכבה | `api/world-corpus-triage-audit.js`, `api/world-finding-medium-match-continuation.js`, `api/world-finding-review.js` |
| `gpt/2029-central-world-fast-reader-integration-20261024` | `09d3dbb1fe149aa41377ec87b81849b4bd271e37` | שימור · מחוץ להרכבה | `api/world-finding-review.js`, `api/world-finding-triage-snapshot.js`, `src/components/number2029/NumberLivingWorld2029.jsx` |
| `gpt/2029-central-world-public-copy-integration-20261026` | `662a4d9fa73750ac14a93a0c96cd7cd4c5285b85` | שימור · מחוץ להרכבה | `api/world-finding-review.js`, `api/world-finding-triage-snapshot.js`, `src/components/number2029/NumberLivingWorld2029.jsx` |
| `gpt/2029-central-world-writings-integration-20261026` | `728c24124ded67e56acef970192183e9eb33aebd` | שימור · מחוץ להרכבה | `api/world-finding-review.js`, `api/world-finding-triage-snapshot.js`, `src/components/number2029/NumberLivingWorld2029.jsx` |
| `gpt/2029-central-writer-world-focus-20261025` | `c121dab3badb9297ab3abdbfe88d35189cfa1285` | שימור · מחוץ להרכבה | `api/world-finding-review.js`, `api/world-finding-triage-snapshot.js`, `src/components/number2029/NumberLivingWorld2029.jsx` |
| `gpt/2029-central-zvi-public-material-20261029` | `91eb33f354c555abac09f49c058616cd4568968a` | שימור · מחוץ להרכבה | `api/world-corpus-triage-audit.js`, `api/world-finding-medium-match-continuation.js`, `api/world-finding-review.js` |
| `gpt/2029-central-zvi-research-experience-20261029` | `d2190811cdd87be2581425228ac9b339a2b22d4b` | שימור · מחוץ להרכבה | `api/world-corpus-triage-audit.js`, `api/world-finding-medium-match-continuation.js`, `api/world-finding-review.js` |
| `gpt/2029-central-zvi-world-source-tree-20261030` | `500710e6301d4a3029e3db79067fd7fb80e12a7f` | שימור · מחוץ להרכבה | `api/world-corpus-triage-audit.js`, `api/world-finding-medium-match-continuation.js`, `api/world-finding-review.js` |
| `gpt/2029-one-tree-unified-findings-contract-20261030` | `ca49279f3162210d48ae7203d7d3a77e45db06de` | שימור · מחוץ להרכבה | `api/world-corpus-triage-audit.js`, `api/world-finding-medium-match-continuation.js`, `api/world-finding-review.js` |
| `gpt/2029-public-world-number-acceptance-20261101` | `be8f86ad55dfbc625d218a5917a97c260331c27b` | שימור · מחוץ להרכבה | `api/world-corpus-triage-audit.js`, `api/world-finding-medium-match-continuation.js`, `api/world-finding-review.js` |
| `gpt/2029-public-world-number-evidence-20261101` | `f4629f7ed7bc3d5e7e912c01bbe6adb20e5f8397` | שימור · מחוץ להרכבה | `api/world-corpus-triage-audit.js`, `api/world-finding-medium-match-continuation.js`, `api/world-finding-review.js` |
| `gpt/2029-world-beit-midrash-deeplink-preview-20261023` | `ade2329ebbae4d524df6d34afacc0fa060f3f73b` | שימור · מחוץ להרכבה | `api/world-finding-review.js`, `api/world-finding-triage-snapshot.js`, `src/components/number2029/NumberLivingWorld2029.jsx` |
| `gpt/2029-world-beit-midrash-main-integration-20261023` | `f4dc19231c279b79ac2302ea227b434cd0cc6463` | שימור · מחוץ להרכבה | `api/world-finding-review.js`, `api/world-finding-triage-snapshot.js`, `src/components/number2029/NumberLivingWorld2029.jsx` |
| `gpt/2029-world-local-changes-preservation-20261031` | `5d9c81f0a8fac7f8916a8c1d71358d8eda6a03a3` | שימור · מחוץ להרכבה | `api/world-corpus-triage-audit.js`, `api/world-finding-medium-match-continuation.js`, `api/world-finding-review.js` |
| `gpt/2029-world-one-tree-sources-20261101` | `b2f18b366bc80628a5b83a7749a49f355caee0a9` | שימור · מחוץ להרכבה | `api/world-corpus-triage-audit.js`, `api/world-finding-medium-match-continuation.js`, `api/world-finding-review.js` |
| `gpt/alon-5119-one-tree-units-shaul-david-20261020` | `9ab71010b4c135d035c78daf3e351ae310ef152e` | שימור · מחוץ להרכבה | `src/components/research/WorldFlightStory2029.jsx`, `src/components/research/WorldSourceConnections.jsx`, `src/lib/research/worldAllResearchProjection.js` |
| `gpt/coordination-preflight-ack-20261014` | `e07667027d96f68e01e2af88836bbfa674f56fec` | שימור · מחוץ להרכבה |  |
| `gpt/elections-world-seed-integration-20261030` | `d52ff6b834fbbaf69d2fa79177750c4bdf73c2ad` | שימור · מחוץ להרכבה | `api/world-corpus-triage-audit.js`, `api/world-finding-medium-match-continuation.js`, `api/world-finding-review.js` |
| `gpt/g3-2029-convergence-ranking-zvi-full-pass-v1` | `af92086269bfd6c2053d4cb386d502c7e7f1ca7c` | שימור · מחוץ להרכבה | `src/components/research/WorldConvergenceCatalog.jsx`, `src/lib/research/worldContextualProminence.js`, `src/lib/research/worldConvergenceCatalog.js` |
| `gpt/g3-f-follow-identity-one-tree-v1` | `6a53c61177853654287a4a2e74c371ea49e2033d` | שימור · מחוץ להרכבה | `src/components/EmailVerify.jsx`, `src/components/WatchButton.jsx`, `src/lib/emailVerificationIntent.js` |
| `gpt/g3-golden-1237-number-world-v1` | `5948720dc82db6c0850a449bd13ce495d3122fd5` | שימור · מחוץ להרכבה | `src/components/entity/EntityHubGoldenControls.jsx`, `src/components/number/NumberCoreMaster2029.jsx`, `src/pages/EntityHubPreviewPage.jsx` |
| `gpt/g3-wa-channels-to-world-2029-v1` | `40d2985a60bff8c0170c45e15686b08b6fc6e7cd` | שימור · מחוץ להרכבה | `supabase/functions/wa-channel-ingest/index.ts`, `supabase/functions/wa-channel-research-intake/index.ts` |
| `gpt/g3-wa-channels-to-world-2029-v1-r2` | `37f733e0283bd012664e4bdf40a4615678eb0fa8` | שימור · מחוץ להרכבה | `supabase/functions/wa-channel-ingest/index.ts`, `supabase/functions/wa-channel-research-intake/index.ts` |
| `gpt/g3-world-contextual-prominence-v1` | `9289e9d14bcf84b3cef7d55cd9dc9b60d045d70d` | שימור · מחוץ להרכבה | `src/lib/research/world2029Presentation.js`, `src/lib/research/worldContextualProminence.js`, `src/lib/research/worldProminenceInputs.js` |
| `gpt/g3-world-contextual-prominence-v1-main` | `a4a67faba52dc383dbd68032ded8ecc998d27c78` | שימור · מחוץ להרכבה | `src/lib/research/world2029Presentation.js`, `src/lib/research/worldContextualProminence.js`, `src/lib/research/worldProminenceInputs.js` |
| `gpt/g3-world-convergence-catalog-ranking-2029-v1` | `e81472e7a78f2900c9d28224cfa3c3c3b57eb0ec` | שימור · מחוץ להרכבה | `src/components/research/WorldConvergenceIndex2029.jsx`, `src/lib/research/worldConvergenceIndex2029.js`, `src/pages/World2029Page.jsx` |
| `gpt/g3-world-golden-visual-v1` | `a2dac791187031b7cb0a0f6c23c6893c579e7d36` | שימור · מחוץ להרכבה | `src/pages/World2029Experience.jsx`, `src/pages/World2029Page.jsx`, `src/pages/world-system-frame.css` |
| `gpt/g3-zvi-topic-source-golden-pilot-v1` | `cb22529aef13d476c76c0d29916c899739c78a61` | שימור · מחוץ להרכבה | `src/components/research/TopicSourceResearchPilot.jsx`, `src/lib/research/topicSourceResearchProjection.js`, `src/pages/Topic2029Page.jsx` |
| `gpt/heichal-2029-numeric-research-operators-v1` | `5a82bc3eec84fdbe5f4815824d8e8830f4f2ffe7` | שימור · מחוץ להרכבה | `src/pages/Heichal2029Page.jsx` |
| `gpt/heichal-guided-decoding-stage1-20261020` | `dd29f84b5c18aec3fcfbd1a0c9d11873f8f2e369` | שימור · מחוץ להרכבה | `src/components/heichal/HeichalGuidedFirstStep.jsx`, `src/lib/research/heichalFirstDecodingPlan.js`, `src/pages/Heichal2029Page.jsx` |
| `gpt/home-world-series-projection-20261023` | `780db978a9dce428aef31d9b68cf5437170b1677` | שימור · מחוץ להרכבה | `api/world-finding-review.js`, `api/world-finding-triage-snapshot.js`, `src/components/number2029/NumberLivingWorld2029.jsx` |
| `gpt/one-tree-projector-world-integration-v1` | `e57da1a5aa8f31e557aa0b838021813e650e50cb` | שימור · מחוץ להרכבה | `src/components/number2029/NumberLivingWorld2029.jsx`, `src/lib/research/worldResearchControl.js`, `src/pages/World2029Page.jsx` |
| `gpt/one-tree-research-facets-v1` | `5fc50ef377b28553b7e1a17a3a2e3a31fa5ec49c` | שימור · מחוץ להרכבה | `src/lib/research/researchObjectFinding.js` |
| `gpt/perf-world-reentry-20261015` | `a1f7cd0b08674daf89c98a666fc9676efca80998` | שימור · מחוץ להרכבה | `src/components/research/WorldFlightStory2029.jsx`, `src/components/research/WorldSourceConnections.jsx`, `src/lib/research/worldAllResearchProjection.js` |
| `gpt/perf-world-story-opening-split-20261018` | `731db35a1db1c11728f07023e1a8c1bb8e4d3585` | שימור · מחוץ להרכבה | `src/components/research/WorldFlightStory2029.jsx`, `src/components/research/WorldSourceConnections.jsx`, `src/lib/research/worldAllResearchProjection.js` |
| `gpt/roadmap-source-world-gate-placement-v1` | `125db2308b6d621fc06857e6638fdc2765286114` | שימור · מחוץ להרכבה |  |
| `gpt/siteflags-inflight-20261013` | `3ffb7fea4e1d905ec8024b5231bdf7453d590ca6` | שימור · מחוץ להרכבה | `src/lib/supabase.js` |
| `gpt/spatial-v2-zvi-expansion` | `b4b45af3a149b3541899f23bb3e458993ea7c2ec` | שימור · מחוץ להרכבה | `src/lib/spatialModels.js`, `src/lib/spatialModels.test.js` |
| `gpt/world-2029-direct-number-goldens-v1` | `271545c4888374dc549aa58d5cf4d21ab237215a` | שימור · מחוץ להרכבה | `src/pages/World2029Page.jsx` |
| `gpt/world-2029-discovery-goldens-v1` | `0a5242b247ac776c022599673be9211d8fb7b945` | שימור · מחוץ להרכבה | `src/pages/World2029Page.jsx`, `src/pages/world2029-human.css` |
| `gpt/world-approved-actions-reconciliation-20261028` | `a8be83f3f5d02224a22df9922a6cc3cf3e92071a` | שימור · מחוץ להרכבה | `api/world-corpus-triage-audit.js`, `api/world-finding-medium-match-continuation.js`, `api/world-finding-review.js` |
| `gpt/world-beit-canonical-icons-20261023` | `fe7c9fa4828779e1b5703fd805d49708aff4d6aa` | שימור · מחוץ להרכבה | `api/world-finding-review.js`, `api/world-finding-triage-snapshot.js`, `src/components/number2029/NumberLivingWorld2029.jsx` |
| `gpt/world-beit-midrash-preview-integration-20261023` | `7c6e9bc7cd8363dc84169d6a269ca38a96e7dcec` | שימור · מחוץ להרכבה | `api/world-finding-review.js`, `api/world-finding-triage-snapshot.js`, `src/components/number2029/NumberLivingWorld2029.jsx` |
| `gpt/world-beit-reader-integration-20261023` | `60c181273b3a4f139080120c81f84667d698a707` | שימור · מחוץ להרכבה | `api/world-finding-review.js`, `api/world-finding-triage-snapshot.js`, `src/components/research/WorldAllResearchTable.jsx` |
| `gpt/world-bilingual-dates-20261022` | `bc3f2605ef237779674a804f145512d1c65e02a6` | שימור · מחוץ להרכבה | `src/components/research/WorldAllResearchTable.jsx`, `src/components/research/WorldConvergenceLens.jsx`, `src/components/research/WorldFlightStory2029.jsx` |
| `gpt/world-canonical-public-copy-updates-20261026` | `662a4d9fa73750ac14a93a0c96cd7cd4c5285b85` | שימור · מחוץ להרכבה | `api/world-finding-review.js`, `api/world-finding-triage-snapshot.js`, `src/components/number2029/NumberLivingWorld2029.jsx` |
| `gpt/world-claim-coverage-review-20261026` | `c427e237e0ccfc7d24d0f2b342091d0be014e248` | שימור · מחוץ להרכבה | `api/world-corpus-triage-audit.js`, `api/world-finding-medium-match-continuation.js`, `api/world-finding-review.js` |
| `gpt/world-command-room-v1-blueprint` | `50525313e827aaafbdebde5eea8e36fa0fd47264` | שימור · מחוץ להרכבה |  |
| `gpt/world-compact-source-review-20261026` | `93ec6dafc0fba52bb551b0f0ea02d754515aacd8` | שימור · מחוץ להרכבה | `api/world-corpus-triage-audit.js`, `api/world-finding-medium-match-continuation.js`, `api/world-finding-review.js` |
| `gpt/world-compound-provenance-20261026` | `b9c25844a5098513f5d2247d5ea24ec863fc1b29` | שימור · מחוץ להרכבה | `api/world-corpus-triage-audit.js`, `api/world-finding-medium-match-continuation.js`, `api/world-finding-review.js` |
| `gpt/world-constants-approved-live-20261023` | `3a0bf143ca242ef8c8f465f54b29b290f0117f6f` | שימור · מחוץ להרכבה | `api/world-finding-review.js`, `api/world-finding-triage-snapshot.js`, `src/components/number2029/NumberLivingWorld2029.jsx` |
| `gpt/world-continuation-20261024` | `de27c6ea2e4f8474dd0f379c9bd60b36654344ad` | שימור · מחוץ להרכבה | `api/world-finding-review.js`, `api/world-finding-triage-snapshot.js`, `src/components/number2029/NumberLivingWorld2029.jsx` |
| `gpt/world-corpus-continuous-review-20261026` | `43914a63c8d25e5161012cd570434dcc6fe3ce4c` | שימור · מחוץ להרכבה | `api/world-corpus-triage-audit.js`, `api/world-finding-medium-match-continuation.js`, `api/world-finding-review.js` |
| `gpt/world-corpus-residual-audit-20261026` | `935b76ef78b8ec8df6beeb385a8c3497c3c6c123` | שימור · מחוץ להרכבה | `api/world-corpus-triage-audit.js`, `api/world-finding-medium-match-continuation.js`, `api/world-finding-review.js` |
| `gpt/world-corpus-triage-continuation-20261026` | `3a7289f49e2ca47707ad8c2dec917b55e66457ee` | שימור · מחוץ להרכבה | `api/world-corpus-triage-audit.js`, `api/world-finding-medium-match-continuation.js`, `api/world-finding-review.js` |
| `gpt/world-curated-writer-numeric-projection-20261026` | `cd1db1840f5f353feac5e7bbb6174eabce3f0b71` | שימור · מחוץ להרכבה | `api/world-corpus-triage-audit.js`, `api/world-finding-medium-match-continuation.js`, `api/world-finding-review.js` |
| `gpt/world-exact-claim-replacement-20261026` | `930d86e6218f6cb284aa50c91e2bcab07c70cf14` | שימור · מחוץ להרכבה | `api/world-corpus-triage-audit.js`, `api/world-finding-medium-match-continuation.js`, `api/world-finding-review.js` |
| `gpt/world-fast-finding-public-corpora-20261024` | `3f22f2bb9fa174ff24c650b96b5dcaf1c23b0485` | שימור · מחוץ להרכבה | `api/world-finding-review.js`, `api/world-finding-triage-snapshot.js`, `src/components/number2029/NumberLivingWorld2029.jsx` |
| `gpt/world-finding-clusters-20261022` | `15672a65429c287abf2195368066031be35a1ff4` | שימור · מחוץ להרכבה | `src/components/research/WorldAllResearchTable.jsx`, `src/lib/research/worldAllResearchProjection.js`, `src/lib/research/worldFindingClusters.js` |
| `gpt/world-findings-replay-batch2-20261023` | `cceffe3365586ae3b44a302880645a4238d3bb0c` | שימור · מחוץ להרכבה | `api/world-finding-review.js`, `api/world-finding-triage-snapshot.js`, `src/components/research/WorldAllResearchTable.jsx` |
| `gpt/world-findings-strength-meter-20261022` | `10f5be05d01d59056c765b89675d8d524769a750` | שימור · מחוץ להרכבה | `api/world-finding-review.js`, `api/world-finding-triage-snapshot.js`, `src/components/research/WorldAllResearchTable.jsx` |
| `gpt/world-g4-completion-20261009` | `9e6bda35a03dfbb1d59d8cfb0386626d4b26e71c` | שימור · מחוץ להרכבה | `src/components/research/WorldThematicUniverse.jsx`, `src/components/research/worldThematicUniverse.css`, `src/lib/research/worldDiscoveryStream.js` |
| `gpt/world-golden-connected-live-v1` | `49ebb4914dd2a9714463066cc7ed35d72d227c49` | מועמד למחיקה |  |
| `gpt/world-governed-attachment-display-20261028` | `dde60da559dfb9c0a02dde2da167f8178b4d3d4f` | שימור · מחוץ להרכבה | `api/world-corpus-triage-audit.js`, `api/world-finding-medium-match-continuation.js`, `api/world-finding-review.js` |
| `gpt/world-image-source-review-20261026` | `16d21a57da5c0ed242f5ac4baf8dd2e65295a46e` | שימור · מחוץ להרכבה | `api/world-corpus-triage-audit.js`, `api/world-finding-medium-match-continuation.js`, `api/world-finding-review.js` |
| `gpt/world-main-story-projection-20261023` | `d9c29c6018bd3061a7b35fb430861c70e21c128a` | שימור · מחוץ להרכבה | `api/world-finding-review.js`, `api/world-finding-triage-snapshot.js`, `src/components/number2029/NumberLivingWorld2029.jsx` |
| `gpt/world-numeric-residual-batch-20261026` | `d80ec7777a4d3c4466c3ba0c0fbdb14976279789` | שימור · מחוץ להרכבה | `api/world-corpus-triage-audit.js`, `api/world-finding-medium-match-continuation.js`, `api/world-finding-review.js` |
| `gpt/world-numeric-residual-batch2-20261026` | `7562c6660c2c6e0135f22d3504c6b25bd24de471` | שימור · מחוץ להרכבה | `api/world-corpus-triage-audit.js`, `api/world-finding-medium-match-continuation.js`, `api/world-finding-review.js` |
| `gpt/world-pending-batch-safety-20261026` | `15716bbf10d8fb2de3470b7ac438b4f3476e2f26` | שימור · מחוץ להרכבה | `api/world-corpus-triage-audit.js`, `api/world-finding-medium-match-continuation.js`, `api/world-finding-review.js` |
| `gpt/world-preview-acceptance-20261026` | `728c24124ded67e56acef970192183e9eb33aebd` | שימור · מחוץ להרכבה | `api/world-finding-review.js`, `api/world-finding-triage-snapshot.js`, `src/components/number2029/NumberLivingWorld2029.jsx` |
| `gpt/world-public-finding-deeplink-20261023` | `976f869d9a68f977f1c640661af12ba1f5a4ff33` | שימור · מחוץ להרכבה | `api/world-finding-review.js`, `api/world-finding-triage-snapshot.js`, `src/components/number2029/NumberLivingWorld2029.jsx` |
| `gpt/world-public-finding-share-follow-20261028` | `6c76f09acf56f4139ad2ee32cef775647ea6e6d9` | שימור · מחוץ להרכבה | `api/world-corpus-triage-audit.js`, `api/world-finding-medium-match-continuation.js`, `api/world-finding-review.js` |
| `gpt/world-public-reader-contract-20261023` | `cee0e8ea565341c24100b91ffa24783c753bf817` | שימור · מחוץ להרכבה | `api/world-finding-review.js`, `api/world-finding-triage-snapshot.js`, `src/components/research/WorldAllResearchTable.jsx` |
| `gpt/world-public-view-governance-filter-20261023` | `5e90ff1622b71a33bed220ed6c1361972b5c11cd` | שימור · מחוץ להרכבה | `api/world-finding-review.js`, `api/world-finding-triage-snapshot.js`, `src/components/number2029/NumberLivingWorld2029.jsx` |
| `gpt/world-public-writers-publish-continuation-20261026` | `77b402a8c78d5123533d5522b42e02b1a07d13b8` | שימור · מחוץ להרכבה | `api/world-corpus-triage-audit.js`, `api/world-finding-medium-match-continuation.js`, `api/world-finding-review.js` |
| `gpt/world-royal-corpus-review-337` | `9356ec50212c6b8464230618475d8460e75c71b6` | מחוץ לחבילת השחרור · לשמר את היסטוריית הביקורת | `src/components/research/WorldCorpusReview2029.jsx`, `src/lib/research/worldCorpusReview2029.js`, `src/lib/research/worldIntakeReviewStates.json` |
| `gpt/world-source-bound-corrections-20261026` | `0a79d57ebb8f1bd736f71de00852680981879163` | שימור · מחוץ להרכבה | `api/world-corpus-triage-audit.js`, `api/world-finding-medium-match-continuation.js`, `api/world-finding-review.js` |
| `gpt/world-source-family-review-20261026` | `b1bd540643c8b0231ecfa0fa30a6ae48ab14b22c` | שימור · מחוץ להרכבה | `api/world-corpus-triage-audit.js`, `api/world-finding-medium-match-continuation.js`, `api/world-finding-review.js` |
| `gpt/world-source-text-review-20261026` | `b803a520164142487f174d8c8b340a7beb738945` | שימור · מחוץ להרכבה | `api/world-corpus-triage-audit.js`, `api/world-finding-medium-match-continuation.js`, `api/world-finding-review.js` |
| `gpt/world-spatial-structures-20261023` | `5cca23aa79d1afe0ed0d2fb112bead9fad62cc02` | שימור · מחוץ להרכבה | `api/world-finding-review.js`, `api/world-finding-triage-snapshot.js`, `src/components/number2029/NumberLivingWorld2029.jsx` |
| `gpt/world-topic-navigation-inventory-20261123` | `6e6b2a64814505c4c8ad1764b0ab80a39823a08c` | שימור · מחוץ להרכבה | `src/App2029.jsx`, `src/data/electionsTopicSourcePaths2029.json`, `src/pages/ElectionsTopicPreview2029.jsx` |
| `gpt/world-typed-claim-representation-20261026` | `fddb6eefd6fd76d91a77c5501df29dc317a6b3c4` | שימור · מחוץ להרכבה | `api/world-corpus-triage-audit.js`, `api/world-finding-medium-match-continuation.js`, `api/world-finding-review.js` |
| `gpt/world-unified-content-current-base-20261028` | `4fb29715539bc0d789cd0599d4cd526463571533` | שימור · מחוץ להרכבה | `api/world-corpus-triage-audit.js`, `api/world-finding-medium-match-continuation.js`, `api/world-finding-review.js` |
| `gpt/world-unified-content-index-composition-20261028` | `010c8a2746eb06cd06f595286659941a6af1149c` | שימור · מחוץ להרכבה | `api/world-corpus-triage-audit.js`, `api/world-finding-medium-match-continuation.js`, `api/world-finding-review.js` |
| `gpt/world-unified-content-tree-election-preview-20261028` | `989b8edae7af64755adfa9b530206efd3528e937` | שימור · מחוץ להרכבה | `api/world-corpus-triage-audit.js`, `api/world-finding-medium-match-continuation.js`, `api/world-finding-review.js` |
| `gpt/world-unified-public-content-projection-v1-20261028` | `03b7ca41518115cb5269d09a622cf40e7802970e` | שימור · מחוץ להרכבה | `src/lib/research/publicWorldContentAdaptersV1.js`, `src/lib/research/publicWorldContentProjectionV1.js` |
| `gpt/world-unified-review-337` | `7e2c2a3213165a62d41266afea825233eee5df1e` | עולם נבחר · הפריוויו זוהה ואושר | `src/components/number2029/NumberLivingWorld2029.jsx`, `src/components/number2029/NumberZviPublicResearch2029.jsx`, `src/components/research/NumberMaterialOrbit2029.jsx` |
| `gpt/world-unified-source-catalog-20261026` | `59152a989c16c94fee8a2a012ee7df359a549b26` | שימור · מחוץ להרכבה | `api/world-finding-review.js`, `api/world-finding-triage-snapshot.js`, `src/components/number2029/NumberLivingWorld2029.jsx` |
| `gpt/world-v1` | `c8e4537880782194c5a426830738b3f4e3883c00` | שימור · מחוץ להרכבה | `src/lib/research/worldDiscoveryStream.js`, `src/lib/research/worldRecentMovement.js` |
| `gpt/world-writings-continuation-20261026` | `b1d71ce5f9d2fe37aff3822047316ed390f78a12` | שימור · מחוץ להרכבה | `api/world-finding-review.js`, `api/world-finding-triage-snapshot.js`, `src/components/number2029/NumberLivingWorld2029.jsx` |
| `gpt/world-zvi-clarification-handoff-20261026` | `ad9b2921a148383c0e851dd158c5e55935abff83` | שימור · מחוץ להרכבה | `api/world-corpus-triage-audit.js`, `api/world-finding-medium-match-continuation.js`, `api/world-finding-review.js` |
| `gpt/world-zvi-context-auto-promotion-20261026` | `b7999ba1dd79dc5d2cd8c5a8448a985fc9d427d9` | שימור · מחוץ להרכבה | `api/world-corpus-triage-audit.js`, `api/world-finding-medium-match-continuation.js`, `api/world-finding-review.js` |
| `gpt/world-zvi-corpus-promotion-next-20261026` | `34e5e504a03abc837959cec8e46c6e5cbd197634` | שימור · מחוץ להרכבה | `api/world-corpus-triage-audit.js`, `api/world-finding-medium-match-continuation.js`, `api/world-finding-review.js` |
| `gpt/world-zvi-deterministic-auto-promotion-20261026` | `3a5c4fdde4a42e59582157103efc3d06d53dc66a` | שימור · מחוץ להרכבה | `api/world-corpus-triage-audit.js`, `api/world-finding-medium-match-continuation.js`, `api/world-finding-review.js` |
| `gpt/world-zvi-deterministic-terms-auto-promotion-20261026` | `224517ad8fa9bd8d8a802ebd1030669da048b63f` | שימור · מחוץ להרכבה | `api/world-corpus-triage-audit.js`, `api/world-finding-medium-match-continuation.js`, `api/world-finding-review.js` |
| `gpt/world-zvi-safe-auto-promotion-20261026` | `eb50c21f0c9ce852e5f86361ef9a0d052af357cd` | שימור · מחוץ להרכבה | `api/world-corpus-triage-audit.js`, `api/world-finding-medium-match-continuation.js`, `api/world-finding-review.js` |
| `gpt/writer-world-source-focus-20261025` | `dd3bdf8db5c6eeec87286aadbc5872d6f0ead62f` | שימור · מחוץ להרכבה | `api/world-finding-review.js`, `api/world-finding-triage-snapshot.js`, `src/components/number2029/NumberLivingWorld2029.jsx` |
| `gpt/zvi-one-tree-finding-facets-v1` | `7247bd4afa637930daff0c46ceb05abbb11accf9` | שימור · מחוץ להרכבה | `src/lib/research/researchObjectFinding.js` |
| `gpt/zvi-source-methods-projection-v1` | `952752013908fc5d6bab2e30db34ec8b6e09ee85` | שימור · מחוץ להרכבה | `src/pages/World2029Page.jsx` |
| `world-convergence-seo-ai-plan-v1` | `2292116779f0025731cd74dc3dde15edc68a5e83` | שימור · מחוץ להרכבה |  |
| `world-convergence-seo-ai-plan-v2` | `40d3d66700cf18bd69db3da7e24149ae7500b168` | שימור · מחוץ להרכבה |  |
