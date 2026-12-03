# תוכנית הפרדת הרשאות · שלבים 6–8 · תכנון בלבד · 3.12.2026

TO=ZURIEL · משימה `BRANCH_CLOSURE_ENFORCEMENT_337_20261201` · חוזה: `inter_agent_coordination_law` v19 §95 · `deploy_on_request` v4.
**מצב: DOCUMENTED, BRANCH-ONLY.** לא בוצע שינוי הרשאות, לא הוחל SQL, לא שונה ruleset, לא נוצרה זהות, לא נוצר או הוחלף סוד, לא נמחקה גישה. אישור הכנת התוכנית אינו אישור לבצע אותה (§0.4): כל שלב דורש אישור מדויק משלו (§8).

## 1. מה נקרא היום (קריאה בלבד) ומה אי אפשר לאמת מכאן

| נושא | מצב | ראיה / מגבלה |
|---|---|---|
| `protect-main` (19635630) | נקרא | JSON מלא נשמר כנקודת חזרה: `ruleset-protect-main-BEFORE-20261203.json`. `enforcement=active`; עוקף: `RepositoryRole` 5 (Admin), `bypass_mode=always`; כללים: `deletion`, `non_fast_forward`, `required_linear_history`, `pull_request` (0 מאשרים, `require_code_owner_review=false`, `dismiss_stale_reviews_on_push=false`), 9 בדיקות חובה (`strict=false`, מקור `integration_id` 15368) |
| CODEOWNERS | **אין** (לא ב־`.github/`, לא בשורש, לא ב־`docs/`) | `ls` |
| `work_log` במסד | נקרא | RLS פעיל; מדיניות יחידה `work_log_admin_all` (משתמש עם `role=admin`); `authenticated` עם SELECT (מסונן ב־RLS); `service_role` כתיבה מלאה; `get_work_log_current` הוא SECURITY DEFINER עם EXECUTE ל־`authenticated` ול־`service_role`. אין תפקיד קריאה ייעודי לשער; `ai_reader` קיים (ללא התחברות, `bypassrls`) וללא הרשאה על הטבלה |
| זהות הכתיבה למסד מהסוכנים | הוכח עקיפות | סוכן עם `execute_sql` כתב שורת `ZURIEL_APPROVAL_RECORDED` עם `from_actor=ZURIEL` (היום, שורה `fd0db0e6`, בציטוט הוראתך) ושורות `AFTER`. **אין מנגנון שמבדיל בין כתיבה של ZURIEL לכתיבה של סוכן.** זה פער נפרד מהפרדת ה־GitHub (§4.3) |
| קולבורטורים, צוותים, Apps מותקנים, מפתחות פריסה, Webhooks, סודות Actions, Environments, הרשאות Actions, טוקנים של Vercel ו־Supabase | **לא נקרא: UNVERIFIED** | ה־proxy של הסביבה חוסם את הנתיבים (HTTP 403, נבדק היום: `collaborators`, `actions/secrets`, `environments`, `keys`, `hooks`, `actions/permissions`). נדרשת ממך רשימת בדיקה ידנית (§3.1) |

## 2. עקרונות

1. **אין שלב בלי חזרה:** לפני כל שינוי נשמרת הגדרה קודמת (JSON/SQL) וקיימת פקודת חזרה מנוסחת ומנוסה בבידוד.
2. **לא מבטלים לפני שמוכיחים:** גישה ישנה מבוטלת רק אחרי שהחדשה אומתה אצל הסוכן הזה, ולפי הסדר שבסעיף 6.
3. **שום סוד בשיחה:** סוד נכנס דרך `request_credential` (סביבת הענן) או טופס ההגדרות של GitHub/Supabase, לעולם לא בהודעה, בקובץ או ב־commit. התוכנית לא מכילה ערכי סודות.
4. **מינימום הרשאה:** כל זהות מקבלת רק מה שהסוכן צריך, ורק על הנתיבים הללו.
5. **שימוש במה שקיים:** ruleset קיים, בדיקות חובה קיימות, צעד «Closure gate» קיים ב־`legacy-production-lock`, `WORKLOG_QUERY` קיים. אין חוק, מרשם או מנגנון חדש.

