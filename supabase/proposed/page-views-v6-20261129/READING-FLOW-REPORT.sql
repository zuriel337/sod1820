-- Internal report. Uses the shared analytics_cache with the approved producer.
\if :{?agent_sessions}
\else
\set agent_sessions '[]'
\endif
select clean_classification, source, intents, attributed_arrivals
from jsonb_to_recordset(public.fn_ti_reading_flow_2029(:'from'::date, :'to'::date, :'agent_sessions'::jsonb))
  as report(clean_classification text, source text, intents bigint, attributed_arrivals bigint)
order by 1,2;
