-- NOT RUN. CORRECTED (7.12.2026) after fn_rule_compaction_integrity_guard_v1 refused the 4.12 file (v3 lacks g3_disposition_v1). Exact action for approval A2 (change of an ACTIVE law: ai_quota_law gets a FIRST ACTIVE version, v4, additive to v3). Needs ZURIEL's explicit approval of this action.
-- Verified read-only on 2026-12-04: ai_quota_law has v2 and v3 only, BOTH inactive (DRIFT: the capability gate names "ai_quota_law v3" as budget owner, but no version is active).
-- platform_tiers_law v6 (active) §18: exact usage quotas are Human-Gate product decisions => ZURIEL's decision of 4.12.2026 is the authority recorded here.
-- EXTEND_EXISTING: same rule_id, supersedes_version = 3, v3 text preserved and extended. No other AI tool's quota changes (3/15/100, 30/200, 40/300 are repeated as unchanged).
-- Corrected metadata: g3_disposition_v1 + compaction_v1 + owner_routing carried by v4 itself (canonical_owner platform_tiers_law, resolution SUPERSEDE_EXISTING, human_gate = work_log 846305da). v3 is NOT modified; the guard is NOT weakened.
-- Approving this file means: "make ai_quota_law v4 the active version". If ZURIEL prefers another version to be the active one, this file is NOT used.

begin;

do $$
begin
  if (select count(*) from public.nodes where type = 'rule' and rule_id = 'ai_quota_law' and is_active = true) <> 0 then
    raise exception 'ai_quota_law already has an active version; this file was written for the no-active-version state';
  end if;
  if not exists (select 1 from public.nodes where type = 'rule' and rule_id = 'ai_quota_law' and rule_version = 3) then
    raise exception 'ai_quota_law v3 not found';
  end if;
  if exists (select 1 from public.nodes where type = 'rule' and rule_id = 'ai_quota_law' and rule_version = 4) then
    raise exception 'ai_quota_law v4 already exists';
  end if;
  if not exists (select 1 from public.nodes where type = 'rule' and rule_id = 'platform_tiers_law' and is_active = true
                 and (metadata #>> '{owner_routing,canonical_owner}') = 'platform_tiers_law') then
    raise exception 'canonical owner platform_tiers_law is not an active self-owned rule';
  end if;
  if not exists (select 1 from public.work_log where id = '846305da-20d4-413a-b784-b78143843436' and position('ai_quota_law' in coalesce(topic,'')) > 0) then
    raise exception 'human_gate work_log record 846305da not found';
  end if;
end $$;

insert into public.nodes (type, label, description, metadata, is_active, rule_id, rule_version, depends_on, supersedes_version, weight)
select v3.type, v3.label,
       v3.description || E'\n\n' || $sod$[עדכון v4 · Human-Gate ZURIEL · 4.12.2026 — מכסות קריאת השם, additive; מכסות שאר כלי ה-AI אינן משתנות]

1. קריאת שם (name_lab עם name_request · name_destiny · name_domain) צורכת מפתח תקציב נפרד <זהות>:n, נפרד מ-:f (מהיר) ומ-:g (מלווה).
2. אורח: קריאה אחת ללא הרשמה. אחרי הרשמה: קריאה נוספת באותו יום. משתמש רשום: קריאה אחת בכל יום (יום ישראלי, כפי ש-ai_quota_check קובע). מנהל: ללא הגבלה.
3. ארבע האפשרויות (השם כמילה, אופי וייעוד, זוגיות, דרך ופרנסה) ו"זווית אחרת" חולקות מכסה אחת. ניסיון חוזר פנימי של המודל אינו צורך יחידה נוספת. פתיחה חוזרת של תוצאה שכבר מוצגת אינה צורכת מכסה (אינה בקשה לשרת).
4. אחרי ניצול קריאת האורח מוצגת הזמנה להרשמה: "רוצה לגלות עוד על השם שלך? הירשם בחינם וקבל ניתוח נוסף היום וניתוח חדש בכל יום." (קישור למסלול הכניסה הקיים).
5. אין איפוס מכסה ברענון או בהחלפת visitor_id: השרת סופר את האורח גם לפי כתובת הרשת שהפלטפורמה קובעת (cf-connecting-ip / x-real-ip בלבד — x-forwarded-for אינו נאמן), בתקרה של 3 זהויות אורח ליום לכתובת (ערך יחיד בקוד: NAME_READING_QUOTA.guestIpDaily). בקשה ללא זהות או ללא כתובת פלטפורמה נכשלת סגור. הספירה עוברת דרך אותו שער (fn_capability_execution_gate_v1 → ai_quota_check / ai_usage); אין מונה שני.
6. כשל מערכת שלא הסתיים בקריאה תקינה צורך כרגע את היחידה (לא נקבע החזר). החזר מכסה הוא תנאי לפתיחה לרשומים ודורש החלטה נפרדת (v5 additive).
7. שאר הכלים ללא שינוי: עמוק 3/15/100, מהיר 30/200, מלווה 40/300.
8. פתיחה לציבור רק אחרי קבלה מלאה ואישור שחרור מפורש של ZURIEL.$sod$,
       v3.metadata || jsonb_build_object(
         'human_gate', 'ZURIEL 2026-12-04; 2026-12-07 (work_log:846305da-20d4-413a-b784-b78143843436)',
         'owner_check', 'SUPERSEDE_EXISTING',
         'note', 'first active version; v3 and v2 were inactive (DRIFT); v3 left untouched',
         'g3_disposition_v1', jsonb_build_object(
           'gate', 'G3_IMPLEMENTATION_COMPACTION_ARCHIVE_PASS',
           'reason', 'scoped AI quota child of platform_tiers_law; numeric quotas are Human-Gate product decisions (platform_tiers_law v6 s18); G3 may absorb it into the owner only after proving semantic preservation',
           'classified_at', '2026-12-07',
           'classification', 'KEEP_SCOPED_SEMANTIC',
           'normal_startup', true,
           'no_automatic_runtime_inheritance', true),
         'compaction_v1', jsonb_build_object(
           'gate', 'G2_CANONICAL_COMPACTION_ACTIVE_TREE_FREEZE_V1',
           'owner_family', 'access_product',
           'classified_at', '2026-12-07',
           'classification', 'CHILD_OF_OWNER',
           'canonical_owner', 'platform_tiers_law'),
         'owner_routing', jsonb_build_object(
           'domain', 'access_product',
           'confidence', 'high',
           'resolution', 'SUPERSEDE_EXISTING',
           'normalized_at', '2026-12-07',
           'canonical_owner', 'platform_tiers_law',
           'human_gate', 'work_log:846305da-20d4-413a-b784-b78143843436')),
       true, v3.rule_id, 4, v3.depends_on, 3, v3.weight
  from public.nodes v3
 where v3.type = 'rule' and v3.rule_id = 'ai_quota_law' and v3.rule_version = 3;

-- verify (expect: v4 active; v3, v2 inactive)
select rule_version, is_active, supersedes_version, length(description) from public.nodes where type = 'rule' and rule_id = 'ai_quota_law' order by rule_version;

commit;

-- rollback: update public.nodes set is_active = false where type='rule' and rule_id='ai_quota_law' and rule_version=4;   (returns to the previous no-active-version state)
