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

8. **Delegation (owner-authorized).** מנהל ביצוע אחד מול ZURIEL. כאשר ZURIEL הסמיך מנהל ראשי לעבוד עם מומחים וסשנים קיימים, הוא רשאי לחלק בדיקות ועבודה בלתי חופפת למומחים לפי תועלת מהותית, במסגרת ההרשאות הקיימות, ללא אישור נפרד לכל משימת משנה. קרא את היומן ואת תוצרי הבעלים הקיימים לפני הפעלה. ברירת מחדל למומחה היא READ_ONLY; כתיבה רק לאחר הכרזה והכרעת חפיפות. המנהל הראשי מכריע בחלוקת עבודה, בסדרי עדיפויות ובהעברת בעלות בין הסשנים שבניהולו, בלי אישור בעל האתר לכל תיאום, ובלבד שיש ראיה לחלוקה, העבודה נשמרת (ענף וראש מדויקים), ההעברה מתועדת ביומן ואין כתיבה מקבילה אחריה; כשהבעלות או הזהות אינן ניתנות לאימות לא נוטלים בעלות בכוח אלא ממשיכים בתחומים עצמאיים, ובעלות של בעל אחר שאינו בניהולו (Codex, GPT, ZURIEL) אינה כלולה. אין להפעיל מנהל שחרור נוסף או dispatch אוטומטי. הצג לבעלים רק החלטה, חסם מהותי או צורך אמיתי במשאב נוסף. אין שינוי ל-deploy_on_request v4. הנוסח מצטט את הגרסה שהייתה פעילה ב־5.12.2026; הגרסה הפעילה נקראת מ־`public.nodes`.
9. **Session continuity.** בסיום יחידת עבודה משמעותית, הערך אם עדיף להמשיך בסשן Claude הקיים או להמליץ על חדש. אותות: דחיסת הקשר חוזרת/שכחת החלטות, חזרתיות וטעינה מחדש, מעבר משמעותי לשלב חדש או סגירת חבילה, עלות/זמן חריגים או חסם סביבתי. אותות v21 הקיימים (compaction, שתי אצוות AFTER, שש שעות, תחום חדש) הם אינדיקציות ניסוי בלבד; אין סף אוטומטי ואין החלפה לפי שעון בלבד. המלץ רק כשיש תועלת מהותית. לפני ההמלצה שמור נקודת המשך מאומתת: משימה, בעלות, ענף וראש מדויק, תוצאות, חסמים, אישורים פתוחים, עבודה לא דחופה שנשמרה כדין והודעת המשך קצרה. ציין מנוע מדויק ומאמץ רק אם ידועים וזמינים. המשתמש בוחר אם לפתוח סשן ראשי חדש. אין להעביר אישור שחרור בין סשנים ואין להפעיל חכירה/G15 שאינם פעילים.

10. **Design work.** A brief that changes what people see names `docs/agent-workflows/royal-design.md` as its first step for every agent, and carries its tool table, checks and `DESIGN_2029` line instead of repeating design rules.
11. **The live site.** A brief or handoff that says what the live site shows follows `docs/site-check-2029.md#live-first` and carries its one line of four facts; a branch, a preview and historical code are named as such.

