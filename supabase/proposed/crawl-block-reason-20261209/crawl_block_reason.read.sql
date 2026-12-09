-- READ ONLY. Block reasons by category over a window; rows before the reason column existed (reason = '') are reported as unattributed, not dropped.
select reason,
       case when reason = '' then 'unattributed (before reason logging, or reduced without a reason)' else reason end as label,
       case when bot in ('Googlebot','Bingbot','Meta','Applebot','Yandex') then bot else 'other' end as bot_group,
       sum(hits) filter (where blocked) as blocked_hits,
       sum(hits) as all_hits
from public.crawl_daily
where day >= current_date - 14
group by 1,2,3
order by blocked_hits desc nulls last, all_hits desc;
