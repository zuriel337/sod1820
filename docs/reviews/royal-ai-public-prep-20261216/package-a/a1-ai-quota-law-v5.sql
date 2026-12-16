-- NOT RUN. Package A, step a1.1 (change of an ACTIVE contract: ai_quota_law v4 -> v5, additive, history preserved).
-- Written against the live row read on 2026-12-16: id 030fbc91-d349-4304-a1c3-fddae31affd8, description 3688 chars, md5 cec7a326902cbbebb5c7f4409d9fd0c2.
-- v4 text is copied unchanged; v5 only APPENDS the block below (EXTEND_EXISTING). Numeric limits of v4 are untouched.
-- The compaction guard stamps metadata.rule_guard on v4 when it is deactivated; v5 must not copy it (hence v4.metadata - 'rule_guard').
-- Unique index nodes_one_active_rule_per_id_uidx => v4 is deactivated BEFORE v5 is inserted, in ONE transaction.
begin;

do $$
begin
  if (select count(*) from public.nodes where type = 'rule' and rule_id = 'ai_quota_law' and rule_version = 4 and is_active = true
        and length(description) = 3688 and md5(description) = 'cec7a326902cbbebb5c7f4409d9fd0c2') <> 1 then
    raise exception 'ai_quota_law v4 is not the active row this file was written against';
  end if;
  if exists (select 1 from public.nodes where type = 'rule' and rule_id = 'ai_quota_law' and rule_version = 5) then
    raise exception 'ai_quota_law v5 already exists';
  end if;
end $$;

update public.nodes set is_active = false
 where type = 'rule' and rule_id = 'ai_quota_law' and rule_version = 4 and is_active = true;

insert into public.nodes (type, label, description, metadata, is_active, rule_id, rule_version, depends_on, supersedes_version, weight)
select v4.type, v4.label,
       v4.description || E'\n\n' || $sod$[עדכון v5 · Human-Gate ZURIEL · 16.12.2026 · חבילה א׳ — קריאת שם. additive ל-v4 בהמשך לסעיף 6; המגבלות המספריות של v4 ללא שינוי]

§6א שריון בקריאת שם: בקריאת שם בלבד השרת משריין את יחידת היום דרך שער הביצוע הקיים (name_reading_hold_v1). השריון מגביל בקשות מקבילות ואינו מרוקן את המכסה הסופית. רק הכנה מלאה של תשובת name-reading-v1 תקינה בשרת מאפשרת חיוב (name_reading_finish_v1). אי־זמינות, חוסר חומר, כשל ספק, סירוב, חיתוך ותשובה שנפסלה משחררים את השריון. שריון שנותר בעקבות קטיעת התהליך פוקע אחרי עשר דקות. הסגירה מתייחסת ליום הישראלי שבו שוריינה היחידה. אין ללקוח פעולה לשחרור יחידות. ספירת מבקר ותקרת כתובת מתעדכנות יחד.
§6ב סייג: ניתוק בתעבורה אחרי הכנת תשובה תקינה עלול למנוע את הצגתה גם אחרי חיוב. אישור לא חד־משמעי של סגירת השריון מחייב רישום לבדיקה ללא חיוב חוזר.
§6ג תחום: סעיפים 6א–6ב חלים על קריאת שם (מפתח תקציב <זהות>:n) בלבד. שירותים אחרים, מפתחות תקציב אחרים ומגבלות v4 אינם משתנים.$sod$,
       (v4.metadata - 'rule_guard') || jsonb_build_object('human_gate', 'ZURIEL 2026-12-16', 'owner_check', 'EXTEND_EXISTING', 'name_reading_hold', 'name_reading_hold_v1'),
       true, v4.rule_id, 5, v4.depends_on, 4, v4.weight
  from public.nodes v4
 where v4.type = 'rule' and v4.rule_id = 'ai_quota_law' and v4.rule_version = 4;

select rule_version, is_active, supersedes_version, length(description) from public.nodes
 where type = 'rule' and rule_id = 'ai_quota_law' order by rule_version;

commit;
