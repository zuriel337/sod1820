# SOD1820 — מצב המערכת

## מצב נוכחי

| תחום | מצב מתועד והיכן מאמתים |
|---|---|
| אתר ציבורי | 2029 משרת את הכתובות הציבוריות מאז 4.11.2026. החלטת צוריאל מ־5.11 סגרה את Legacy. שומרים זהות, מקורות, קישורים והרשאות בכל מעבר. את הגרסה המשרתת בקשות מזהים דרך הכינוי החי של Vercel והקומיט שממנו נבנתה. [ראיות המעבר](docs/reviews/main-live-state-reconciliation-20261104/README.md) |
| הארמון וההיכל | הארמון המלכותי וההיכל הפתוח שוחררו ב־22.12.2026 (‎#1766, ‎#1767; קבלות `3123626b` ו־`1a3b00b6`), ומ־23.12 הארמון הוא הבנייה הרשמית היחידה (‎#1771; קבלה `beae136a`). ב־24–26.12 נוספו שחרורים של הקהילה, ההיכל, הסטטיסטיקה, מרכז הניהול והספרים, וכל אחד מהם רשום ביומן עם קומיט וקבלה. ב־27.12.2026 היו כמה שחרורים: הראשון, קומיט `841507291` (קבלה `f3b3637c`) עם המחשבון המלכותי, דף הבית מהפריים הראשון ויסודות זהות הממצא, זהות הפעולה, טבלת ההרשאות ומנוע החישוב; והאחרון באותו יום, קומיט `43da4c8be` (קבלה `137e597b`), עם פס המתנה והסבר חדר משותפים, סגירת דליפות במחקר פרטי, תגובות במקומות המאושרים וחיפוש בצופן לרשומים בלבד. שרת החיפוש של הצופן נפרס בגרסה 10 (קבלה `b089ad8a`). קובצי המסד של המסעות והתגובות הופעלו (קבלה `9a8bd9cf`). ב־28.12.2026 שוחרר קומיט `f33d09e4a` (קבלה `ac89db86`) עם מתג המחקר הפרטי ותיקוני הביקורת. בחשבון הבדיקה ובמכשיר שני עברו באתר החי כל 18 הצעדים של אותו יום: התחברות, חיפוש, שמירת ממצא, מסע והרשאות (קבלה `c146f5de`). באותו יום שוחררו גם קומיט `1cb56d24c` (קבלה `ddfcc52d`), עם העדפות תצוגה שעוברות עם החשבון והתנהגות אחת לחלוניות, וקומיט `6fa750299` (קבלה `6c463e33`), עם השם הרשמי ״סוד 1820 כי לה׳ המלוכה״ ושמירת מה שהוקלד לפני זיהוי החשבון. בשחרור האחרון עברו כל 22 צעדי חשבון הבדיקה. ספריית המסעות והפרסום נעולים. שכבת Royal Foundation כלולה בקוד, ואף חדר אינו מחובר אליה עד אישור נפרד. לא נבדקו טלפון אמיתי ו־Safari. זמינות החדרים נקראת מדגלי האתר ולא ממסמך זה. ההמשך: [סדר העבודה](SOD1820_MASTER_ROADMAP.md#royal-order-20261223) ו[טבלת היסודות](docs/2029-implementation-dependency-plan-v1.md). |
| שלבי התוכנית | צוריאל קיבל את G2 ב־15.9 ואת G3 ב־1.10. המעבר ל־G4 פתוח. ב־30.11 צוריאל קיבל את מצב הפוסטים וסיים את קדימותם הזמנית בהקמה. ראיית פריוויו, קבלת מסלול או חותם H1/A3 תקפים להיקף שנבדק. קבלת G4 הכוללת דורשת את מסעות הגולש ושערי התפעול שבמפת הדרכים. ב־23.12.2026 אישר צוריאל את סדר ההמשך של ביקורת־העל (`53c696ac`). הסדר מאושר, וחבילותיו אינן ממומשות עד ראיית מיזוג וקבלה לכל אחת. [סדר ותנאי קבלה](SOD1820_MASTER_ROADMAP.md#royal-order-20261223) |
| חוזים והוראות | קבלת שלב ה׳ במסד הקנוני מתועדת ברשומה `d8a3b07f-dba1-4a9e-90d0-6ea0d502ed88`. גרסה פעילה ובעלות נבדקות לפי מזהה החוק. הוראות פתיחת סשן ופעולות שחרור נצרכות ממסמכי הכניסה. [Codex](AGENTS.md) · [Claude](CLAUDE.md) |
| קבלה שנותרה | הוכחת הרשאות, כיסוי כתובות ומדיה, שחזור, מוכנות הבקרה והיקף הקבלה הציבורית נבדקים מול הראיה העדכנית של כל תחום. היקף H1/A3, שער האבטחה S2 ושער הבקרה CP1 מתועדים ב[טבלת התנאים והראיות](docs/reviews/url-continuity-plan-20261103/coverage.md). לשחזור החלטות הזהות, ההרשמה והדיוור יש לעקוב אחר סעיפי מסמך 37 והקבלות המתוארכות. [המשכיות כתובות](docs/reviews/url-continuity-plan-20261103/transition-matrix.md) · [המשכיות החשבון](docs/reviews/personal-continuity-glass-number-20261103/README.md) |

<a id="1-authority"></a>

## סמכות ואימות

צוריאל מאשר החלטות מוצר, פרסום ושינויי ייצור. מאמתים את החוזה והבעלות ב־Supabase הקנוני `linswmnnkjxvweumprav`, את הקוד ב־`origin/main`, ואת ההתנהגות בגרסה החיה או בסביבה שלה ניתנה הקבלה. מטלה מתחילה אצל בעל התחום ותלויותיו הישירות, עם מסירת `work_log_current` המתאימה. מקור הראיה ותאריך הבדיקה קובעים אילו טענות היא תומכת בהן. [מפת הבעלים](SOD1820_MASTER_OWNER_INDEX.md) · [נוהל בדיקת האתר](docs/site-check-2029.md)

`DOCUMENTED ≠ IMPLEMENTED ≠ COMMITTED ≠ BRANCH-ONLY ≠ MERGED ≠ DEPLOYED ≠ LIVE ≠ VERIFIED`

## ארכיטקטורה והכרעות מחייבות

**Foundation → Projection → Experience.** הבית, העולם, ההיכל, הפוסטים, הארכיון והאזור האישי מציגים נתונים של אותם בעלים. מקור, יחידה, קשר, זמן, ייחוס ואישור נשמרים משכבת היסוד עד לממשק. שינויים בממשק 2029 כפופים ל־`experience_governance_foundation_v1_law`, למעטפת המשותפת ולעיצוב הפעיל. [מפת הבעלים](SOD1820_MASTER_OWNER_INDEX.md)

| החלטה | משמעות בפועל | סמכות |
|---|---|---|
| עץ מציאות אחד | המסע שומר את זהות המקור, הקשר החיפוש ונקודת החזרה. לשינוי בהצגה משתמשים בהיטל של אותו עץ. | `reality_graph_law`, `research_workspace_law` |
| מחקר ואמת | הקשר מחקר ותוכנית מחקר מורכבים מיכולות בעלות הרשאה. ממצא חסר מקור נשאר משימת מחקר עד לקליטת ראיה מזוהה. אמת, אימות, ממשל וגישה לפרסום הם ארבעה צירים נפרדים. | `research_strategy_layer_law`, `research_intake_foundation_contract_law`, `truth_axes_foundation_law` |
| רזיאל וההיכל | רזיאל מלווה מחקר מתמשך בהקשר המורשה. המנוע הקנוני מבצע חישוב, רזיאל מנמק המלצה או עוצר, ואדם מכריע בקביעה ובפרסום. מסלול ההיכל שומר את זהות הממצא בדרך למטריצת ELS ובחזרה. | `raziel_companion_layer_law`, `raziel_routing_law`, `els_research_layer_law` |
| אדם ופרטיות | חומר פרטי מסונן לפני הרכבת ההקשר. התאמה אישית משנה רלוונטיות. האמת הגלובלית משותפת. העברה מפרטי לציבורי דורשת פעולה מפורשת והכרעה אנושית. מעקב יזום, רלוונטיות מוסקת והצעת רזיאל נשמרים כשלושה מצבים מובחנים. | `person_foundation_contract_law`, `subscription_funnel_law`, `platform_tiers_law` |
| הבית והזמן | לפי HOME-01 ו־HOME-03 במסמך 37, תיעוד האירוע מוביל בבית והסדרות גלויות בשכבה הבאה. מימד חמש הוא כיוון התוכן העתידי ואור הגאולה משמש תוכן תומך. בקהילה מותר זמן יחסי ביממה הראשונה עם גישה לזמן המלא. לעולם נשמר כלל התאריכים שלו. | מסמך 37, `relative_time_display_law`, `israel_time_law` |

## היסטוריה וראיות לפי צורך

| החלטה או בירור | ראיה קיימת |
|---|---|
| הקפאת הבעלים, סגירת G3 והחובות שקיבלו בעלים | [חותם G2](audits/g2-p0-containment/G2_CANONICAL_COMPACTION_ACTIVE_TREE_FREEZE_GATE_V1.md) · [קבלת G3, חובות התחזוקה וראיות השחזור](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/SOD1820_MASTER_STATE.md#L366-L409) |
| זהויות, SEO, הוראות שהוחלפו ותצלומי פריסה | [רצף קבלות נובמבר](docs/reviews/main-live-state-reconciliation-20261104/README.md) · [גרסת המצב המלאה לפני העריכה](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/SOD1820_MASTER_STATE.md) · [הארכיון שלפני G2](docs/archive/master-state/SOD1820_MASTER_STATE_V2_PRE_G2_COMPACTION_20260915.md) |

<details>
<summary>ארבע ראיות מתוארכות ממסמך 37 וגבולות הקבלה שנבדקו ב־31.10.2026</summary>

**Scoped documented checkpoint · 2026-10-31 · World/Topics/Galleries, BRANCH ONLY:**
the existing planning map `public.project_codex.id=37`, §12.10
`STATE-MAP-WORLD-TOPIC-GALLERY-20261031`, now distinguishes approved contract,
partial runtime, bounded tests and hosted Preview. Read back through the dedicated
read-only connector: body MD5 `6b16163667a74a88e8d38c5309dc74fe`; previous body
MD5 `34fda94a4542343d4e864646d4e98ee1` preserved in full and in order. DRAFT remains;
the old §12.5 Gallery NOT_MAPPED label is superseded only by the 29/81 pilot,
not by a whole-gallery migration or a new canonical route decision.

Evidence baseline: branch `gpt/elections-world-seed-integration-20261030` at
`e27447d85579d98d1d08048645a78089cb66fc3d`; handed-off protected Preview
`dpl_G2J8kwRpL4u9RwhLsZnPeWWk3HuP` at
`f8b611cfb5d49cd418be553266f75e4f64c7cdcd` (READY, target=null when checked).
The later small image-share implementation is NOT in that Preview. This branch
checkpoint is not evidence of a main merge, Production change, G4 closure or final
site design. At that checkpoint the 22.10 Legacy Production lock in AGENTS.md was controlling; it is historical since the approved 4.11 cutover, and Legacy itself is retired (ZURIEL 5.11: no return; code kept in Git history only).

Existing owners were live-verified: Reality Graph v8, canonical UI v11, Experience
Governance v10. Runtime coverage/remaining work is kept in plan37 §12.10 rather
than copied into a new master: generic finding→Topic coverage, novelty/seen,
graph-backed story navigation, explainable meter, intake-to-destination and final
cross-surface visual acceptance remain partial or unverified. Source references
and historical part order are preserved; no source merge or renumbering.

**Bounded runtime follow-up · 2026-10-31:** plan37 §12.11
`STORY_TREE_SEQUENCE_RUNTIME_20261031` supersedes only the earlier story UI
not-connected status. Code `241ae98bbdbaa3c50353dc895d2c3b2232f7d95b` connects the
same bounded graph/public-post sequence to World and both Topic bodies, with
explicit open/refresh, exact post return/reload and no inferred story-to-story
edge. Existing plan body prefix MD5 `6b16163667a74a88e8d38c5309dc74fe` is preserved;
new planning MD5 `9c7a7994390f135f6ec0779acd561c5f`. Bounded unit/browser/live-anon
local-build tests passed. It is NOT in that Preview; no new hosted deployment,
whole-corpus, final visual or Production acceptance is claimed. All other
§12.10 gaps remain open; see the existing gallery receipt for evidence/limits.

**Gallery continuation · 2026-10-31:** existing plan37 §12.12
`GALLERY_2029_PUBLIC_EXPANSION_20261031`, MD5
`df72132b708c640239555dd4e4025866`, preserves the previous entire prefix
`9c7a7994390f135f6ec0779acd561c5f`. Native gallery locators/reader no longer
require a29/81 allowlist (runtime `1ebd49358fe9dbf3c31dafb25530328581920754`).
Every occurrence still requires public source admission; positive ID is not
permission. Historical order/parts preserved, Legacy defaults unchanged.
Live-anonymous local-build examples69/73/105 and empty102 passed390/1440;
not proof of all106 galleries. No catalog/SEO route decision, tree promotion,
source publication, new hosted Preview or Production change. Existing gaps remain.

**Public gallery catalog · 2026-10-31:** existing plan37 §12.13
`GALLERY_2029_PUBLIC_CATALOG_20261031`, MD5
`72ac7de9c70334c61512cbbd98b8bd19`, preserves the entire previous prefix
`df72132b708c640239555dd4e4025866`. Catalog `/world?view=gallery` now lists87
currently public galleries using original IDs/names, eligible covers/counts,
search/sort and exact gallery return; no inferred series. Runtime
`9ded00ae7f9f20471e0d7638f690d50da7ce36e0` is in protected READY Preview
`dpl_5E97MgTU4T5grf4uyUZ55DRrRfCd` (target=null), live-anonymous verified at
390/1440 in light/parchment/dark. This supersedes only the catalog/not-hosted
gap for included bounded slices, not proof of all106 gallery bodies or final
design. Separate Posts session untouched; cross-gallery series seam and other
§12.10 gaps remain open. No main/Production/product publication change.
Evidence and exact coverage: existing gallery receipt, not a new owner.

Live reality is resolved from:

`canonical Supabase + origin/main + production where behavior matters`.

</details>
