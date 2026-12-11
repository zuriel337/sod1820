-- All identities here are local fixtures. The canonical ELS core and Torah stream are real.
select test_expect(els_publish_truth_gate_v1('אליהו','torah',1820,'back',37550,'0b022e8eef6f9c16',true)='MATCH','אליהו');
select test_expect(els_publish_truth_gate_v1('תורה קדשה','torah',10065,'fwd',50890,'0b022e8eef6f9c16',true)='MATCH','תורה קדשה');
-- Same API names, two generations of callers. Old flags never consent to the library.
begin;
set local role authenticated;
set local request.jwt.claim.sub='00000000-0000-0000-0000-000000000001';
select save_els_matrix('אליהו',p_public=>true,p_skip=>1820,p_direction=>'back',p_start_index=>37550) as page_id \gset
select test_expect(save_els_matrix('אליהו',p_public=>true,p_skip=>1820,p_direction=>'back',p_start_index=>37550)=:'page_id','old retry');
select test_expect((select status='draft' and visibility='public' and self_published and not auto_published and library_published_at is null from els_records where id=:'page_id'),'old save is page only');
select save_els_matrix('תורה קדשה',p_public=>false,p_skip=>10065,p_direction=>'fwd',p_start_index=>50890) as owned \gset
select test_expect(self_publish_matrix(:'owned',true)->>'status'='draft','old publication is page only');
select test_expect(self_publish_matrix(:'owned',true,'{"central_library":"v2"}')->>'error'='invalid_library_consent','unknown version');
select test_expect(self_publish_matrix(:'owned',true,'{"central_library":"v1","extra":1}')->>'error'='invalid_library_consent','exact object only');
do $$begin
  perform save_els_matrix('אליהו',p_library_consent=>'{}',p_public=>true);
  raise exception 'malformed consent accepted';
exception when check_violation then if sqlerrm<>'invalid_library_consent' then raise; end if; end$$;
do $$begin
  perform save_els_matrix('אליהו',p_library_consent=>'{"central_library":"v1"}',p_public=>false);
  raise exception 'inconsistent consent accepted';
exception when check_violation then if sqlerrm<>'invalid_library_consent' then raise; end if; end$$;
select test_expect(not exists(select from els_records where auto_published or library_published_at is not null),'no implicit promotion');
select test_expect(self_publish_matrix(:'owned',true,'{"central_library":"v1"}')->>'status'='published','fresh consent on existing page');
select test_expect(self_publish_matrix(:'owned',false)->>'visibility'='private','old client can withdraw');
select test_expect(self_publish_matrix(:'owned',true)->>'status'='draft','old replay cannot republish to library');
reset role;
select test_expect(not exists(select from test_broadcasts),'no broadcast on either path');
select test_expect(not has_function_privilege('anon','public.save_els_matrix(text,jsonb,text,int,text,jsonb,text,text,text,boolean,text,text,text,int,jsonb)','EXECUTE') and not has_function_privilege('anon','public.self_publish_matrix(uuid,boolean,jsonb)','EXECUTE'),'new signatures not anonymous');
-- A page-only record cannot be promoted from an administrative suggestion.
set local role authenticated;
set local request.jwt.claim.sub='00000000-0000-0000-0000-000000000003';
select set_config('test.page_id', :'page_id',true);
do $$begin
  perform moderate_els_matrix(current_setting('test.page_id')::uuid,'published');
  raise exception 'page flag mistaken for owner request';
exception when check_violation then if sqlerrm<>'owner_library_request_required' then raise; end if; end$$;
set local request.jwt.claim.sub='00000000-0000-0000-0000-000000000001';
select test_expect(request_els_library_review(:'page_id',true)->>'status'='pending','old explicit request stays queued');
set local request.jwt.claim.sub='00000000-0000-0000-0000-000000000003';
select moderate_els_matrix(:'page_id','published');
reset role;
select test_expect((select status='published' and not auto_published from els_records where id=:'page_id'),'manual review with owner request preserved');
rollback;
begin;
set local role authenticated;
set local request.jwt.claim.sub='00000000-0000-0000-0000-000000000001';
select save_els_matrix('אליהו',p_skip=>1820,p_direction=>'back',p_start_index=>37550) as priv \gset
select test_expect((select visibility='private' and not self_published from els_records where id=:'priv'),'omitted choice');
select test_expect((self_publish_matrix(:'priv')->>'ok')='false','no implicit self publication');
select save_els_matrix('תורה קדשה',p_public=>null,p_skip=>10065,p_direction=>'fwd',p_start_index=>50890) as other \gset
select test_expect((select visibility='private' from els_records where id=:'other'),'null opt-in');
do $$begin
  perform save_els_matrix('אליהו',p_public=>true,p_library_consent=>'{"central_library":"v1"}'::jsonb,p_skip=>1820,p_direction=>'back',p_start_index=>37551);
  raise exception 'shifted coordinates were accepted';
