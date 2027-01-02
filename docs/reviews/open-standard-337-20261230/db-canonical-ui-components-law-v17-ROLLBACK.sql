-- ROLLBACK of canonical_ui_components_law v17. DRAFT, NOT EXECUTED; runs only on ZURIEL's separate approval.
-- The rule guard refuses to re-activate a version that was retired in an earlier transaction, so the v16 text returns as a new row, v18.
-- Guard: v17 is active with md5 2e060df8122d448c617a82ba84c37c74. After: v18 is active with the v16 text, md5 c1f6de1a97088a7bc9cb1d559df1b06a. Nothing is deleted.
begin;
  do $$ declare v int; h text; n int; begin
    select count(*) into n from public.nodes where type='rule' and rule_id='canonical_ui_components_law' and is_active;
    select rule_version, md5(description) into v, h from public.nodes where type='rule' and rule_id='canonical_ui_components_law' and is_active;
    if n <> 1 or v is distinct from 17 or h is distinct from '2e060df8122d448c617a82ba84c37c74' then raise exception 'guard failed: active=% version=% md5=%', n, v, h; end if;
  end $$;

  insert into public.nodes (type, label, description, metadata, is_active, rule_id, rule_version, depends_on, supersedes_version, weight)
  select o.type, 'רכיבי UI קנוניים v18 — חזרה לנוסח v16', o.description,
         (o.metadata - 'rule_guard') || jsonb_build_object('restores_version', 16), false, o.rule_id, 18, o.depends_on, 17, o.weight
    from public.nodes o where o.type='rule' and o.rule_id='canonical_ui_components_law' and o.rule_version=16;

  update public.nodes set is_active=false where type='rule' and rule_id='canonical_ui_components_law' and rule_version=17;
  update public.nodes set is_active=true  where type='rule' and rule_id='canonical_ui_components_law' and rule_version=18;

  do $$ declare v int; h text; n int; begin
    select count(*) into n from public.nodes where type='rule' and rule_id='canonical_ui_components_law' and is_active;
    select rule_version, md5(description) into v, h from public.nodes where type='rule' and rule_id='canonical_ui_components_law' and is_active;
    if n <> 1 or v is distinct from 18 or h is distinct from 'c1f6de1a97088a7bc9cb1d559df1b06a' then raise exception 'verify failed: active=% version=% md5=%', n, v, h; end if;
  end $$;
commit;
