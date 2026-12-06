\set ON_ERROR_STOP on
create schema t; grant usage on schema t to public;
create function t.ok(c boolean, m text) returns void language plpgsql as $$ begin if c is distinct from true then raise exception 'ASSERT FAILED: %', m; end if; end $$;
insert into public.users values ('00000000-0000-0000-0000-0000000000a1','admin'), ('00000000-0000-0000-0000-0000000000b2','user');
insert into public.word_review_queue (id, original_text, extracted, reason, kind, source, flags) values
 ('f0a42947-1be7-42b1-baa8-6c92e2babf19','הימין נגד השמאל','הימין נגד השמאל','r1','phrase','wa-vip','{"vip_source":"יניב לוי"}'),
 ('c0aa9c54-3ccd-4d5d-a440-85d4e185f237','הימין נגד השמאל תשפז','הימין נגד השמאל תשפז','r2','phrase','wa-vip','{"vip_source":"יניב לוי"}'),
 ('00000000-0000-0000-0000-00000000d001','מילה ג','מילה ג','r3','phrase','wa-vip','{}'),
 ('00000000-0000-0000-0000-00000000d002','מילה ד','מילה ד','r4','phrase','wa-vip','{}'),
 ('00000000-0000-0000-0000-00000000d003','מילה ה','מילה ה','r5','phrase','wa-vip','{}'),
 ('00000000-0000-0000-0000-00000000d004','מילה ח','מילה ח','r8','phrase','wa-vip','{}');

-- B1: BASELINE (pre-change function): admin approves, non-admin refused
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-0000000000b2"}',false);
do $$ begin begin perform public.resolve_word_review('00000000-0000-0000-0000-00000000d003','approve'); raise exception 'ASSERT FAILED: non-admin approved'; exception when others then if sqlerrm <> 'admin only' then raise; end if; end; end $$;
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-0000000000a1"}',false);
select t.ok(public.resolve_word_review('00000000-0000-0000-0000-00000000d003','reject') = 'rejected', 'baseline admin reject');

\ir ../../docs/reviews/owner-chat-approval-bridge-20261206/01-apply.sql
\set ON_ERROR_STOP on

-- A1: console path unchanged after the refactor (admin ok, non-admin refused, actor = auth.uid)
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-0000000000b2"}',false);
do $$ begin begin perform public.resolve_word_review('00000000-0000-0000-0000-00000000d004','approve'); raise exception 'ASSERT FAILED: non-admin approved after refactor'; exception when others then if sqlerrm <> 'admin only' then raise; end if; end; end $$;
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-0000000000a1"}',false);
select t.ok(public.resolve_word_review('00000000-0000-0000-0000-00000000d004','reject') = 'rejected', 'console admin reject after refactor');
select t.ok((select decided_by from public.word_review_queue where id='00000000-0000-0000-0000-00000000d004') = '00000000-0000-0000-0000-0000000000a1', 'console actor is auth.uid');

-- C1: containment — no anon/authenticated/public execute on any new function
select t.ok(not exists (select 1 from pg_proc p where p.pronamespace='public'::regnamespace and p.proname in ('resolve_word_review_core','owner_approval_state','owner_approval_execute','owner_approval_revoke','owner_approval_status')
  and (has_function_privilege('anon',p.oid,'execute') or has_function_privilege('authenticated',p.oid,'execute') or has_function_privilege('public',p.oid,'execute'))), 'new functions closed to anon/authenticated/public');
select t.ok(has_function_privilege('service_role','public.owner_approval_execute(text,text,uuid,text,timestamptz,text)','execute'), 'service_role can execute');
set role authenticated;
do $$ begin begin perform public.resolve_word_review_core('f0a42947-1be7-42b1-baa8-6c92e2babf19','approve',null,'x'); raise exception 'ASSERT FAILED: authenticated ran core'; exception when insufficient_privilege then null; end; end $$;
do $$ begin begin perform public.owner_approval_execute(repeat('n',24),'word_review.approve','f0a42947-1be7-42b1-baa8-6c92e2babf19',repeat('0',64),now()+interval '5 min',''); raise exception 'ASSERT FAILED: authenticated ran execute'; exception when insufficient_privilege then null; end; end $$;
reset role; set role anon;
do $$ begin begin perform public.owner_approval_state('f0a42947-1be7-42b1-baa8-6c92e2babf19'); raise exception 'ASSERT FAILED: anon read state'; exception when insufficient_privilege then null; end; end $$;
reset role;