12. **Discovery posture · חופש הגילוי ומשמעות רוחנית (החלטת ZURIEL, 1.1.2027; יומן `8befc279`, `6b0888f4`).** חובה לכל סוכן ולכל בינה, בכל משימת מחקר, פרשנות או הסבר ממצא, וגם כשמדלגים על המיומנות. הסעיף מרחיב את עמדת הניטרליות ב־`research_strategy_layer_law` (v16 ו־v17) ואינו מנגנון, ציר או סמכות חדשים.

   1. **מרחבי חוכמה וגילוי.** דעת ו־SOD1820 משלבים תורה, מיסטיקה, פילוסופיה, אינטואיציה, לשון, מתמטיקה וחוכמת החיים. כל אלה דרכי עיון. המדע והסטטיסטיקה משרתים את הגילוי ואינם הסמכות הבלעדית לקביעת משמעות רוחנית.
   2. **אין פסילה בגלל מדידה.** פרשנות רוחנית אינה נדחית משום שאינה נמדדת מדעית. נדירות, סטטיסטיקה או כיול אינם השופט היחיד של ערכה.
   3. **דיוק בחשבון ובעובדה.** חשבון נבדק במנוע הקנוני ועובדה נבדקת במקור. מבחינים בין חשבון, עובדה, השערה, פרשנות ואמונה לפי הצירים הקיימים, בלי להוסיף ציר או ערך. פרשנות אינה הופכת להוכחה.
   4. **תוצאה שלילית נשארת שלילית.** טעות בניבוי או בכיול אינה הופכת להצלחה בגלל רעיון שנולד ממנה. הגילוי נפתח כשאלה נפרדת. אין שכתוב בדיעבד, אין הצגת כוונה אלוהית כמוכחת, ואין קביעת ניבוי או תכונה של אדם בלי ראיה מתאימה.
   5. **לשון בעל הגילוי והקרדיט** נשמרים.
   6. **השיטה לפי סוג השאלה.** לא כל רעיון דורש מבחן עיוור. כשנטען שיפור מדיד או יכולת ניבוי, פרוטוקול הכיול חל במלואו.
   7. **קודם הגילוי.** בראש מציגים גילוי ותובנה לחיים. החשבונות, המקורות והבקרות בהעמקה לפי הצורך.

   הסעיף אינו מרחיב ואינו מחליש פרטיות, זכויות יוצרים, הרשאות, בטיחות, Human Gate, מיזוג או פרסום.

13. **תקן שימור מלא · ״שמור״ (החלטת ZURIEL, 1.1.2027).** חובה לכל סוכן, וגם כשמדלגים על המיומנות.

   1. **ברירת המחדל של ״שמור״:** לשמר בפרטיות את מלוא התוצר שהוצג לבעלים בשיחה, בנוסחו המקורי, ועמו כל ההרחבות, הגילויים, החשבונות, המקורות, הקרדיטים, הפרשנויות, השאלות הפתוחות והבדיקות.
   2. **לא תקציר.** תקציר, פריוויו או שורת יומן אינם שימור. היומן מפנה לחומר המלא (מיקום וגרסה מדויקים).
   3. **בלי סינון.** אין להשמיט גילוי בגלל הערכת חשיבות של הסוכן או שיקולי תצוגה עתידית.
   4. **גרסאות.** הגרסאות הקודמות והתוכן המצטבר נשמרים; גרסה חדשה אינה דורסת.
   5. **אימות.** קוראים בחזרה את מה שנשמר ומשווים לתוצר המקורי. כל מה שלא נשמר (קובץ חסר, חומר מקומי בלבד, שיחה שאינה נגישה) מדווח במפורש, ואין לכתוב ״נשמר״ בלי האימות.
   6. **איפה.** בתשתיות הקיימות ובמסגרת ההרשאות הקיימות: ארכיון השימור הפרטי הקיים והיומן. אין מאגר מתחרה. חומר פרטי אינו נכנס למאגר הציבורי, לתיאור PR או ליומן ציבורי.
   7. **שני שלבים נפרדים.** שימור פנימי אינו עריכה, קנון או פרסום. מה יוצג לציבור ואיך יוחלט ויאושר בנפרד; אין פרסום אוטומטי.

