-- W2-handle-new-user-no-auto-subscribe.sql
-- PROPOSAL ONLY: NOT APPLIED, NOT RUN AGAINST THE DATABASE (2.12.2026). Replaces ONE existing production function: public.handle_new_user().
-- Needs ZURIEL's explicit approval of THIS exact file (sha256 is in 00-README.md) under 0.4 (DB / SQL / functions on a shared trigger).
--
-- THE CONFLICT IT REMOVES. Today every INSERT into auth.users (password, OTP, Google, Facebook; BEFORE the e-mail is confirmed) runs handle_new_user(), which
--   inserts public.subscribers (source 'site-signup', active true) unless the address is already there. The column default makes that row email_purposes={general}
--   with no consent timestamp, so the account holder is a GENERAL newsletter recipient at once and the hourly cron welcome-auto-new (welcome-backfill) then
--   sends the marketing welcome. That treats creating an account as marketing consent, contrary to subscription_funnel_law v18 §4 and v19 §3
--   ("account creation is not an automatic opt-in to the general newsletter").
-- THE MINIMAL FIX. Delete exactly the two newsletter statements (the subscribers INSERT and the subscribe_events 'newsletter' INSERT). Everything else
--   (public.users, public.profiles, role 'user', tier 'free', ON CONFLICT clauses, SECURITY DEFINER, search_path) is byte-identical to the original.
--
-- RELATION TO THE EXISTING v22 PROPOSAL ("revised A", docs/reviews/public-url-exceptions-20261103/residual205/signup-default-updates/). v22 (ZURIEL 3.11.2026) lets a NEW
--   VERIFIED account join the narrower purpose 'site-updates' by default, with a notice. That proposal was tested but never applied (live prosrc md5 is still
--   8cbc40e5..., read 2.12.2026). This file and revised A are ALTERNATIVES for the same function: both pin the same original md5, so applying one makes the
--   guard of the other refuse. W2 is the choice that follows this request literally (creating an account is never mailing-list consent). Revised A is the choice
--   that follows decision v22 (default 'site-updates' after verification, with the notice from auth-copy.proposed.md). ZURIEL decides (00-README.md question 1).
--
-- WHAT IT DOES NOT DO. It does not touch any existing subscribers row or event, the trigger, any other function, cron, policy or grant. Accounts that exist today
--   keep the subscribers rows they already have (203 active 'general' rows with source 'site-signup' and no consent timestamp: see DESIGN.md §3, not changed here).
--   Acquisition attribution is no longer copied into subscribers.acquisition for NEW accounts (auth.users.raw_user_meta_data keeps it).
-- IDEMPOTENT: if the function already is the proposed text, re-applying re-creates the same text. ROLLBACK: W2-handle-new-user-no-auto-subscribe.rollback.sql.
begin;

do $$
declare
  c_orig_def   constant text := '3d0ba2e342419e6e9d7054805325d33d';   -- md5(pg_get_functiondef(public.handle_new_user())) read from production 2.12.2026
  c_orig_src   constant text := '8cbc40e56e8d8ce9869f70e09535a7e5';   -- md5(prosrc), the value revised A also pins
  c_prop_src   constant text := 'a69c65ab16242b4dadf2dd9b2991540d';               -- md5(prosrc) of the text below
  c_trg        constant text := '786e53a33077b3a68f1ec248e238d18a';   -- md5(pg_get_triggerdef) of on_auth_user_created
  v_def text; v_src text; v_trg text; v_n integer; v_secdef boolean; v_cfg text[];
begin
  select md5(pg_get_functiondef(p.oid)), md5(p.prosrc), p.prosecdef, p.proconfig into v_def, v_src, v_secdef, v_cfg
    from pg_proc p where p.oid = to_regprocedure('public.handle_new_user()');
  if v_src is null then raise exception 'W2 guard: public.handle_new_user() does not exist: stop'; end if;
  if not (v_src = c_prop_src or (v_src = c_orig_src and v_def = c_orig_def)) then
    raise exception 'W2 guard: public.handle_new_user() is neither the original (def % / src %) nor this proposal (src %) - it has % / %: stop, nothing is changed (revised A applied? re-read first)', c_orig_def, c_orig_src, c_prop_src, v_def, v_src;
  end if;
  if v_secdef is not true or v_cfg is distinct from array['search_path=public'] then
    raise exception 'W2 guard: handle_new_user is not SECURITY DEFINER with search_path=public: stop';
  end if;
  select md5(pg_get_triggerdef(t.oid)) into v_trg from pg_trigger t
   where t.tgrelid = 'auth.users'::regclass and t.tgname = 'on_auth_user_created' and t.tgenabled = 'O' and not t.tgisinternal;
  if v_trg is distinct from c_trg then
    raise exception 'W2 guard: trigger on_auth_user_created differs from the one this proposal was written against (%): stop', coalesce(v_trg, '<missing or disabled>');
  end if;
  select count(*) into v_n from pg_trigger t where t.tgrelid = 'auth.users'::regclass and not t.tgisinternal;
  if v_n <> 1 then raise exception 'W2 guard: auth.users has % non-internal triggers, expected exactly 1: stop', v_n; end if;
  -- the tables the function still writes must exist
  if to_regclass('public.users') is null or to_regclass('public.profiles') is null then raise exception 'W2 guard: public.users / public.profiles missing: stop'; end if;
end $$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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

  -- W2 (2.12.2026): creating an account does NOT subscribe the address to any mailing list and records no newsletter signup.
  -- Mailing-list membership exists only through an explicit act (the signup form with its recorded purpose/consent, or a later explicit
  -- choice in the personal area). The one-time join greeting is a separate service message (notify-account-welcome), not a subscription.
  return new;
end $function$
;

-- post-condition, inside the same transaction: the function is exactly the proposed text and the trigger is untouched
do $$
declare
  v_src text; v_secdef boolean; v_cfg text[]; v_trg text;
begin
  select md5(p.prosrc), p.prosecdef, p.proconfig into v_src, v_secdef, v_cfg from pg_proc p where p.oid = to_regprocedure('public.handle_new_user()');
  if v_src is distinct from 'a69c65ab16242b4dadf2dd9b2991540d' or v_secdef is not true or v_cfg is distinct from array['search_path=public'] then
    raise exception 'W2 post-check: handle_new_user is not the proposed text/attributes: rolled back';
  end if;
  select md5(pg_get_triggerdef(t.oid)) into v_trg from pg_trigger t where t.tgrelid = 'auth.users'::regclass and t.tgname = 'on_auth_user_created';
  if v_trg is distinct from '786e53a33077b3a68f1ec248e238d18a' then raise exception 'W2 post-check: trigger changed: rolled back'; end if;
end $$;

commit;
