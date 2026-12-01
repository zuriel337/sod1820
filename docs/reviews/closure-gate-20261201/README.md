# שער סגירה לפני עבודה חדשה (337, ‏1.12.2026)

**סטטוס:** BRANCH-ONLY בענף `ccr-ae2778d6-3y7z6w`, תחת משימה `BRANCH_CLOSURE_ENFORCEMENT_337_20261201`.
- **אושר:** הנוסח ומקרי הקבלה (ZURIEL, 1.12.2026).
- **הצעה בלבד:** הרחבת החוק ונוהל הסגירה.
- **לא נעשה:** מיזוג, פריסה, שינוי מסד, סגירת PR או מחיקה.

**בעלים:** `inter_agent_coordination_law` v18, `deploy_on_request` v4, `AGENT_HANDOFF.md` (נוהל הסגירה) ו־#1627 (שערי השחרור). אין כאן חוק, יומן, מנגנון תיאום או סמכות חדשים. `/admin` רק משקף.

## מה תוקן לפי ההכרעה
| # | הדרישה | המימוש ב־`scripts/closure-gate-2029.mjs` |
|---|---|---|
| 1 | חפיפה של 95% היא אינדיקציה בלבד | ‏`SUPERSEDED_CANDIDATE` (חוסם, לבדיקה). הוכחה (`SUPERSEDED_PROVEN`) קיימת רק כשהראש כבר בהיסטוריה של main, או כש־`git cherry` לא מוצא שארית |
| 2 | גיל אינו נטישה | אין מחלקת "ישנה" או "נטושה". הפיגור והשקט הם נתונים (`attrs`). חסר החלטה = `AWAITING_DECISION`. השהיה מתועדת (סיבה, בעלים, תנאי חזרה) = `PARKED_RECORDED`, ואינה חוסמת |
| 3 | חפיפה לפי בעלות, משמעות, קבצים ותלויות, גם בלי PR | **קבצים:** diff מקומי. **תלויות:** גרף ייבוא בעומק 1, ו"תלוי ב / מעל / ענף בסיס". **משמעות:** אותו מסלול במפת הפעולות הקיימת (`docs/site-action-map-2029.json`), בלי קובצי המסגרת. **בעלות:** טענות פעילות ביומן. **בלי PR:** ענפים מ־14 הימים האחרונים וטענות ביומן |
| 4 | חריגה מאומתת מול ראיה, לא מטקסט | שורת יומן במבנה מוסכם (למטה), שנבדקת מול ה־PR, הראש המדויק, הקבצים, המשימה והתוקף. "חריגה מאושרת" בגוף PR בלי מזהה נדחית. מזהה בלבד נבדק מול היומן בעת האישור |
| 5 | "מוכנה לשחרור" רק עם כל שערי החובה | כל הבדיקות הנדרשות של ה־ruleset החי של main (9 כיום, נקראות מ־GitHub) עברו בראש המדויק. אין כשל ואין המתנה, אין התנגשות, אין תלות פתוחה, ובסיס הענף מאחורי main ב־30 קומיטים לכל היותר. אחרת: יישור והרצה חוזרת |
| 6 | הבחנה בין השלבים | PLANNED, IMPLEMENTED, MERGED, DEPLOYED (לפי רשומת Production ב־GitHub) ו־VERIFIED (סטטוס `sod1820/post-deploy-canary` על אותו SHA). ‏`--after` דוחה AFTER שטוען שלב שהראיות לא מראות, או "הושלם" לפני VERIFIED |
| 7 | אי־ודאות עוצרת רק את התחום הנוגע | יומן שאינו קריא מחזיר `COORDINATION_UNVERIFIED` (exit 4) לתחום המבוקש בלבד. ענף בלי היסטוריה זמינה מסומן `AWAITING_DECISION` עם הסיבה |
| 8 | אין שני כותבים במקביל | טענה = שורת BEFORE ביומן (המנגנון הקיים). הטענה המוקדמת זוכה (`created_at`, ואחר כך `id`), והמאוחרת מקבלת `LOST_CLAIM_RACE` ונסוגה (WITHDRAWN). טענה ללא שורה מאוחרת יותר מ־72 שעות מדווחת לבעלים, ולא נחשבת נטושה |
| 9 | בלי חסימה מיותרת | המשך עבודה של אותה משימה = `CONTINUE_EXISTING`. עבודה עצמאית = `OPEN`, גם כשיש PRs מוכנים במקום אחר. ביקורת `READ_ONLY` אינה נחסמת לעולם. השער לא דורש מיזוג; הוא דורש הכרעה |

## השימוש
```
node scripts/closure-gate-2029.mjs --worklog-query          # שאילתת קריאה; את תוצאת ה־JSON שומרים לקובץ
node scripts/closure-gate-2029.mjs --start --worklog log.json
node scripts/closure-gate-2029.mjs --scope <paths> --task <task_key> --actor <CLAUDE|GPT> [--mode READ_ONLY] [--claim-id <id>] --worklog log.json
node scripts/closure-gate-2029.mjs --after after.txt --worklog log.json
node scripts/closure-gate-2029.mjs --pr <n>                 # CI: רק PRs ישנים יותר וחופפים; קריאה בלבד
```
**ערכי יציאה:**
- `0` מותר.
- `3` להכריע או לסיים קודם, או טענה שהפסידה.
- `4` ‏COORDINATION_UNVERIFIED (בתחום הזה בלבד).

