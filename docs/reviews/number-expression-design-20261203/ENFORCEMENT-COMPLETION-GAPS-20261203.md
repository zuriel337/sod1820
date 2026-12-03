# 337 · השלמת קבלת מנגנון האכיפה המרכזי · מסירת פערים אחת ותוכנית השלמה · 3.12.2026

TO=ZURIEL. משימה: `number-expression-design-337` (המשך אותו תחום; השער החזיר `CONTINUE_EXISTING`). ענף `claude/number-expression-design-z87uu9`, בסיס `origin/main` `dea314b52c`.
**מצב לפי סולם §12: DOCUMENTED + BRANCH-ONLY (לאחר commit/push).** לא IMPLEMENTED, לא MERGED, לא DEPLOYED. קריאה בלבד: לא הופעלה אכיפה, לא שונו הרשאות, לא נמזג ולא נפרס, לא הוחל SQL, לא נכתב דבר למסד חוץ מרשומת יומן, ההקפאה `CLOSURE_GATE_FREEZE_337_20261201` נשארה, חוק התיאום v19 וחוק השחרור v4 (`deploy_on_request`) לא שונו, רכיבי המדידה לא נגעו.

**חוזים שחלים:** `inter_agent_coordination_law` v19 §95 (שער הסגירה) · `deploy_on_request` v4 · `experience_governance_foundation_v1_law` v11 + ההרחבה «PRODUCT CAPABILITY INTEGRITY / REDESIGN ACCEPTANCE» במסמך 30 (3.12.2026, סעיפים 1–7) · מסמך 4 (`publishing_conventions`) נקרא: ההרחבה של 3.12 בו עוסקת ב־Discover ואינה משנה את מנגנון האכיפה; הדרישה שבה «אין לטענת שער אוטומטי לפני שמומש ואומת» נשמרת כאן.

