-- PROPOSAL ONLY. NOT APPLIED. Needs explicit ZURIEL approval for this exact file and SHA (CLAUDE.md 0.4).
-- traffic_intelligence_law v16 -> v17: item 2 of the public research section only. Owner decision 25.12.2026: "להמשיך לספור, בלי המילה ובלי המספר" (work_log a6aba14b).
begin;
set local lock_timeout = '5s';
do $run$
declare v_n int; v_old text := $o$2. במחקר פרטי לא נשלחים חישוב, חיפוש, מספר או ביטוי. פתיחת דף מספר נספרת כצפייה בדף, בלי המספר. מסע החיים אינו נכלל במגמות בשום מצב.$o$; v_new text := $n$2. במחקר פרטי הפעולה נספרת, בלי המילה ובלי המספר: נרשם רק שהתבצע חישוב, חיפוש או פעולה בכלי. פתיחת דף מספר נספרת כצפייה בדף, בלי המספר.
   הפעולה נכללת בסך הפעולות ובמספר האנשים שבסעיף 6, ואינה נכללת במגמות. הכלל "מחקר פרטי של חוקר אינו נספר" נשאר בתוקף לגבי ממצאים. מסע החיים אינו נכלל במגמות בשום מצב.$n$;
begin
  update public.nodes set is_active = false where id = '28aac23b-27f1-4f3f-a24f-11831eede1a5' and type = 'rule' and rule_id = 'traffic_intelligence_law' and rule_version = 16
    and is_active and md5(description) = 'e16c77f864eb32c15bb740e304311fc5' and length(description) - length(replace(description, v_old, '')) = length(v_old);
  get diagnostics v_n = row_count;
  if v_n <> 1 then raise exception 'drift: traffic_intelligence_law v16 is not the approved base'; end if;
  insert into public.nodes(type, label, description, metadata, is_active, rule_id, rule_version, supersedes_version, depends_on, weight)
  select 'rule', 'Traffic Intelligence v17 — Private Research Is Counted Without Its Content', replace(n.description, v_old, v_new),
    (n.metadata - 'rule_guard') || jsonb_build_object('change', 'PRIVATE_RESEARCH_COUNT', 'supersedes', 'v16', 'locked_at', '2026-12-25', 'human_gate', 'ZURIEL 2026-12-25', 'owner_check', 'EXTEND_EXISTING'),
    true, 'traffic_intelligence_law', 17, 16, n.depends_on, n.weight from public.nodes n where n.id = '28aac23b-27f1-4f3f-a24f-11831eede1a5';
end $run$;
commit;
