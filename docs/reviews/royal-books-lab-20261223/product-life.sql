-- 337 · the living product · PROPOSAL ONLY. NOT EXECUTED. Needs ZURIEL's explicit approval of this exact file (CLAUDE.md 0.4).
-- 1. experience_governance_foundation_v1_law v11 -> v12 and site_flags_lock_law v3 -> v4: the approved wording of PRODUCT-LIFE.md is appended, nothing is removed.
-- 2. One row per book in site_flags. Every row repeats today's state: Ahavat Torah open, the others closed. Existing rows are never touched.
-- All or nothing: any drift from the pinned versions and hashes raises, and nothing changes.
-- Rollback: set the previous version active and the new one inactive; delete the lock_book_* rows (the site then uses the registered state, which is the same).
begin;
set local lock_timeout = '3s';
do $life$
declare p record; live public.nodes%rowtype;
begin
  for p in select * from (values
    ('experience_governance_foundation_v1_law', 11, '4b05ee48130d3c17b782d532168d49c066772e0d7ab4cd52b10baa0e81ae6188', $t$

[UPDATE v12 · ZURIEL · 24.12.2026 · המוצר החי · EXTEND_EXISTING]
1. כל מוצר ציבורי רשום פעם אחת ב־Surface Registration: שם, משפט, מקום בהיררכיה, קישור, מתג, עבודה שנספרה, בדיקות קבלה, אישור ופתיחה. כל מקום באתר שמדבר עליו קורא משם.
2. מוצר שבעל האתר אישר להציג מופיע גם כשהוא בהכנה, עם שם, תיאור, ייצוג חזותי, מצב ומה כבר מוכן. טיוטה פרטית ותוכן שלא אושר אינם נחשפים.
3. אחוז הוא תוצאה של ספירה בלבד. בלי ספירה מוצג ״בהכנה — טרם נקבע אחוז השלמה״. שלב שאיש לא בדק הוא פתוח, לא אפס שנמדד.
4. השלמת העבודה, אישור הבעלים והפתיחה בפועל הם שלוש עובדות נפרדות. אף אחת אינה נגזרת מהאחרת.
5. אחרי שחרור מורשה ואימות באתר, הפתיחה מעדכנת לבדה את התפריט, ״חדש בארמון״, הקטלוג, ההדרכה, קישורי השיתוף והפרומו. לתפריט הראשי נכנסים היכלות בלבד. פרומו אחד, רק למוצר שאושר.
6. שער הקבלה בסעיף 11 של v7 כולל גם תוכן, תפקוד, עיצוב, נגישות, פרטיות, אבטחה, ביצועים, ניווט, שיתוף ושחזור לפי סוג המוצר, וחיבור לרישום הזה. מוצר שאינו מחובר אינו מוכן למסירה.
7. החוק חל על כל סוכן ועל כל מוצר, קיים או עתידי. אין מחסן מצב, מד או רשימת מוצרים מקבילים. שערי האישור והשחרור אינם משתנים.$t$),
    ('site_flags_lock_law', 3, '915de200ecd909c48ec3b447dc1b548860a9b629d46ddb79f8796d4ed416a829', $t$

[UPDATE v4 · ZURIEL · 24.12.2026 · EXTEND_EXISTING] פריט בתוך מוצר, כמו ספר בספרייה, מקבל שורה משלו באותה טבלה (lock_book_<slug>). עד שיש שורה תקף המצב שברישום המוצר, ומוצר חדש סגור. updated_at של פתיחה הוא יום הפתיחה המוצג לציבור.$t$)
  ) as x(k, base, sha, addition) loop
    select * into strict live from public.nodes where type = 'rule' and rule_id = p.k and is_active for update;
    if live.rule_version is distinct from p.base or encode(sha256(convert_to(live.description, 'UTF8')), 'hex') is distinct from p.sha
       or exists (select from public.nodes where type = 'rule' and rule_id = p.k and rule_version > p.base)
    then raise exception '337 contract drift: %', p.k; end if;
    update public.nodes set is_active = false where id = live.id;
    insert into public.nodes (type, label, description, metadata, is_active, rule_id, rule_version, depends_on, supersedes_version, weight, hebrew_date, axis_theme, gallery_id, identity_key)
    values ('rule', live.label, live.description || p.addition, live.metadata - 'rule_guard', true, p.k, p.base + 1, live.depends_on, p.base, live.weight, live.hebrew_date, live.axis_theme, live.gallery_id, live.identity_key);
  end loop;
  -- enabled = true means locked (site_flags_lock_law).
  insert into public.site_flags (key, enabled, mode, message) values
    ('lock_book_ahavat_torah', false, 'all', ''),
    ('lock_book_daat_tevunot', true, 'all', 'הספר בהכנה.'),
    ('lock_book_sefer_yetzirah', true, 'all', 'הספר בהכנה.'),
    ('lock_book_sefer_raziel_hamalach', true, 'all', 'הספר בהכנה.'),
    ('lock_book_sefer_hapliah', true, 'all', 'הספר בהכנה.'),
    ('lock_book_sefer_habahir', true, 'all', 'הספר בהכנה.'),
    ('lock_book_maamar_esther', true, 'all', 'הספר בהכנה.'),
    ('lock_book_bentov_brief_tour_higher_consciousness', true, 'all', 'הספר בהכנה.')
  on conflict (key) do nothing;
end $life$;
commit;
