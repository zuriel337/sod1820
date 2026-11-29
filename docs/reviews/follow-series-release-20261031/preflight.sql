-- READ ONLY. Re-run immediately before any separately authorized live apply.
with expected(name,signature,expected_md5) as (values
    ('canonical_follow_topic','public.canonical_follow_topic(text)','536e29febf235d1bc9f4157b337ac51a'),
    ('follow_topic_aliases','public.follow_topic_aliases(text)','3b207f3b0a2e9e1049ce7487275c76f0'),
    ('canonical_follow_subject','public.canonical_follow_subject(text,text)','a187331b0370bbd97b9985d8320d6fb1'),
    ('notify_on_post_publish','public.notify_on_post_publish()','a680e77bf85a506588de457819b139be'),
    ('resolve_topics','public.resolve_topics(text,text)','2f34eb18e00a050d3931c37b25f8847d'),
    ('dispatch','public.dispatch(text,text,text,text,text,text,text,uuid)','c2bf5b273b5ef4644997786a95835553'),
    ('watch_toggle','public.watch_toggle(text,text,boolean,text)','807aaccbb3b7f8d8ed412eb0b3dbea3e')
), functions as (select *,md5(pg_get_functiondef(to_regprocedure(signature))) as actual_md5 from expected)
select jsonb_build_object(
  'function_preimages_match',(select bool_and(coalesce(actual_md5=expected_md5,false)) from functions),
  'functions',(select jsonb_agg(jsonb_build_object('name',name,'expected',expected_md5,'actual',actual_md5)) from functions),
  'trigger_matches',exists(select 1 from pg_trigger where tgrelid='public.posts'::regclass and tgname='trg_posts_notify' and pg_get_triggerdef(oid)='CREATE TRIGGER trg_posts_notify AFTER INSERT ON public.posts FOR EACH ROW EXECUTE FUNCTION notify_on_post_publish()'),
  'helper_absent',to_regprocedure('public.post_content_series_keys_v1(text[],text[],text,bigint)') is null,
  'series_not_yet_admitted',public.canonical_follow_subject('series','dimension-five')='',
  'migration_history_absent',not exists(select 1 from supabase_migrations.schema_migrations where version='20261129235900'),
  'server_version',current_setting('server_version'),
  'candidate_sha256','5c762893a39a70d12d2d67f15facf6eac4c404de4ab53f16a62172f1b0b3db0a'
) as follow_series_preflight;
