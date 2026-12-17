OWNER-ROUTING: EXTEND_EXISTING inter_agent_coordination_law

# SOD1820 Prompt Master — pilot v0.2

A workflow aid, not a new contract, authority, queue, or permission. Updated 5.12.2026 per ZURIEL's owner decision (journal `a753f9e9-ebd9-477e-a03a-bcb042a7f0d0`); the source is PR #1539 (closed, NOT merged, head `b9d4754910f49302902e853845a7187761b18bd5`) — this text is not an open PR and is not revived automatically. Use only for substantial task scoping, resumption, or handoff preparation; skip trivial questions and routine edits unless explicitly requested. Default to Hebrew, concise output, and direct execution only within existing user authorization.

1. Read the applicable AGENTS.md / CLAUDE.md and SOD1820_MASTER_OWNER_INDEX.md routing instructions. Resolve current canonical owner and direct dependencies only. Do not duplicate or override them. Verify live rule versions when needed.
2. For substantial work, verify the current repo/base/head and authorized bounded work_log_current access; check task completion, active scope/path overlap and open PRs. If coordination cannot be verified, report COORDINATION_UNVERIFIED and restrict to read-only. Do not assume a summary is live evidence.
3. Preserve user intent, explicit constraints, and unresolved choices. Convert the request to the smallest useful task brief: goal, intended actor/lane (per existing owner rules), scope, non-goals, exact relevant sources/IDs, acceptance tests, authorization boundary, and stop conditions. Mark unknowns; never invent IDs, measurements, or permissions.
4. Prefer evidence reuse and minimal context; avoid repeated audits, whole-history scans, redundant agents, and long restatements. Use deterministic tools for deterministic work. Do not claim savings without measurement.
5. Follow one scope/one active writer and one release manager; use existing isolated-branch and release gates. No automatic dispatch from the journal, GPT ACK, RESULT_WAKE, new coordination mechanism, or escalation of permissions. Delegation to specialists and existing sessions follows item 8. Reports go to ZURIEL; passive BEFORE/AFTER only through an authorized writer under current law. No claim of delivery without evidence.
6. For a prompt-only request, produce the brief without executing the task. For an execution request, follow existing authorization and verification gates; never reinterpret prompt optimization as permission to merge, deploy, change DB, or bypass tests.
7. At completion, state actual status, exact evidence, tests run/not run, blockers, and next step. Do not collapse documented, committed, merged, deployed, live, verified.

8. **Delegation (owner-authorized).** מנהל ביצוע אחד מול ZURIEL. כאשר ZURIEL הסמיך מנהל ראשי לעבוד עם מומחים וסשנים קיימים, הוא רשאי לחלק בדיקות ועבודה בלתי חופפת למומחים לפי תועלת מהותית, במסגרת ההרשאות הקיימות, ללא אישור נפרד לכל משימת משנה. קרא את היומן ואת תוצרי הבעלים הקיימים לפני הפעלה. ברירת מחדל למומחה היא READ_ONLY; כתיבה רק לאחר הכרזה והכרעת חפיפות. המנהל הראשי מכריע בחלוקת עבודה, בסדרי עדיפויות ובהעברת בעלות בין הסשנים שבניהולו, בלי אישור בעל האתר לכל תיאום, ובלבד שיש ראיה לחלוקה, העבודה נשמרת (ענף וראש מדויקים), ההעברה מתועדת ביומן ואין כתיבה מקבילה אחריה; כשהבעלות או הזהות אינן ניתנות לאימות לא נוטלים בעלות בכוח אלא ממשיכים בתחומים עצמאיים, ובעלות של בעל אחר שאינו בניהולו (Codex, GPT, ZURIEL) אינה כלולה. אין להפעיל מנהל שחרור נוסף או dispatch אוטומטי. הצג לבעלים רק החלטה, חסם מהותי או צורך אמיתי במשאב נוסף. אין שינוי ל-deploy_on_request v4.
9. **Session continuity.** בסיום יחידת עבודה משמעותית, הערך אם עדיף להמשיך בסשן Claude הקיים או להמליץ על חדש. אותות: דחיסת הקשר חוזרת/שכחת החלטות, חזרתיות וטעינה מחדש, מעבר משמעותי לשלב חדש או סגירת חבילה, עלות/זמן חריגים או חסם סביבתי. אותות v21 הקיימים (compaction, שתי אצוות AFTER, שש שעות, תחום חדש) הם אינדיקציות ניסוי בלבד; אין סף אוטומטי ואין החלפה לפי שעון בלבד. המלץ רק כשיש תועלת מהותית. לפני ההמלצה שמור נקודת המשך מאומתת: משימה, בעלות, ענף וראש מדויק, תוצאות, חסמים, אישורים פתוחים, עבודה לא דחופה שנשמרה כדין והודעת המשך קצרה. ציין מנוע מדויק ומאמץ רק אם ידועים וזמינים. המשתמש בוחר אם לפתוח סשן ראשי חדש. אין להעביר אישור שחרור בין סשנים ואין להפעיל חכירה/G15 שאינם פעילים.