-- E1: owner approves item 1 through the ticket path, as service_role (the Edge function), with the first acceptance case
create temp table ctx as select public.owner_approval_state('f0a42947-1be7-42b1-baa8-6c92e2babf19') s;
grant all on ctx to service_role;
select t.ok((select s->>'found' from ctx) = 'true' and (select s->>'status' from ctx) = 'pending', 'state readable and pending');
select t.ok((select s->'summary'->>'vip_source' from ctx) = 'יניב לוי', 'summary is server derived');
set role service_role;
create temp table r1 as select public.owner_approval_execute('nonce-AAAAAAAAAAAAAAAAAA','word_review.approve','f0a42947-1be7-42b1-baa8-6c92e2babf19',(select s->>'hash' from ctx),now()+interval '10 min','אני מאשר') r;
reset role;
select t.ok((select r->>'status' from r1) = 'executed', 'first execution succeeds');
select t.ok((select status from public.word_review_queue where id='f0a42947-1be7-42b1-baa8-6c92e2babf19') = 'approved', 'queue item approved');
select t.ok((select decided_by from public.word_review_queue where id='f0a42947-1be7-42b1-baa8-6c92e2babf19') = 'owner-chat:nonce-AA', 'actor distinguishes the chat bridge');
select t.ok((select (r->'readback'->>'axis_words_after')::int - (r->'readback'->>'axis_words_before')::int from r1) = 1, 'statistics counter +1');
select t.ok((select (r->'readback'->>'is_verified') is not null from r1), 'readback carries the word row');
select t.ok((select count(*) from public.gematria_words where phrase='הימין נגד השמאל') = 1, 'tree word created once');
select t.ok((select evidence->>'statement_basis' from public.decision_ledger where evidence->>'nonce'='nonce-AAAAAAAAAAAAAAAAAA') = 'unverified_chat_text', 'statement stored as unverified');

-- E2: replay of the same ticket = no second effect
set role service_role;
select t.ok(public.owner_approval_execute('nonce-AAAAAAAAAAAAAAAAAA','word_review.approve','f0a42947-1be7-42b1-baa8-6c92e2babf19',(select s->>'hash' from ctx),now()+interval '10 min','again')->>'status' = 'replayed', 'replay refused');
reset role;
select t.ok((select count(*) from public.decision_ledger where decision_type='owner_chat_approval') = 1, 'one ledger row after replay');
-- a duplicate nonce inserted by any other path is stopped by the unique index
do $$ begin begin insert into public.decision_ledger(decision_type,evidence,status) values ('owner_chat_approval','{"nonce":"nonce-AAAAAAAAAAAAAAAAAA"}','executed'); raise exception 'ASSERT FAILED: duplicate nonce accepted'; exception when unique_violation then null; end; end $$;

-- F1: object changed after the ticket was issued (state hash) -> refused, nothing happens
create temp table ctx2 as select public.owner_approval_state('c0aa9c54-3ccd-4d5d-a440-85d4e185f237') s; grant all on ctx2 to service_role;
update public.word_review_queue set extracted='הימין נגד השמאל תשפז!', updated_at=now() + interval '1 second' where id='c0aa9c54-3ccd-4d5d-a440-85d4e185f237';
set role service_role;
select t.ok(public.owner_approval_execute('nonce-BBBBBBBBBBBBBBBBBB','word_review.approve','c0aa9c54-3ccd-4d5d-a440-85d4e185f237',(select s->>'hash' from ctx2),now()+interval '10 min','')->>'status' = 'state_changed', 'changed object refused');
reset role;
select t.ok((select status from public.word_review_queue where id='c0aa9c54-3ccd-4d5d-a440-85d4e185f237') = 'pending', 'changed object untouched');

