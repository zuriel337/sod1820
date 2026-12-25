-- 337 · PROPOSAL ONLY. NOT APPLIED. Three additions to existing laws. A new version is a new row; the previous version stays, inactive, unchanged. No new law.
begin;
set local lock_timeout = '5s';
do $run$
declare r record; v_n int;
begin
  for r in select * from (values
    ('word_approval_required_law', 1, '1033e041-1cec-4bbf-bebd-968d146c7941'::uuid, '50cc7efe637a1ae16463dfb3fdf5707e', 'STANDING_RESEARCHER_APPROVAL', $a$[עדכון v2 — אישור קבוע לחוקר, ZURIEL, 25.12.2026]
חריג: ממצא של חוקר שיש לו שורה פעילה ב־researcher_publish_grants, שנשלח אחרי מועד ההרשאה בקבוצה ציבורית מורשית ועבר את gematria_intake_message_v1, מתפרסם בלי אישור נוסף. ההרשאה עצמה היא אישור ZURIEL, וניתנת לביטול בכל רגע. כל מקרה אחר ממתין לאישור.
אישור אחד מספיק: ביטוי שאושר לקליטה מתפרסם באותה פעולה. אין אישור שני לכל משטח.$a$),
    ('gematria_auto_registry_law', 3, '1fcb4524-40d5-d5ae-72d2-8feec0a55806'::uuid, '772a907b00d914d82669322e17fc08d9', 'METHOD_OF_DISCOVERY_IS_KEPT', $b$[עדכון v4 — שמירת שיטת הגילוי, ZURIEL, 25.12.2026]
כל מסלול קליטה שומר ב־other_method את שיטת הגילוי. שיטה תקפה היא שיטה שנכתבה במקור והמנוע אישר, או השיטה הראשית היחידה שנותנת את המספר. שיטה חסרה אינה "רגיל". ממצא שהתקבל בלי שיטה, ולא ניתן לקבוע אותה כך, ממתין לבירור ואינו מתפרסם גם באישור, עד שהשיטה נקבעת.$b$),
    ('writer_material_home_law', 8, 'e896c758-9df5-45e0-a58f-0e69ddb47c09'::uuid, 'cc428d9fe48e68bedc4dbb8b47255acb', 'STANDING_RESEARCHER_GRANTS', $c$[UPDATE v9 · STANDING RESEARCHER GRANTS · approved by ZURIEL, 25.12.2026]

45b. The researchers whose verified findings are published without a further approval are the open rows of researcher_publish_grants. Adding a researcher or a group
     needs an explicit ZURIEL decision, recorded in decision_ref. First decision: יצחק שחר קנדרו and יניב לוי, in gilui-yomi, torat-haremez and blaze-888, for messages sent
     from the moment of the grant. Every other writer waits for one approval. §46 stays as written: existing material is held and is not opened by this.$c$)
  ) x(rule, v, id, h, change, addition) loop
    update public.nodes n set is_active = false where n.id = r.id and n.type = 'rule' and n.rule_id = r.rule and n.rule_version = r.v and n.is_active and md5(n.description) = r.h;
    get diagnostics v_n = row_count;
    if v_n <> 1 then raise exception 'drift: % v% is not the approved base', r.rule, r.v; end if;
    insert into public.nodes(type, label, description, metadata, is_active, rule_id, rule_version, supersedes_version, depends_on, weight)
    select 'rule', case when r.rule = 'writer_material_home_law' then 'Writer / Contributor Material Home v9 — Standing Researcher Grants' else n.label end,
           rtrim(n.description, E'\n') || E'\n\n' || r.addition,
           (n.metadata - 'rule_guard') || jsonb_build_object('change', r.change, 'locked_at', '2026-12-25', 'human_gate', 'ZURIEL 2026-12-25', 'owner_check', 'EXTEND_EXISTING'),
           true, r.rule, r.v + 1, r.v, n.depends_on, n.weight from public.nodes n where n.id = r.id;
  end loop;
end $run$;
commit;
