-- ROLLBACK for 03-floors-by-visitor.sql. Restores the exact live 30.11.2026 text (md5 53302344...). NOT APPLIED.
\set ON_ERROR_STOP on
begin;
  do $$
  declare
    v_def text := pg_get_functiondef('public.fn_ti_activity_pulse2029(integer)'::regprocedure);
    v_o1 text := $q$end as n,session_id,ts$q$;
    v_n1 text := $q$end as n,session_id,sod_id,ts$q$;
    v_o2 text := $q$select e.surface,e.event_type,e.session_id,c.clean_classification as cls$q$;
    v_n2 text := $q$select e.surface,e.event_type,e.session_id,e.sod_id,c.clean_classification as cls$q$;
    v_o3 text := $q$count(distinct session_id)$q$;
    v_n3 text := $q$count(distinct coalesce(sod_id,session_id))$q$;
    v_o4 text := $q$'threshold',jsonb_build_object('events',10,'sessions',5)$q$;
    v_n4 text := $q$'threshold',jsonb_build_object('events',10,'sessions',5,'floor_unit','distinct_visitor')$q$;
    v_o5 text := $q$lists: clean_human_only above 10 events/5 sessions$q$;
    v_n5 text := $q$lists: clean_human_only above 10 events/5 visitors$q$;
    v_o6 text := $q$'ti_activity_pulse2029:v2:'$q$;
    v_n6 text := $q$'ti_activity_pulse2029:v3:'$q$;
    v_o7 text := $q$'computed_refs',coalesce((select jsonb_agg(jsonb_build_object('n',c.n,'events',c.events)) from (select * from computed order by events desc,n limit 12)c),'[]'::jsonb),$q$;
    v_n7 text := $q$'computed_refs','[]'::jsonb,$q$;
    v_o8 text := $q$'computed',coalesce((select jsonb_agg(jsonb_build_object('n',x.n,'events',x.events))
     from jsonb_to_recordset(payload->'computed_refs') x(n integer,events bigint)
     where exists(select 1 from public.gematria_words g where g.ragil=x.n and public.gematria_public_word_eligible(g.id))),'[]'::jsonb),$q$;
    v_n8 text := $q$'computed',jsonb_build_object('mask','*****','events',coalesce((payload->'totals'->'human'->>'computes')::bigint,0)),$q$;
    v_o9 text := $q$     'number_history',jsonb_build_object(
       'views_total',(select count(*) from public.page_views where kind='number')
         + (select count(*) from public.events where surface='page' and event_type='view' and not is_bot
              and props->'measurement'->>'page_path' ~ '^/number/[0-9]{1,5}$'),
       'top_values',coalesce((select jsonb_agg(jsonb_build_object('n',v.n,'count',v.c) order by v.c desc,v.n) from (
         select n,count(*) as c from (
           select value as n from public.search_log where value between 1 and 99999
           union all
           select (props->>'number')::integer from public.events
             where surface='activity_2029' and event_type='compute' and not is_bot and props->>'number' ~ '^[0-9]{1,5}$'
         ) all_values where n between 1 and 99999
         group by n having count(*)>=30 order by 2 desc,1 limit 12) v),'[]'::jsonb)),$q$;
    v_n9 text := $q$     'number_history',jsonb_build_object(
       'views_total',(select count(*) from public.page_views where kind='number')
         + (select count(*) from public.events where surface='page' and event_type='view' and not is_bot
              and props->'measurement'->>'page_path' ~ '^/number/[0-9]{1,5}$')),$q$;
    v_o10 text := $q$     -- No session id in the old log, so a value is public only from 30 calculations (stricter than 10/5).
     'top_values',coalesce(payload->'number_history'->'top_values',(select jsonb_agg(jsonb_build_object('n',v.n,'count',v.c) order by v.c desc,v.n) from (
       select value as n,count(*) as c from public.search_log where value between 1 and 99999
       group by value having count(*)>=30 order by 2 desc,1 limit 12) v),'[]'::jsonb),$q$;
    v_n10 text := $q$     'top_values','[]'::jsonb,$q$;
  begin
    if md5(v_def) = '53302344ddf480fc8f122530e4e81704' then return; end if;
    if md5(v_def) <> 'cf1e629dbf849dff1e7f7fe19c43c174' then raise exception '03 rollback refused: unexpected producer definition'; end if;
    v_def := replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(v_def, v_n1, v_o1), v_n2, v_o2), v_n3, v_o3), v_n4, v_o4), v_n5, v_o5), v_n6, v_o6), v_n7, v_o7), v_n8, v_o8), v_n9, v_o9), v_n10, v_o10);
    if md5(v_def) <> '53302344ddf480fc8f122530e4e81704' then raise exception 'the rest of fn_ti_activity_pulse2029 changed after the proposal; rollback by hand'; end if;
    execute v_def;
    delete from public.analytics_cache where cache_key like 'ti_activity_pulse2029:v3:%';
  end $$;
commit;