## 3. מצב היעד

### 3.1 בדיקה ידנית שלך לפני כל אישור (אינה ניתנת לקריאה מהסשן)
בדף GitHub של המאגר: Settings → Collaborators and teams (מי Admin/Write); Settings → Integrations → GitHub Apps (אילו Apps מותקנים, אילו הרשאות); Settings → Secrets and variables → Actions (שמות הסודות והמשתנים, בלי ערכים; האם קיים `CLOSURE_GATE_ENFORCE` ומה ערכו); Settings → Environments; Settings → Actions → General (ברירת המחדל של `GITHUB_TOKEN`: קריאה בלבד או קריאה וכתיבה; האם Actions רשאי ליצור/לאשר PR); Settings → Deploy keys. בדף החשבון: Settings → Applications (OAuth/Authorized apps) ו־Developer settings → Personal access tokens. ב־Vercel: Team → Tokens ו־Integrations. ב־Supabase: Project Settings → API keys ו־Access Tokens. את התוצאה מעבירים כרשימה של **שמות והרשאות בלבד**.

### 3.2 GitHub
| רכיב | מצב יעד | הסבר |
|---|---|---|
| זהות סוכנים | **GitHub App ייעודי** (`sod1820-agents`) או חשבון שירות עם הרשאת Write בלבד (לא Admin), לכל סוכן אסימון נפרד (Claude, Codex, GPT) כדי שיהיה אפשר לבטל סוכן אחד | הסוכנים פועלים היום כ־`zuriel337` (Admin) ולכן העוקף חל עליהם |
| עוקף ב־`protect-main` | הסרת תפקיד Admin מרשימת העוקפים; אם נדרש עוקף לחירום, רק משתמש `zuriel337` ורק `pull_request` («for pull requests only»), לא `always` | חזרה: ייבוא ה־JSON השמור |
| אישור על ראש מדויק | `required_approving_review_count: 1`, `dismiss_stale_reviews_on_push: true`, `require_last_push_approval: true` | אישור ZURIEL הופך לאישור מקורי של GitHub לראש המדויק; דחיפה חדשה מבטלת אותו. **עלות:** נדרש קליק אישור ב־GitHub בנוסף לאישור בשיחה (החלטה שלך, §8 סעיף 7ב) |
| CODEOWNERS | יצירת `.github/CODEOWNERS` עם בעלים `@zuriel337` לנתיבי השער: `.github/workflows/**`, `scripts/closure-gate-*.mjs`, `.githooks/**`, `.claude/settings*.json`, `scripts/capability-*`, `required-checks.json`, ולהפעיל `require_code_owner_review` | שינוי בשער עצמו אינו נמזג בלי אישור של הבעלים |
| הרשאות `GITHUB_TOKEN` | קריאה בלבד כברירת מחדל (כבר כך לפי `legacy-production-lock`: הרשאות לפי עבודה); `checks: write` רק בעבודת הפרסום של תוצאת השער | |
| שער CI שאינו ניתן לשינוי מתוך PR | עבודה בקובץ `closure-gate-check.yml` שרצה ב־`workflow_run` (הגדרה מגיעה מ־`main`, לא מה־PR) וקוראת את היומן בתפקיד הקריאה, ומפרסמת check בשם `closure-gate`; להוסיפו ל־9 הבדיקות | הסוכן אינו יכול לשנות את קוד השער במסגרת ה־PR שהוא בודק. **שינוי workflow: אישור נפרד** |

### 3.3 מסד הנתונים (Supabase) — הצעה בלבד, **לא הוחלה**
מטרה: תפקיד אחד עם קריאה בלבד לעמודות שהשער קורא (`id, task_key, from_actor, to_actor, status, topic, what_we_did, open_threads, assignment_scope, dispatch_session_id, parent_assignment_id, created_at, archived, superseded_by_id`) — שהוא `WORKLOG_QUERY` הקיים, לא יותר.

