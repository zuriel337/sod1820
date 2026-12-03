// Report-mode experiment for the ownership lease (337, 3.12.2026): measure BEFORE the times are fixed in the law. Two instruments, both read-only:
//   1. LEASE_EXPERIMENT_QUERY — over the last 30 days of work_log, the gaps between consecutive rows of one holder, and what a given ttl (+30 min grace) WOULD have lapsed.
//      It sees the log signal only; a push to the branch also renews, so it OVERSTATES lapses (a holder that pushed but did not write a row is counted as silent).
//   2. summarizeShadow — the per-decision lines the gate keeps locally in shadow mode (closure-gate.lease=shadow): how often the lease would have changed a verdict, and how often a claim was UNKNOWN.
// Neither writes anything and neither changes a decision.
export const LEASE_EXPERIMENT_QUERY = `-- READ ONLY. Lease experiment (log signal only; a push also renews, so lapses are overstated). Change the values in t(h) to test other ttl hours; grace is fixed at 30 minutes.
with r as (select task_key, from_actor, created_at, status from public.work_log where archived = false and superseded_by_id is null and created_at > now() - interval '30 days' and task_key is not null),
c as (select distinct task_key, from_actor from r where status ~* '(^|[^A-Za-z_])(IN_PROGRESS|BEFORE|CLAIM|WORKING)'),
g as (select r.task_key, r.from_actor, r.created_at, r.status, extract(epoch from (r.created_at - lag(r.created_at) over (partition by r.task_key, r.from_actor order by r.created_at)))/3600.0 as gap_h from r join c using (task_key, from_actor)),
holders as (select task_key, from_actor, max(created_at) last_at, bool_or(status ~* 'AFTER.*(SCOPE_RELEASED|OWNERSHIP_RELEASED)|COMPLETED|CLOSED|AFTER_DONE|WITHDRAWN') closed, count(*) n from g group by 1,2),
t(h) as (values (2),(3),(4),(6),(8),(12),(24))
select t.h as ttl_h,
  (select count(*) from holders) holders,
  (select count(*) from g where gap_h is not null) gaps,
  (select count(*) from g where gap_h > t.h + 0.5) gaps_over_ttl_plus_30m,
  (select count(distinct (task_key, from_actor)) from g where gap_h > t.h + 0.5) holders_that_resumed_after_a_lapse,
  (select count(*) from holders where not closed and now() - last_at > make_interval(hours => t.h) + interval '30 minutes') open_holders_lapsed_now,
  (select count(*) from holders where not closed) open_holders,
  (select round((percentile_cont(0.5) within group (order by gap_h))::numeric,2) from g where gap_h is not null) gap_p50_h,
  (select round((percentile_cont(0.9) within group (order by gap_h))::numeric,2) from g where gap_h is not null) gap_p90_h,
  (select round((percentile_cont(0.99) within group (order by gap_h))::numeric,2) from g where gap_h is not null) gap_p99_h,
  (select round(max(gap_h)::numeric,1) from g) gap_max_h
from t order by 1;`;

// Lines of lease-shadow.jsonl -> the figures that decide whether the times hold.
export function summarizeShadow(lines) {
  const recs = lines.map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
  const by = {}; for (const r of recs) if (r.differs) { const k = `${r.actual}→${r.shadow}`; by[k] = (by[k] || 0) + 1; }
  return { decisions: recs.length, differs: recs.filter(r => r.differs).length, byChange: by, withUnknown: recs.filter(r => r.unknownClaims > 0).length, withTakeover: recs.filter(r => r.lapsedTaken > 0).length,
    settings: [...new Set(recs.map(r => `${r.ttlHours}h+${r.graceMinutes}m`))] };
}
