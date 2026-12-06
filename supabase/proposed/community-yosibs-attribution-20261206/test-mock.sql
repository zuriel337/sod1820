-- בדיקת מטען על סכמה מדומה, עם הגדרות הטריגרים והפונקציות החיות (נקראו מ־DB חי 6.12.2026), לא על העתק נתונים.
\set ON_ERROR_STOP on
drop schema if exists auth cascade; create schema auth;
drop table if exists public.research_contributions, public.contributor_claim_events, public.contributors, public.users, public._fires cascade;
drop function if exists public.rc_normalize_author_name(), public.rc_resolve_author_contributor(), public.rc_unique_contributor_for_user_v1(uuid),
  public.fn_zvi_standing_approve_research_contribution(), public.fn_fire() cascade;
create table auth.users(id uuid primary key, email text, email_confirmed_at timestamptz);
create table public.users(id uuid primary key, display_name text);
create table public.contributors(id uuid primary key, email text, user_id uuid, source text, merged_into uuid, trusted bool, vip bool, locked bool, active bool, display_name text, created_at timestamptz default now(), updated_at timestamptz);
create table public.contributor_claim_events(id bigserial primary key, contributor_id uuid not null, user_id uuid not null, method text not null, created_at timestamptz not null default now());
create table public.research_contributions(id uuid primary key, author_user_id uuid, author_contributor_id uuid, author_name text, origin text, status text, body text default 'x');
create table public._fires(k text);
-- הגדרות חיות (עותק מדויק של pg_get_functiondef)
create function public.rc_unique_contributor_for_user_v1(p_user uuid) returns table(id uuid, trusted boolean) language sql stable security definer set search_path to 'public' as $f$
WITH m AS (SELECT c.id, coalesce(c.trusted, false) AS trusted FROM public.contributors c WHERE c.user_id = p_user AND c.active AND c.merged_into IS NULL)
SELECT m.id, m.trusted FROM m WHERE (SELECT count(*) FROM m) = 1; $f$;
create function public.rc_resolve_author_contributor() returns trigger language plpgsql security definer set search_path to 'public' as $f$
DECLARE v_cid uuid;
BEGIN
  IF NEW.author_contributor_id IS NULL AND NEW.author_user_id IS NOT NULL THEN
    SELECT u.id INTO v_cid FROM public.rc_unique_contributor_for_user_v1(NEW.author_user_id) u;
    IF v_cid IS NOT NULL THEN NEW.author_contributor_id := v_cid; END IF;
  END IF;
  RETURN NEW;
END $f$;
create function public.rc_normalize_author_name() returns trigger language plpgsql security definer set search_path to 'public' as $f$
declare v_name text;
begin
  if NEW.author_user_id is not null then
    v_name := coalesce(
      nullif((select c.display_name from public.contributors c
              where c.user_id = NEW.author_user_id and coalesce(c.display_name,'') <> ''
              order by c.created_at limit 1), ''),
      nullif((select u.display_name from public.users u where u.id = NEW.author_user_id), ''),
      NEW.author_name
    );
    if v_name is not null and v_name <> '' then
      NEW.author_name := v_name;
    end if;
  end if;
  return NEW;
end $f$;
create function public.fn_zvi_standing_approve_research_contribution() returns trigger language plpgsql security definer set search_path to 'public' as $f$
begin
  if new.status in ('pending','hidden')
     and (new.author_contributor_id = 'c66f0464-0928-490e-be9b-66d8a87e7fc8'::uuid or new.author_user_id = '24be4fb3-59f2-4cdf-ad86-47d8a43f274e'::uuid)
  then new.status := 'approved'; end if;
  return new;
end $f$;
create function public.fn_fire() returns trigger language plpgsql as $f$ begin insert into public._fires values (tg_name); return new; end $f$;
create trigger trg_00_rc_resolve_author_contributor BEFORE INSERT ON public.research_contributions FOR EACH ROW EXECUTE FUNCTION rc_resolve_author_contributor();
create trigger trg_00_zvi_standing_approve_research_contribution BEFORE INSERT OR UPDATE OF status, author_contributor_id, author_user_id ON public.research_contributions FOR EACH ROW EXECUTE FUNCTION fn_zvi_standing_approve_research_contribution();
create trigger trg_community_thread_bump_v1 AFTER INSERT OR UPDATE OF status ON public.research_contributions FOR EACH ROW EXECUTE FUNCTION fn_fire();
create trigger trg_rc_normalize_author BEFORE INSERT OR UPDATE OF author_user_id, author_name ON public.research_contributions FOR EACH ROW EXECUTE FUNCTION rc_normalize_author_name();
create trigger trg_rc_notify AFTER INSERT OR UPDATE OF status ON public.research_contributions FOR EACH ROW EXECUTE FUNCTION fn_fire();