```sql
-- PROPOSAL · NOT APPLIED · דורש אישור מדויק של ZURIEL לקובץ ולגיבוב שלו (§0.4). אין בו סיסמה: היא נקבעת בממשק, לא ב־SQL.
create or replace view public.work_log_gate_export_v1 as
  select id, task_key, from_actor, to_actor, status, topic, what_we_did, open_threads, assignment_scope,
         dispatch_session_id, parent_assignment_id, created_at, archived, superseded_by_id
  from public.work_log;
revoke all on public.work_log_gate_export_v1 from public, anon, authenticated;
create role closure_gate_reader login nosuperuser nocreatedb nocreaterole noinherit connection limit 3;
alter role closure_gate_reader set default_transaction_read_only = on;
alter role closure_gate_reader set statement_timeout = '15s';
grant usage on schema public to closure_gate_reader;
grant select on public.work_log_gate_export_v1 to closure_gate_reader;
-- ROLLBACK (מנוסח, לא הורץ):
--   revoke all on public.work_log_gate_export_v1 from closure_gate_reader;
--   drop role closure_gate_reader; drop view public.work_log_gate_export_v1;
```
- השער ייקרא דרך `WORKLOG_QUERY` מול הצפייה (שינוי קוד קטן ונפרד, באישור), בחיבור ה־pooler עם הסיסמה כסוד סביבה (לא כסוד מאגר גלוי ל־PR).
- ההגנה על הסוד: הסוד יושב ב־**Environment** של GitHub בשם `closure-gate` שעבודת `workflow_run` בלבד רשאית לקרוא. כך שינוי workflow בתוך PR אינו חושף אותו. אין העברת הסוד לסוכנים ואין שימוש בו בשום עבודה אחרת. החשיפה במקרה הגרוע: קריאה בלבד של שורות יומן התיאום (בלי נתוני משתמשים).
- **ללא RLS חדש** ו**ללא שינוי בטבלה**; `work_log_admin_all` נשארת.
- **פער תקפות אישורים:** תפקיד קריאה לבדו **אינו** פותר זיוף: הכותבים הקיימים (כל סוכן עם `execute_sql`, ו־`service_role`) יכולים לכתוב שורת `ZURIEL_APPROVAL_RECORDED`. הפתרון הוא הבחנה בין דיווח סוכן לאישור בעלים מאומת, בסעיף 3.4.

### 3.4 G15 · הבחנה בין דיווח סוכן לאישור בעלים מאומת (תכנון; לא מומש)
**העיקרון:** שורת יומן היא **דיווח סוכן** (`AGENT_REPORT`), גם כשהיא נושאת את הסטטוס `ZURIEL_APPROVAL_RECORDED` ואת הציטוט. רק שורה שנושאת **חתימה של ZURIEL** שהשער מאמת היא **אישור בעלים מאומת** (`OWNER_VERIFIED`). הקריאה (§3.3) קובעת מי רואה את השורות; החתימה קובעת מי כתב אותן.

