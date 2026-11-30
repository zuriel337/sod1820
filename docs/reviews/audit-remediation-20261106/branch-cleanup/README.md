# Branch cleanup, 7.11.2026 — criteria, dry-run and restore

Owner instruction: clean branches and logs that are 7 days old or more; keep Heichal (ההיכל) completely untouched; keep G4, the RC, `main`, active branches, open PRs, unmerged branches and unique work; keep security, audit and CI evidence; never delete on age alone; dry-run first; no DB, Storage or Production change.

## Rule (a branch is deleted only if ALL hold)

1. **Fully merged**: GitHub compare against `main` reports `ahead_by = 0` (every commit of the branch is already in `main`, so it carries no unique work). Tips unchanged since the compare (re-verified with `git ls-remote` immediately before the deletion).
2. **Inactive 7 days or more**: the tip commit is dated 31.10.2026 13:50Z or earlier.
3. **Not Heichal**: no match of `heichal|heikhal|hechal|hekhal|היכל` in the branch name or the tip subject (6 excluded).
4. **Not protected**: not `main`, the RC (`claude/sod1820-audit-rc-g93w32`), the Auth branch, not a head or base of any open PR (10 open PR heads and 2 stacked bases checked), not named like rc/g4/audit/release/cutover/rollback/baseline/backup/archive/keep/prod (10 excluded).
5. **Not referenced**: the name does not appear in any tracked non-doc file (workflows, `vercel.json`, Worker/Preview allow-lists, scripts, tests, migrations: 1 excluded), is not cited in any governance document, and is not cited in `docs/`, `audits/`, `planning/`, `research/`, `work/`, `tools/`, `exports/` as provenance (18 kept), and is not the named recovery pointer to the last Legacy production commit (`legacy-live-base`, kept).

## Dry-run numbers (1,537 remote branches)

| Class | Count | Action |
| --- | ---: | --- |
| `main` | 1 | keep |
| Updated in the last 7 days (active) | 109 | keep |
| 7 days or older, **unmerged** (unique commits not in `main`) | 1,189 | **keep** (instruction: unmerged branches and unique work) |
| 7 days or older, fully merged | 239 | |
| — of which Heichal | 6 | keep |
| — of which rc/g4/audit/release/cutover-named | 10 | keep |
| — of which cited in docs as provenance | 18 | keep |
| — of which referenced by name in code/config | 1 | keep |
| — of which recovery pointer (`legacy-live-base`) | 1 | keep |
| — **verified safe to delete** | **203** | listed in `deletion-manifest-20261107.tsv` |

Superseded-but-unmerged branches (39 superseded by the Legacy cleanup, 21 squash-merged without a PR, etc., see `branch-inventory.md` in the session evidence) are **not** deleted: they carry commits that are not in `main`, and the owner asked to keep unmerged work.

## Restore

Every deleted branch is fully contained in `main`; its tip is recorded in `deletion-manifest-20261107.tsv`. To restore one:

```
git push origin <tip_sha>:refs/heads/<branch>
```

## Execution result (7.11.2026)

* **Branches: 0 deleted.** Remote ref deletion is refused for this session: `git push origin --delete noop` (a branch whose tip was re-verified unchanged and fully merged) returned `HTTP 403` from the session's git proxy, and the GitHub MCP tools expose no delete-branch operation. Nothing was attempted by any other route. The 203 verified branches, with their tips, are in `deletion-manifest-20261107.tsv`; `delete-branches.sh` (dry run by default, `--apply` to delete) re-checks each tip against the manifest before deleting and is meant to be run by the owner.
* **Logs: 90 GitHub Actions run logs deleted** (listed in `actions-logs-cleared-20261107.txt`): scheduled, successful sitemap-update runs created on or before 31.10.2026, none cited anywhere in the repository. The run records remain; only log text was removed. Deleted via the Actions API (`204 No Content` each).
* **Logs kept, and why:** every CI log of the audit/RC/G4 evidence (runs cited in this directory and in `G4-FINAL-EVIDENCE.md`); all failed, cancelled and skipped runs (diagnostic value, cited in the CI-failure analysis); all runs from the last 7 days; the 3 failed sitemap runs; the `work_log/` document (CLAUDE.md retains historical records); the Supabase `work_log` table and any other database log (no DB change allowed); Vercel deployment/runtime logs (platform-managed, read-only here). GitHub expires the remaining Actions logs automatically after the repository's retention period.
* **Heichal:** 6 branches excluded by name/subject (`claude/heichal-gematria-capability-hook-v1`, `claude/heichal-gematria-opening-ui-wiring-v1`, `claude/beit-midrash-2029-golden-v1`, `claude/check-temple-access-attempts-u1xskv`, `claude/christina-engine-x9gvs8`, `claude/awesome-dirac-5ewam7`); no Heichal file, branch, log or process was touched.

