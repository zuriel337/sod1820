-- Read-only. Run from the dashboard SQL editor for project znxijmnxtwsiqojperhj.
select to_regclass('public.events') as events,
       to_regclass('public.persons') as persons,
       to_regprocedure('public.ingest_event(text,text,text,text,text,text,text,text,text,text,smallint,jsonb,jsonb,boolean)') as ingest_event;
