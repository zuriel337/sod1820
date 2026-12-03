-- READ ONLY (337, 4.12.2026). Reproducible measurement behind the lease and continuation values. Run with execute_sql (read) on the live project; nothing is written.
-- DEFINITIONS (stated, because two earlier figures could not be reproduced and one "14" in a chat report was a misstatement):
--   holder      = (task_key, from_actor, session); session = dispatch_session_id, else the `session:` / `סשן:` text of the row, else '-'. A holder is counted only if one of its rows is a claim/in-progress row.
--   gap         = time between two consecutive rows of ONE holder (any status), last 30 days, not archived, not superseded.
--   "resumed"   = the holder wrote again after a gap longer than the value (a live session that a shorter window would have wrongly called abandoned).
--   LOG SIGNAL ONLY: a push to the branch also renews, so every figure OVERSTATES silence (a holder that pushed but wrote no row looks quiet).
-- MEASURED 4.12.2026 (query 1): 149 holders by session (145 by task+actor) · 18 gaps over 4.5h (= 4h ttl + 30m grace) · 12 holders resumed after such a gap (the same 18 / 12 under both groupings).
--   The figure "12" in the acceptance README is reproducible; "17 gaps / 11 holders" (an earlier ad hoc run with a different row filter) and "14" (a misstatement in a chat report) are withdrawn.
-- MEASURED 4.12.2026 (query 2): of 479 gaps, longer than 20 min: 167 (67 holders) · 30 min: 115 (55) · 45 min: 75 (46) · 60 min: 53 (35) · 90 min: 35 (23) · 120 min: 32 (22) · 240 min: 19 (13).
--   => 20 minutes of LOG silence is NOT a sign of abandonment (35% of gaps end with the same holder writing again). The continuation window default is therefore 60 minutes, still an experiment
--   value, and the server additionally requires git silence for the same window. The shadow experiment decides the final value.

-- query 1
with r as (select task_key, from_actor, created_at, status,
    coalesce(nullif(dispatch_session_id,''), substring(concat_ws(E'\n', what_we_did, topic) from '(?:סשן|session)\s*:\s*(\S+)'), '-') as sess
  from public.work_log where archived = false and superseded_by_id is null and created_at > now() - interval '30 days' and task_key is not null),
c as (select distinct task_key, from_actor, sess from r where status ~* '(^|[^A-Za-z_])(IN_PROGRESS|BEFORE|CLAIM|WORKING)'),
gs as (select r.task_key, r.from_actor, r.sess, extract(epoch from (r.created_at - lag(r.created_at) over (partition by r.task_key, r.from_actor, r.sess order by r.created_at)))/3600.0 as gap_h from r join c using (task_key, from_actor, sess)),
gt as (select r.task_key, r.from_actor, extract(epoch from (r.created_at - lag(r.created_at) over (partition by r.task_key, r.from_actor order by r.created_at)))/3600.0 as gap_h from r join (select distinct task_key, from_actor from c) c2 using (task_key, from_actor))
select (select count(distinct (task_key, from_actor, sess)) from gs) holders_by_session, (select count(distinct (task_key, from_actor)) from gt) holders_by_task_actor,
 (select count(*) from gs where gap_h > 4.5) gaps_over_4_5h_by_session, (select count(distinct (task_key, from_actor, sess)) from gs where gap_h > 4.5) holders_resumed_by_session,
 (select count(*) from gt where gap_h > 4.5) gaps_over_4_5h_by_task_actor, (select count(distinct (task_key, from_actor)) from gt where gap_h > 4.5) holders_resumed_by_task_actor;

-- query 2: continuation window candidates
with r as (select task_key, from_actor, created_at, status,
    coalesce(nullif(dispatch_session_id,''), substring(concat_ws(E'\n', what_we_did, topic) from '(?:סשן|session)\s*:\s*(\S+)'), '-') as sess
  from public.work_log where archived = false and superseded_by_id is null and created_at > now() - interval '30 days' and task_key is not null),
c as (select distinct task_key, from_actor, sess from r where status ~* '(^|[^A-Za-z_])(IN_PROGRESS|BEFORE|CLAIM|WORKING)'),
g as (select r.task_key, r.from_actor, r.sess, extract(epoch from (r.created_at - lag(r.created_at) over (partition by r.task_key, r.from_actor, r.sess order by r.created_at)))/60.0 as gap_min from r join c using (task_key, from_actor, sess)),
q(m) as (values (10),(20),(30),(45),(60),(90),(120),(240))
select q.m as quiet_min, (select count(*) from g where gap_min > q.m) gaps_longer, (select count(distinct (task_key,from_actor,sess)) from g where gap_min > q.m) holders_affected, (select count(*) from g where gap_min is not null) total_gaps from q order by 1;