create function public._reset() returns void language plpgsql as $f$
begin
  truncate public.research_contributions, public.contributor_claim_events, public.contributors, public.users, auth.users, public._fires;
  insert into auth.users values ('29576804-3723-4dee-96e6-df90d68df49f','Y@x.test ',now());
  insert into public.users values ('29576804-3723-4dee-96e6-df90d68df49f', null);
  insert into public.contributors values ('62474110-6435-4c3d-90bd-c5db3461777f','y@x.test',null,'openweb_import',null,false,false,false,true,'יוסף',now(),now());
  alter table public.research_contributions disable trigger user;
  insert into public.research_contributions(id,author_user_id,author_contributor_id,author_name,origin,status)
   select g, null, '62474110-6435-4c3d-90bd-c5db3461777f','יוסף','openweb',case when n<=2 then 'approved' else 'hidden' end from (select gen_random_uuid() g, n from generate_series(1,157) n) a;
  insert into public.research_contributions(id,author_user_id,author_contributor_id,author_name,origin,status) values
   ('36b18af7-74fd-4b2d-9a51-79b0f3aba928','29576804-3723-4dee-96e6-df90d68df49f',null,'yosibs1951','community_2029','approved'),
   ('fc3c3448-5eae-4c34-ae47-c667884a35af','29576804-3723-4dee-96e6-df90d68df49f',null,'yosibs1951','community_2029','approved'),
   ('5645243a-d2aa-41d7-a515-14538ce622f5','29576804-3723-4dee-96e6-df90d68df49f',null,'yosibs1951','community_2029','approved'),
   ('af2c3c41-4344-4c49-b95a-5b6ba900655c','29576804-3723-4dee-96e6-df90d68df49f',null,'yosibs1951','community_2029','approved'),
   ('5c9bcd14-7ecd-4e7e-abb7-a45744298af5','29576804-3723-4dee-96e6-df90d68df49f',null,'yosibs1951','community_2029','approved');
  alter table public.research_contributions enable trigger user;
  truncate public._fires;
end $f$;
create view public._st as select
  (select user_id is not null from contributors) linked,
  (select count(*) from research_contributions where author_contributor_id='62474110-6435-4c3d-90bd-c5db3461777f') owned,
  (select count(*) from research_contributions where author_contributor_id='62474110-6435-4c3d-90bd-c5db3461777f' and author_user_id is not null) owned_by_acct,
  (select count(*) from research_contributions where status='hidden') hidden,
  (select count(*) from research_contributions where status='approved') approved,
  (select count(*) from research_contributions where author_name='yosibs1951') names_unchanged,
  (select count(*) from contributor_claim_events) ev,
  (select count(*) from _fires) fires;

\echo ===== S1 apply (פעם ראשונה): linked, owned 157+5, hidden 155, שמות לא השתנו, ev=2, fires=0
select _reset(); \i APPLY.sql
select * from _st;
\echo ===== S2 apply שוב: אידמפוטנטי (ev=2)
\i APPLY.sql
select * from _st;
\echo ===== S3 rollback נקי: הכול מנותק, 155 מוסתרות, approved 4+... ללא שינוי סטטוס
\i ROLLBACK.sql
select * from _st;
select method from contributor_claim_events order by id;

\echo ===== S4 הודעה עתידית אחרי ההחלה: משויכת אוטומטית; החזרה לא מנתקת אותה ולא את החשבון
select _reset(); \i APPLY.sql
insert into research_contributions(id,author_user_id,author_name,origin,status) values (gen_random_uuid(),'29576804-3723-4dee-96e6-df90d68df49f','yosibs1951','community_2029','pending');
select 'future' k, author_contributor_id is not null attributed, author_name from research_contributions where author_user_id='29576804-3723-4dee-96e6-df90d68df49f' and status='pending';
\i ROLLBACK.sql
select * from _st;
select 'future_still_attributed' k, count(*) from research_contributions where status='pending' and author_contributor_id='62474110-6435-4c3d-90bd-c5db3461777f';

\echo ===== S5 שיוך שנוצר בדרך אחרת (התחברות) לפני ההחלה: ההחלה לא מסמנת, ההחזרה לא נוגעת
select _reset();
update contributors set user_id='29576804-3723-4dee-96e6-df90d68df49f';
update research_contributions set author_contributor_id='62474110-6435-4c3d-90bd-c5db3461777f' where author_user_id='29576804-3723-4dee-96e6-df90d68df49f';
\i APPLY.sql
select * from _st;
\i ROLLBACK.sql
select * from _st;

\echo ===== S6 צוות הסתיר הודעה אחת אחרי ההחלה: ההחזרה משאירה אותה (וגם את הקישור)
select _reset(); \i APPLY.sql
update research_contributions set status='hidden' where id='5c9bcd14-7ecd-4e7e-abb7-a45744298af5';
\i ROLLBACK.sql
select * from _st;

\echo ===== S7 השפעה על שם: עדכון author_name/author_user_id של הודעה קיימת אחרי השיוך משנה את השם ל"יוסף"
select _reset(); \i APPLY.sql
update research_contributions set author_name='yosibs1951' where id='36b18af7-74fd-4b2d-9a51-79b0f3aba928';
select author_name from research_contributions where id='36b18af7-74fd-4b2d-9a51-79b0f3aba928';

\echo ===== S8 שער: דוא״ל לא תואם חייב להיכשל (ללא שינוי)
select _reset();
update contributors set email='other@x.test';
\set ON_ERROR_STOP off
\i APPLY.sql
\set ON_ERROR_STOP on
select * from _st;