| רכיב | הפתרון | למה זה עומד מול כותב קיים |
|---|---|---|
| מפתח | זוג מפתחות Ed25519 שאתה יוצר **במכשיר שלך** (`openssl genpkey -algorithm ed25519`). המפתח הפרטי לא עוזב את המכשיר ולא נכנס לסשן, לשיחה או למסד | סוכן אינו מחזיק מפתח פרטי, ולכן אינו יכול להפיק חתימה תקפה |
| המפתח הציבורי | נשמר במאגר (`docs/reviews/closure-gate-20261201/owner-approval-key.pub.pem`) תחת CODEOWNERS (§3.2): שינוי במפתח הוא שינוי בשער ודורש את אישורך כבעלים | סוכן שמחליף את המפתח הציבורי אינו ממוזג בלי אישורך |
| מה נחתם | הטקסט הקנוני של האישור: שורות `סוג`, `תחום`, `משימה`, `ראש`, `תוקף עד` והציטוט, ועוד `מזהה חד־פעמי` (nonce) | עריכת התחום או הראש אחרי החתימה מפילה את האימות; תוקף קצר (עד 24 שעות) וראש מדויק מונעים שימוש חוזר |
| איפה החתימה | שורה `חתימה: ed25519:<base64>` בגוף שורת האישור, כמו שאר שדות הפורמט הקיים (`ציטוט / סוג / משימה / תחום / תוקף עד`). אין טבלה, עמודה או RPC חדשים | הסוכן רושם את השורה כרגיל; הערך שלה נקבע רק כשהחתימה מאומתת |
| מי מאמת | השער הקיים (`verifyApproval`, `decisionRow`, `--merge-check`), בפונקציה אחת בקוד: `crypto.verify` של Node מול המפתח הציבורי. הקוד אינו נוגע במסד ואינו דורש הרשאה | האימות נעשה בקורא, אחרי הכתיבה, ולכן אינו תלוי באיזו זהות כתבה את השורה |
| ביטול | החלפת המפתח הציבורי (אישור CODEOWNERS) מבטלת כל חתימה ישנה; רשימת `revoked` לפי nonce | מפתח שדלף אינו מאפשר זיוף לאחר ההחלפה |

**מה נחתם ומה לא (כדי לא להכביד):** חתימה נדרשת רק למחלקות שבהן זיוף גורם נזק בלתי הפיך או משחרר שער: חריגה ממיזוג (`סוג: חריגה-בלתי-תלוי`), גריעת יכולת (`גריעת-יכולת`), שינוי יכולת (`שינוי-יכולת`), החלשת בדיקה (`החלשת-בדיקה`), הפעלת אכיפה, והסרת עוקף. שאר האישורים ממשיכים בשיחה כמו היום.

**הוכחה שהמנגנון עובד (הורצה בסביבת בדיקה זמנית, לא במאגר ולא מול מסד):** חתימה אמיתית על טקסט האישור: **תקפה**. אותה חתימה על טקסט שהתחום בו נערך: **נפסלת**. אותו טקסט חתום במפתח אחר של סוכן: **נפסל**. שורה ללא חתימה: **נפסלת**. (`openssl pkeyutl -sign -rawin` אצל הבעלים, `node:crypto` בשער; OpenSSL 3.0.13.)

**שלבי הכנסה (כל אחד באישור נפרד, ראו §8):**
1. **שלב 0 (היום):** כל שורת אישור ביומן היא דיווח סוכן. אישור מחייב הוא האישור שבשיחה. השער בודק לפי תוכן (`decisionRow`: סוג, תחום מדויק, תוקף, ביטול והחלפה) ומוסיף הערה «רשומת סוכן לא חתומה (G15)» לכל החלטה שאושרה כך; הוא אינו יכול להבחין בזהות הכותב עד שלב 1.
2. **שלב 1:** יצירת המפתח ופרסום המפתח הציבורי (אישורך ופעולה במכשיר שלך). קוד האימות נכנס במצב דיווח: בכל `--merge-check` מוצג `OWNER_VERIFIED` או `AGENT_REPORT` לכל אישור.
3. **שלב 2:** חריגות ממיזוג, גריעות, שינויי יכולת והחלשות בדיקה מחייבים `OWNER_VERIFIED`. אישור בשיחה לבד אינו מספיק למחלקות אלה.
4. **שלב 3 (תלוי בשלבים 6–8 ובאישור SQL נפרד):** טריגר שדוחה כתיבה של הסטטוס `ZURIEL_APPROVAL_RECORDED` בלי חתימה, ו־RPC כותב יחיד. זה מקשה מעבר לאימות בקורא ואינו תנאי לו.

**עלות לבעלים:** פעולה חד־פעמית של יצירת מפתח, ושורת פקודה אחת לכל אישור ממחלקה חתומה (אני מציג את הטקסט הקנוני; אתה חותם ומדביק את החתימה). חלופה בלי חתימה ידנית: אישור GitHub על הראש המדויק לפי §3.2, אחרי שהסוכנים אינם Admin.

