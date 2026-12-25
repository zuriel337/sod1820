-- PROPOSAL ONLY. NOT APPLIED. Needs explicit ZURIEL approval for this exact file and SHA (CLAUDE.md 0.4), together with the wording in README.md for traffic_intelligence_law.
-- One new field in the answer the public pulse already gives: researchers {window, hour}. No new function, table, permission or read of the events: it is counted in the same pass.
begin;
create function pg_temp.once(p_src text, p_old text, p_new text) returns text language plpgsql as $f$ begin
  if (length(p_src) - length(replace(p_src, p_old, ''))) <> length(p_old) then raise exception 'anchor is not there exactly once: %', left(p_old, 80); end if;
  return replace(p_src, p_old, p_new);
end $f$;
do $apply$ declare s text := pg_get_functiondef('public.fn_ti_activity_pulse2029(integer)'::regprocedure); begin
  if md5(s) <> '0ccf650ade6465999493f9b89163f067' then raise exception 'drift: fn_ti_activity_pulse2029 is not the text this file was written for'; end if;
  s := pg_temp.once(s, $t$     'activity',coalesce((select jsonb_agg(to_jsonb(a)) from (
$t$, $t$     -- People, not events (ZURIEL 25.12.2026): how many different visitors calculated a gematria or searched the cipher in the window, and in its last hour.
     -- Human sessions only. Below ten events or five visitors there is no figure. A visitor on two devices is counted twice.
     'researchers',(select jsonb_build_object('window',w.people,'hour',case when w.hour_events>=10 and w.hour_people>=5 then w.hour_people end)
       from (select count(*) as events,count(distinct coalesce(sod_id,session_id)) as people,
               count(*) filter (where ts>=now()-interval '1 hour') as hour_events,
               count(distinct coalesce(sod_id,session_id)) filter (where ts>=now()-interval '1 hour') as hour_people
             from eligible where (surface='activity_2029' and event_type='compute') or (surface='els' and event_type in ('search','cross_search'))) w
       where w.events>=10 and w.people>=5),
     'activity',coalesce((select jsonb_agg(to_jsonb(a)) from (
$t$);
  s := pg_temp.once(s, $t$totals: human and unknown separately, events not persons; crawlers$t$, $t$totals: human and unknown separately, events not persons; researchers: distinct visitors who calculated or searched the cipher, floor 10 events/5 visitors; crawlers$t$);
  execute s;
end $apply$;
-- The stored answers were written by the other text.
delete from public.analytics_cache where producer = 'fn_ti_activity_pulse2029';
commit;
