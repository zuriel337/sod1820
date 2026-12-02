-- Corrected parking records (2.12.2026). The gate reads the work log through an export that keeps ONE row per task_key and actor, replaces what_we_did with an
-- aggregate (paths, branches, PRs) and cuts open_threads to 400 characters. So: one task_key per parked item or group of at most 5, and the three labelled lines
-- (סיבה / בעלים / תנאי חזרה) in open_threads. The first insert (one shared task_key, lines in what_we_did) is read as a broad report and is superseded by these rows.
insert into public.work_log (topic, task_key, from_actor, to_actor, status, assignment_scope, what_we_did, open_threads) values
($q$השהיה מתועדת: #1446 gpt/reality-map-unit-reading-preview-20261120$q$, 'PARKED_337_20261202_1446', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$PARKED_RECORDED$q$, $q$#1446 gpt/reality-map-unit-reading-preview-20261120
החלטה: ZURIEL אישר את חבילת הניקוי CLEANUP_PACKAGE_337_20261202 (2.12.2026). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$סיבה: טיוטה ישנה ללא הכרעה: 11 ימים בלי קומיט, 962 קומיטים מאחורי main, מצב המיזוג אינו ידוע או אינו נקי (unknown)
בעלים: GPT (בעלים היסטורי; ZURIEL מכריע)
תנאי חזרה: בקשת חידוש מ־ZURIEL: עדכון מול main, 9 בדיקות חובה ירוקות והכרעה בחפיפות; עד אז אינה חוסמת$q$),
($q$השהיה מתועדת: #1447 gpt/map-unit-integration-20261120$q$, 'PARKED_337_20261202_1447', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$PARKED_RECORDED$q$, $q$#1447 gpt/map-unit-integration-20261120
החלטה: ZURIEL אישר את חבילת הניקוי CLEANUP_PACKAGE_337_20261202 (2.12.2026). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$סיבה: טיוטה ישנה ללא הכרעה: 10 ימים בלי קומיט, 955 קומיטים מאחורי main, בדיקות חובה שלא רצו בראש הזה: legacy-production-lock, live-contracts-2029, perf-
בעלים: GPT (בעלים היסטורי; ZURIEL מכריע)
תנאי חזרה: בקשת חידוש מ־ZURIEL: עדכון מול main, 9 בדיקות חובה ירוקות והכרעה בחפיפות; עד אז אינה חוסמת$q$),
($q$השהיה מתועדת: #1459 gpt/issue-1457-operational-ai-policy-20261120$q$, 'PARKED_337_20261202_1459', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$PARKED_RECORDED$q$, $q$#1459 gpt/issue-1457-operational-ai-policy-20261120
החלטה: ZURIEL אישר את חבילת הניקוי CLEANUP_PACKAGE_337_20261202 (2.12.2026). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$סיבה: טיוטה ישנה ללא הכרעה: 11 ימים בלי קומיט, 948 קומיטים מאחורי main, בדיקות חובה אדומות
בעלים: GPT (בעלים היסטורי; ZURIEL מכריע)
תנאי חזרה: בקשת חידוש מ־ZURIEL: עדכון מול main, 9 בדיקות חובה ירוקות והכרעה בחפיפות; עד אז אינה חוסמת$q$),
($q$השהיה מתועדת: #1463 ccr-62250444-voptzj$q$, 'PARKED_337_20261202_1463', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$PARKED_RECORDED$q$, $q$#1463 ccr-62250444-voptzj
החלטה: ZURIEL אישר את חבילת הניקוי CLEANUP_PACKAGE_337_20261202 (2.12.2026). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$סיבה: טיוטה ישנה ללא הכרעה: 11 ימים בלי קומיט, 895 קומיטים מאחורי main, בדיקות חובה אדומות
בעלים: CLAUDE
תנאי חזרה: בקשת חידוש מ־ZURIEL: עדכון מול main, 9 בדיקות חובה ירוקות והכרעה בחפיפות; עד אז אינה חוסמת$q$),
($q$השהיה מתועדת: #1471 gpt/calculator-saved-expression-20261121$q$, 'PARKED_337_20261202_1471', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$PARKED_RECORDED$q$, $q$#1471 gpt/calculator-saved-expression-20261121
החלטה: ZURIEL אישר את חבילת הניקוי CLEANUP_PACKAGE_337_20261202 (2.12.2026). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$סיבה: טיוטה ישנה ללא הכרעה: 11 ימים בלי קומיט, 850 קומיטים מאחורי main, בדיקות חובה אדומות
בעלים: GPT (בעלים היסטורי; ZURIEL מכריע)
תנאי חזרה: בקשת חידוש מ־ZURIEL: עדכון מול main, 9 בדיקות חובה ירוקות והכרעה בחפיפות; עד אז אינה חוסמת$q$),
($q$השהיה מתועדת: #1472 gpt/post-royal-reading-chrome-20261121$q$, 'PARKED_337_20261202_1472', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$PARKED_RECORDED$q$, $q$#1472 gpt/post-royal-reading-chrome-20261121
החלטה: ZURIEL אישר את חבילת הניקוי CLEANUP_PACKAGE_337_20261202 (2.12.2026). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$סיבה: טיוטה ישנה ללא הכרעה: 10 ימים בלי קומיט, 850 קומיטים מאחורי main, בדיקות חובה אדומות
בעלים: GPT (בעלים היסטורי; ZURIEL מכריע)
תנאי חזרה: בקשת חידוש מ־ZURIEL: עדכון מול main, 9 בדיקות חובה ירוקות והכרעה בחפיפות; עד אז אינה חוסמת$q$),
($q$השהיה מתועדת: #1474 gpt/post-rail-one-raziel-approved-20261121$q$, 'PARKED_337_20261202_1474', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$PARKED_RECORDED$q$, $q$#1474 gpt/post-rail-one-raziel-approved-20261121
החלטה: ZURIEL אישר את חבילת הניקוי CLEANUP_PACKAGE_337_20261202 (2.12.2026). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$סיבה: טיוטה ישנה ללא הכרעה: 10 ימים בלי קומיט, 850 קומיטים מאחורי main, מצב המיזוג אינו ידוע או אינו נקי (unknown)
בעלים: GPT (בעלים היסטורי; ZURIEL מכריע)
תנאי חזרה: בקשת חידוש מ־ZURIEL: עדכון מול main, 9 בדיקות חובה ירוקות והכרעה בחפיפות; עד אז אינה חוסמת$q$),
($q$השהיה מתועדת: #1475 gpt/royal-one-design-contract-matrix-20261121$q$, 'PARKED_337_20261202_1475', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$PARKED_RECORDED$q$, $q$#1475 gpt/royal-one-design-contract-matrix-20261121
החלטה: ZURIEL אישר את חבילת הניקוי CLEANUP_PACKAGE_337_20261202 (2.12.2026). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$סיבה: טיוטה ישנה ללא הכרעה: 10 ימים בלי קומיט, 850 קומיטים מאחורי main, בדיקות חובה אדומות
בעלים: GPT (בעלים היסטורי; ZURIEL מכריע)
תנאי חזרה: בקשת חידוש מ־ZURIEL: עדכון מול main, 9 בדיקות חובה ירוקות והכרעה בחפיפות; עד אז אינה חוסמת$q$),
($q$השהיה מתועדת: #1477 codex/post-action-target-1470-1473$q$, 'PARKED_337_20261202_1477', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$PARKED_RECORDED$q$, $q$#1477 codex/post-action-target-1470-1473
החלטה: ZURIEL אישר את חבילת הניקוי CLEANUP_PACKAGE_337_20261202 (2.12.2026). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$סיבה: טיוטה ישנה ללא הכרעה: 10 ימים בלי קומיט, 850 קומיטים מאחורי main, בדיקות חובה אדומות
בעלים: Codex
תנאי חזרה: בקשת חידוש מ־ZURIEL: עדכון מול main, 9 בדיקות חובה ירוקות והכרעה בחפיפות; עד אז אינה חוסמת$q$),
($q$השהיה מתועדת: #1478 codex/world-bennett-integration-review$q$, 'PARKED_337_20261202_1478', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$PARKED_RECORDED$q$, $q$#1478 codex/world-bennett-integration-review
החלטה: ZURIEL אישר את חבילת הניקוי CLEANUP_PACKAGE_337_20261202 (2.12.2026). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$סיבה: טיוטה ישנה ללא הכרעה: 10 ימים בלי קומיט, 850 קומיטים מאחורי main, בדיקות חובה אדומות
בעלים: Codex
תנאי חזרה: בקשת חידוש מ־ZURIEL: עדכון מול main, 9 בדיקות חובה ירוקות והכרעה בחפיפות; עד אז אינה חוסמת$q$),
($q$השהיה מתועדת: #1479 gpt/zion-email111-existing-community-20261121$q$, 'PARKED_337_20261202_1479', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$PARKED_RECORDED$q$, $q$#1479 gpt/zion-email111-existing-community-20261121
החלטה: ZURIEL אישר את חבילת הניקוי CLEANUP_PACKAGE_337_20261202 (2.12.2026). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$סיבה: טיוטה ישנה ללא הכרעה: 10 ימים בלי קומיט, 850 קומיטים מאחורי main, מצב המיזוג אינו ידוע או אינו נקי (unknown)
בעלים: GPT (בעלים היסטורי; ZURIEL מכריע)
תנאי חזרה: בקשת חידוש מ־ZURIEL: עדכון מול main, 9 בדיקות חובה ירוקות והכרעה בחפיפות; עד אז אינה חוסמת$q$),
($q$השהיה מתועדת: #1481 codex/elections-community-post-discussion$q$, 'PARKED_337_20261202_1481', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$PARKED_RECORDED$q$, $q$#1481 codex/elections-community-post-discussion
החלטה: ZURIEL אישר את חבילת הניקוי CLEANUP_PACKAGE_337_20261202 (2.12.2026). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$סיבה: טיוטה ישנה ללא הכרעה: 10 ימים בלי קומיט, 849 קומיטים מאחורי main, בדיקות חובה אדומות
בעלים: Codex
תנאי חזרה: בקשת חידוש מ־ZURIEL: עדכון מול main, 9 בדיקות חובה ירוקות והכרעה בחפיפות; עד אז אינה חוסמת$q$),
($q$השהיה מתועדת: #1519 gpt/siboni-gate50-reader-manifest-20261123$q$, 'PARKED_337_20261202_1519', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$PARKED_RECORDED$q$, $q$#1519 gpt/siboni-gate50-reader-manifest-20261123
החלטה: ZURIEL אישר את חבילת הניקוי CLEANUP_PACKAGE_337_20261202 (2.12.2026). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$סיבה: טיוטה ישנה ללא הכרעה: 9 ימים בלי קומיט, 656 קומיטים מאחורי main, בדיקות חובה אדומות
בעלים: GPT (בעלים היסטורי; ZURIEL מכריע)
תנאי חזרה: בקשת חידוש מ־ZURIEL: עדכון מול main, 9 בדיקות חובה ירוקות והכרעה בחפיפות; עד אז אינה חוסמת$q$),
($q$השהיה מתועדת: #1521 gpt/2029-proactive-performance-regression-20261123$q$, 'PARKED_337_20261202_1521', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$PARKED_RECORDED$q$, $q$#1521 gpt/2029-proactive-performance-regression-20261123
החלטה: ZURIEL אישר את חבילת הניקוי CLEANUP_PACKAGE_337_20261202 (2.12.2026). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$סיבה: טיוטה ישנה ללא הכרעה: 9 ימים בלי קומיט, 657 קומיטים מאחורי main, בדיקות חובה אדומות
בעלים: GPT (בעלים היסטורי; ZURIEL מכריע)
תנאי חזרה: בקשת חידוש מ־ZURIEL: עדכון מול main, 9 בדיקות חובה ירוקות והכרעה בחפיפות; עד אז אינה חוסמת$q$),
($q$השהיה מתועדת: #1525 gpt/number-ai-prominence-drawer-save-20261123$q$, 'PARKED_337_20261202_1525', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$PARKED_RECORDED$q$, $q$#1525 gpt/number-ai-prominence-drawer-save-20261123
החלטה: ZURIEL אישר את חבילת הניקוי CLEANUP_PACKAGE_337_20261202 (2.12.2026). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$סיבה: טיוטה ישנה ללא הכרעה: 9 ימים בלי קומיט, 656 קומיטים מאחורי main, בדיקות חובה אדומות
בעלים: GPT (בעלים היסטורי; ZURIEL מכריע)
תנאי חזרה: בקשת חידוש מ־ZURIEL: עדכון מול main, 9 בדיקות חובה ירוקות והכרעה בחפיפות; עד אז אינה חוסמת$q$),
($q$השהיה מתועדת: #1528 gpt/operational-client-failures-monitor-20261123$q$, 'PARKED_337_20261202_1528', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$PARKED_RECORDED$q$, $q$#1528 gpt/operational-client-failures-monitor-20261123
החלטה: ZURIEL אישר את חבילת הניקוי CLEANUP_PACKAGE_337_20261202 (2.12.2026). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$סיבה: טיוטה ישנה ללא הכרעה: 5 ימים בלי קומיט, 629 קומיטים מאחורי main, בדיקות חובה אדומות
בעלים: GPT (בעלים היסטורי; ZURIEL מכריע)
תנאי חזרה: בקשת חידוש מ־ZURIEL: עדכון מול main, 9 בדיקות חובה ירוקות והכרעה בחפיפות; עד אז אינה חוסמת$q$),
($q$השהיה מתועדת: #1581 claude/community-load-reduction-20261127$q$, 'PARKED_337_20261202_1581', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$PARKED_RECORDED$q$, $q$#1581 claude/community-load-reduction-20261127
החלטה: ZURIEL אישר את חבילת הניקוי CLEANUP_PACKAGE_337_20261202 (2.12.2026). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$סיבה: טיוטה ישנה ללא הכרעה: 5 ימים בלי קומיט, 348 קומיטים מאחורי main, מצב המיזוג אינו ידוע או אינו נקי (unknown)
בעלים: CLAUDE
תנאי חזרה: בקשת חידוש מ־ZURIEL: עדכון מול main, 9 בדיקות חובה ירוקות והכרעה בחפיפות; עד אז אינה חוסמת$q$),
($q$השהיה מתועדת: #1585 claude/site-e2e-p2-ui$q$, 'PARKED_337_20261202_1585', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$PARKED_RECORDED$q$, $q$#1585 claude/site-e2e-p2-ui
החלטה: ZURIEL אישר את חבילת הניקוי CLEANUP_PACKAGE_337_20261202 (2.12.2026). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$סיבה: טיוטה ישנה ללא הכרעה: 5 ימים בלי קומיט, 277 קומיטים מאחורי main, מצב המיזוג אינו ידוע או אינו נקי (unknown)
בעלים: CLAUDE
תנאי חזרה: בקשת חידוש מ־ZURIEL: עדכון מול main, 9 בדיקות חובה ירוקות והכרעה בחפיפות; עד אז אינה חוסמת$q$),
($q$השהיה מתועדת: ccr-75e77954-o5n0yu, ccr-dcadb071-v1z5ol-1405-evidence, ccr-dcadb071-v1z5ol-els-finding-share-contract, ccr-dcadb071-v1z5ol-research-crawler, claude/fix-personal-save-sync-20261123$q$, 'PARKED_337_20261202_G18', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$PARKED_RECORDED$q$, $q$ccr-75e77954-o5n0yu, ccr-dcadb071-v1z5ol-1405-evidence, ccr-dcadb071-v1z5ol-els-finding-share-contract, ccr-dcadb071-v1z5ol-research-crawler, claude/fix-personal-save-sync-20261123
החלטה: ZURIEL אישר את חבילת הניקוי CLEANUP_PACKAGE_337_20261202 (2.12.2026). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$סיבה: ענפים שלא עודכנו שבוע ומעלה, ללא PR וללא הכרעה
בעלים: CLAUDE
תנאי חזרה: בקשת חידוש מ־ZURIEL: עדכון מול main, 9 בדיקות חובה ירוקות והכרעה בחפיפות; עד אז אינה חוסמת$q$),
($q$השהיה מתועדת: claude/footer-or-geula-link-20261124, claude/media-proxy-feasibility, claude/open-index-law-privacy-20261124, claude/save-storage-breakdown-20261123, claude/sod1820-analytics-audit-y5ph01$q$, 'PARKED_337_20261202_G19', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$PARKED_RECORDED$q$, $q$claude/footer-or-geula-link-20261124, claude/media-proxy-feasibility, claude/open-index-law-privacy-20261124, claude/save-storage-breakdown-20261123, claude/sod1820-analytics-audit-y5ph01
החלטה: ZURIEL אישר את חבילת הניקוי CLEANUP_PACKAGE_337_20261202 (2.12.2026). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$סיבה: ענפים שלא עודכנו שבוע ומעלה, ללא PR וללא הכרעה
בעלים: CLAUDE
תנאי חזרה: בקשת חידוש מ־ZURIEL: עדכון מול main, 9 בדיקות חובה ירוקות והכרעה בחפיפות; עד אז אינה חוסמת$q$),
($q$השהיה מתועדת: claude/research-sync-session-storage-fallback-20261123$q$, 'PARKED_337_20261202_G20', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$PARKED_RECORDED$q$, $q$claude/research-sync-session-storage-fallback-20261123
החלטה: ZURIEL אישר את חבילת הניקוי CLEANUP_PACKAGE_337_20261202 (2.12.2026). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$סיבה: ענפים שהשער מסמן כמוחלפים (95% ומעלה מהשורות כבר ב־main); הבעלים מאמת ומוחק
בעלים: CLAUDE
תנאי חזרה: בקשת חידוש מ־ZURIEL: עדכון מול main, 9 בדיקות חובה ירוקות והכרעה בחפיפות; עד אז אינה חוסמת$q$),
($q$השהיה מתועדת: codex/home-speed-consolidated-20261120, codex/reality-map-integration-review$q$, 'PARKED_337_20261202_G21', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$PARKED_RECORDED$q$, $q$codex/home-speed-consolidated-20261120, codex/reality-map-integration-review
החלטה: ZURIEL אישר את חבילת הניקוי CLEANUP_PACKAGE_337_20261202 (2.12.2026). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$סיבה: ענפים שלא עודכנו שבוע ומעלה, ללא PR וללא הכרעה
בעלים: Codex
תנאי חזרה: בקשת חידוש מ־ZURIEL: עדכון מול main, 9 בדיקות חובה ירוקות והכרעה בחפיפות; עד אז אינה חוסמת$q$),
($q$השהיה מתועדת: gpt/canonical-contract-hierarchy-audit-20261123, gpt/community-emily-staff-recent-time-20261124, gpt/community-openweb-first-six-20261123, gpt/community-openweb-first-six-20261123-review, gpt/community-openweb-first-six-20261123-testbuild$q$, 'PARKED_337_20261202_G22', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$PARKED_RECORDED$q$, $q$gpt/canonical-contract-hierarchy-audit-20261123, gpt/community-emily-staff-recent-time-20261124, gpt/community-openweb-first-six-20261123, gpt/community-openweb-first-six-20261123-review, gpt/community-openweb-first-six-20261123-testbuild
החלטה: ZURIEL אישר את חבילת הניקוי CLEANUP_PACKAGE_337_20261202 (2.12.2026). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$סיבה: ענפים שלא עודכנו שבוע ומעלה, ללא PR וללא הכרעה
בעלים: GPT (בעלים היסטורי; ZURIEL מכריע)
תנאי חזרה: בקשת חידוש מ־ZURIEL: עדכון מול main, 9 בדיקות חובה ירוקות והכרעה בחפיפות; עד אז אינה חוסמת$q$),
($q$השהיה מתועדת: gpt/els-1522-protected-preview-20261123, gpt/els-edge-v5-rollback-snapshot-20261123, gpt/issue-1448-meaningful-source-titles-20261120, gpt/issue-1448-video-links-rebased-20261120, gpt/lectures-speaker-only-open-20261122$q$, 'PARKED_337_20261202_G23', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$PARKED_RECORDED$q$, $q$gpt/els-1522-protected-preview-20261123, gpt/els-edge-v5-rollback-snapshot-20261123, gpt/issue-1448-meaningful-source-titles-20261120, gpt/issue-1448-video-links-rebased-20261120, gpt/lectures-speaker-only-open-20261122
החלטה: ZURIEL אישר את חבילת הניקוי CLEANUP_PACKAGE_337_20261202 (2.12.2026). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$סיבה: ענפים שלא עודכנו שבוע ומעלה, ללא PR וללא הכרעה
בעלים: GPT (בעלים היסטורי; ZURIEL מכריע)
תנאי חזרה: בקשת חידוש מ־ZURIEL: עדכון מול main, 9 בדיקות חובה ירוקות והכרעה בחפיפות; עד אז אינה חוסמת$q$),
($q$השהיה מתועדת: gpt/smart-knowledge-menu-preview-20261123, gpt/sod1820-prompt-master-pilot-20261124, gpt/world-topic-navigation-inventory-20261123$q$, 'PARKED_337_20261202_G24', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$PARKED_RECORDED$q$, $q$gpt/smart-knowledge-menu-preview-20261123, gpt/sod1820-prompt-master-pilot-20261124, gpt/world-topic-navigation-inventory-20261123
החלטה: ZURIEL אישר את חבילת הניקוי CLEANUP_PACKAGE_337_20261202 (2.12.2026). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$סיבה: ענפים שלא עודכנו שבוע ומעלה, ללא PR וללא הכרעה
בעלים: GPT (בעלים היסטורי; ZURIEL מכריע)
תנאי חזרה: בקשת חידוש מ־ZURIEL: עדכון מול main, 9 בדיקות חובה ירוקות והכרעה בחפיפות; עד אז אינה חוסמת$q$),
($q$השהיה מתועדת: #1595 claude/world-return-exact-20261128$q$, 'PARKED_337_20261202_1595', 'CLAUDE', 'ZURIEL', 'PARKED; CLEANUP_PACKAGE_337_20261202', $q$PARKED_RECORDED$q$, $q$#1595 claude/world-return-exact-20261128
החלטה: ZURIEL אישר את חבילת הניקוי CLEANUP_PACKAGE_337_20261202 (2.12.2026). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.$q$, $q$סיבה: מוחלף ב־#1637 בכפוף לקליטתו (אותם 8 קבצים, שלושה בגרסה מאוחרת יותר); ייסגר אחרי המיזוג של #1637; הענף נשמר לשחזור ולא נמחק
בעלים: CLAUDE
תנאי חזרה: אם #1637 לא נקלט: חוזר לבעלי העולם לעדכון מול main; אחרי המיזוג של #1637: נסגר כמוחלף$q$);
