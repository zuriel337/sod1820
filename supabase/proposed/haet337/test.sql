-- Isolated PostgreSQL only. No live test traffic. psql -v ON_ERROR_STOP=1
begin;
set local plpgsql.check_asserts=on;
do $$ begin
 if current_database()<>'haet337_test' then raise exception 'isolated fixture only'; end if;
end $$;
set local role anon;
do $$ begin
 begin perform public.sys_haet_notice_v1(gen_random_uuid(),gen_random_uuid(),'create',null,'{}'); raise exception 'guest admitted';
 exception when insufficient_privilege then null; end;
end $$;
set local role authenticated;
do $$ begin
 begin perform public.sys_haet_notice_v1(gen_random_uuid(),gen_random_uuid(),'create',null,'{}'); raise exception 'member admitted';
 exception when insufficient_privilege then null; end;
end $$;
reset role;
insert into channel_updates(id,channel,text) values('00000000-0000-4000-8000-000000000002','site-news','unrelated');
insert into channel_updates(channel,text,expires_at) values('site-news','expired',now()-interval '1 hour');
set local role service_role;
do $$
declare
 n uuid:='00000000-0000-4000-8000-000000000001'; a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid();
 c uuid:=gen_random_uuid(); d uuid:=gen_random_uuid(); r jsonb; x jsonb; until_at timestamptz;
 patch jsonb:='{"text":"עדכון בדיקה","priority":80,"hours":48,"link":"/number/1237"}';
begin
 r:=public.sys_haet_notice_v1(a,n,'create',null,patch);
 until_at:=(r->>'expires_at')::timestamptz;
 assert (r->>'priority')::int=80 and abs(extract(epoch from until_at-clock_timestamp())-172800)<5;
 assert public.sys_haet_notice_v1(a,n,'create',null,patch)->>'replayed'='true';
 begin perform public.sys_haet_notice_v1(a,n,'create',null,patch-'priority'); raise exception 'miss';
 exception when others then assert sqlerrm='request_conflict'; end;
 begin perform public.sys_haet_notice_v1(gen_random_uuid(),gen_random_uuid(),'create',null,patch); raise exception 'miss';
 exception when others then assert sqlerrm='duplicate_notice'; end;
 begin perform public.sys_haet_notice_v1(gen_random_uuid(),'00000000-0000-4000-8000-000000000002','remove',a,'{}'); raise exception 'miss';
 exception when others then assert sqlerrm='not_owned_or_stale'; end;
 foreach x in array array['{"priority":101}','{"priority":-1}','{"text":"<script>"}','{"link":"https://example.org"}','{"link":"/post/test?token=q"}','{"text":null}','{"channel":"main"}','{"hours":24}','{}']::jsonb[] loop
  begin perform public.sys_haet_notice_v1(gen_random_uuid(),n,'edit',a,x); raise exception 'miss';
  exception when others then assert sqlerrm in ('invalid_priority','invalid_text','invalid_link','invalid_fields'); end;
 end loop;
 begin perform public.sys_haet_notice_v1(gen_random_uuid(),n,'extend',a,'{"hours":72}'); raise exception 'miss';
 exception when others then assert sqlerrm='invalid_duration'; end;
 r:=public.sys_haet_notice_v1(b,n,'edit',a,'{"text":"עריכה","priority":99,"link":null}');
 assert (select text='עריכה' and priority=99 and link_url is null and expires_at=until_at from channel_updates where id=n);
 begin perform public.sys_haet_notice_v1(gen_random_uuid(),n,'extend',a,'{"hours":24}'); raise exception 'miss';
 exception when others then assert sqlerrm='not_owned_or_stale'; end;
 r:=public.sys_haet_notice_v1(c,n,'extend',b,'{"hours":24}');
 assert (r->>'expires_at')::timestamptz=until_at+interval '24 hours';
 assert public.sys_haet_notice_v1(c,n,'extend',b,'{"hours":24}')->>'replayed'='true';
 r:=public.sys_haet_notice_v1(d,n,'remove',c,'{}');
 assert r->>'status'='hidden';
 assert (select count(*)=4 from work_log where topic='337 HAET_NOTICE_V1 '||n::text and dispatch_state is null and dispatch_kind is null);
 assert (select what_we_did::jsonb#>>'{before,text}'='עדכון בדיקה' and what_we_did::jsonb#>>'{after,text}'='עריכה' from work_log where id=b);
 assert (select text='עריכה' and status='hidden' from channel_updates where id=n);
 assert public.sys_haet_notice_v1(a,n,'create',null,patch)->>'replayed'='true';
 begin perform public.sys_haet_notice_v1(gen_random_uuid(),n,'edit',d,'{"priority":20}'); raise exception 'miss';
 exception when others then assert sqlerrm='not_owned_or_stale'; end;
 r:=public.sys_haet_notice_v1(gen_random_uuid(),gen_random_uuid(),'create',null,'{"text":"week","hours":168}');
 assert abs(extract(epoch from (r->>'expires_at')::timestamptz-clock_timestamp())-604800)<5;
 r:=public.sys_haet_notice_v1(gen_random_uuid(),gen_random_uuid(),'create',null,'{"text":"permanent","hours":null}');
 assert r->>'expires_at' is null;
end $$;
set local role anon;
do $$ begin
 assert (select count(*)=0 from channel_updates where text in ('expired','עריכה'));
 assert (select count(*)=2 from channel_updates where text in ('week','permanent'));
 begin perform 1 from work_log; raise exception 'audit exposed';
 exception when insufficient_privilege then null; end;
end $$;
reset role;
create function pg_temp.block_receipt() returns trigger language plpgsql as $$begin raise exception 'log failure';end$$;
create trigger block_receipt before insert on work_log for each row execute function pg_temp.block_receipt();
set local role service_role;
do $$ begin
 begin perform public.sys_haet_notice_v1(gen_random_uuid(),gen_random_uuid(),'create',null,'{"text":"atomic","hours":24}');raise exception 'miss';
 exception when others then assert sqlerrm='log failure'; end;
 assert not exists(select from channel_updates where text='atomic');
end $$;
rollback;
