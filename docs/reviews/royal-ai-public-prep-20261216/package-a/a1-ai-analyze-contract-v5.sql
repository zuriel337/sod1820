-- NOT RUN. Package A, step a1.2 (change of an ACTIVE contract: ai_analyze_contract v4 -> v5, additive, history preserved).
-- Written against the live row read on 2026-12-16: id db66a4aa-e115-94e5-0bbb-7dad30eb8fa8, description 5106 chars, md5 27cfe2dab93b7482a98f35d4f5fd2900.
-- Supersedes the 7.12 draft: sections J, M, N, P carry the corrections from settlement-337/contract-review.md. v4 text copied unchanged; v5 only APPENDS.
-- metadata.rule_guard is stripped (guard refuses INSERT carrying it). v4 is deactivated BEFORE v5 is inserted (unique index), in ONE transaction.
begin;

-- guard: abort unless the live state is exactly what this file was written against
do $$
begin
  if (select count(*) from public.nodes where type = 'rule' and rule_id = 'ai_analyze_contract' and rule_version = 4 and is_active = true
        and length(description) = 5106 and md5(description) = '27cfe2dab93b7482a98f35d4f5fd2900') <> 1 then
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
       v4.description || E'\n\n' || $sod$[עדכון v5 · Human-Gate ZURIEL · 16.12.2026 — קריאת השם (name-reading-v1), additive ל-v4. מצב: BRANCH-ONLY עד פריסה מאושרת (חבילה א׳)]

§H סוגים: name_lab (השם כמילה), name_destiny (אופי וייעוד), name_domain (זוגיות · דרך ופרנסה). נתיב יחיד: analyze() → getAiAnalysis → ai-analyze. רץ רק בלחיצה. לצד kinds: compare · notarikon · verse · daily_verse · number · research.
§I ראיות: הלקוח שולח שם, שיטה ותחום; השרת בונה את הערכים והביטויים מהמנוע (fn_method_profile, fn_number_lookup, שיטות ציבוריות מאומתות בלבד) וקובע אילו ביטויים נשלחים. לקוח אינו יכול להעביר facts לקריאת שם. AI מפרש בלבד; הפרדה בין עובדות מהמנוע לקריאה סמלית.
§J גבולות תוכן: בריאות/גוף, מוות, הריון/ילדים, סכומי כסף/עושר/עוני, תאריכים/גילאים/אירועים עתידיים, ניבוי נישואין/גירושין — בפרומפט ואחרי המודל, כולל טקסט בתוך ציטוטים וציטוט מאומת; מספרים רק מהעובדות. נדרשת תשובה בעברית עם תוכן בכל שדה חובה ועצירת מודל תקינה; לכל היותר ניסיון תיקון אחד. כשל ⇒ content_guard ללא טקסט.
§K נעילה: fn_capability_execution_gate_v1 עם p_flag_key=lock_name_reading; שורת דגל חסרה ⇒ כשל סגור (unknown_flag). צורת הבקשה נבדקת לפני השער (בקשה פגומה אינה צורכת יחידה). ספק/מודל/אורך נעולים.
§L פרטיות: persistAnalysis:false בכל משטח ששולח שם; השם אינו נכנס ל-ai_analysis_log, ל-trace, ללוג או לאנליטיקה; מועבר לספק המודל לקריאה בלבד. גילוי נאות מוצג לפני כל הפעלה. זיכרון הלקוח (session) לפי חשבון; נמחק בהחלפת חשבון וב-pagehide; תשובה מאוחרת של חשבון קודם לא מוצגת.
§M התאמת גרסה: תגובה מוצלחת מחזירה reading_contract:"name-reading-v1" + הד reading_kind/reading_domain + טקסט; לקוח מתעלם מכל תשובה בלי התאמה מלאה של חוזה, סוג, תחום וטקסט (שתי אפליקציות המחשבון דוחות תשובה כללית). באישור חיוב לא ודאי משמיטים את נתוני היתרה ומחזירים את המענה התקין.
§N מכסה/עלות: יחידת מכסה אחת לבקשה (מפתח תקציב נפרד <זהות>:n) לפי ai_quota_law v5 §6א–6ג; ≤2 קריאות מודל לבקשה; כל קריאה ב-ai_token_log גם בכשל וגם בסירוב; שימוש שלא דווח אינו נחשב אפס; רישום עלות הספק נפרד ממכסת המשתמש; max_tokens אינו COMPLETE. הספירה למבקר אינה חושפת את מונה הכתובת המשותף. זהות אורח נקבעת בשרת: v:<visitor_id> + כתובת הרשת שהפלטפורמה קובעת (cf-connecting-ip/x-real-ip בלבד; x-forwarded-for אינו נאמן); ללא כתובת ⇒ נכשל סגור.
§O מצב ופתיחה: הדגל נפתח בשלבים — מנהל → רשומים (mode=anon) → אורחים; כל שלב באישור נפרד; פתיחה לאורחים רק לאחר קבלה מלאה והחלטת ZURIEL. לפני פתיחה לציבור יש להכריע ולהוכיח חסם לעלות ניסיונות כושלים חוזרים.
§P נתיב legacy: name_lab בלי name_request נשאר כפי שהוא עבור NameMultiSearch; אינו מוגן בנעילה ואינו עובר שער תוכן חדש, בכוונה. בקשה מסומנת (name_request) שחסר בה שם תקין נדחית לפני קריאה בתשלום. name_destiny/name_domain נדחים בלי החוזה.$sod$,
       (v4.metadata - 'rule_guard') || jsonb_build_object('human_gate', 'ZURIEL 2026-12-16', 'owner_check', 'EXTEND_EXISTING', 'name_reading_contract', 'name-reading-v1'),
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