**תקציב:**
- **שאילתת היומן:** מצרפת לכל משימה שורה אחת, עם הנתיבים, הענפים וה־PRs שהמשימה הזכירה. נמדד: 63 משימות, כ־44KB.
- **מצב `--pr` ב־CI:** קורא רק PRs ישנים יותר וחופפים, ומעמיק היסטוריה עד 45 יום. נמדד מקומית: כ־20 שניות.
- **הלוח המלא:** כדקה.

## מבנה שורת אישור חריגה (בשדות היומן הקיימים)
`status = ZURIEL_APPROVAL_RECORDED`, ובשדה `what_we_did`:
```
ציטוט: "<המילים המדויקות של ZURIEL>"
סוג: חריגה-דחוף | חריגה-בלתי-תלוי
PR: #<n>                 (לחריגה על PR)   |   משימה: <task_key>   (לחריגה על תחום, לפני PR)
ראש: <SHA, לפחות 9 תווים> (לחריגה על PR; ראש חדש = אישור חדש)
תחום: <נתיבים מופרדים בפסיק>
תוקף עד: <ISO, עד 72 שעות>
```
**גבול כן:** GitHub משמש חשבון אחד לכולם, ולכל סוכן עם SQL יש גישת כתיבה למסד. לכן אין ערוץ שמאמת קריפטוגרפית שהאישור בא מ־ZURIEL. השער מוודא עקביות: ציטוט, סוג, PR, ראש מדויק, תחום, תוקף, ושהאישור לא קודם לקומיט. הוא מסרב לכל טקסט חופשי. ההגנה האחרונה נשארת שמיזוג ופריסה הם פעולות של ZURIEL בלבד.

## התאמה ל־#1627 (כותב אחר; לא נדחף לענף שלו)
`ci-1627/` מכיל סדרה של שני קומיטים, שהוכנה על ראש #1627 (`2f90f978`):
1. **הסקריפט ובדיקות הקבלה:** תוכן זהה לענף הזה.
2. **צעד "Closure gate" בבדיקה הנדרשת הקיימת `legacy-production-lock`:**
   - **מצב:** דיווח בלבד, ואכיפה רק כש־`vars.CLOSURE_GATE_ENFORCE=1`.
   - **הרשאות:** `pull-requests: read` ו־`checks: read`. בלי סוד ובלי שם בדיקה חדש.

**על ראש #1627 עם הסדרה:** 93/93 בדיקות עוברות, כולל בדיקות הפניות ה־workflows ושמות הבדיקות הנדרשות. `derive-pr-check-names` ללא שינוי.

**החלה:** `git am docs/reviews/closure-gate-20261201/ci-1627/*.patch`. מחיל אותה בעל #1627, או מי שצוריאל יעביר אליו את הכתיבה.

**הערה:** ב־CI אין גישה ליומן. לכן ב־CI השער מכריע רק חפיפה בין PRs לפי קומיטים, והכרעות שרשומות ביומן (השהיות, חריגות) נבדקות בעת האישור. זו הסיבה שהמצב ההתחלתי הוא דיווח בלבד.

## הרחבת חוק התיאום (הצעה ל־v19; כתיבה ל־nodes רק באישור)
> **(95) CLOSURE BEFORE NEW WORK** — EXTEND_EXISTING של §13, §20, §43, §88, ONE SCOPE — ONE ACTIVE WRITER, G0 ו־deploy_on_request v4. אין רשומה, שדה, אישור או סמכות חדשים.
> 1. **פתיחה וכתיבה:** לפני כתיבה מריצים את שער הסגירה עם התחום, המשימה והיומן. עבודה חופפת של משימה אחרת שלא הוכרעה (מוכנה, בעבודה, חסומה, ממתינה להחלטה או מועמדת להחלפה) עוצרת את הכתיבה בתחום הזה בלבד: משלימים אותה, מכריעים בה או מקבלים חריגה. חפיפה = קבצים, תלות ייבוא או ענף בסיס, אותו משטח במפת הפעולות, או טענת בעלות פעילה.
> 2. **שלבים:** תכנון, מימוש, מיזוג, פריסה ואימות בייצור הם עובדות נפרדות. "הושלם" רק אחרי אימות בייצור, סגירת הטיוטות שהוחלפו (באישור), שימור ההיסטוריה ו־AFTER.
> 3. **ראיות:** החלפה מוכחת בקומיטים בלבד; חפיפת שורות היא אינדיקציה לבדיקה. גיל ושקט אינם נטישה. "מוכנה" = כל בדיקות החובה של ה־ruleset בראש המדויק, על בסיס עדכני.
> 4. **עבודה פתוחה:** חסומה או מושהית מחייבת סיבה, בעלים ותנאי חזרה. עבודה בלי בעלים והחלטה היא ממצא G0, ואינה נמחקת או נסגרת אוטומטית.
> 5. **כותב אחד:** טענה = שורת BEFORE. בטענות חופפות, המוקדמת זוכה והמאוחרת נסוגה. יומן שאינו קריא = COORDINATION_UNVERIFIED לתחום הנוגע בלבד.
> 6. **חריגה:** רק לפי שורת `ZURIEL_APPROVAL_RECORDED` במבנה המוסכם, לראש ולתחום המדויקים. "דחוף" לתקלה בייצור, בלי לגעת בשחרור שבתור. "בלתי תלוי" כשאין חפיפה. אף חריגה אינה עוקפת את deploy_on_request v4.
> 7. **לא נחסם:** המשך העבודה של אותה משימה, עבודה עצמאית וביקורת בקריאה בלבד. השער אינו מחייב שחרור.
> 8. **הקפאה:** שורת יומן במפתח `CLOSURE_GATE_FREEZE_337_20261201`. היא פעילה עד שורה מאוחרת יותר עם `LIFTED`.

