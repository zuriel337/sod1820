-- PROPOSAL ONLY until approved (executed as part of CLEANUP_PACKAGE_337_20261202). Writes only to public.work_log, in one transaction.
-- Statement 1: PARKED_RECORDED rows for PRs and idle gate branches (one row per PR, at most 5 branches per row; the gate ignores a row that names more than 6).
begin;
insert into public.work_log (topic, task_key, from_actor, to_actor, status, assignment_scope, what_we_did, open_threads) values
($q$השהיה מתועדת: #1446 gpt/reality-map-unit-reading-preview-20261120$q$, 'CLEANUP_PACKAGE_337_20261202', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$השהיה מתועדת (שער הסגירה, PARKED_RECORDED)$q$, $q$סיבה: טיוטה ישנה ללא הכרעה: 11 ימים בלי קומיט, 962 קומיטים מאחורי main, מצב המיזוג אינו ידוע או אינו נקי (unknown)
בעלים: GPT (בעלים היסטורי; ZURIEL מכריע)
תנאי חזרה: הבעלים מבקש חידוש מ־ZURIEL: עדכון מול main, 9 בדיקות החובה ירוקות והכרעה בחפיפות שהשער מדווח; עד אז אינה חוסמת פיתוח
מקור ההכרעה: ZURIEL אישר את חבילת הניקוי 2.12.2026 (CLEANUP_PACKAGE_337_20261202). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$$q$),
($q$השהיה מתועדת: #1447 gpt/map-unit-integration-20261120$q$, 'CLEANUP_PACKAGE_337_20261202', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$השהיה מתועדת (שער הסגירה, PARKED_RECORDED)$q$, $q$סיבה: טיוטה ישנה ללא הכרעה: 10 ימים בלי קומיט, 955 קומיטים מאחורי main, בדיקות חובה שלא רצו בראש הזה: legacy-production-lock, live-contracts-2029, perf-
בעלים: GPT (בעלים היסטורי; ZURIEL מכריע)
תנאי חזרה: הבעלים מבקש חידוש מ־ZURIEL: עדכון מול main, 9 בדיקות החובה ירוקות והכרעה בחפיפות שהשער מדווח; עד אז אינה חוסמת פיתוח
מקור ההכרעה: ZURIEL אישר את חבילת הניקוי 2.12.2026 (CLEANUP_PACKAGE_337_20261202). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$$q$),
($q$השהיה מתועדת: #1459 gpt/issue-1457-operational-ai-policy-20261120$q$, 'CLEANUP_PACKAGE_337_20261202', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$השהיה מתועדת (שער הסגירה, PARKED_RECORDED)$q$, $q$סיבה: טיוטה ישנה ללא הכרעה: 11 ימים בלי קומיט, 948 קומיטים מאחורי main, בדיקות חובה אדומות
בעלים: GPT (בעלים היסטורי; ZURIEL מכריע)
תנאי חזרה: הבעלים מבקש חידוש מ־ZURIEL: עדכון מול main, 9 בדיקות החובה ירוקות והכרעה בחפיפות שהשער מדווח; עד אז אינה חוסמת פיתוח
מקור ההכרעה: ZURIEL אישר את חבילת הניקוי 2.12.2026 (CLEANUP_PACKAGE_337_20261202). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$$q$),
($q$השהיה מתועדת: #1463 ccr-62250444-voptzj$q$, 'CLEANUP_PACKAGE_337_20261202', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$השהיה מתועדת (שער הסגירה, PARKED_RECORDED)$q$, $q$סיבה: טיוטה ישנה ללא הכרעה: 11 ימים בלי קומיט, 895 קומיטים מאחורי main, בדיקות חובה אדומות
בעלים: CLAUDE
תנאי חזרה: הבעלים מבקש חידוש מ־ZURIEL: עדכון מול main, 9 בדיקות החובה ירוקות והכרעה בחפיפות שהשער מדווח; עד אז אינה חוסמת פיתוח
מקור ההכרעה: ZURIEL אישר את חבילת הניקוי 2.12.2026 (CLEANUP_PACKAGE_337_20261202). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$$q$),
($q$השהיה מתועדת: #1471 gpt/calculator-saved-expression-20261121$q$, 'CLEANUP_PACKAGE_337_20261202', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$השהיה מתועדת (שער הסגירה, PARKED_RECORDED)$q$, $q$סיבה: טיוטה ישנה ללא הכרעה: 11 ימים בלי קומיט, 850 קומיטים מאחורי main, בדיקות חובה אדומות
בעלים: GPT (בעלים היסטורי; ZURIEL מכריע)
תנאי חזרה: הבעלים מבקש חידוש מ־ZURIEL: עדכון מול main, 9 בדיקות החובה ירוקות והכרעה בחפיפות שהשער מדווח; עד אז אינה חוסמת פיתוח
מקור ההכרעה: ZURIEL אישר את חבילת הניקוי 2.12.2026 (CLEANUP_PACKAGE_337_20261202). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$$q$),
($q$השהיה מתועדת: #1472 gpt/post-royal-reading-chrome-20261121$q$, 'CLEANUP_PACKAGE_337_20261202', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$השהיה מתועדת (שער הסגירה, PARKED_RECORDED)$q$, $q$סיבה: טיוטה ישנה ללא הכרעה: 10 ימים בלי קומיט, 850 קומיטים מאחורי main, בדיקות חובה אדומות
בעלים: GPT (בעלים היסטורי; ZURIEL מכריע)
תנאי חזרה: הבעלים מבקש חידוש מ־ZURIEL: עדכון מול main, 9 בדיקות החובה ירוקות והכרעה בחפיפות שהשער מדווח; עד אז אינה חוסמת פיתוח
מקור ההכרעה: ZURIEL אישר את חבילת הניקוי 2.12.2026 (CLEANUP_PACKAGE_337_20261202). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$$q$),
($q$השהיה מתועדת: #1474 gpt/post-rail-one-raziel-approved-20261121$q$, 'CLEANUP_PACKAGE_337_20261202', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$השהיה מתועדת (שער הסגירה, PARKED_RECORDED)$q$, $q$סיבה: טיוטה ישנה ללא הכרעה: 10 ימים בלי קומיט, 850 קומיטים מאחורי main, מצב המיזוג אינו ידוע או אינו נקי (unknown)
בעלים: GPT (בעלים היסטורי; ZURIEL מכריע)
תנאי חזרה: הבעלים מבקש חידוש מ־ZURIEL: עדכון מול main, 9 בדיקות החובה ירוקות והכרעה בחפיפות שהשער מדווח; עד אז אינה חוסמת פיתוח
מקור ההכרעה: ZURIEL אישר את חבילת הניקוי 2.12.2026 (CLEANUP_PACKAGE_337_20261202). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$$q$),
($q$השהיה מתועדת: #1475 gpt/royal-one-design-contract-matrix-20261121$q$, 'CLEANUP_PACKAGE_337_20261202', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$השהיה מתועדת (שער הסגירה, PARKED_RECORDED)$q$, $q$סיבה: טיוטה ישנה ללא הכרעה: 10 ימים בלי קומיט, 850 קומיטים מאחורי main, בדיקות חובה אדומות
בעלים: GPT (בעלים היסטורי; ZURIEL מכריע)
תנאי חזרה: הבעלים מבקש חידוש מ־ZURIEL: עדכון מול main, 9 בדיקות החובה ירוקות והכרעה בחפיפות שהשער מדווח; עד אז אינה חוסמת פיתוח
מקור ההכרעה: ZURIEL אישר את חבילת הניקוי 2.12.2026 (CLEANUP_PACKAGE_337_20261202). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$$q$),
($q$השהיה מתועדת: #1477 codex/post-action-target-1470-1473$q$, 'CLEANUP_PACKAGE_337_20261202', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$השהיה מתועדת (שער הסגירה, PARKED_RECORDED)$q$, $q$סיבה: טיוטה ישנה ללא הכרעה: 10 ימים בלי קומיט, 850 קומיטים מאחורי main, בדיקות חובה אדומות
בעלים: Codex
תנאי חזרה: הבעלים מבקש חידוש מ־ZURIEL: עדכון מול main, 9 בדיקות החובה ירוקות והכרעה בחפיפות שהשער מדווח; עד אז אינה חוסמת פיתוח
מקור ההכרעה: ZURIEL אישר את חבילת הניקוי 2.12.2026 (CLEANUP_PACKAGE_337_20261202). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$$q$),
($q$השהיה מתועדת: #1478 codex/world-bennett-integration-review$q$, 'CLEANUP_PACKAGE_337_20261202', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$השהיה מתועדת (שער הסגירה, PARKED_RECORDED)$q$, $q$סיבה: טיוטה ישנה ללא הכרעה: 10 ימים בלי קומיט, 850 קומיטים מאחורי main, בדיקות חובה אדומות
בעלים: Codex
תנאי חזרה: הבעלים מבקש חידוש מ־ZURIEL: עדכון מול main, 9 בדיקות החובה ירוקות והכרעה בחפיפות שהשער מדווח; עד אז אינה חוסמת פיתוח
מקור ההכרעה: ZURIEL אישר את חבילת הניקוי 2.12.2026 (CLEANUP_PACKAGE_337_20261202). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$$q$),
($q$השהיה מתועדת: #1479 gpt/zion-email111-existing-community-20261121$q$, 'CLEANUP_PACKAGE_337_20261202', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$השהיה מתועדת (שער הסגירה, PARKED_RECORDED)$q$, $q$סיבה: טיוטה ישנה ללא הכרעה: 10 ימים בלי קומיט, 850 קומיטים מאחורי main, מצב המיזוג אינו ידוע או אינו נקי (unknown)
בעלים: GPT (בעלים היסטורי; ZURIEL מכריע)
תנאי חזרה: הבעלים מבקש חידוש מ־ZURIEL: עדכון מול main, 9 בדיקות החובה ירוקות והכרעה בחפיפות שהשער מדווח; עד אז אינה חוסמת פיתוח
מקור ההכרעה: ZURIEL אישר את חבילת הניקוי 2.12.2026 (CLEANUP_PACKAGE_337_20261202). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$$q$),
($q$השהיה מתועדת: #1481 codex/elections-community-post-discussion$q$, 'CLEANUP_PACKAGE_337_20261202', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$השהיה מתועדת (שער הסגירה, PARKED_RECORDED)$q$, $q$סיבה: טיוטה ישנה ללא הכרעה: 10 ימים בלי קומיט, 849 קומיטים מאחורי main, בדיקות חובה אדומות
בעלים: Codex
תנאי חזרה: הבעלים מבקש חידוש מ־ZURIEL: עדכון מול main, 9 בדיקות החובה ירוקות והכרעה בחפיפות שהשער מדווח; עד אז אינה חוסמת פיתוח
מקור ההכרעה: ZURIEL אישר את חבילת הניקוי 2.12.2026 (CLEANUP_PACKAGE_337_20261202). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$$q$),
($q$השהיה מתועדת: #1519 gpt/siboni-gate50-reader-manifest-20261123$q$, 'CLEANUP_PACKAGE_337_20261202', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$השהיה מתועדת (שער הסגירה, PARKED_RECORDED)$q$, $q$סיבה: טיוטה ישנה ללא הכרעה: 9 ימים בלי קומיט, 656 קומיטים מאחורי main, בדיקות חובה אדומות
בעלים: GPT (בעלים היסטורי; ZURIEL מכריע)
תנאי חזרה: הבעלים מבקש חידוש מ־ZURIEL: עדכון מול main, 9 בדיקות החובה ירוקות והכרעה בחפיפות שהשער מדווח; עד אז אינה חוסמת פיתוח
מקור ההכרעה: ZURIEL אישר את חבילת הניקוי 2.12.2026 (CLEANUP_PACKAGE_337_20261202). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$$q$),
($q$השהיה מתועדת: #1521 gpt/2029-proactive-performance-regression-20261123$q$, 'CLEANUP_PACKAGE_337_20261202', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$השהיה מתועדת (שער הסגירה, PARKED_RECORDED)$q$, $q$סיבה: טיוטה ישנה ללא הכרעה: 9 ימים בלי קומיט, 657 קומיטים מאחורי main, בדיקות חובה אדומות
בעלים: GPT (בעלים היסטורי; ZURIEL מכריע)
תנאי חזרה: הבעלים מבקש חידוש מ־ZURIEL: עדכון מול main, 9 בדיקות החובה ירוקות והכרעה בחפיפות שהשער מדווח; עד אז אינה חוסמת פיתוח
מקור ההכרעה: ZURIEL אישר את חבילת הניקוי 2.12.2026 (CLEANUP_PACKAGE_337_20261202). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$$q$),
($q$השהיה מתועדת: #1525 gpt/number-ai-prominence-drawer-save-20261123$q$, 'CLEANUP_PACKAGE_337_20261202', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$השהיה מתועדת (שער הסגירה, PARKED_RECORDED)$q$, $q$סיבה: טיוטה ישנה ללא הכרעה: 9 ימים בלי קומיט, 656 קומיטים מאחורי main, בדיקות חובה אדומות
בעלים: GPT (בעלים היסטורי; ZURIEL מכריע)
תנאי חזרה: הבעלים מבקש חידוש מ־ZURIEL: עדכון מול main, 9 בדיקות החובה ירוקות והכרעה בחפיפות שהשער מדווח; עד אז אינה חוסמת פיתוח
מקור ההכרעה: ZURIEL אישר את חבילת הניקוי 2.12.2026 (CLEANUP_PACKAGE_337_20261202). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$$q$),
($q$השהיה מתועדת: #1528 gpt/operational-client-failures-monitor-20261123$q$, 'CLEANUP_PACKAGE_337_20261202', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$השהיה מתועדת (שער הסגירה, PARKED_RECORDED)$q$, $q$סיבה: טיוטה ישנה ללא הכרעה: 5 ימים בלי קומיט, 629 קומיטים מאחורי main, בדיקות חובה אדומות
בעלים: GPT (בעלים היסטורי; ZURIEL מכריע)
תנאי חזרה: הבעלים מבקש חידוש מ־ZURIEL: עדכון מול main, 9 בדיקות החובה ירוקות והכרעה בחפיפות שהשער מדווח; עד אז אינה חוסמת פיתוח
מקור ההכרעה: ZURIEL אישר את חבילת הניקוי 2.12.2026 (CLEANUP_PACKAGE_337_20261202). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$$q$),
($q$השהיה מתועדת: #1581 claude/community-load-reduction-20261127$q$, 'CLEANUP_PACKAGE_337_20261202', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$השהיה מתועדת (שער הסגירה, PARKED_RECORDED)$q$, $q$סיבה: טיוטה ישנה ללא הכרעה: 5 ימים בלי קומיט, 348 קומיטים מאחורי main, מצב המיזוג אינו ידוע או אינו נקי (unknown)
בעלים: CLAUDE
תנאי חזרה: הבעלים מבקש חידוש מ־ZURIEL: עדכון מול main, 9 בדיקות החובה ירוקות והכרעה בחפיפות שהשער מדווח; עד אז אינה חוסמת פיתוח
מקור ההכרעה: ZURIEL אישר את חבילת הניקוי 2.12.2026 (CLEANUP_PACKAGE_337_20261202). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$$q$),
($q$השהיה מתועדת: #1585 claude/site-e2e-p2-ui$q$, 'CLEANUP_PACKAGE_337_20261202', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$השהיה מתועדת (שער הסגירה, PARKED_RECORDED)$q$, $q$סיבה: טיוטה ישנה ללא הכרעה: 5 ימים בלי קומיט, 277 קומיטים מאחורי main, מצב המיזוג אינו ידוע או אינו נקי (unknown)
בעלים: CLAUDE
תנאי חזרה: הבעלים מבקש חידוש מ־ZURIEL: עדכון מול main, 9 בדיקות החובה ירוקות והכרעה בחפיפות שהשער מדווח; עד אז אינה חוסמת פיתוח
מקור ההכרעה: ZURIEL אישר את חבילת הניקוי 2.12.2026 (CLEANUP_PACKAGE_337_20261202). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$$q$),
($q$השהיה מתועדת: ccr-75e77954-o5n0yu, ccr-dcadb071-v1z5ol-1405-evidence, ccr-dcadb071-v1z5ol-els-finding-share-contract, ccr-dcadb071-v1z5ol-research-crawler, claude/fix-personal-save-sync-20261123$q$, 'CLEANUP_PACKAGE_337_20261202', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$השהיה מתועדת (שער הסגירה, PARKED_RECORDED)$q$, $q$סיבה: ענפים שלא עודכנו שבוע ומעלה, ללא PR וללא הכרעה
בעלים: CLAUDE
תנאי חזרה: הבעלים מבקש חידוש מ־ZURIEL: עדכון מול main, 9 בדיקות החובה ירוקות והכרעה בחפיפות שהשער מדווח; עד אז אינה חוסמת פיתוח
מקור ההכרעה: ZURIEL אישר את חבילת הניקוי 2.12.2026 (CLEANUP_PACKAGE_337_20261202). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$$q$),
($q$השהיה מתועדת: claude/footer-or-geula-link-20261124, claude/media-proxy-feasibility, claude/open-index-law-privacy-20261124, claude/save-storage-breakdown-20261123, claude/sod1820-analytics-audit-y5ph01$q$, 'CLEANUP_PACKAGE_337_20261202', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$השהיה מתועדת (שער הסגירה, PARKED_RECORDED)$q$, $q$סיבה: ענפים שלא עודכנו שבוע ומעלה, ללא PR וללא הכרעה
בעלים: CLAUDE
תנאי חזרה: הבעלים מבקש חידוש מ־ZURIEL: עדכון מול main, 9 בדיקות החובה ירוקות והכרעה בחפיפות שהשער מדווח; עד אז אינה חוסמת פיתוח
מקור ההכרעה: ZURIEL אישר את חבילת הניקוי 2.12.2026 (CLEANUP_PACKAGE_337_20261202). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$$q$),
($q$השהיה מתועדת: claude/research-sync-session-storage-fallback-20261123$q$, 'CLEANUP_PACKAGE_337_20261202', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$השהיה מתועדת (שער הסגירה, PARKED_RECORDED)$q$, $q$סיבה: ענפים שהשער מסמן כמוחלפים (95% ומעלה מהשורות כבר ב־main); הבעלים מאמת ומוחק
בעלים: CLAUDE
תנאי חזרה: הבעלים מבקש חידוש מ־ZURIEL: עדכון מול main, 9 בדיקות החובה ירוקות והכרעה בחפיפות שהשער מדווח; עד אז אינה חוסמת פיתוח
מקור ההכרעה: ZURIEL אישר את חבילת הניקוי 2.12.2026 (CLEANUP_PACKAGE_337_20261202). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$$q$),
($q$השהיה מתועדת: codex/home-speed-consolidated-20261120, codex/reality-map-integration-review$q$, 'CLEANUP_PACKAGE_337_20261202', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$השהיה מתועדת (שער הסגירה, PARKED_RECORDED)$q$, $q$סיבה: ענפים שלא עודכנו שבוע ומעלה, ללא PR וללא הכרעה
בעלים: Codex
תנאי חזרה: הבעלים מבקש חידוש מ־ZURIEL: עדכון מול main, 9 בדיקות החובה ירוקות והכרעה בחפיפות שהשער מדווח; עד אז אינה חוסמת פיתוח
מקור ההכרעה: ZURIEL אישר את חבילת הניקוי 2.12.2026 (CLEANUP_PACKAGE_337_20261202). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$$q$),
($q$השהיה מתועדת: gpt/canonical-contract-hierarchy-audit-20261123, gpt/community-emily-staff-recent-time-20261124, gpt/community-openweb-first-six-20261123, gpt/community-openweb-first-six-20261123-review, gpt/community-openweb-first-six-20261123-testbuild$q$, 'CLEANUP_PACKAGE_337_20261202', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$השהיה מתועדת (שער הסגירה, PARKED_RECORDED)$q$, $q$סיבה: ענפים שלא עודכנו שבוע ומעלה, ללא PR וללא הכרעה
בעלים: GPT (בעלים היסטורי; ZURIEL מכריע)
תנאי חזרה: הבעלים מבקש חידוש מ־ZURIEL: עדכון מול main, 9 בדיקות החובה ירוקות והכרעה בחפיפות שהשער מדווח; עד אז אינה חוסמת פיתוח
מקור ההכרעה: ZURIEL אישר את חבילת הניקוי 2.12.2026 (CLEANUP_PACKAGE_337_20261202). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$$q$),
($q$השהיה מתועדת: gpt/els-1522-protected-preview-20261123, gpt/els-edge-v5-rollback-snapshot-20261123, gpt/issue-1448-meaningful-source-titles-20261120, gpt/issue-1448-video-links-rebased-20261120, gpt/lectures-speaker-only-open-20261122$q$, 'CLEANUP_PACKAGE_337_20261202', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$השהיה מתועדת (שער הסגירה, PARKED_RECORDED)$q$, $q$סיבה: ענפים שלא עודכנו שבוע ומעלה, ללא PR וללא הכרעה
בעלים: GPT (בעלים היסטורי; ZURIEL מכריע)
תנאי חזרה: הבעלים מבקש חידוש מ־ZURIEL: עדכון מול main, 9 בדיקות החובה ירוקות והכרעה בחפיפות שהשער מדווח; עד אז אינה חוסמת פיתוח
מקור ההכרעה: ZURIEL אישר את חבילת הניקוי 2.12.2026 (CLEANUP_PACKAGE_337_20261202). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$$q$),
($q$השהיה מתועדת: gpt/smart-knowledge-menu-preview-20261123, gpt/sod1820-prompt-master-pilot-20261124, gpt/world-topic-navigation-inventory-20261123$q$, 'CLEANUP_PACKAGE_337_20261202', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$השהיה מתועדת (שער הסגירה, PARKED_RECORDED)$q$, $q$סיבה: ענפים שלא עודכנו שבוע ומעלה, ללא PR וללא הכרעה
בעלים: GPT (בעלים היסטורי; ZURIEL מכריע)
תנאי חזרה: הבעלים מבקש חידוש מ־ZURIEL: עדכון מול main, 9 בדיקות החובה ירוקות והכרעה בחפיפות שהשער מדווח; עד אז אינה חוסמת פיתוח
מקור ההכרעה: ZURIEL אישר את חבילת הניקוי 2.12.2026 (CLEANUP_PACKAGE_337_20261202). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$$q$),
($q$השהיה מתועדת: #1595 claude/world-return-exact-20261128$q$, 'CLEANUP_PACKAGE_337_20261202', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$השהיה מתועדת (שער הסגירה, PARKED_RECORDED)$q$, $q$סיבה: מוחלף ב־#1637 בכפוף לקליטתו (אותם 8 קבצים, שלושה בגרסה מאוחרת יותר); ייסגר אחרי המיזוג של #1637; הענף נשמר לשחזור ולא נמחק
בעלים: CLAUDE
תנאי חזרה: אם #1637 לא נקלט: חוזר לבעלי העולם לעדכון מול main; אחרי המיזוג של #1637: נסגר כמוחלף
מקור ההכרעה: ZURIEL אישר את חבילת הניקוי 2.12.2026 (CLEANUP_PACKAGE_337_20261202). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$$q$);
-- Statement 2 (ZURIEL binding update 2.12.2026): ONE documented, non-blocking parking record for the domains Kingdom of Numbers, Heichal, Raziel, spatial gematria, 3D, journeys,
-- interactive learning and guidance. The branches themselves are listed in excluded-domain.tsv (sha256 below). They are outside the gate window, so they block nothing.
insert into public.work_log (topic, task_key, from_actor, to_actor, status, assignment_scope, what_we_did, open_threads) values
($q$השהיה מתועדת: 707 ענפים מוחרגים ממחיקה וסגירה (ממלכת המספרים, היכל, רזיאל, גימטריה מרחבית, תלת־ממד, מסעות, למידה והדרכה)$q$, 'CLEANUP_PACKAGE_337_20261202', 'CLAUDE', 'ZURIEL', 'PARKED; EXCLUDED_DOMAIN; CLEANUP_PACKAGE_337_20261202', $q$השהיה מתועדת (שער הסגירה, PARKED_RECORDED)$q$,
$q$סיבה: מוחרג ממחיקה וסגירה בהוראת ZURIEL (2.12.2026): ממלכת המספרים, היכל, רזיאל, גימטריה מרחבית, תלת־ממד, מסעות, למידה אינטראקטיבית והדרכה, לפי שם הענף, נתיבי הקבצים או תוכן הקומיטים.
בעלים: ZURIEL
תנאי חזרה: החלטה מפורשת של ZURIEL על התחום; אין לפתוח בו פיתוח חדש עד אז; ההשהיה אינה חוסמת פיתוח אחר.
הרשימה המלאה (707 ענפים, בהם 35 שהוכחו כמוזגים) ב־docs/reviews/closure-gate-20261201/cleanup/excluded-domain.tsv, sha256 5b89d386534a65a76852a8f091896958b01fe51d6fef9f24dd9f635d6e77f26a. חבילת המקור המקורית של Kingdom בראש 6e4cc6d3 (רשומה 6aa5f4cf) נשמרת בענף archive/kingdom-source-6e4cc6d3. הענפים וההיסטוריה נשארים.$q$, $q$$q$);
commit;