## 1. מה נעשה שימוש חוזר, ומה לא הורץ שוב
נקרא ולא הורץ מחדש (הוכח בחבילות קיימות): סוויטת שער הסגירה (תשעה קובצי בדיקה בצעד `legacy-production-lock`), B1 (#1643, #1646, #1647, #1649), שומר המיזוג (#1651), התקנת Hooks דרך `prepare` (#1643), חבילת `JOINT-RELEASE-AND-ENFORCEMENT-20261203.md` ו־`ENFORCEMENT-ACCEPTANCE-20261202.md` (ענף `ccr-ae2778d6-3y7z6w` @`1e3e5e25a1`), `required-checks.json`.
הורץ או נקרא מחדש היום, בקריאה בלבד: ה־ruleset החי; לוח השער (103 פריטים); `G1 smoke` על `origin/main` (58/58, 0.7 שניות, בסיס הרצה); בדיקת ה־smoke עם תמונת מצב מרוענת בעותק זמני (נמחק, לא נדחף); סריקה סטטית של 87 החוקים; בדיקת כוונות ה־Hook כפונקציה טהורה (לא בוצעה אף פקודה מסוכנת).

## 2. מצב המנגנון המרכזי (נקרא 3.12)

| רכיב | מצב | ראיה |
|---|---|---|
| חוק v19 §95 | פעיל | `public.nodes` `inter_agent_coordination_law` v19 `is_active=true` |
| `closure-gate-2029.mjs` + `closure-gate-hook-2029.mjs` | **MERGED**, מצב דיווח | main; `core.hooksPath=.githooks`; `closure-gate.enforce` לא מוגדר |
| Hooks של Claude Code (SessionStart, PreToolUse) | **MERGED** (#1638) | `.claude/settings.json` |
| התקנת Git Hooks לכל שכפול (`prepare`) | **MERGED** (#1643) | `package.json` `prepare` |
| ייצוא יומן ממוקד, ייצוב בעלות, אישור אינו בעלות (B1) | **MERGED** (#1643, #1646, #1647, #1649) | `JOINT…` §4 |
| שומר מיזוג בתוך ה־Hook | **MERGED** (#1651), **רק ב־Claude Code** | `closure-gate-merge-guard-2029.test.mjs` |
| צעד «Closure gate» ב־CI | פועל בדיווח; הערך של `vars.CLOSURE_GATE_ENFORCE` **לא נקרא** (ה־proxy חוסם נתיבי Actions); לפי `JOINT…` 3.12 כבוי | `legacy-production-lock.yml:54-82` |
| `protect-main` (19635630) | פעיל: 9 בדיקות חובה, `strict=false`, 0 מאשרים, **עוקף: תפקיד Admin, `always`** | `gh api …/rulesets/19635630`, נקרא 3.12 |
| מבחני קבלה 1, 2, 5, 6 | **לא הורצו** (1, 2 דורשים הפעלה מבוקרת) | `JOINT…` §4 |
| תיעוד השער ב־main | **חסר**: `CLAUDE.md` ו־`AGENTS.md` מפנים אל `docs/reviews/closure-gate-20261201/README.md`, שאינו קיים ב־`origin/main` (ב־main רק `ci-1627/`). הקובץ והחבילה כולה יושבים בענף `ccr-ae2778d6-3y7z6w` (מושהה, בעלים GPT/`PARKED_337_20261202_G21_REF_EXACT`) | `git ls-tree origin/main`; בדיקת קישורים |

## 3. מניעת עקיפה לכלל הסוכנים: מה כבר חוסם ומה פתוח

**מה שחוסם בפועל היום (בשני המצבים, דיווח ואכיפה):** דחיפה ישירה ל־`main` מתוך `git push` (ב־Claude: ה־Hook; בכל שכפול עם `core.hooksPath`: `pre-push` שקורא את ה־refs האמיתיים), `READ_ONLY`, ומיזוג PR בלי `--merge-check` שהחזיר `APPROVAL_READY` לראש המדויק (Claude Code בלבד).

**בדיקה סטטית של כוונות ה־Hook** (`intentOf`, פונקציה טהורה; לא הורצה אף פקודה):

| פקודה | סיווג ה־Hook | משמעות |
|---|---|---|
| `…/pulls/N/merge`, `gh pr merge`, `gh pr merge --auto`, `curl PUT …/merge`, כלי MCP | `merge` | נבדק מול הקבלה |
| `git push origin HEAD:main`, `GIT_DIR=.git git push …` | `push`, `toMain=true` | נחסם |
| **`PUT …/pulls/N/ccr/auto_merge`** (הנתיב המאושר בסביבה זו) | `none` | **לא נבדק: מיזוג אוטומטי אחרי ירוק עוקף את שומר המיזוג** |
| **`POST …/merges` (`base=main`)** | `none` | **מיזוג ענף לתוך main בלי PR ובלי שומר** |
| **`PUT …/contents/<קובץ>` (`branch=main`)** | `none` | **קומיט ישיר ל־main דרך API** |
| **`PATCH …/git/refs/heads/main`** | `none` | **הזזת main דרך API** |
| **`sh -c 'git push origin HEAD:main'`** | `push`, `toMain=false` (גרש סוגר נקרא כחלק משם הענף) | **נחסם רק אם `pre-push` מותקן בשכפול** |
| `python -c "…subprocess…push"` | `none` | כנ״ל |
| כתיבה דרך `sed -i` או הפניית פלט ב־Bash | `none` | הכתיבה מבוקרת רק בכלי Edit/Write |

**מגבלות מבניות (תועדו ב־`ENFORCEMENT-ACCEPTANCE` §10–11, אומתו שוב היום מול ה־ruleset):**
1. השער בצד הסוכן הוא שכבה אחת. Codex פועל ב־Git Hooks בלבד (אין שומר מיזוג, אין Hook כתיבה). מיזוג מממשק GitHub אינו עובר באף Hook.
2. **שום כלל בצד GitHub אינו מחייב היום סוכן:** כל הסוכנים פועלים בזהות `zuriel337` (Admin), והעוקף `always` מבטל גם את תשע בדיקות החובה וגם את חובת ה־PR. לכן `--no-verify`, עריכה דרך Bash, ו־API ישיר אינם נעצרים בשרת.
3. צעד ה־CI אינו קורא את היומן, ולכן אינו מכריע בבעלות, בחריגות ובחפיפה מול ענפים בלי PR (נבדק רק ב־`--merge-check` שבצד הסוכן).
4. בדיקת ה־Hook עצמה מזהה לפי טקסט הפקודה: גם הערה או heredoc שמכילים `pulls/N/merge` נחסמים (אירע היום; בטוח, אבל מעיד על התאמה לפי מחרוזת ולא לפי פעולה).

**מסקנה:** ביטול עקיפה מלא אינו ניתן להשגה בתיקון קוד בלבד. נדרשות שלוש שכבות: (א) סגירת פערי הסיווג ב־Hook הקיים; (ב) כלל בצד GitHub שאינו ניתן לעקיפה לאף סוכן; (ג) שער CI שמכריע בעצמו עם גישת קריאה ליומן. (ב) ו־(ג) הן החלטות שלך (§7).

## 4. מפת 87 החוקים הפעילים

קובץ מלא: `ENFORCEMENT-LAW-MAP-87-20261203.tsv` (87 שורות; מזהה, גרסה חיה מול גרסה בתמונת G1, בעלים קנוני, משפחה, קבצי מימוש, בדיקות, מחלקה, סטייה, מימוש מוצהר). מקורות: `public.nodes` (חי), `audits/g1-agent-entry/G1_LAWS_ACTIVE_SNAPSHOT_20261112.txt`, מפת הבעלים, `required-checks`, הצעדים בקבצי ה־workflow של בדיקות החובה. **אין חוק, מרשם או מנגנון חדשים: זה ייצוא חד־פעמי של המפות הקיימות.**

**ממצאים:**
- **87 מתוך 87 חוקים מוכרעים לבעלים** (`owner_routing.canonical_owner`, `RESOLVED*`) והבעלים רשום במפת הבעלים. אין חוק יתום ואין שרשרת שבורה.
- **תמונת G1 המעודכנת בקובץ (12.11) מיושנת: 27 חוקים בגרסה אחרת (למשל `traffic_intelligence_law` 11→14, `truth_axes_foundation_law` 3→6, `inter_agent_coordination_law` 18→19), ו־5 בעלים התחלפו** (`canonical_colors_law`, `sod1820_canonical_identity_law`, `worlds_color_law` ל־`SOD1820_DESIGN_CONTRACT_V2.md`; `brand_spelling_law`, `logo_integrity_law` ל־`sod1820_canonical_identity_law`). ה־smoke עובר (58/58) כי הוא בודק עקביות פנימית בלבד: «לא רואה סטייה חיה אחרי תאריכו».
- **רענון התמונה אינו אוטומטי ואינו חופשי.** עותק זמני עם תמונה מרוענת הניב **56/58**: (1) נדרשת שורת אישור `D|SOD1820_DESIGN_CONTRACT_V2.md|work_log:<uuid>|תאריך` (בעלים חדש של מסמך), (2) יש להסיר את `SOD1820_DESIGN_CONTRACT_V1.md` מרשימת הפערים הידועים ב־smoke. זו בדיוק ההגנה שהשער נועד לספק, ולכן הרענון הוא החלטה שלך (§7, אישור 2).

**סיווג אכיפה (לפי הפניה בשם בקוד ובבדיקות; אינדיקטור, לא הוכחת התנהגות):**

| מחלקה | משמעות | מס׳ | חוקים |
|---|---|---|---|
| **G** | בדיקה התנהגותית שמזכירה את החוק רצה בבדיקת חובה או בבנייה | 13 | `canonical_ui_components_law`, `deploy_on_request`*, `experience_governance_foundation_v1_law`, `foundation_closure_protocol_law`, `inter_agent_coordination_law`*, `moment_clock_law`, `reality_graph_law`, `shitat_haechad_alef_law`, `site_flags_lock_law`, `traffic_intelligence_law`, `writer_material_home_law`, `zero_navigation`, `zero_scale_law` |
| **S** | מוזכר רק בבדיקות מבנה/ניתוב (G1, חוזים): הניתוב מוכח, ההתנהגות לא | 8 | `big_number`, `gematria_engine_law`, **`number_page_law`**, `platform_tiers_law`, `raziel_companion_layer_law`, `sod1820_canonical_identity_law`, `video_transcription_law`, `worlds_color_law` |
| **W** | יש בדיקה התנהגותית שרצה רק בצעד לא־חובה | 8 | `els_single_engine_law`, `person_foundation_contract_law`, `post_og_image_law`, `research_gold_hints_law`, `research_intake_foundation_contract_law`, `research_strategy_layer_law`, `system_suggestions_law`, `truth_axes_foundation_law` |
| **W0** | יש בדיקה, והיא אינה מוזכרת באף workflow | 11 | `ai_analyze_contract`, `canonical_methods_registry_law`, `content_translation_law`, `els_research_layer_law`, `gematria_auto_registry_law`, `legacy_content_protocol`, `live_state_resolution_law`, `live_state_sync_law`, `research_workspace_law`, `shared_expression_extraction_contract_v1`, `subscription_funnel_law` |
| **I** | מימוש מזכיר את החוק, אין בדיקה בשמו | 27 | כולל **`canonical_colors_law`, `mobile_acceptance_law`, `relative_time_display_law`, `golden_entity_law`, `logo_integrity_law`, `workspace_layout_standard`, `zuriel_surname_privacy_law`** |
| **N** | אין קובץ שמזכיר את החוק בשמו | 20 | חוקי עריכה/קול/מסד (למשל `post_system_voice_law`, `no_kolel_no_additions`, `work_log_authority_law`, `preserve_linked_row`, `raw_vs_curated`, `auto_share_uses_live_post_law`) |

\* `deploy_on_request` ו־`inter_agent_coordination_law`: סווגו G ידנית לפי סוויטת שער הסגירה (תשעה קובצי בדיקה בבדיקת החובה).

**מגבלות השיטה (לא להסיק מעבר להן):** הפניה בשם אינה אכיפה, והעדר שם אינו העדר אכיפה. חוקי מסד (RLS, RPC, טריגרים) נאכפים לעיתים בלי שם החוק בקוד (`N`/`I` אינו «לא נאכף»). חוקי קול, עריכה ושפה נאכפים בביקורת בעלים ולא באוטומציה. שמות כלליים (`big_number`, `root_exception`) עלולים לייצר התאמת־שווא. הפרשנות לכל חוק שייכת לבעליו; **לא מוצע ליצור בדיקה לכל חוק**: ההצעה היא לסווג כל אחד מ־47 חוקי `I`+`N` לאחד משלושה (נאכף במסד ומוכח ב־`tests/sql`; נאכף בביקורת בעלים ומתועד כך; דורש בדיקה) בידי הבעלים שלו, ולהתחיל בחוקים הנוגעים בקבלה של מספר/עולם (`mobile_acceptance_law`, `canonical_colors_law`, `relative_time_display_law`, `number_page_law`, `worlds_color_law`).

## 5. שימור יכולות במסלול הקבלה והשחרור (מקרי כיול: דף המספר והעולם)

**הדרישה (מסמך 30 §3, 3.12):** כשל שימור או ראיה מחייבת חסרה חוסמים `READY_FOR_APPROVAL`, מיזוג ושחרור; בדיקה ירוקה, תמונה או רשימת כפתורים אינן ראיה; אין להחליש בדיקה; אין לטעון ששער קיים לפני שמומש ואומת.

**מצב נוכחי (נקרא):**

| נושא | מצב |
|---|---|
| מפקד יכולות | קיים כנגזרת: `docs/site-action-map-2029.json` (מספרים: 9 נתיבים, 82 תוויות כפתור, 34 RPC; עולם: 13 נתיבים, 143 תוויות, 50 RPC). הבדיקה `site-e2e-map` מוודאת ש**המפה עדכנית** (נוצרה מחדש), **לא** שיכולת לא נעלמה: אחרי מחיקת יכולת ויצירה מחדש היא עוברת |
| מקדים לרצף (ratchet) | קיים לכפתורים בלבד (`button-family-guard`, `button-family-baseline-2029.json`: רק יורד). אין מקביל ליכולות |
| שער הסגירה / `--merge-check` | בודק בעלות, חפיפה, חריגות, ראש, בדיקות חובה. **אינו בודק שימור יכולות** |
| בלוק הסגירה (`--after`) | שורת «חוזה» קיימת; אין שורת שימור יכולות |
| תרחישי הקצה לקצה (`qa/site-e2e-families.json`) | 11 משפחות: אין בהן משפחת מספר ואין משפחת עולם |
| ראיות בדיקה של מקרי הכיול | 131 קובצי בדיקה למספר/עולם: **39 בבדיקות חובה, 5 בצעדים לא־חובה, 87 אינם מוזכרים באף workflow**, וביניהם כל סוויטת `number-*.browser.cjs` (קבלת עמוד מלא, מעברים, סדר נייד, מקור לשונית) ו־`public-world-*.browser.cjs` |
| כלל ברמת המאגר | 1,409 קובצי בדיקה: 570 מוזכרים באיזשהו workflow, 391 בבדיקות חובה או בבנייה, 839 באף אחד (גבול עליון; כולל עזרים, קבצי fixture ובדיקות ידניות) |
| תחולה לפי נתיב (S13 בתוכנית) | לא מומשה. הנוהל «בדיקת יכולת» (`docs/system-map-gate.md#capability-check`) הוא התנהגותי בלבד, כלשונו |
| דף המספר (המועמד) | תנאי S1–S13 בתוכנית (S2, S3, S4, S5, S8, S10, S12, S13 עדיין MISSING); המועמד אינו מוכרז כמתקבל |
| העולם | #1652 מוזג (רשומה `25e193e1`); מיזוג אינו הוכחת פריסה או שלמות; #1654 (מנהל צפנים ומדיה) חסום ב־`Mobile + Accessibility Acceptance` |

**שילוב מוצע במסלול הקיים (ללא מפקד, חוזה או מערכת חדשים):**
1. **מקדים יכולות לפי תחום**, בדגם `button-family-baseline`: קובץ baseline אחד שנגזר מ־`site-action-map` הקיים (נתיבים, תוויות, RPC, בדיקות) לשני התחומים `gematria-numbers` ו־`world-library`; מותר לרדת רק עם שורת אישור גריעה (לפי מסמך 30 §2), ירידה בלי אישור נכשלת. יצירה מחדש של המפה אינה מעדכנת את ה־baseline.
2. **שורת «שימור יכולות» בבלוק הסגירה הקיים:** תחום (נגזר מנתיבי המשימה לפי המפה הקיימת, כך שמשימה שאינה נוגעת בתחום מקבלת «לא חל»), הפניה למפקד לפני/אחרי (הקיים), גריעות לא מאושרות = 0, ראיות. נבדק ב־`--after`, ובתוך `--merge-check` כתנאי ל־`APPROVAL_READY`.
3. **חיבור הראיות הקיימות לשערים הקיימים:** הכללת סוויטות הדפדפן של מספר ועולם ב־`release-visual-gate` (כבר מריץ `Mobile + Accessibility Acceptance`) או ב־`live-contracts-2029`; שתי משפחות (`number`, `world`) בקובץ `qa/site-e2e-families.json` הקיים ובמריץ `/check-site` הקיים; **ללא בדיקות חדשות** חוץ ממה שחסר ל־S2, S3, S5, S10, S12.
4. **הסמכות לעבודה בלי ריצה:** כל מה שלא רץ מסומן UNVERIFIED בבלוק (לא PASS).

## 6. רשימת הפערים (מקור אחד)

| # | פער | חומרה | ראיה | סגירה |
|---|---|---|---|---|
| G1 | שומר המיזוג והסיווג בצד הסוכן אינם מכסים `auto_merge`, `POST /merges`, `PUT /contents` על main, `PATCH /git/refs`, וחילוץ הגרש ב־`sh -c` | גבוהה | §3, בדיקה סטטית | תיקון ב־Hook הקיים + בדיקות שליליות |
| G2 | ה־ruleset אינו מחייב אף סוכן (Admin `always`), זהות אחת לכולם | גבוהה | `gh api` 3.12 | החלטות GitHub (§7, 6–7) |
| G3 | צעד ה־CI אינו קורא יומן; לכן אינו שער בלתי עוקף | גבוהה | `legacy-production-lock.yml`, `ENFORCEMENT-ACCEPTANCE` §11 | תפקיד קריאה + סוד Actions (§7, 8) |
| G4 | Codex ומיזוג מממשק GitHub אינם מוגנים ב־Hook מיזוג | גבוהה | §3 | נסגר רק עם G2+G3 |
| G5 | מבחני קבלה 1, 2, 5, 6 לא הורצו; ערך `CLOSURE_GATE_ENFORCE` ב־Actions לא נקרא | בינונית | `JOINT…` §4 | הפעלה מבוקרת (§7, 9) |
| G6 | `CLAUDE.md` ו־`AGENTS.md` מפנים לקובץ שאינו ב־main (`closure-gate-20261201/README.md`) | בינונית | בדיקת קישורים | §7, אישור 1 |
| G7 | תמונת G1 (12.11) מיושנת: 27 גרסאות, 5 בעלים; הרענון חסום בשער עד אישור | בינונית | §4 | §7, אישור 2 |
| G8 | אין שער שימור יכולות בקוד; מפת הפעולות אינה מקדימה (ratchet) | גבוהה לקבלה | §5 | §7, אישור 4 |
| G9 | 87 מבדיקות המספר והעולם אינן רצות באף workflow; אין משפחות מספר/עולם ב־e2e | גבוהה לקבלה | §5 | §7, אישור 5 |
| G10 | 47 חוקים (`I`+`N`) ללא בדיקה בשמם וללא סיווג «מסד/ביקורת/בדיקה» | נמוכה–בינונית | §4 | סיווג בידי הבעלים, ללא קוד חדש |
| G11 | 8 חוקי `S`, ובהם `number_page_law`: ניתוב מוכח, התנהגות לא | בינונית | §4 | כלול ב־§5 (3) |
| G12 | הלוח: 69 מושהים, 21 ממתינים להחלטה, 7 חסומים, 4 הוחלפו (מוכח), 2 ייתכן שהוחלפו; הכרעה פרטנית עדיין לא נעשתה | בינונית | `--start` 3.12 | החלטה פרטנית שלך; אין סגירה גורפת |
| G13 | `--after` אינו מוצא ראיית MERGED לענף שנמחק אוטומטית במיזוג | נמוכה | `JOINT…` §4 | מתועד, לא תוקן |
| G14 | `canonical_colors_law` v3 (DB) ו־`SOD1820_DESIGN_CONTRACT_V2.md` (ענף הפלטה) אינם תואמים עד עדכון נפרד | נמוכה | פרוסה 1 | אישור נפרד שכבר מתועד |

## 7. תוכנית השלמה לפי תלות, והאישורים המדויקים

כל אישור לפעולה ולקומיט מדויקים; אישור אחד אינו מורחב לאחר. «ענף + PR» אינו כולל מיזוג; מיזוג הוא אישור נפרד לכל PR (§0.4). אף שלב לא מופעל כאן.

| שלב | מה | תלות | אישור נדרש (נוסח מוצע) |
|---|---|---|---|
| **0** | מסירה זו | אין | commit/push של שני קבצי התוכנית בענף העיצוב, בלי PR. **בוצע** |
| **1** | הבאת תיעוד השער ל־main (G6): ענף חדש מ־`main` שמעתיק רק `docs/reviews/closure-gate-20261201/**` מ־`ccr-ae2778d6-3y7z6w` @`1e3e5e25a1`; חלופה: תיקון ההפניה למקור קיים | אין | **(1)** «מאשר פתיחת ענף חדש מ־main שמביא את `docs/reviews/closure-gate-20261201/**` מהענף `ccr-ae2778d6-3y7z6w` @`1e3e5e25a1` (ללא מיזוג הענף), ופתיחת PR לצורך זה». נדרש כי §0.2 אוסר על cherry-pick מענפים ישנים, והענף מושהה בבעלות GPT |
| **2** | רענון תמונת G1 ל־3.12 (G7): קובץ `G1_LAWS_ACTIVE_SNAPSHOT_20261203.txt`, שורת `D` ל־V2, הסרת V1 מהפערים הידועים ב־smoke, הרצת ה־smoke | אין | **(2)** «מאשר רישום `SOD1820_DESIGN_CONTRACT_V2.md` כבעל מסמך עבור `canonical_colors_law`, `sod1820_canonical_identity_law`, `worlds_color_law` ורענון תמונת G1 ל־3.12 בענף חדש ו־PR». הוא כולל כתיבת שורת יומן לאישור שהשער דורש |
| **3** | סגירת פערי הסיווג ב־Hook הקיים (G1): `auto_merge`, `/merges`, `/contents` ו־`/git/refs` על main, גרשיים ב־`sh -c`, ובדיקות שליליות; ללא Hook חדש | 2 לא נדרש, 1 מומלץ | **(3)** «מאשר שינוי `scripts/closure-gate-hook-2029.mjs` ובדיקותיו בענף חדש ו־PR (תשתית משותפת)» |
| **4** | שער שימור יכולות (G8, G11): baseline לשני תחומים נגזר מהמפה הקיימת, שורת שימור יכולות ב־`--after` ו־`--merge-check`, תחולה לפי נתיב | 3 (אותו קובץ שער, כותב יחיד) | **(4)** «מאשר שינוי `scripts/closure-gate-2029.mjs` ובדיקותיו להוספת שער שימור יכולות (מספר ועולם כמקרי כיול), בענף חדש ו־PR». מימוש בצעדים קיימים; ללא חוזה |
| **5** | חיבור הראיות הקיימות לשערים (G9): סוויטות הדפדפן של מספר ועולם ל־`release-visual-gate`/`live-contracts-2029`; משפחות `number`/`world` ב־`qa/site-e2e-families.json` | 4 (כדי שייחסמו בפועל), לא חוסם | **(5)** «מאשר עריכת workflow `release-visual-gate.yml`/`live-contracts-2029.yml` ו־`qa/site-e2e-families.json` בענף חדש ו־PR». נדרש כי שינוי CI מחייב אישור; כל שינוי בשמות בדיקות החובה דורש עדכון `required-checks.json` |
| **6** | זהות נפרדת לסוכנים ושינוי העוקף ב־`protect-main` (G2, G4) | 7 לפני 6 מומלץ | **(6)** «מאשר יצירת זהות GitHub נפרדת לסוכנים (App או משתמש שירות) ללא Admin» **ו־(7)** «מאשר הסרת עוקף ה־Admin מ־`protect-main` / צמצומו ל־`pull_request`». **אזהרה:** הסרה מחייבת גם אותך; חזרה: שורה אחת ב־Settings → Rules → `protect-main` → Bypass list |
| **7** | שער CI בלתי עוקף (G3) | 6 | **(8)** «מאשר תפקיד מסד לקריאה בלבד לתצוגה של `work_log` ולסוד Actions, בהחלה בנפרד עם גיבוב וחזרה» (SQL: לא הוחל, ולא יוחל בלי אישורך לקובץ המדויק) |
| **8** | הפעלה מבוקרת (G5): PR בדיקה עם חפיפה ו־PR בלי חפיפה, ריפליי סוכן חדש, בדיקת חזרה | 3, 4, 6–8 | **(9)** נוסח קיים: «מאשר `CLOSURE_GATE_ENFORCE=1` ו־`closure-gate.enforce true`.» חזרה: `gh variable set CLOSURE_GATE_ENFORCE --body 0` ו־`git config --unset closure-gate.enforce` |
| **9** | הכרעה פרטנית בלוח (G12) ובהסרת ההקפאה | 8 | **(10)** הכרעה לכל פריט/קבוצה (סגירה כמוחלף דורשת אישור לפריט), **(11)** «מסיר את ההקפאה `1ea220f9`» (רק בהוראה מפורשת, אחרי 8) |

**מה אפשר להפעיל כבר היום ללא אכיפה:** אין צורך בכלום; הדיווח כבר רץ. **מה אינו מותנה בכלום:** סיווג 47 חוקי `I`+`N` בידי בעליהם (G10).
**סדר מומלץ אם רוצים אכיפה אפקטיבית במינימום סיכון:** 1 → 2 → 3 → 4 → 5 (כולם ענף + PR, מיזוג נפרד לכל אחד), ובמקביל ההחלטות 6–8; ההפעלה (9) רק אחרי שהשכבות (3), (4) ו־(6–8) קיימות, כי כל עוד העוקף פתוח האכיפה בצד הסוכן מעכבת טעות ולא עוקפת כוונה.

## 8. מה לא נבדק
`CLOSURE_GATE_ENFORCE` ב־Actions (חסום ב־proxy); התנהגות Codex אמיתי; מיזוג מממשק GitHub; הרצת סוויטות הדפדפן של מספר ועולם; התנהגות כל חוק מעבר להפניה בשם; האתר החי (`BAD_BOT`). אין CI מקומי להצהרות כאן: ההרצות היו מקומיות בלבד.

## 9. מה שנשמר
v19, חוק השחרור v4, ההקפאה, הפרדת המדידה (26 רכיבים מוגנים; ללא נגיעה), Production (`b6bbae19b`), ההחלטות הפתוחות מהתוכנית (3, 10, 17).
