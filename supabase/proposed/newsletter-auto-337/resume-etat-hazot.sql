-- Exact owner-authorized campaign. Run only after approved deployment and server-side quota preflight.
-- One-time continuation, idempotent. Never inserts recipients, resets delivery states or calls a provider.
begin;
do $approved$
declare
 k constant text:='etat-hazot-20261212-1a26c091';
 title constant text:='העת הזאת | הממשלה ה־38, רמזי תשפ״ז ועדכון מהמערכת';
 owner_id uuid; content text; control record; n integer; done integer; resumable integer;
begin
 select id into strict owner_id from public.users where role='admin';
 select substring(what_we_did from strpos(what_we_did,'<table')) into strict content from public.work_log where id='7a0a871f-0a49-4388-96b8-4f39ae95180f';
 if encode(sha256(convert_to(content,'UTF8')),'hex') is distinct from 'af9c45f6fd45162aead328ce5cb468578c48b3768a289fd62dd5ab2a2917298f' then raise exception 'approved body mismatch'; end if;
 select id,status,error,auto_payload into strict control from public.newsletter_sends where campaign=k and email='~campaign-lock' for update;
 if control.error is distinct from 'h:3632b234a3959d5e;n:375;s:1;c:3065' then raise exception 'snapshot fingerprint mismatch'; end if;
 if control.auto_payload=jsonb_build_object('subject',title,'html',content,'source',null,'purpose','general','owner',owner_id) then return; end if;
 if control.auto_payload is not null or control.status<>'released' then raise exception 'campaign already owned or in flight'; end if;
 select count(*),count(*) filter(where sent_at is not null or status in ('sent','opened','clicked')),
 count(*) filter(where sent_at is null and (status='planned' or (status='failed' and error like 'not_sent:attempt:1:%')))
 into n,done,resumable from public.newsletter_sends where campaign=k and email<>'~campaign-lock';
 if done=375 and n=375 then return; end if;
 if n<>375 or done<>204 or resumable<>171 then raise exception 'snapshot progressed; re-audit before first activation'; end if;
 update public.newsletter_sends set auto_payload=jsonb_build_object('subject',title,'html',content,'source',null,'purpose','general','owner',owner_id)
 where id=control.id;
end $approved$;
commit;