-- G1: expired ticket
set role service_role;
select t.ok(public.owner_approval_execute('nonce-CCCCCCCCCCCCCCCCCC','word_review.approve','00000000-0000-0000-0000-00000000d005',repeat('0',64),now() - interval '1 second','')->>'status' = 'expired', 'expired refused');
-- H1: revoke, then execute; execute, then revoke
select t.ok(public.owner_approval_revoke('nonce-DDDDDDDDDDDDDDDDDD','word_review.approve','00000000-0000-0000-0000-00000000d005','approver')->>'status' = 'revoked', 'revoke ok');
select t.ok(public.owner_approval_revoke('nonce-DDDDDDDDDDDDDDDDDD','word_review.approve','00000000-0000-0000-0000-00000000d005','approver')->>'status' = 'revoked', 'revoke idempotent');
reset role;
create temp table ctx3 as select public.owner_approval_state('00000000-0000-0000-0000-00000000d005') s; grant all on ctx3 to service_role;
-- d005 does not exist in queue -> not found
select t.ok((select s->>'found' from ctx3) = 'false', 'unknown subject not found');
insert into public.word_review_queue (id, original_text, extracted, reason, kind, source) values ('00000000-0000-0000-0000-00000000d005','מילה ו','מילה ו','r6','phrase','wa-vip');
create temp table ctx4 as select public.owner_approval_state('00000000-0000-0000-0000-00000000d005') s; grant all on ctx4 to service_role;
set role service_role;
select t.ok(public.owner_approval_execute('nonce-DDDDDDDDDDDDDDDDDD','word_review.approve','00000000-0000-0000-0000-00000000d005',(select s->>'hash' from ctx4),now()+interval '10 min','')->>'status' = 'revoked', 'revoked ticket cannot execute');
select t.ok(public.owner_approval_execute('nonce-EEEEEEEEEEEEEEEEEE','word_review.reject','00000000-0000-0000-0000-00000000d005',(select s->>'hash' from ctx4),now()+interval '10 min','')->>'status' = 'executed', 'reject executes');
select t.ok(public.owner_approval_revoke('nonce-EEEEEEEEEEEEEEEEEE','word_review.reject','00000000-0000-0000-0000-00000000d005','approver')->>'status' = 'already_executed', 'executed ticket cannot be revoked');
-- I1: already decided object / action outside the allowlist
select t.ok(public.owner_approval_execute('nonce-FFFFFFFFFFFFFFFFFF','word_review.approve','00000000-0000-0000-0000-00000000d005',(select s->>'hash' from ctx4),now()+interval '10 min','')->>'status' = 'not_pending', 'decided object refused');
select t.ok(public.owner_approval_execute('nonce-GGGGGGGGGGGGGGGGGG','word_review.delete','00000000-0000-0000-0000-00000000d005',repeat('0',64),now()+interval '10 min','')->>'status' = 'unsupported_action', 'delete not allowlisted');
select t.ok(public.owner_approval_execute('short','word_review.approve','00000000-0000-0000-0000-00000000d005',repeat('0',64),now()+interval '10 min','')->>'status' = 'error', 'weak nonce refused');