## עדכון 337 · 30.11.2026

הסיווג מבוסס על מפת 7.11 והמצאי בגיטהאב מול `main` ב־`19625bed2a2cac1b8c578d088d163730d2af272c`. נבדקו שמות וראשי 1,690 ענפים ובסיסי וראשי 32 בקשות מיזוג פתוחות. הספירות הבאות מחלקות את הענפים פעם אחת. הן מתארות את מועד הקריאה.

| סיווג | ענפים | הראיה והטיפול |
| --- | ---: | --- |
| בשימוש | 35 | 34 שמות שונים שמשמשים ראש או בסיס לבקשה פתוחה, כולל main. נוסף עליהם ענף ההכנה של 337, `codex/337-retired-references-20261130`. שומרים את כל שרשראות התלות. |
| מועמדים לארכוב לפי המפה | 203 | כל השמות ב[רשימת 7.11](deletion-manifest-20261107.tsv) קיימים בדיוק באותו SHA, ואף אחד אינו ראש או בסיס של בקשה פתוחה. ההוכחה שהיו כלולים ב־main והבדיקה של הפניות אליהם מתוארכות ל־7.11. לפני החלטת ארכוב עתידית נדרש אימות מחודש של הכלה, הפניות, בעלות והגנות לפי הקריטריונים למעלה. |
| מסירה שהוחלפה | 1 | [#1618](https://github.com/zuriel337/sod1820/pull/1618) נסגרה וראש הענף שלה נשמר ב־`5fc905f1`. [#1621](https://github.com/zuriel337/sod1820/pull/1621) מציינת את הראש הזה במפורש כמקור לחבילת השחרור. משאירים את ענף המקור ואת הראיות. |
| שימור מפורש | 7 | ששת ענפי ההיכל ששמם מופיע למעלה ומצביע השחזור ההיסטורי `legacy-live-base` קיימים. |
| לשימור עד הכרעה | 1,444 | יתר הענפים אינם ברשימת המועמדים המאומתת. ראיות העבר כוללות עבודה ייחודית, ענפים שהוחלפו ומסירות שאוחדו בדרך אחרת. אי אפשר להסיק מהשם, מהגיל או מסגירת בקשה שהעבודה נקלטה. |

דוגמה למימוש שהושלם היא [#1480](https://github.com/zuriel337/sod1820/pull/1480), שמוזגה ל־main ב־`886f80db`. ענף המקור אינו במצאי ולכן אינו נוסף לספירה. [#1472](https://github.com/zuriel337/sod1820/pull/1472) עדיין פתוחה. ראיית המיזוג חלה על החלק ששולב בלבד.

עדכון זה הוא תיעוד. נקודת החזרה לכל מועמד היא ה־SHA המלא ברשימה הקיימת. הענפים והראיות נשמרים.

<a id="master-history-337"></a>

## שחזור מפת הדרכים והבעלות לפני הקיצור

שלושת מקורות הבסיס נמצאים ב[היסטוריית main](https://github.com/zuriel337/sod1820/tree/19625bed2a2cac1b8c578d088d163730d2af272c). [הפרש הניווט](master-before-compaction.patch) משמר את שתי העריכות שקדמו לקיצור. להצגת המסמכים המדויקים, משורש המאגר, משתמשים באינדקס זמני בלבד.

```sh
(
  set -eu
  tmpdir=$(mktemp -d)
  trap 'rm -f "$tmpdir/index" "$tmpdir/index.lock"; rmdir "$tmpdir"' EXIT
  export GIT_INDEX_FILE="$tmpdir/index"
  git read-tree 19625bed2a2cac1b8c578d088d163730d2af272c
  git apply --cached --unidiff-zero docs/reviews/audit-remediation-20261106/branch-cleanup/master-before-compaction.patch
  git rev-parse :SOD1820_MASTER_ROADMAP.md :SOD1820_MASTER_OWNER_INDEX.md :SOD1820_MASTER_STATE.md
  git show :SOD1820_MASTER_ROADMAP.md
)
```

גיבובי שלושת המסמכים לפי סדר הפקודה הם `e470dafe37cbdd1e9fab33bb25ed932d818b34fa`, ‏`45902c504cca8b04a8263e7cf967fdfb201d3b28` ו־`bcbb96161095cb4489d9e08b90e4f1e2fa6719b3`. מסמך המצב כולו כבר כלול בבסיס. לשחזור המפה או המצב מחליפים את שם הקובץ בפקודה האחרונה.

<a id="one-tree-history-337"></a>

### מקורות תוכנית עץ אחד

**מקורות היסטוריים** — ב־23.7.2026 תועדו החלטת המוצר ותוכנית ״עץ אחד״ v2 ביומן (`45f5a7e6-2888-4d49-abc8-befd9af29a1b`, `43a78e4c-d9cc-4613-a77c-07a7b00f4421`). מסמך 19 ב־Supabase תיעד את מפרט רזיאל. באוגוסט נוספו [Master State לתיעוד המצב וההחלטות](https://github.com/zuriel337/sod1820/blob/8f13efa4d631/SOD1820_MASTER_STATE.md) ב־10.8, טיוטת הארכיטקטורה 21 ב־17.8 ו[מפת העבודה לסדר ולשערים](https://github.com/zuriel337/sod1820/blob/a757eeec9a98/SOD1820_MASTER_ROADMAP.md) ב־20.8.

<a id="world-preview-20261129"></a>

### מסירת העולם לפריוויו ב־29.11

הקטע הבא נשמר כלשונו משורה 251 במפת הדרכים של מסירת העולם. היקף הראיה הוא קבלת פריוויו באותו תאריך.

- **החלטת מגדל הפיקוח 337 · 29.11.2026 · קבלה בפריוויו:** תצוגת העולם מאחדת את דרכי העיון הקיימות אחרי סיפור המטוס. לפני ״חדש בעולם״ מוצגים נושאים וממצאים מן הקוראים הציבוריים. צבי הוא חתך הקבלה הראשון בעולם הכולל. בכניסה נטען נושא פתיחה תחום, וממצאים, מספרים, פרסומים, מדיה ורצף מקורות נקראים לפי בחירת הגולש. מסנני ״ללא שיוך לנושא״ ו״ממתינים לעיבוד״ נשענים על קשרי המקור ומפת הקליטה הקיימים. סדר הקבלה כולל את שלוש הערכות, נייד ומחשב, פתיחת מקור מדויק וחזרה למקום הקריאה, ובדיקת נפח הקריאות בכניסה. היישום בענף הפריוויו לביקורת. מעמד חוק העץ האחד וחוזי הרויאל נשען על הבעלים הקנוניים. מסמך 37 §12.10.5 מתעד תכנון משני וראיות קבלה.

<a id="writers-receipt-337"></a>

### מסירת כותבים מ־30.11

המסירה המקורית וכל קובצי החבילה מופיעים ב[בקשה ‎#1622](https://github.com/zuriel337/sod1820/pull/1622/files#diff-786ab24b8214aba5515102f54ab3b26bb4f780395a091ac9b6e2bb4a4c3b31ac). מזהה מסמך Git הוא `dc7e74665b0d60eba0416ce41ad591de35c7bd84`. לאחר ההחלה אומת גוף הפונקציה `a74bb3c2` ביומן הקנוני ברשומה `3e83a6f6-193e-4fa9-bc28-20199c606a0d`. להלן תוכן המסירה במועד כתיבתה.

<details>
<summary>תיעוד המקור לפני עדכון היומן</summary>

> # מהירות דפי הכותבים (337, ‏30.11.2026)
>
> TO=ZURIEL. ה־SQL **לא הוחל**. החלה רק באישור מפורש של צוריאל לקובץ ולגיבוב המדויקים.
>
> ## הבעיה
> - דף הכותב של אמילי (`openweb-u-r6fetxik`) נטען ב־12.6 שניות (מדידה מקומית מול החי).
> - הדף קרא את כל התרומות של הכותב, 100 בכל פעם וברצף, לפני הרינדור. לאמילי 2,468 תרומות, כולן קהילה, וכולן מסוננות בצד הלקוח.
> - הפונקציה `writer_public_contributions_page_v1` הריצה בדיקת "אין כותב אחר עם השם הזה", כלומר סריקה של כל contributors, פעם לכל שורה: ‏1,473 פעמים בעמוד אחד, ‏1.2 שניות לעמוד.
>
> ## התיקון
> 1. **לקוח** (בענף הזה): המסך הראשון קורא רק את 100 התרומות החדשות מכל רשימה. השאר נקרא לפי דרישה: "הצגת חומרים נוספים" אחרי מה שנטען, או מיון "הישן ביותר". רשימה שנקראה חלקית בכוונה מסומנת deferred ואינה מוצגת כ"מידע חסר". מדור הקהילה נשאר בעמודים של 20.
> 2. **מסד** (`PROPOSAL.sql`): אותה חתימה, אותן עמודות, אותן שורות ואותו סדר. השמות הייחודיים של הכותב מחושבים פעם אחת, ושלושת ענפי השיוך (חשבון, משתמש, שם ייחודי) הם UNION של מזהים. כלל השיוך לא השתנה. לא נוספו טבלה, אינדקס או פונקציה. השומר בקובץ מסרב אם הגוף החי אינו `556e09431dafb941caff1288a89b8b9f`.
>
> ## ראיות
> - **שקילות** (טרנזקציה שבוטלה, נתוני חי, 30.11.2026): ‏32 כותבים ציבוריים, ‏38 עמודים, 0 עמודים שונים. זמן כולל: 40,285ms לפני, 1,002ms אחרי.
> - **לקוח בלבד** (מקומי מול החי, Pixel 7): אמילי 12.6 שניות → 4.1 שניות. שחר קנדרו 5.0 שניות. המסך הראשון קורא עמוד אחד. מיון "הישן ביותר" קורא את השאר לפי דרישה, בסדר הנכון, ובלי הודעת "מידע חסר".
>
> ## גיבובים (sha256)
> ראו `SHA256SUMS`. מקור החזרה: ההגדרה החיה המדויקת שנקראה ב־30.11.2026 (גוף `556e0943`, הגדרה `a7818782`).
>
> ## חזרה
> להחיל את `ROLLBACK.sql`.

</details>

<a id="discovery-receipt-337"></a>

### מסירת מטמון מ־30.11

המסירה המקורית וכל קובצי החבילה מופיעים ב[בקשה ‎#1621](https://github.com/zuriel337/sod1820/pull/1621/files#diff-555dae39de8e1b70148df32a1e7e65cd0e5a12d110212ea30b32eacf62fedba3). מזהה מסמך Git הוא `5586d0f35df0a556fbd8244255614222c04f0db4`. לאחר ההחלה אומת גוף הפונקציה `7c895e1d` ביומן הקנוני ברשומה `558716dd-6c8f-4b8a-bad7-4e5e844875e8`. להלן תוכן המסירה במועד כתיבתה.

<details>
<summary>תיעוד המקור לפני עדכון היומן</summary>

> # מרכז הגילויים — מטמון בצד השרת (337, ‏30.11.2026)
>
> TO=ZURIEL. **הוחל בייצור באישור צוריאל** (30.11.2026, אחרי 14:00 UTC). יומן: `a03cc716` (הכנה), `558716dd` (החלה ואימות).
>
> ## מה הוחל
> - `APPLIED.sql`, ‏sha256 `d5e88d9e94c3739ddc43e9db7a2336e30a7eca89e186365d3b7c83a9b0332c8a`, כפי שהוא. השומר בקובץ מסרב אם גוף הפונקציה החי אינו `85489a93c914f26201ec546e3ea06d36`.
> - גוף הפונקציה אחרי ההחלה: `7c895e1d38731719102a240ecf7c8259`. ‏VOLATILE, ‏SECURITY DEFINER, ‏ACL ללא שינוי.
> - תשתית קיימת בלבד: `analytics_cache`, ‏`analytics_cache_get_v1` וגרסת יצרן (md5 של ההגדרה), באותו דפוס של `fn_ti_activity_pulse2029`. לא נוספו טבלה, פונקציה, טריגר או אינדקס.
> - החישוב עצמו הוא השאילתה החיה, ללא שינוי. מפתחות הפלט זהים. המפתחות הפנימיים (`_sig`, ‏`_shown`, ‏`_shown_ids`) מוסרים לפני ההחזרה.
>
> ## רעננות ופרטיות
> - **חתימת נתונים בכל קריאה:** כותבים ונראותם, תרומות 31 יום ומצב המודרציה שלהן, ‏research_objects ‏31 יום ובעלי הערוץ, בחירת המנהל (`site_flags.home_featured_discovery`), רשימת החסימה, השיטות והעוגנים. ‏`gematria_words` נעקבת דרך מוני הכתיבה שלה.
> - **מיידי ומדויק:** כל מילה שהתוצר מציג נקראת מחדש לפי מפתח ראשי בכל פגיעה. מילה שהוסתרה, שבוטל פרסומה, שירדה בדרגה, ששונה הקרדיט שלה או שנמחקה — אינה מוגשת.
> - **חישוב אחד בכל פעם:** נעילת advisory לכל מפתח. הממתינים קוראים את מה שנכתב, ואף אחד לא מקבל תוכן ישן.
> - **תוקף:** 10 דקות, בגלל חלונות ה־30 יום.
> - **מגבלה ידועה:** גילוי חדש שעדיין אינו מוצג מתגלה דרך המונים תוך שניות. בבדיקה המקומית זה לקח 0.7 שניות; במקרה הגרוע עד כ־10 שניות.
>
> ## ראיות
> - **ייצור (קריאה בלבד, או טרנזקציות שבוטלו):**
>   - לפני ההחלה 774–922ms.
>   - אחרי ההחלה: חישוב ראשון 907ms, ופגיעות 43–46ms.
>   - טביעת הפלט `298385a9` זהה לפני ואחרי.
>   - מילה מוצגת שהוסתרה לא הוגשה. בחירת מנהל חדשה הוחלה מיד.
>   - מסלול האתר האמיתי כתב את שורת המטמון.
>   - check-site ‏46437550482: ‏61/61.
> - **מקומי (PostgreSQL 16, נתונים סינתטיים בגודל הייצור; `harness/`):**
>   - הפלט זהה לחישוב ישיר, בחטיאה ובפגיעה.
>   - 8 תרחישי רעננות ופרטיות עברו.
>
> | מצב | לפני | אחרי |
> |---|---:|---:|
> | קריאה בודדת | 600ms | 13ms |
> | 10 במקביל | 1.65 שנ׳ | 44ms |
> | 30 במקביל | 5.2 שנ׳ | 133ms |
> | תפוקה לשנייה | 5.7 | 225 |
> | 90 קריאות מיד אחרי שינוי | 90 חישובים | חישוב אחד |
>
> לא הופעל עומס על הייצור.
>
> ## חזרה
> להחיל מחדש את `docs/reviews/writer-continuity-20261129/discovery_center_feed_v1_latest_groups.sql` (גוף `85489a93`). אחר כך להריץ `select public.analytics_cache_invalidate_v1('discovery_center_feed_v1:v1','rollback');`.
>
> ## הרצת הבדיקה המקומית
> יוצרים מסד זמני, ומריצים בסדר `harness/setup.sql`, ‏`harness/deps.sql`, את הגדרת החזרה, `harness/truth.sql` ואז `APPLIED.sql`. העומס: `pgbench -f harness/call.sql`.

</details>

### חריג הפריוויו המושהה

קטעי ההצעה והבדיקה המקוריים שמסבירים את ההכרעה נשמרים כאן להיסטוריה. [חבילת הליבה](../../../../supabase/proposed/337-retired-refs-20261130/README.md) מתעדת את ההפרדה ואת החלטת ההשהיה. שלב החוזה של חבילת המדידה זמין ב[שינוי המדויק של ‎#1621](https://github.com/zuriel337/sod1820/pull/1621/files#diff-bcc49c55ec355dc1fe60554e6f0b9f9ab3d28444a47ff2a4c2b8369511649fd3).

<details>
<summary>ראיות הדיון שקדם להשהיה</summary>

> **קבלת חריג הפריוויו.** צוריאל אישר את נוסח החריג ואת תקרת שתי היצירות למשימה בחלון נע של 24 שעות בלבד. בנייה אחת במקביל חלה על כל הפרויקט. מתקבל רק תוצר מבודד ומוגן בעל אותו מקור ותצורה. תוצר מתאים מוכן משמש שוב, ולתוצר מתאים בתור ממתינים. בלי ראיית בידוד של הבנייה וזמן הריצה, ספירה מלאה ואכיפה משותפת לכל יוצרי הבניות, עוצרים יצירה. הסיווג והגנת הגישה ב־Vercel ניתנים לאימות בקריאה. הן אינן מעידות על אכיפה אטומית בין סוכנים. חומר הבדיקה המקומי של הציר סינתטי ומבודד מרשת חיצונית. ריצת QA אינה ראיית בידוד של פריוויו עתידי.

> **הכרעת הפריוויו · 30.11.2026.** בוצעה קריאה מסוננת של הפרויקט `sod1820` באותו צוות ובאותו מזהה פרויקט. הוא הוחזר בסינונים `elasticConcurrencyEnabled=1` ו־`buildQueueConfiguration=SKIP_NAMESPACE_QUEUE`, ולא הוחזר בסינונים הנגדיים `0` ו־`WAIT_FOR_NAMESPACE_QUEUE`. הסינון של דילוג על התור כולל גם תצורת ברירת מחדל. לפי [תיעוד תורי הבנייה של Vercel](https://vercel.com/docs/builds/build-queues), כאשר בניות מקבילות לפי דרישה מופעלות, ענפים שונים יכולים להיבנות יחד גם במצב המגביל כל ענף לבנייה אחת. לכן תור Vercel בתצורה שנצפתה אינו אוכף בנייה אחת בכל הפרויקט. גם בדיקת רשימת הבניות לפני יצירה אינה משריינת מקום בין שתי בקשות בו־זמניות. טרם אומתה ספירה משותפת של שתי יצירות למשימה בחלון נע של 24 שעות.

> הגנת הגישה לפריוויו פעילה. בחיפוש בכל ענפי הפרויקט לפי גיבוב Git מלא הוחזרו אפס פריסות עבור הקומיט שנבדק `cbb798de` ועבור קומיט המסירה `e20b7e0c`. אין בחיפוש הזה תוצר תואם לבדיקת בידוד ושימוש חוזר. מסלול הקריאה הציבורי כולל את כתובת מסד הייצור, וסביבת ה־QA מבודדת את התעבורה באמצעות תשתית הבדיקה הקיימת. הצילומים ודוחות ה־QA הקיימים ממשיכים לשמש לקבלת אותו קוד. חוק `deploy_on_request` הפעיל נשאר בגרסה 4. אישור הנוסח של חריג הפריוויו אינו אישור החלה או יצירה.

</details>