## נוהל הסגירה (`AGENT_HANDOFF.md`; הצעה; נכנס דרך #1627 או אחריו)
```
8. close the loop (law v18 §43/§88, proposed §95): before writing, run
   `node scripts/closure-gate-2029.mjs --scope <paths> --task <key> --actor <actor> --worklog <export>`;
   the AFTER carries the closure block and passes `--after`:
   ענף: <name>@<sha> · מאחורי main <n>
   PR: #<n> · טיוטה|פתוח|סגור · <class> · <deploy_on_request state>
   בעלות: <actor> · <task_key>
   היסטוריה: מחליף / המשך של / הוחלף ב <PR|commit|work_log id>
   מצב: PLANNED | IMPLEMENTED | MERGED | DEPLOYED | VERIFIED (only what the evidence shows)
   פעולת סגירה: <exact action> · <who approves>
```
ובנוסף:
- **`CLAUDE.md` §0.1, שלב 3:** שורה שמפנה ל־`--start` ול־`--scope`.
- **`AGENTS.md`:** אותה שורה.
- **Hook `SessionStart` ב־`.claude/settings.json`:** ‏`--start` (נוסח בגרסה הקודמת של המסמך).

כל אלה הצעה, בכפוף לאישור.

## תרגול מבודד (`test/closure-gate-drill-2029.test.mjs`)
מאגר git זמני, עובדות git אמיתיות, והשער רץ כתהליך נפרד, בלי רשת. התוצאות:
```
overlapping undecided work (#11 on src/a.js): exit 3 · DECIDE_OR_FINISH_FIRST
import dependency (src/page.jsx imports src/a.js): exit 3 · DECIDE_OR_FINISH_FIRST
independent work while READY PRs exist elsewhere: exit 0 · OPEN
continuing my own work (#12, task MINE): exit 0 · CONTINUE_EXISTING
read-only review of the contested scope: exit 0 · ALLOWED_READ_ONLY
superseded-proven work does not block (src/d.js): exit 0 · OPEN
work log unreadable: this scope only: exit 4 · COORDINATION_UNVERIFIED
forged approval (no quote): exit 3 · DECIDE_OR_FINISH_FIRST
recorded approval for task NEW on src/a.js: exit 0 · EXCEPTION_APPROVED
second claim on the same scope: exit 3 · LOST_CLAIM_RACE
first claim keeps the scope: exit 0 · OPEN
#15 replaces #11 and contains its commits: exit 0 · PR: OK
#16 claims an exception in words only: exit 3 · PR: RESOLVE_OVERLAP
```

## קבוצת סגירה ראשונה: 61 ענפים (`branch-group-1/`)
**אומת מחדש ב־1.12, על main `4e00f2f7`:**
- כל 61 הענפים קיימים, וה־SHA שלהם לא השתנה מאז המפקד.
- לאף אחד אין PR פתוח, הפניה ביומן או במסמכים, או פעילות בשבועיים האחרונים.
- 10 מהם נמצאים בהיסטוריה של main.
- ב־51 האחרים, כל השינויים כבר נמצאים ב־main (`git cherry` = 0).

**שימור ההיסטוריה:**
- `manifest.tsv` שומר שם, SHA, ראיה ומקום שימור לכל ענף.
- `group-1.bundle` (195KB, sha256 `d282e9d5…62f4d5`) מחזיק את 51 הראשים שאינם בהיסטוריה של main. הוא נבדק עם `git bundle verify`.
- ל־25 מהענפים יש בנוסף ראש של PR ש־GitHub שומר (`refs/pull/N/head`).
- **שחזור:** `git fetch group-1.bundle 'refs/remotes/origin/<name>:refs/heads/<name>'`.

**מחיקה:** לא בוצעה. היא דורשת אישור מפורש לרשימה המדויקת הזאת. שאר הקבוצות (256, 290, 526) לא הוכנו למחיקה.