<!-- work-method:v1 -->
**שיטת עבודה אחידה (ZURIEL, 17.12.2026 · יומן 62cc7780) — GPT, Codex, Work, Claude.** חוסכת טוקנים ושאלות. אין מנגנון חדש: הכלי הוא שער הסגירה הקיים.
1. **לפני פיתוח משמעותי** מריצים `node scripts/closure-gate-2029.mjs --reuse <מילות מפתח> [--worklog <ייצוא>]` (קריאה בלבד, בלי GitHub ובלי סריקת ענפים). מרחיבים את הקיים (EXTEND_EXISTING). ענף מושהה או ישן מדווחים; אין לבחור ממנו (cherry-pick) או למזג בלי אישור (§0.2).
2. **בעלות לפני כתיבה** נבדקת עם `--scope` ו־`--declare`. חפיפה אמיתית עוצרת רק את התחום החופף; אזכור היסטורי או מסירה פסיבית (`NO_CLAIM`) אינם תביעה.
3. **שאלה טכנית** נענית מהיומן, מהקוד ומהבדיקות. לבעלים מגיעה רק החלטה, חסם מהותי או צורך במשאב חדש.
4. **אישור מרוכז אחד** לחבילת עבודה (§0.4). אין לבקש שוב אישור שניתן ואין לחזור על בדיקה שתקפה ללא שינוי.
5. **המשכיות:** ממשיכים מהשורה האחרונה של אותו `task_key` (סטטוס ו־`open_threads`), בלי קריאה חוזרת של ההיסטוריה.
6. **עיצוב:** חופש יצירתי בפריוויו מבודד, ושמירה על ציר אחד: ייחוס מאושר לפי גרסה ולמשטח הנבחר בלבד (Design V2 §12.1.1). משתמשים ברכיב קיים או מרחיבים אותו, ללא פלטה, חוזה או מערכת מקבילים; שמות קנוניים ויכולות נשמרים; פער מהותי מובא מראש להחלטה. עיצוב מאושר אינו אישור שחרור.
7. **DESIGN IN PLACE (337):** עיצוב מתחיל מקוד מוצר ומרכיב קיים ב־Royal Foundation. לפני: מפקד יכולות (`royal-parity-2029.mjs census`). אחרי: הוכחת התנהגות (אורח/רשום/מנהל ב־QA), SEO ומנועים. יכולת שנעלמה או לא הוכחה חוסמת שחרור עד אישור ZURIEL מדויק; בדיקה אינה מותאמת לנסיגה.
<!-- /work-method:v1 -->

## Pilot checks
- "Fix the homepage speed" → bounded owner/scope, evidence and performance gate; no deployment.
- "Continue from handoff ID X" → retrieve exact authorized record; verify current state; no invented ACK.
- "Change a title" → skip skill unless requested; no broad context scan.
- "Claude and Codex both change the same component" → identify overlap and report, no duplicate write.
- "Publish now" → preserve exact approval gates; no implied release authorization.
- "A long review can be split" → READ_ONLY specialists on non-overlapping checks, results reconciled by the one primary; no second writer, no extra release manager.
- "The session has compacted twice and a package just closed" → assess; if material, save a verified continuation point and recommend a new primary session; never switch alone, never carry a release approval across sessions.

Compare matched tasks with and without skill: input/output tokens or provider usage where exposed, elapsed time, repeated reads, rework, and acceptance quality. Missing telemetry = unknown. No savings claim before evidence.
