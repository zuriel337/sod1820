-- PROPOSAL ONLY. NOT APPLIED. Runs after law-v16.sql and after steady-pulse-337-20261225/apply.sql. Needs explicit ZURIEL approval for this exact file and SHA (CLAUDE.md 0.4), together with the wording in README.md for traffic_intelligence_law.
-- Public research trends. No new table, function or permission: research_pulse_2029 learns to answer one more window (336 hours), and ingest_event keeps the id of every
-- already published expression instead of dropping the ones that were not approved one by one.
begin;
create function pg_temp.once(p_src text, p_old text, p_new text) returns text language plpgsql as $f$ begin
  if (length(p_src) - length(replace(p_src, p_old, ''))) <> length(p_old) then raise exception 'anchor is not there exactly once: %', left(p_old, 80); end if;
  return replace(p_src, p_old, p_new);
end $f$;
do $apply$ declare s text := pg_get_functiondef('public.fn_ti_activity_pulse2029(integer)'::regprocedure); begin
  if md5(s) <> '6c919b4aca89c08cacff74bef7f0944a' then raise exception 'drift: fn_ti_activity_pulse2029 is not the text this file was written for'; end if;
  execute pg_temp.once(s, $t$begin
 payload := public.analytics_cache_get_v1(k,$t$, $t$begin
 -- What people research (ZURIEL be58f8ad 23.12.2026, 25.12.2026): the numbers and the already published expressions that at least THREE different visitors
 -- opened or searched in the last fourteen whole days (Israel time), and whether the last week rose or fell. Places only: never a count, a name, a visitor or a typed text.
 -- It changes once a day, so nobody can watch one search arrive. Private research never reaches public.events, so it is not here.
 if p_hours=336 then
   declare
     trend jsonb := public.analytics_cache_get_v1('ti_activity_pulse2029:trends:v1','fn_ti_activity_pulse2029');
     z timestamptz := date_trunc('day',now() at time zone 'Asia/Jerusalem') at time zone 'Asia/Jerusalem';
     a timestamptz := (date_trunc('day',now() at time zone 'Asia/Jerusalem')-interval '14 days') at time zone 'Asia/Jerusalem';
     m timestamptz := (date_trunc('day',now() at time zone 'Asia/Jerusalem')-interval '7 days') at time zone 'Asia/Jerusalem';
   begin
     -- Yesterday's list is served until the scheduled job writes today's; 'from' and 'to' say which days it covers.
     if trend is null and coalesce(current_setting('sod.pulse_refresh',true),'')<>'1' then
       select c.payload into trend from public.analytics_cache c
       where c.cache_key='ti_activity_pulse2029:trends:v1' and c.cache_kind='memoized_result' and c.producer='fn_ti_activity_pulse2029' and c.invalidated_at is null
         and c.producer_version=public.analytics_cache_producer_version_v1('fn_ti_activity_pulse2029') and c.computed_at>now()-interval '36 hours';
     end if;
     if trend is null then
       if not pg_try_advisory_xact_lock(hashtextextended('ti_activity_pulse2029:trends:v1',1820)) then
         return jsonb_build_object('version',1,'state','refreshing','hours',336,'numbers','[]'::jsonb,'phrases','[]'::jsonb);
       end if;
       nestloop := current_setting('enable_nestloop');
       perform set_config('enable_nestloop','off',true);
       with clean as materialized (
         select session_id from public.fn_ti_clean_classification((a at time zone 'Asia/Jerusalem')::date,(now() at time zone 'Asia/Jerusalem')::date)
         where clean_classification='human'
       ), seen as materialized (
         select coalesce(e.sod_id,e.session_id) as v,e.ts,
           case when e.surface='page' and e.props->'measurement'->>'page_path' ~ '^/number/[0-9]{1,5}$' then split_part(e.props->'measurement'->>'page_path','/',3)::integer
             when e.surface='activity_2029' and e.props->>'number' ~ '^[0-9]{1,5}$' then (e.props->>'number')::integer end as n,
           case when e.surface='activity_2029' then e.props->>'word_id' end as w
         from public.events e join clean c using(session_id)
         where e.ts>=a and e.ts<z and not e.is_bot and e.props->'_measurement_verified'='2'::jsonb
           and ((e.surface='page' and e.event_type='view') or (e.surface='activity_2029' and e.event_type in ('search','select')))
       ), numbers as (
         select n,count(distinct v) as people,count(distinct v) filter(where ts>=m) as recent,count(distinct v) filter(where ts<m) as earlier
         from seen where n between 1 and 99999 group by n having count(distinct v)>=3
       ), words as (
         select w,count(distinct v) as people,count(distinct v) filter(where ts>=m) as recent,count(distinct v) filter(where ts<m) as earlier
         from seen where w is not null group by w having count(distinct v)>=3
       )
       -- A direction needs three visitors in each of the two weeks.
       select jsonb_build_object('from',a,'to',z,
         'numbers',coalesce((select jsonb_agg(jsonb_build_object('n',n,'people',people,'turn',case when recent>=3 and earlier>=3 then sign(recent-earlier)::integer end))
           from (select * from numbers order by people desc,n limit 40) q),'[]'::jsonb),
         'words',coalesce((select jsonb_agg(jsonb_build_object('id',w,'people',people,'turn',case when recent>=3 and earlier>=3 then sign(recent-earlier)::integer end))
           from (select * from words order by people desc,w limit 40) q),'[]'::jsonb)) into trend;
       perform set_config('enable_nestloop',nestloop,true);
       insert into public.analytics_cache(cache_key,payload,computed_at,cache_kind,producer,producer_version,input_identity,expires_at,billable_state)
       values('ti_activity_pulse2029:trends:v1',trend,now(),'memoized_result','fn_ti_activity_pulse2029',public.analytics_cache_producer_version_v1('fn_ti_activity_pulse2029'),
         'ti_activity_pulse2029:trends:v1',(date_trunc('day',now() at time zone 'Asia/Jerusalem')+interval '1 day') at time zone 'Asia/Jerusalem','NOT_BILLABLE')
       on conflict(cache_key) do update set payload=excluded.payload,computed_at=excluded.computed_at,
         producer_version=excluded.producer_version,expires_at=excluded.expires_at,invalidated_at=null;
     end if;
     -- The number of people stays here. An expression that was taken down, hidden or blocked disappears at once, also from a stored answer.
     return jsonb_build_object('version',1,'state','measured','hours',336,'floor',3,'floor_unit','distinct_visitor','timezone','Asia/Jerusalem','from',trend->'from','to',trend->'to',
       'numbers',coalesce((select jsonb_agg(jsonb_build_object('n',q.n,'place',q.place,'turn',q.turn) order by q.place,q.n) from (
         select x.n,x.turn,dense_rank() over(order by x.people desc) as place from jsonb_to_recordset(trend->'numbers') x(n integer,people integer,turn integer)
         where exists(select 1 from public.gematria_words g where g.ragil=x.n and public.gematria_public_word_eligible(g.id))) q where q.place<=12),'[]'::jsonb),
       'phrases',coalesce((select jsonb_agg(jsonb_build_object('phrase',q.phrase,'value',q.ragil,'place',q.place,'turn',q.turn) order by q.place,q.phrase) from (
         select g.phrase,g.ragil,x.turn,dense_rank() over(order by x.people desc) as place from jsonb_to_recordset(trend->'words') x(id text,people integer,turn integer)
         join public.gematria_words g on g.id::text=x.id where public.gematria_public_word_eligible(g.id)) q where q.place<=12),'[]'::jsonb),
       'coverage','clean human visitors only; at least 3 different visitors; a visitor on two devices is counted twice; places, never counts; no historical reconstruction');
   end;
 end if;
 payload := public.analytics_cache_get_v1(k,$t$);
end $apply$;
do $apply$ declare s text := pg_get_functiondef('public.research_pulse_2029(integer)'::regprocedure); begin
  if md5(s) <> '740942aa24cbd7b25d99e9b141babc73' then raise exception 'drift: research_pulse_2029 is not the text this file was written for'; end if;
  execute pg_temp.once(s, $t$in (24,168,720) then p_hours$t$, $t$in (24,168,336,720) then p_hours$t$);
end $apply$;
do $apply$ declare s text := pg_get_functiondef('public.ingest_event(text,text,text,text,text,text,text,text,text,text,smallint,jsonb,jsonb,boolean)'::regprocedure); begin
  if md5(s) <> '64f27c6d944a5fd8feb24b875c9ee8cb' then raise exception 'drift: ingest_event is not the text this file was written for'; end if;
  execute pg_temp.once(s, $t$ and public.gematria_public_word_eligible(g.id) and g.public_trend_approved) then$t$, $t$ and public.gematria_public_word_eligible(g.id)) then$t$);
end $apply$;
-- Hourly, and free when today's list is already stored.
select cron.schedule('ti-pulse-refresh-trends','50 * * * *',$c$select set_config('sod.pulse_refresh','1',false); select public.research_pulse_2029(336);$c$);
-- The stored answers were written by the other text.
delete from public.analytics_cache where producer = 'fn_ti_activity_pulse2029';
commit;
