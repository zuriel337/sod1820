-- W2-handle-new-user-no-auto-subscribe.rollback.sql
-- PROPOSAL ONLY: NOT APPLIED. Needs ZURIEL's explicit approval of THIS exact file (sha256 in 00-README.md).
-- Restores public.handle_new_user() to the ORIGINAL text, copied verbatim from production (2.12.2026, md5(pg_get_functiondef) 3d0ba2e342419e6e9d7054805325d33d,
-- md5(prosrc) 8cbc40e56e8d8ce9869f70e09535a7e5). It touches nothing else.
-- WARNING: restoring the original RESTORES auto-subscription: from the moment this runs, every new account is again inserted into subscribers as a
-- general recipient and the hourly welcome cron mails it the marketing welcome (unless E2 is deployed, which excludes source 'site-signup'). Rows that
-- were never created while W2 was live are NOT back-filled, and no subscriber row is deleted or changed by W2 or by this file.
begin;

do $$
declare
  c_orig_def constant text := '3d0ba2e342419e6e9d7054805325d33d';
  c_orig_src constant text := '8cbc40e56e8d8ce9869f70e09535a7e5';
  c_prop_src constant text := 'a69c65ab16242b4dadf2dd9b2991540d';
  v_def text; v_src text;
begin
  select md5(pg_get_functiondef(p.oid)), md5(p.prosrc) into v_def, v_src from pg_proc p where p.oid = to_regprocedure('public.handle_new_user()');
  if v_src is null then raise exception 'W2 rollback: public.handle_new_user() does not exist: stop'; end if;
  if v_src not in (c_prop_src, c_orig_src) then
    raise exception 'W2 rollback: handle_new_user is neither the proposal nor the original (src %): something else replaced it, re-read first: stop', v_src;
  end if;
  if v_src = c_orig_src and v_def is distinct from c_orig_def then
    raise exception 'W2 rollback: handle_new_user has the original source but a different definition (%): stop', v_def;
  end if;
end $$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_acq jsonb := null;
  v_visitor text := null;
begin
  insert into public.users (id, email, username, display_name, avatar_url, role, tier)
  values (
    new.id, new.email,
    coalesce(new.raw_user_meta_data->>'user_name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
    coalesce(new.raw_user_meta_data->>'avatar_url', new.raw_user_meta_data->>'picture'),
    'user', 'free'
  )
  on conflict (id) do nothing;

  insert into public.profiles (user_id) values (new.id) on conflict (user_id) do nothing;

  if jsonb_typeof(new.raw_user_meta_data->'acquisition') = 'object' then
    v_acq := new.raw_user_meta_data->'acquisition';
  end if;
  v_visitor := coalesce(v_acq->>'visitor_id', new.raw_user_meta_data->>'visitor_id');

  if new.email is not null then
    insert into public.subscribers (email, name, source, active, acquisition)
    select new.email,
           coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(new.email,'@','1')),
           'site-signup', true, v_acq
    where not exists (select 1 from public.subscribers s where lower(s.email) = lower(new.email));
  end if;

  if v_visitor is not null and v_visitor <> '' then
    begin
      insert into public.subscribe_events (visitor_id, source, action, topic)
      values (v_visitor, 'site-signup', 'signup', 'newsletter');
    exception when others then null;
    end;
  end if;

  return new;
end $function$
;

do $$
begin
  if md5(pg_get_functiondef(to_regprocedure('public.handle_new_user()'))) is distinct from '3d0ba2e342419e6e9d7054805325d33d' then
    raise exception 'W2 rollback post-check: the restored function does not match the original md5: rolled back';
  end if;
end $$;

commit;
