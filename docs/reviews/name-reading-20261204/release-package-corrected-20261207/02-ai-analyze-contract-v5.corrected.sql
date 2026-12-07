-- NOT RUN. CORRECTED 7.12.2026: the guard stamps metadata.rule_guard on v4 when it is deactivated; v5 must not copy it (guard refuses INSERT carrying rule_guard), hence (v4.metadata - 'rule_guard'). Nothing else changed. Exact action for approval A3 (change of an ACTIVE contract: ai_analyze_contract v4 -> v5, additive, history preserved).
-- Verified read-only on 2026-12-04: ai_analyze_contract v1..v3 inactive, v4 active (id db66a4aa-e115-94e5-0bbb-7dad30eb8fa8, description 5106 chars, supersedes 3).
-- Constraint found: unique index nodes_one_active_rule_per_id_uidx (one ACTIVE row per rule_id) => v4 must be deactivated BEFORE v5 is inserted, in ONE transaction.
-- v4's text is copied unchanged; v5 only APPENDS the block below. owner_check = EXTEND_EXISTING (no new contract/system).

begin;

-- guard: abort unless the live state is exactly what this file was written against
do $$
begin
  if (select count(*) from public.nodes where type = 'rule' and rule_id = 'ai_analyze_contract' and rule_version = 4 and is_active = true
        and length(description) = 5106) <> 1 then
    raise exception 'ai_analyze_contract v4 is not the active 5106-char row this file was written against';
  end if;
  if exists (select 1 from public.nodes where type = 'rule' and rule_id = 'ai_analyze_contract' and rule_version = 5) then
    raise exception 'ai_analyze_contract v5 already exists';
  end if;
end $$;

update public.nodes set is_active = false
 where type = 'rule' and rule_id = 'ai_analyze_contract' and rule_version = 4 and is_active = true;

insert into public.nodes (type, label, description, metadata, is_active, rule_id, rule_version, depends_on, supersedes_version, weight)
select v4.type, v4.label,
       v4.description || E'\n\n' || $sod$[עדכון v5 · Human-Gate ZURIEL · 4.12.2026 — קריאת השם (name-reading-v1), additive ל-v4. מצב: BRANCH-ONLY עד פריסה מאושרת (PR #1660)]

§H סוגים: name_lab (השם כמילה), name_destiny (אופי וייעוד), name_domain (זוגיות · דרך ופרנסה). נתיב יחיד: analyze() → getAiAnalysis → ai-analyze. רץ רק בלחיצה. לצד kinds: compare · notarikon · verse · daily_verse · number · research.
§I ראיות: הלקוח שולח שם, שיטה ותחום; השרת בונה את הערכים והביטויים מהמנוע (fn_method_profile, fn_number_lookup, שיטות ציבוריות מאומתות בלבד) וקובע אילו ביטויים נשלחים. לקוח אינו יכול להעביר facts לקריאת שם. AI מפרש בלבד; הפרדה בין עובדות מהמנוע לקריאה סמלית.
§J גבולות תוכן: בריאות/גוף, מוות, הריון/ילדים, סכומי כסף/עושר/עוני, תאריכים/גילאים/אירועים עתידיים, ניבוי נישואין/גירושין — בפרומפט ואחרי המודל; פטור רק לציטוט מדויק של ביטוי מהראיה; מספרים רק מהעובדות; כשל ⇒ content_guard ללא טקסט.
§K נעילה: fn_capability_execution_gate_v1 עם p_flag_key=lock_name_reading; שורת דגל חסרה ⇒ כשל סגור (unknown_flag). צורת הבקשה נבדקת לפני השער (בקשה פגומה אינה צורכת יחידה). ספק/מודל/אורך נעולים.
§L פרטיות: persistAnalysis:false בכל משטח ששולח שם; השם אינו נכנס ל-ai_analysis_log, ל-trace, ללוג או לאנליטיקה; מועבר לספק המודל לקריאה בלבד. גילוי נאות מוצג לפני כל הפעלה. זיכרון הלקוח (session) לפי חשבון; נמחק בהחלפת חשבון וב-pagehide; תשובה מאוחרת של חשבון קודם לא מוצגת.
§M התאמת גרסה: תגובה מוצלחת מחזירה reading_contract:"name-reading-v1" + הד reading_kind/reading_domain; לקוח מתעלם מכל תשובה בלי התאמה מלאה.
§N מכסה/עלות: יחידת מכסה אחת לבקשה (מפתח תקציב נפרד <זהות>:n) לפי ai_quota_law v4; ≤2 קריאות מודל לבקשה; כל קריאה ב-ai_token_log גם בכשל; max_tokens אינו COMPLETE. זהות אורח נקבעת בשרת: v:<visitor_id> + כתובת הרשת שהפלטפורמה קובעת (cf-connecting-ip/x-real-ip בלבד; x-forwarded-for אינו נאמן); ללא כתובת ⇒ נכשל סגור.
§O מצב ופתיחה: הדגל נפתח בשלבים — מנהל → רשומים (mode=anon) → אורחים; כל שלב באישור נפרד; פתיחה לאורחים רק לאחר קבלה מלאה והחלטת ZURIEL.
§P נתיב legacy: name_lab בלי name_request נשאר כפי שהוא עבור NameMultiSearch; אינו מוגן בנעילה ואינו עובר שער תוכן חדש, בכוונה. name_destiny/name_domain נדחים בלי החוזה.$sod$,
       (v4.metadata - 'rule_guard') || jsonb_build_object('human_gate', 'ZURIEL 2026-12-04', 'owner_check', 'EXTEND_EXISTING', 'name_reading_contract', 'name-reading-v1'),
       true, v4.rule_id, 5, v4.depends_on, 4, v4.weight
  from public.nodes v4
 where v4.type = 'rule' and v4.rule_id = 'ai_analyze_contract' and v4.rule_version = 4;

-- verify (expect: v5 active, v4 inactive, v5 description starts with v4's text and is longer)
select rule_version, is_active, supersedes_version, length(description) from public.nodes
 where type = 'rule' and rule_id = 'ai_analyze_contract' order by rule_version;

commit;

-- rollback (a second transaction, only on instruction):
--   begin;
--   update public.nodes set is_active = false where type='rule' and rule_id='ai_analyze_contract' and rule_version=5;
--   update public.nodes set is_active = true  where type='rule' and rule_id='ai_analyze_contract' and rule_version=4;
--   commit;