exception when check_violation then if sqlerrm not like 'els_publish_gate:%' then raise; end if; end$$;
select save_els_matrix('תורה קדשה',p_public=>true,p_library_consent=>'{"central_library":"v1"}'::jsonb,p_skip=>10065,p_direction=>'fwd',p_start_index=>50890,p_positions=>'{"shapeUrl":"1"}') as pub \gset
select test_expect((select status='published' and visibility='public' and self_published and auto_published
  and author_name='Member A' and library_published_at is not null from els_records where id=:'pub'),'auto + credit');
select test_expect(save_els_matrix('תורהקדשה',p_public=>true,p_library_consent=>'{"central_library":"v1"}'::jsonb,p_skip=>10065,p_direction=>'fwd',p_start_index=>50890,
  p_positions=>'{"shapeUrl":"2","variantOf":"original","mediaVariants":{"mini":"3"}}')=:'pub','retry with new rendering and variant');
select test_expect(self_publish_matrix(:'other',true,'{"central_library":"v1"}'::jsonb)->>'error'='already_in_library','duplicate private copy stays private');
set local request.jwt.claim.sub='00000000-0000-0000-0000-000000000002';
select test_expect(not exists(select 1 from els_records where id=:'priv'),'other member cannot read private');
select test_expect(self_publish_matrix(:'priv',true,'{"central_library":"v1"}'::jsonb)->>'error'='not_owner','cannot publish another account');
select test_expect(save_els_matrix('תורה קדשה',p_public=>true,p_library_consent=>'{"central_library":"v1"}'::jsonb,p_skip=>10065,p_direction=>'fwd',p_start_index=>50890)<>:'pub','distinct author');
do $$begin
  perform moderate_els_matrix(gen_random_uuid(),'hidden');
  raise exception 'member hid a record';
exception when raise_exception then if sqlerrm<>'not authorized' then raise; end if; end$$;
set local request.jwt.claim.sub='00000000-0000-0000-0000-000000000001';
select test_expect(self_publish_matrix(:'priv',true,'{"central_library":"v1"}'::jsonb)->>'status'='published','owner opts in');
set local role anon;
set local request.jwt.claim.sub='';
select test_expect((select count(*)=2 from els_records where id in (:'pub',:'priv',:'other') and status='published' and visibility='public' and not home_hidden),'latest');
reset role;
select test_expect(not exists(select from test_broadcasts),'no automatic announcements');
set local role authenticated;
set local request.jwt.claim.sub='00000000-0000-0000-0000-000000000003';
select moderate_els_matrix(:'pub','hidden');
set local request.jwt.claim.sub='00000000-0000-0000-0000-000000000001';
select test_expect(self_publish_matrix(:'pub',true,'{"central_library":"v1"}'::jsonb)->>'error'='withheld','no owner override');
do $$begin
  perform save_els_matrix('תורה קדשה',p_public=>true,p_library_consent=>'{"central_library":"v1"}'::jsonb,p_skip=>10065,p_direction=>'fwd',p_start_index=>50890);
  raise exception 'hidden row resurfaced';
exception when check_violation then if sqlerrm<>'els_withheld' then raise; end if; end$$;
select test_expect(self_publish_matrix(:'priv',false)->>'visibility'='private','owner withdraws');
set local role anon;
set local request.jwt.claim.sub='';
select test_expect(not exists(select from els_records where id in (:'pub',:'priv',:'other')),'direct read closed');
reset role;
update els_records set corpus_id='stale' where id=:'priv';
set local role authenticated;
set local request.jwt.claim.sub='00000000-0000-0000-0000-000000000001';
do $$begin
  perform self_publish_matrix((select id from els_records where corpus_id='stale'),true,'{"central_library":"v1"}'::jsonb);
  raise exception 'wrong corpus opened';
exception when check_violation then if sqlerrm not like 'els_publish_gate:%' then raise; end if; end$$;
rollback;
