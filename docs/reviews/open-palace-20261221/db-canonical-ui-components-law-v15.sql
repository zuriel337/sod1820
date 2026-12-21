-- canonical_ui_components_law v14 -> v15 · הארמון המלכותי הפתוח (Design V2 §14.17)
-- DRAFT — NOT EXECUTED. Runs ONLY after ZURIEL's final approval of the coordinated package,
-- and ONLY after the Design V2 PR is merged to main (the contract is aligned on GitHub first).
-- Target: Supabase linswmnnkjxvweumprav · public.nodes · type='rule'.
-- Guard: v14 must still be the single active row, with the exact description hash read on 21.12.2026
--   id c5133763-70b8-4a0e-af5f-1ed658e89b43 · md5(description)=8b7ba79ccadeb3cf3d1bb79dc658ff85 · length 21872.
-- Rollback (separate approval): reactivate v14, deactivate v15. History kept; nothing is deleted.
begin;
  do $$ declare v int; h text; n int; begin
    select count(*) into n from public.nodes where type='rule' and rule_id='canonical_ui_components_law' and is_active;
    select rule_version, md5(description) into v, h from public.nodes
     where type='rule' and rule_id='canonical_ui_components_law' and is_active;
    if n <> 1 or v is distinct from 14 or h is distinct from '8b7ba79ccadeb3cf3d1bb79dc658ff85' then
      raise exception 'guard failed: active=% version=% md5=%', n, v, h; end if;
  end $$;

  insert into public.nodes (type, label, description, metadata, is_active, rule_id, rule_version,
                            depends_on, supersedes_version, weight)
  select type,
         'רכיבי UI קנוניים v15 — הארמון המלכותי הפתוח: Royal Foundation לפי תפקיד, מרחב פתוח וחופש אמנותי',
         description || E'\n\n' || $blk$## v15 — הארמון המלכותי הפתוח (ZURIEL, 21.12.2026; Design V2 §14.17)

תחולה: נכנס לתוקף יחד עם מיזוג §14.17 ל־main, כחבילה אחת באישור מפורש של ZURIEL. אינו אישור לפריסה, לשינוי דגל או לשינוי נעילה. סעיפים 1 ו־3–6 של v14 וכל הגרסאות הקודמות נשארים, פרט למה שנקבע כאן.

1. **Royal Foundation לפי תפקיד.** הספרייה האחת מאורגנת בארבע משפחות תפקיד: מעטפת, תוכן, נתונים וגילוי. המשפחות הן וריאציות ולא תבניות קשיחות. «4 משפחות הקופסאות» שב־v14 סעיף 2 הן וריאציות זמינות במשפחות התוכן והנתונים, ואינן מיכל חובה.
2. **מרחב פתוח וחופש אמנותי.** ברירת המחדל לתוכן היא מרחב אמנותי פתוח. קופסה משמשת רק כשיש לה תפקיד: קלט, פריט שהוא פעולה או בחירה, חלונית, אזור גלילה, קבוצת נתונים, או ניגודיות. מותר להמציא צורות הצגה, עומק, תאורה, תנועה, תלת־ממד ואינטראקטיביות, ולכל חדר באתר מותר אופי אמנותי משלו.
3. **צורה חדשה = הרחבה, לא שכפול.** צורת הצגה חדשה נבנית כווריאציה של רכיב קנוני קיים או כהרחבה שלו, אחרי סריקת בעלים (EXTEND_EXISTING), ונרשמת ב־Royal Foundation. אין רכיב, ספרייה או דף רכיבים מקבילים, ואין העתקה בין חדרים.
4. **אחידות במשמעות, לא בצורה.** כל רכיב קנוני שומר בכל חדר את שמו, את התנהגותו, את תוצאתו ואת נגישותו. דוגמאות: ShareActions, IssueReport, CanonicalProgress, «מה זה», פתיחת מספר ורזיאל. המראה רשאי להשתנות בין חדרים כל עוד הפעולה מזוהה.
5. **רצפה.** צבע וחומר לפי תפקיד (canonical_colors_law); שימור יכולות (royal-parity-337); נגישות (44px, מקלדת, מוקד, תנועה מופחתת, forced-colors, ניגודיות מול הרקע בפועל); חוק המהירות (נטו־אפס במסגרת, טעינה לפי התקרבות, CLS); פרטיות; ארכיטקטורה אחת. אין שער בדיקות חדש.$blk$,
         metadata || jsonb_build_object('human_gate_v15', jsonb_build_object(
           'by','ZURIEL','date','2026-12-21',
           'instruction','מאשר את כיוון הארמון המלכותי הפתוח … הכן גם את v15 ואת פעולת העדכון במסד',
           'contract','SOD1820_DESIGN_CONTRACT_V2.md §14.17',
           'task_key','open-palace-design-contract-337-20261221')),
         false, rule_id, 15, depends_on, 14, weight
    from public.nodes
   where type='rule' and rule_id='canonical_ui_components_law' and rule_version=14 and is_active;

  update public.nodes set is_active=false where type='rule' and rule_id='canonical_ui_components_law' and rule_version=14;
  update public.nodes set is_active=true  where type='rule' and rule_id='canonical_ui_components_law' and rule_version=15;

  do $$ declare n int; v int; begin
    select count(*), max(rule_version) into n, v from public.nodes
     where type='rule' and rule_id='canonical_ui_components_law' and is_active;
    if n <> 1 or v <> 15 then raise exception 'verify failed: active=% version=%', n, v; end if;
  end $$;
commit;

-- Read-back after commit:
-- select rule_version, is_active, length(description), md5(description) from public.nodes
--  where type='rule' and rule_id='canonical_ui_components_law' order by rule_version desc limit 2;
