-- canonical_ui_components_law v15 -> v16 · חוק אחד, עץ אחד: כך העולם (Design V2 §14.19)
-- DRAFT — NOT EXECUTED. Runs ONLY after ZURIEL's explicit approval of this exact text,
-- and ONLY after §14.19 is merged to main (the contract is aligned on GitHub first).
-- Target: Supabase linswmnnkjxvweumprav · public.nodes · type='rule'.
-- Guard: v15 must still be the single active row, with the exact description hash read on 25.12.2026
--   id baaf296b-d4b9-4174-95fb-5db248dfcd0d · md5(description)=026f9299c0b06c97c5ce22cf68dd6db7 · length 23394.
-- Rollback (separate approval): reactivate v15, deactivate v16. History kept; nothing is deleted.
begin;
  do $$ declare v int; h text; n int; begin
    select count(*) into n from public.nodes where type='rule' and rule_id='canonical_ui_components_law' and is_active;
    select rule_version, md5(description) into v, h from public.nodes
     where type='rule' and rule_id='canonical_ui_components_law' and is_active;
    if n <> 1 or v is distinct from 15 or h is distinct from '026f9299c0b06c97c5ce22cf68dd6db7' then
      raise exception 'guard failed: active=% version=% md5=%', n, v, h; end if;
  end $$;

  insert into public.nodes (type, label, description, metadata, is_active, rule_id, rule_version,
                            depends_on, supersedes_version, weight)
  select type,
         'רכיבי UI קנוניים v16 — חוק אחד, עץ אחד: העולם ודפי החוקרים על עץ אחד, מגילה אחת ושפה אחת',
         description || E'\n\n' || $blk$## v16 — חוק אחד, עץ אחד: כך העולם (ZURIEL, 25.12.2026; Design V2 §14.19)

תחולה: נכנס לתוקף יחד עם מיזוג §14.19 ל־main, כחבילה אחת באישור מפורש של ZURIEL. חל על העולם, על כל מסך פנימי שלו ועל דפי החוקרים, מהגרסה הבאה שלהם. אינו אישור לפריסה, לשינוי דגל או לשינוי נעילה. כל הגרסאות הקודמות נשארות, פרט למה שנקבע כאן.

1. **עץ אחד.** לעולם ולכל חוקר אותו עץ: גזע, ענפים ופירות, מאותו רכיב. הענפים הם החומר הקיים. אין עץ, מאגר, מנוע או ניווט נוסף (unified_graph_law).
2. **מרחב אחד: מגילה.** העולם וכל מסכיו הפנימיים נקראים על יריעת ספיר אחת בין שני גלילים. עיטורי הזהב בצדדים בלבד, והאמצע נקי ושייך לתוכן. העיטור הוא קישוט בלבד, ואינו נמצא מאחורי מילה או תמונה.
3. **שפה אחת.** פעולה בזהב, בחירה בקו אור, שורה במקום קופסה, והכול ממורכז. מעבר ימינה ושמאלה בין הענפים, והענף הפתוח נשמר בכתובת.
4. **תוכן קודם.** המילים מוצגות מיד. המגילה נפתחת פעם אחת, מאחוריהן, ובתנועה מופחתת היא פתוחה מראש.
5. **אמת.** רק חומר קיים וציבורי, עם שיטה, מקור, קרדיט ותאריך. מספר מופיע רק אם נספר, ותווית של קשר מחושבת מהמספרים עצמם.
6. **רצפה.** כתובות, SEO, פרטיות, הרשאות, שמות, יכולות, שלוש ערכות, 44px ותקציבי המהירות אינם משתנים. חלופות קודמות נשמרות בפריוויו בלבד. אין שער בדיקות חדש.$blk$,
         metadata || jsonb_build_object('human_gate_v16', jsonb_build_object(
           'by','ZURIEL','date','2026-12-25',
           'instruction','תגדיר את הכל בחוקים בספרים חוק אחד עץ אחד ככה העולם',
           'contract','SOD1820_DESIGN_CONTRACT_V2.md §14.19',
           'task_key','ONE_TREE_RESEARCHER_WORLD_337_20261225')),
         false, rule_id, 16, depends_on, 15, weight
    from public.nodes
   where type='rule' and rule_id='canonical_ui_components_law' and rule_version=15 and is_active;

  update public.nodes set is_active=false where type='rule' and rule_id='canonical_ui_components_law' and rule_version=15;
  update public.nodes set is_active=true  where type='rule' and rule_id='canonical_ui_components_law' and rule_version=16;

  do $$ declare n int; v int; begin
    select count(*), max(rule_version) into n, v from public.nodes
     where type='rule' and rule_id='canonical_ui_components_law' and is_active;
    if n <> 1 or v <> 16 then raise exception 'verify failed: active=% version=%', n, v; end if;
  end $$;
commit;

-- Read-back after commit:
-- select rule_version, is_active, length(description), md5(description) from public.nodes
--  where type='rule' and rule_id='canonical_ui_components_law' order by rule_version desc limit 2;
