# שער סגירה לפני עבודה חדשה (337, ‏1.12.2026)

**סטטוס (2.12):** CLAUDE הוא סוכן התשתיות והשחרור הראשי (מינוי ZURIEL). BRANCH-ONLY בענף `ccr-ae2778d6-3y7z6w`, תחת משימה `BRANCH_CLOSURE_ENFORCEMENT_337_20261201`.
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

## שכבות האכיפה (2.12.2026)
| רגע | Claude | Codex | מנגנון | דטרמיניסטי? | עקיפה אפשרית |
|---|---|---|---|---|---|
| פתיחת סשן | Hook `SessionStart` מריץ `--start --cache` | שורה ב־`AGENTS.md` | תמונת מצב נכנסת להקשר | כן ב־Claude, ציות ב־Codex | — |
| לפני כתיבת קובץ | Hook `PreToolUse` (Edit/Write) ‏→ `closure-gate-hook-2029.mjs claude-pretool`, exit 2 חוסם | אין Hook לכלי הכתיבה | בלי תמונת מצב: COORDINATION_UNVERIFIED. בלי משימה מוכרזת: UNDECLARED. מחוץ לתחום שהוכרז, או מעל עבודה של משימה אחרת שלא הוכרעה: נחסם | כן ב־Claude | עריכה דרך shell (למשל `sed -i`) עוקפת את Hook הכלים; היא נתפסת ב־commit |
| לפני ענף חדש | אותו Hook על `git checkout -b`, `switch -c`, `branch <new>` ו־`worktree add -b` | — | אין ענף בלי משימה מוכרזת ותחום פתוח | כן ב־Claude | יצירת ענף דרך ה־API של GitHub |
| לפני commit | ‏`.githooks/pre-commit` | ‏`.githooks/pre-commit` | הקבצים שבשלב ה־staging | כן, אחרי `core.hooksPath=.githooks` | `--no-verify`, או ביטול `hooksPath` |
| לפני push | ‏`.githooks/pre-push` | ‏`.githooks/pre-push` | הקבצים מול main | כן, אחרי `hooksPath` | `--no-verify` |
| PR | צעד ב־`legacy-production-lock` | אותו צעד | חפיפה לפי קומיטים | כן, ובמצב אכיפה אדום | אין, כי המיזוג בידי ZURIEL |

**ההכרזה** (`--declare`) מעבירה את התחום דרך השער, ורק כשהוא פתוח היא כותבת `.git/closure-gate/task.json`. הקובץ מקומי ואינו נכנס לגרסה. ההכרזה מגיעה אחרי שורת BEFORE ביומן, שהיא טענת הבעלות הקנונית.

**הגבול:** שום שכבה מקומית אינה בלתי עקיפה, כי הסוכן שולט בסביבה שלו. ההגנה שאי אפשר לעקוף היא ה־PR והמיזוג שבידי ZURIEL. השכבות המקומיות מקדימות את העצירה לרגע הכתיבה ומונעות עבודה כפולה, וכל עקיפה שלהן מתגלה ב־PR.

## הפרדת השחרורים
- **האכיפה:** משתחררת ב־#1627 בלבד. היא כוללת את הסקריפטים, ה־hooks (לא פעילים עד הגדרת `hooksPath`), הבדיקות וצעד ה־CI, בלי אף קובץ של מרכז הניהול או של האתר.
- **מרכז הניהול החזותי:** נשאר בענף `ccr-ae2778d6-3y7z6w` ומשתחרר בנפרד. אחרי ש־#1627 ימוזג, הענף ייושר מול main, והקבצים הזהים ייפלו.

## #1627: מצב ומועמד (מקומי; לא נדחף)
**המצב:** טיוטה בראש `2f90f978`, שלא השתנה מאז 1.12 16:15. הוא 85 קומיטים מאחורי main, ו־GitHub מסמן אותו `dirty`.

הבעלים הוא `RELEASE_GATES_AUTOMATION_337_20261201` (סשן Claude אחר, טענה פעילה). **לכן לא נכתב דבר בענף שלו.**

**המועמד המקומי** `58601f50` (עץ `69b4be15`) נבנה מעל `2f90f978` בשלושה צעדים:
1. **מיזוג main ‏`3634cbb7`.** שני עימותים נפתרו:
   - `site-check-2029.yml`: הקלט `post_sources` של main נשמר ונוסף גם ל־`workflow_call`.
   - `article-first-new-post-2029.browser.mjs`: נלקח הפתרון הדטרמיניסטי של main במקום תיקון ה־`unrouteAll`.