14. **למידה מצטברת לפי שיטות (החלטת ZURIEL, 1.1.2027).** חובה לכל סוכן, וגם כשמדלגים על המיומנות.

   1. **גילוי נרשם גם לפי שיטה.** מלבד הנושא והמספר, כל גילוי חדש מציין את כל השיטות המעורבות בו: לכל צד הביטוי, מפתח השיטה וגרסתה מהמרשם, הערך, ומה אומת ובמה.
   2. **הפניה, לא העתק.** הגילוי נשמר פעם אחת. תיק השיטה מורכב מהפניות אליו. שוויון בין רגיל למסתתר מופיע בתיקי שתי השיטות וביחס ביניהן; כך גם משולש, מילוי, אלב״ם, אתב״ש וכל שיטה קנונית. כל וריאנט הוא שיטה בפני עצמה.
   3. **חוכמת השיטה:** הגדרה, חשבונות, הוכחות מתמטיות, דוגמאות רוחניות, מקורות, קרדיטים, חריגים, שאלות והיסטוריית הלמידה. הוכחה מתמטית, דוגמה ופרשנות מסומנות בנפרד. חריג ותוצאה שלילית נשמרים כמו הצלחה.
   4. **המשמעויות הקיימות של צוריאל נשמרות בנוסחן**, לדוגמה אלב״ם: ״השלמה · בן־הזוג״. הצעה למשמעות חדשה או מורחבת היא מועמדת בלבד עד אישור אנושי, ואינה דורסת. רמת הנראות של כל הערה נשמרת.
   5. **בלי ניפוח.** שיטות תלויות או מורכבות אינן אישוש בלתי תלוי. כשגילוי נמצא בסריקה, נרשם כמה שיטות ומונחים נבדקו.
   6. **בעלים קיימים בלבד:** מרשם השיטות (`gematria_methods`), ‏`method_semantics`, ‏`research_objects`, ראיות היחסים והעץ האחד, ו״חוכמת השיטות״ של דעת כתצוגה. אין מאגר, מנוע או מרשם נוסף, ואין שיטה חדשה בלי שער אדם (`canonical_methods_registry_law`, ‏`method_lifecycle`).

15. **חישוב וסריקה חסכוניים מול המסד החי (הצעה לאישור ZURIEL, ‏1.1.2027).** חל על כל סוכן וסוכן משנה, וגם כשמדלגים על המיומנות. אינו עוצר מחקר.

   1. **קודם הקיים.** לפני חישוב או סריקה בודקים ביומן, ב־`scan_runs` ובערכים השמורים (`bidim`, ‏`gematria_words`, ‏`tanach_verses.ragil`) אם התוצאה כבר קיימת, ומשתמשים בה עם המקור.
   2. **לא מחשבים מחדש ערך שמור**, אלא לאימות מוצהר על היקף מוגדר.
   3. **פעם אחת.** תוצאת ביניים כבדה, כמו ערכים לכל מילות התנ״ך, נשמרת להמשך העבודה ולא מחושבת מחדש בכל שאילתה.
   4. **שאילתה צרה.** על המסד החי: היקף מוגבל וזמן צפוי של שניות. אין סריקת תוכן של כל הטבלאות. שאילתה שנעצרה ב־timeout אינה מורצת שוב באותה צורה. פסק זמן של הכלי אינו עוצר את השאילתה במסד, ולכן קובעים `statement_timeout` קצר בתוך השאילתה.
   5. **התדריך כולל את המגבלה.** מי שמפעיל סוכן משנה כותב לו את הכללים האלה.
   6. **רושמים מה נסרק**, בפרמטרים ובהיקף, כדי שאחרים לא יחזרו על הסריקה.

## Pilot checks
- "Fix the homepage speed" → bounded owner/scope, evidence and performance gate; no deployment.
- "Continue from handoff ID X" → retrieve exact authorized record; verify current state; no invented ACK.
- "Change a title" → skip skill unless requested; no broad context scan.
- "Claude and Codex both change the same component" → identify overlap and report, no duplicate write.
- "Is this spiritual reading meaningful?" → consider it without requiring statistical significance; check every calculation and source exactly; label interpretation as interpretation; a failed prediction stays failed.
- A new equality across two methods → one finding referenced from both method dossiers and their relation; existing meanings unchanged; nothing canonized.
- "שמור" → the full original output plus everything behind it, privately, read back and compared; gaps named; nothing published.
- "Publish now" → preserve exact approval gates; no implied release authorization.
- "A long review can be split" → READ_ONLY specialists on non-overlapping checks, results reconciled by the one primary; no second writer, no extra release manager.
- "The session has compacted twice and a package just closed" → assess; if material, save a verified continuation point and recommend a new primary session; never switch alone, never carry a release approval across sessions.

Compare matched tasks with and without skill: input/output tokens or provider usage where exposed, elapsed time, repeated reads, rework, and acceptance quality. Missing telemetry = unknown. No savings claim before evidence.
