-- PROPOSAL ONLY: NOT APPLIED, NOT RUN AGAINST THE DATABASE (2.12.2026). A DATA CHANGE to the canonical law table:
-- needs ZURIEL's explicit approval of this exact file (sha256 of v19-section-95.txt: 80a0cee2c201ad54add661fea2d10f84635ce664433a3ec75b3fa7955bb98a8a) in a window where it can be dry-run first.
-- Adds inter_agent_coordination_law v19 = v18 + section (95); v18 is deactivated, not deleted. deploy_on_request v4 is not touched.
-- GUARD CHECK (2.12.2026, read-only against the live trigger fn_rule_compaction_integrity_guard_v1 and the unique indexes; NOT run as a write): the guard refuses an INSERT whose metadata carries rule_guard, and the UPDATE below makes the guard add rule_guard to v18 in this same transaction, so v19 copies v18 metadata minus rule_guard. Supersession (v19 supersedes v18 in the same transaction), the single active version, and the self-owned canonical owner are satisfied by construction. Still UNTESTED as a write: needs the dry-run (BEGIN … ROLLBACK) in the window ZURIEL sets.
begin;
do $$
begin
  if (select count(*) from public.nodes where type='rule' and rule_id='inter_agent_coordination_law' and is_active and rule_version=18
        and md5(description)='0ce1688c34a59353b42c2e1b53322c78') <> 1 then
    raise exception 'v18 is not the single active row with the expected content: stop';
  end if;
  if exists (select 1 from public.nodes where rule_id='inter_agent_coordination_law' and rule_version=19) then
    raise exception 'v19 already exists: stop';
  end if;
end $$;
update public.nodes set is_active=false
 where type='rule' and rule_id='inter_agent_coordination_law' and rule_version=18 and is_active;
insert into public.nodes (type,label,description,metadata,is_active,rule_id,rule_version,depends_on,supersedes_version,weight)
select type,
       'Inter-Agent Coordination v19 — 2029 Production · Explicit Release Approval · Closure Before New Work',
       description || E'\n\n[UPDATE v19 · Human-Gate ZURIEL · 2.12.2026 — CLOSURE BEFORE NEW WORK, additive; EXTEND_EXISTING only]\n' ||
       $s95$(95) CLOSURE BEFORE NEW WORK (ZURIEL, 1-2.12.2026; EXTEND_EXISTING של §13, §20, §43, §88, ONE SCOPE — ONE ACTIVE WRITER, G0 ו־deploy_on_request v4; אין רשומה, שדה, אישור, חוק או סמכות חדשים; deploy_on_request v4 אינו משתנה).
1. פתיחה וכתיבה: לפני כתיבה, ענף, commit או push מריצים את שער הסגירה (scripts/closure-gate-2029.mjs) עם המשימה והתחום. עבודה חופפת של משימה אחרת שלא הוכרעה עוצרת את הכתיבה בתחום הזה בלבד; חפיפה = קבצים, תלות ייבוא או ענף בסיס, אותו משטח במפת הפעולות, או טענת בעלות פעילה. שורת BEFORE ביומן היא הטענה.
2. בעלות: מחזיק הוא (task_key, actor, session). שני סוכנים או שני סשנים עם אותו task_key הם שני מחזיקים; המוקדם לפי שורתו הראשונה זוכה והשני נסוג (WITHDRAWN). בעלות היא טענה (BEFORE / CLAIM / IN_PROGRESS), לא אזכור: דוח, ביקורת או מסירה של משימה אחרת אינם בעלות.
3. שלבים: תכנון, מימוש, מיזוג, פריסה ואימות בייצור הם עובדות נפרדות. "הושלם" רק אחרי אימות בייצור, סגירת הטיוטות שהוחלפו (באישור), שימור ההיסטוריה ו־AFTER.
4. ראיות: החלפה מוכחת בקומיטים בלבד; חפיפת שורות היא אינדיקציה לבדיקה. גיל ושקט אינם נטישה. "מוכנה לאישור" = כל בדיקות החובה של ה־ruleset של main בראש המדויק, על בסיס עדכני, ללא התנגשות ותלות פתוחה. קריאה שנכשלה (ruleset, מצב מיזוג, בדיקות, יומן, git) אינה "מוכן".
5. עבודה פתוחה: חסומה או מושהית מחייבת סיבה, בעלים ותנאי חזרה. עבודה בלי בעלים והחלטה היא ממצא G0, ואינה נמחקת או נסגרת אוטומטית.
6. חוזה מול מימוש: "הושלם" אסור כשדרישה של חוק שחל על המשימה אינה ממומשת (ראיה קיימת במאגר) ואינה מוכרעת (שורת החלטה של ZURIEL). דרישה פתוחה מדווחת OPEN ואינה חוסמת עבודה חלקית או עצמאית. נגיעה בקובצי ממשק מחייבת שורה לבעלים הקיים של הממשק.
7. חריגה: רק לפי שורת ZURIEL_APPROVAL_RECORDED במבנה המוסכם (ציטוט, סוג, PR או משימה, ראש מדויק, תחום, תוקף עד 72 שעות), לראש ולתחום המדויקים. "דחוף" לתקלה בייצור; "בלתי תלוי" כשאין חפיפה. אף חריגה אינה עוקפת את deploy_on_request v4. ב־CI חריגה מדווחת, וההכרעה בשער האישור (--merge-check), מול היומן.
8. לא נחסם: המשך עבודה קיימת של אותה משימה, עבודה עצמאית וביקורת בקריאה בלבד. השער אינו מחייב שחרור; הוא מבקש הכרעה.
9. הקפאה: שורת יומן במפתח CLOSURE_GATE_FREEZE_337_20261201 מקפיאה פתיחת עבודות חדשות שאינן חיוניות; עבודות קיימות ושחרורים מאושרים ממשיכים. היא מוסרת רק בהחלטה מפורשת של ZURIEL.
10. אכיפה: Hooks מקומיים (Claude: PreToolUse; כל סוכן: pre-commit ו־pre-push), צעד בבדיקה הנדרשת הקיימת (דיווח עד vars.CLOSURE_GATE_ENFORCE=1; ובאכיפה בדיקה שלא רצה אינה הצלחה) ושער האישור. גבולות: --no-verify, עריכה דרך shell, יצירת ענף ב־API, ואין אימות קריפטוגרפי של כותב; ההגנה שאינה ניתנת לעקיפה היא מיזוג ופריסה בידי ZURIEL בלבד.$s95$,
       (metadata - 'rule_guard') || jsonb_build_object('v19_closure_before_new_work', jsonb_build_object('human_gate','ZURIEL 2026-12-02','owner_check','EXTEND_EXISTING','no_new_system',true,'task_key','BRANCH_CLOSURE_ENFORCEMENT_337_20261201')),
       true, rule_id, 19, depends_on, 18, weight
  from public.nodes where type='rule' and rule_id='inter_agent_coordination_law' and rule_version=18;
do $$
begin
  if (select count(*) from public.nodes where rule_id='inter_agent_coordination_law' and is_active) <> 1
     or (select rule_version from public.nodes where rule_id='inter_agent_coordination_law' and is_active) <> 19
     or position('(95) CLOSURE BEFORE NEW WORK' in (select description from public.nodes where rule_id='inter_agent_coordination_law' and rule_version=19)) = 0 then
    raise exception 'v19 check failed: nothing is committed';
  end if;
end $$;
commit;