2. הסקריפט, ה־hooks והבדיקות.
3. צעד ה־CI.

**הבדיקות על המועמד:**
- 104/104 בבדיקות הפניות ה־workflows, קבלת השחרור, הבדיקות הנדרשות, שער ELS ושער הסגירה.
- G1 ‏58/58.
- Legacy retired: PASS.
- מפת הפעולות: עדכנית.
- `derive-pr-check-names`: ללא שינוי.

**לא נבדק:** `els-browser-shards` לא רץ כאן, כי בהתקנה המקומית חסר `acorn` (בעיית סביבה). גם לא רצו בנייה מלאה ו־CI.

**קבצים:** `ci-1627/candidate-1627.bundle` (‏36KB; דורש את `2f90f978` ואת `3634cbb7`) ושני טלאים (`0001`, `0002`) מעל המיזוג.

**החלה** (על ידי הבעלים, או אחרי העברת בעלות מתועדת):
```
git fetch docs/reviews/closure-gate-20261201/ci-1627/candidate-1627.bundle candidate-1627-closure:candidate-1627-closure
```

## חבילת ביקורת עצמאית (לאישור ZURIEL; אף סוכן לא הופעל)
**מה לבדוק, בקריאה בלבד:**
1. `scripts/closure-gate-2029.mjs` ו־`scripts/closure-gate-hook-2029.mjs` בענף `ccr-ae2778d6-3y7z6w@<ראש המסירה>`:
   - האם יש מסלול שבו עבודה חופפת שלא הוכרעה עוברת?
   - האם יש מסלול שבו עבודה עצמאית, המשך של אותה משימה או ביקורת בקריאה נחסמים?
   - האם יש כתיבה כלשהי מחוץ ל־`.git/closure-gate`?
2. **המועמד ל־#1627 (`58601f50`):** האם פתרון העימותים נכון, ובעיקר האם הקלט `post_sources` מגיע ל־`workflow_call` בלי לשנות את הקנרית.
3. **ההרשאות** שנוספו לצעד (`pull-requests: read`, `checks: read`) ומצב "דיווח בלבד".
4. **מקרי הקבלה:**
   ```
   node --test test/closure-gate-2029.test.mjs test/closure-gate-drill-2029.test.mjs test/closure-gate-hook-2029.test.mjs
   ```
5. **הגבולות שהוצהרו:** `--no-verify`, עריכה דרך shell, ואין אימות קריפטוגרפי. האם יש עוד?

**התוצר:** ממצאים עם קובץ, שורה ותרחיש. הסוקר לא מתקן ולא דוחף.

## הפעלה קבועה (הצעה; כל סעיף באישור)
1. **`.claude/settings.json`**, נוסף לרשימת ההיתרים הקיימת:
```json
"hooks": {
  "SessionStart": [{ "hooks": [{ "type": "command", "command": "git config core.hooksPath .githooks; node scripts/closure-gate-2029.mjs --start --cache 2>/dev/null | head -40 || true", "timeout": 120 }] }],
  "PreToolUse": [{ "matcher": "Edit|Write|MultiEdit|NotebookEdit|Bash", "hooks": [{ "type": "command", "command": "node scripts/closure-gate-hook-2029.mjs claude-pretool", "timeout": 10 }] }]
}
```
   **הערה:** בלי `--worklog`, תמונת המצב בפתיחה מסמנת את היומן כ"לא נקרא", ולכן הכתיבה נעצרת (COORDINATION_UNVERIFIED) עד שהסוכן מריץ את שאילתת היומן ואת `--start --cache --worklog`. זו הכוונה: אין כתיבה בלי בדיקת תיאום.
2. **`AGENTS.md` (Codex) ו־`CLAUDE.md` §0.1:** שורה אחת: "`git config core.hooksPath .githooks`; ‏`--start --cache --worklog`; ‏`--declare` לפני כתיבה".
3. **סקריפט ההתקנה של סביבת הענן (אם קיים):** `git config core.hooksPath .githooks`.
4. **`vars.CLOSURE_GATE_ENFORCE=1`:** הדלקת האכיפה ב־CI. רק אחרי הכרעה ב־PRs הישנים שחופפים.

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