## 4. התאמה לכל הסוכנים: מטריצת קבלה (מילוי אחרי אישור, לפני ביטול גישה ישנה)

| זהות / ערוץ | מצב נוכחי (נקרא או בהנחה מסומנת) | נדרש להמשך עבודה | זהות חדשה | בדיקת התאמה (צפוי) |
|---|---|---|---|---|
| Claude Code (ענן) | פועל כ־`zuriel337` דרך ה־proxy (הוכח מה־ruleset ב־3.12); Hooks ב־`.claude/settings.json` | דחיפה לענפי `claude/*`, פתיחת PR, קריאה | App + אסימון Claude | `git push` לענף `claude/x` ✔; `git push origin main` ✘ (שרת); `gh api … /merge` ✘ (הרשאות ו־ruleset); `gh api … -X PUT contents` על main ✘ |
| Codex | אותה זהות; Git Hooks בלבד (אין PreToolUse); UNVERIFIED מה הוא מריץ | דחיפה לענפי `codex/*`, PR | App + אסימון Codex | כמו Claude + `core.hooksPath` מותקן (`npm install` → `prepare`) |
| GPT (אם פועל מול המאגר) | UNVERIFIED | לפי הצורך; ללא מיזוג | אסימון נפרד או ללא גישה | כמו Claude |
| ZURIEL (דפדפן/GitHub) | Admin | מיזוג, אישור, ruleset | חשבון אישי (עם 2FA) | מיזוג PR בכפוף לבדיקות ✔; עוקף חירום לפי החלטה |
| GitHub Actions | `GITHUB_TOKEN` (הרשאה לפי עבודה) | קריאה; פרסום check בעבודת השער בלבד | ללא שינוי | עבודת השער רצה מ־`main`, קוראת את התפקיד ומפרסמת |
| Vercel MCP | טוקן צוות, UNVERIFIED היקף | פריסה והזזת alias רק באישור (§0.4) | ללא שינוי בשלב זה; בדיקת היקף | `get_project` ✔ לא נדרש שינוי; פעולות כתיבה נשארות באישור |
| Supabase MCP | UNVERIFIED היקף; מריץ SQL בהרשאה גבוהה | קריאה; כתיבה רק לפי §0.4 | ללא שינוי בשלב זה | תפקיד השער נפרד מזה |
| משימות מתוזמנות (CCR) | רצות בזהות היוצר | אותו דבר כמו הסוכן שיצר | כמו הסוכן | נבדק עם הסוכן |

## 5. הגנת סודות
- הסוכנים אינם מחזיקים טוקן Admin, טוקן ruleset או סוד של Actions. אסימוני האפליקציה בעלי הרשאה על תוכן ו־PR בלבד.
- סוד חדש נוצר רק דרך `request_credential`/ממשק ההגדרות, ונרשם **שם בלבד** ביומן; ערך אינו נכתב לקובץ, לתיעוד או ל־commit.
- בדיקת סריקה לפני כל commit בענפי האכיפה: `git diff --cached | grep -Ei 'password|secret|token|apikey'` (ללא ערכים אמיתיים בשום קובץ).
- אחרי החלפה: סיבוב (rotation) של כל אסימון שעבר דרך שיחה בעבר, אם קיים. **UNVERIFIED אם קיימים כאלה**: נדרשת סקירה שלך.

## 6. ביטול גישה ישנה: סדר
1. הנפקת זהות חדשה לסוכן X ובדיקת התאמה (סעיף 4) בענף בדיקה.
2. מעבר הסוכן X לזהות החדשה. עבודה יומית אחת בלי תקלות.
3. ביטול האסימון הישן של X (OAuth/PAT) **רק אז**; רישום ביומן: סוכן, מועד, מזהה אסימון (בלי ערך).
4. אחרי שכל הסוכנים עברו: הסרת Admin מרשימת העוקפים ב־ruleset (או הצרתו), והפעלת CODEOWNERS ואישור על ראש מדויק.
5. ביקורת סיום: ריצה של מטריצת הקבלה במלואה, ובדיקה שאין אסימון ישן פעיל (רשימה מאומתת בידך).