-- ===== A2: publish+credit and relation confirm =====
reset role;
\ir ../../docs/reviews/owner-chat-approval-bridge-20261206/05-apply-a2.sql
\set ON_ERROR_STOP on
insert into public.contributors(slug, display_name) values ('yaniv-levi','יניב לוי'), ('private-y','יניב פרטי');
update public.contributors set dossier_settings = '{"visibility":"private"}' where slug='private-y';
insert into public.eng_stub values ('הימין נגד השמאל',548,776,1426),('ביאת המשיח',776,null,null),('כח במרחשון התשפז',1426,1820,null),('הימין נגד השמאל תשפז',1335,1169,1819);
insert into public.method_semantics values ('מסתתר','mistater_equals_ragil'),('מסתתר גדול','mistater_gadol_equals_ragil');
-- endpoints that are already public
insert into public.gematria_words(phrase,is_verified,is_published,visibility_tier,source,source_wp_ids) values ('ביאת המשיח',true,true,3,'יניב לוי','{}'),('כח במרחשון התשפז',true,true,3,'x','{}');
-- the approved Yaniv word from E1 is verified (engine) but not yet published
update public.gematria_words set is_verified = true where phrase = 'הימין נגד השמאל';
update public.word_review_queue set status='approved' where id='f0a42947-1be7-42b1-baa8-6c92e2babf19';
create temp table wid as select id from public.gematria_words where phrase='הימין נגד השמאל'; grant all on wid to service_role;
create temp table a1 as select public.owner_approval_state_a2('word.publish_credit',(select id from public.gematria_words where phrase='הימין נגד השמאל'),'{"credit_slug":"yaniv-levi"}') s; grant all on a1 to service_role;
select t.ok((select s->>'status' from a1)='pending', 'A2 publish eligible');
select t.ok((select s->'summary'->>'credit_to' from a1)='יניב לוי' and (select (s->'summary'->>'regular_value')::int from a1)=548, 'A2 summary server derived');
-- wrong / private contributor, and credit not named by an approved queue item
select t.ok(public.owner_approval_state_a2('word.publish_credit',(select id from public.gematria_words where phrase='הימין נגד השמאל'),'{"credit_slug":"private-y"}')->>'reason'='credit_contributor_not_public', 'A2 private contributor refused');
select t.ok(public.owner_approval_state_a2('word.publish_credit',(select id from public.gematria_words where phrase='כח במרחשון התשפז'),'{"credit_slug":"yaniv-levi"}')->>'reason'='already_published', 'A2 already published refused');
-- execute as service_role
set role service_role;
create temp table a2r as select public.owner_approval_execute_a2('nonce-A2A2A2A2A2A2A2A2','word.publish_credit',(select id from wid),'{"credit_slug":"yaniv-levi"}',(select s->>'hash' from a1),now()+interval '10 min','אני מאשר') r;
reset role;
select t.ok((select r->>'status' from a2r)='executed', 'A2 publish executed');
select t.ok((select is_published and visibility_tier=3 and source='יניב לוי' and visibility_reason='approved_by_admin' from public.gematria_words where phrase='הימין נגד השמאל'), 'A2 word public + credited');
select t.ok((select (r->'readback'->>'public_eligible')::boolean from a2r) and (select (r->'readback'->>'axis_words_after')::int >= (r->'readback'->>'axis_words_before')::int from a2r), 'A2 readback shows public eligibility');
set role service_role;
select t.ok(public.owner_approval_execute_a2('nonce-A2A2A2A2A2A2A2A2','word.publish_credit',(select id from wid),'{"credit_slug":"yaniv-levi"}',(select s->>'hash' from a1),now()+interval '10 min','')->>'status'='replayed', 'A2 replay refused');
-- tampered params: another credit slug with the old hash
select t.ok(public.owner_approval_execute_a2('nonce-A2B2B2B2B2B2B2B2','word.publish_credit',(select id from wid),'{"credit_slug":"private-y"}',(select s->>'hash' from a1),now()+interval '10 min','')->>'status' in ('not_found','not_pending','state_changed'), 'A2 tampered credit refused');
reset role;
-- relation: R1 confirm (engine mistater(a)=776=ragil(b))
create temp table rl1 as select public.owner_approval_state_a2('relation.confirm','00000000-0000-0000-0000-000000000000','{"method":"מסתתר","a":"הימין נגד השמאל","b":"ביאת המשיח","value":776}') s; grant all on rl1 to service_role;
select t.ok((select s->>'status' from rl1)='pending', 'A2 relation eligible');
set role service_role;
create temp table rl1r as select public.owner_approval_execute_a2('nonce-R1R1R1R1R1R1R1R1','relation.confirm',(select (s->>'subject')::uuid from rl1),'{"method":"מסתתר","a":"הימין נגד השמאל","b":"ביאת המשיח","value":776}',(select s->>'hash' from rl1),now()+interval '10 min','אני מאשר') r;
reset role;
select t.ok((select r->>'status' from rl1r)='executed' and (select (r->'readback'->>'findings_total_after')::int - (r->'readback'->>'findings_total_before')::int from rl1r)=1, 'A2 relation executed, findings_total +1');
select t.ok((select count(*) from public.relation_evidence where status='confirmed' and engine_verified and source='vip')=1, 'A2 relation row confirmed');
-- engine mismatch, already confirmed, endpoint not published, unsupported method
select t.ok(public.owner_approval_state_a2('relation.confirm','00000000-0000-0000-0000-000000000000','{"method":"מסתתר","a":"הימין נגד השמאל","b":"כח במרחשון התשפז","value":776}')->>'reason'='engine_mismatch_b', 'A2 engine mismatch refused');
select t.ok(public.owner_approval_state_a2('relation.confirm','00000000-0000-0000-0000-000000000000','{"method":"מסתתר","a":"הימין נגד השמאל","b":"ביאת המשיח","value":776}')->>'reason'='already_confirmed', 'A2 already confirmed refused');
select t.ok(public.owner_approval_state_a2('relation.confirm','00000000-0000-0000-0000-000000000000','{"method":"מסתתר גדול","a":"הימין נגד השמאל","b":"כח במרחשון התשפז","value":1426}')->>'status'='pending', 'A2 gadol relation eligible');
select t.ok(public.owner_approval_state_a2('relation.confirm','00000000-0000-0000-0000-000000000000','{"method":"מסתתר","a":"הימין נגד השמאל תשפז","b":"ביאת המשיח","value":1169}')->>'reason'='endpoint_not_verified_and_published', 'A2 unpublished endpoint refused');
select t.ok(public.owner_approval_state_a2('relation.confirm','00000000-0000-0000-0000-000000000000','{"method":"שורש","a":"x","b":"y","value":1}')->>'reason'='method_not_allowed', 'A2 method outside allowlist refused');
-- containment
select t.ok(not exists (select 1 from pg_proc p where p.proname in ('owner_approval_state_a2','owner_approval_execute_a2','owner_approval_revoke') and (has_function_privilege('anon',p.oid,'execute') or has_function_privilege('authenticated',p.oid,'execute') or has_function_privilege('public',p.oid,'execute'))), 'A2 functions closed to anon/authenticated/public');
set role authenticated;
do $$ begin begin perform public.owner_approval_execute_a2(repeat('n',24),'word.publish_credit','00000000-0000-0000-0000-000000000000','{}',repeat('0',64),now()+interval '5 min',''); raise exception 'ASSERT FAILED: authenticated ran A2'; exception when insufficient_privilege then null; end; end $$;
reset role;

-- J1: rate limit (10 executed per hour)
reset role;
insert into public.decision_ledger(decision_type, evidence, status, human_decision) select 'owner_chat_approval', jsonb_build_object('nonce','bulk-nonce-0000000'||g), 'executed','approve' from generate_series(1,19) g;
insert into public.word_review_queue (id, original_text, extracted, reason, kind, source) values ('00000000-0000-0000-0000-00000000d006','מילה ז','מילה ז','r7','phrase','wa-vip');
create temp table ctx5 as select public.owner_approval_state('00000000-0000-0000-0000-00000000d006') s; grant all on ctx5 to service_role;
set role service_role;
select t.ok(public.owner_approval_execute('nonce-HHHHHHHHHHHHHHHHHH','word_review.approve','00000000-0000-0000-0000-00000000d006',(select s->>'hash' from ctx5),now()+interval '10 min','')->>'status' = 'rate_limited', 'rate limit holds');
select t.ok(public.owner_approval_status('nonce-AAAAAAAAAAAAAAAAAA')->>'state' = 'executed' and public.owner_approval_status('nonce-ZZZZZZZZZZZZZZZZZZ')->>'state' = 'open', 'status reader');
reset role;
-- K1: the ledger is not readable by anon/authenticated (RLS, no policies)
set role authenticated; do $$ begin begin perform 1 from public.decision_ledger; raise exception 'ASSERT FAILED: authenticated read ledger'; exception when insufficient_privilege then null; end; end $$; reset role;
select 'ALL_SQL_ASSERTIONS_PASSED' as result;