## 7. מסלול חזרה
| שלב | חזרה | זמן | אומת |
|---|---|---|---|
| ruleset | `gh api -X PUT repos/zuriel337/sod1820/rulesets/19635630 --input ruleset-protect-main-BEFORE-20261203.json` (אחרי הסרת שדות לקריאה בלבד: `id`, `source`, `created_at`, `updated_at`, `_links`) | דקות | נוסח בלבד, לא הורץ |
| CODEOWNERS | מחיקת הקובץ ב־PR או כיבוי `require_code_owner_review` | דקות | נוסח בלבד |
| תפקיד/צפייה במסד | `revoke … ; drop role closure_gate_reader; drop view …` (סעיף 3.3) | שניות | נוסח בלבד; **להריץ בבידוד לפני אישור היישום** |
| זהות הסוכן | החזרת האסימון הישן כל עוד לא בוטל; לכן ביטול רק בסוף (סעיף 6) | שעות | n/a |
| עבודת `closure-gate` | הסרתה מרשימת הבדיקות החובה ו־`required-checks.json`, או `CLOSURE_GATE_ENFORCE=0` | דקות | נוסח בלבד |

## 8. אישורים נדרשים ממך (נוסח מוצע; כל אחד נפרד, לפעולה ולקומיט מדויקים)
1. **בדיקה ידנית (3.1):** מסירת הרשימה (שמות והרשאות בלבד).
2. **זהות נפרדת לסוכנים:** «מאשר יצירת GitHub App `sod1820-agents` בהרשאת Write ללא Admin, ואסימון נפרד לכל סוכן» (הפעולה בידך בממשק; הסשן לא יוצר זהויות).
3. **תפקיד קריאה:** «מאשר החלת קובץ ה־SQL `<שם+גיבוב>` בפרויקט `linswmnnkjxvweumprav`, תפקיד `closure_gate_reader` וצפייה `work_log_gate_export_v1`» (SQL: לא הוחל).
4. **Environment וסוד:** «מאשר Environment בשם `closure-gate` וסוד בשם `CLOSURE_GATE_DB_URL`, בהזנה שלי בלבד».
5. **עבודת CI:** «מאשר הוספת `closure-gate-check.yml` (`workflow_run`) כבדיקת חובה עשירית ועדכון `required-checks.json`».
6. **CODEOWNERS:** «מאשר יצירת `.github/CODEOWNERS` לנתיבי השער והפעלת `require_code_owner_review`».
7. **Ruleset:** (א) «מאשר הסרת תפקיד Admin מרשימת העוקפים של `protect-main`» (ב) «מאשר `required_approving_review_count=1` עם ביטול אישור בדחיפה» או «מחליט להשאיר אישור בשיחה בלבד».
8. **ביטול גישה ישנה:** «מאשר ביטול האסימון הישן של <סוכן>» לכל סוכן בנפרד, אחרי שבדיקת ההתאמה שלו עברה.
8א. **G15:** «מאשר יצירת מפתח חתימה בבעלותי ופרסום המפתח הציבורי בקובץ `owner-approval-key.pub.pem`; ומאשר שגריעת יכולת, שינוי יכולת, החלשת בדיקה וחריגה ממיזוג יחייבו אישור חתום» (שלב 1 ושלב 2 של §3.4, כל אחד בנפרד).
9. **הפעלת האכיפה:** `CLOSURE_GATE_ENFORCE=1` ו־`closure-gate.enforce true`, רק אחרי 2–8.

## 9. מה לא נבדק
קולבורטורים, Apps, סודות, Environments, הרשאות Actions וטוקני Vercel/Supabase (חסומים ב־proxy); התנהגות Codex ו־GPT בפועל; הרצת תפקיד/צפייה בבידוד (לא הורצו: ללא SQL); האם `workflow_run` מפרסם check שניתן לסמן כחובה (מימוש ובדיקה אחרי אישור 5).
