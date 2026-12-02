-- Isolated synthetic sender/account fixtures only. No live writes or credentials.
\set ON_ERROR_STOP 1
BEGIN;
update contributors set dossier_settings='{"general_feed_enabled":true}' where slug='shimon-haimov';
create temp table audio_target as select store_media('torat-haremez','audio','audio/ogg',211479,'הקלטת מחקר',now(),'AUDIO-149-TEST-0001') id;
select expect(not shown((select id from audio_target)), 'unproved audio is not public');
select expect(media_proof((select id from audio_target),'000000000401@c.us','audioMessage')->>'identity_basis'='verified_phone_unique','audio sender proven');
select expect(not shown((select id from audio_target)), 'proof without copy is not public');
select expect(publish((select id from audio_target),edge_path((select id from audio_target),'ogg'),211478,'audio/ogg')->>'error'='public_copy_mismatch','wrong copy size refused');
delete from storage.objects where bucket_id='media' and name=edge_path((select id from audio_target),'ogg');
select expect(publish((select id from audio_target),edge_path((select id from audio_target),'ogg'),211479,'audio/ogg')->>'ok'='true','correct copy recorded');
select expect(shown((select id from audio_target)), 'audio available to existing reader');
select expect((select media_kind='audio' from world_group_source_arrivals_v2(40,null) where id=(select id from audio_target)), 'existing reader projects audio');
select expect(media_proof((select id from audio_target),'000000000401@c.us','audioMessage')->>'ok'='true','replay is idempotent');
select expect((select count(*)=1 from group_source_public_media where update_id=(select id from audio_target)), 'one mapping only');
select expect((select count(*)=1 from storage.objects where bucket_id='submission-inbox' and id=(select substr(image_url,16)::uuid from channel_updates where id=(select id from audio_target))), 'original preserved');
update channel_update_group_proof set held_at=now() where update_id=(select id from audio_target);
select expect(not shown((select id from audio_target)), 'hold hides audio');
create temp table unknown_audio as select store_media('torat-haremez','audio','audio/ogg',211479,'מקור לא מזוהה',now(),'AUDIO-UNKNOWN-0002') id;
select expect(media_proof((select id from unknown_audio),'000000000999@c.us','audioMessage')->>'publishable'='false','unknown sender not auto-published');
select expect(not shown((select id from unknown_audio)), 'unknown source withheld');
select 'PASS audio admission, copy mismatch, idempotence, original preservation, hold and unknown sender';
ROLLBACK;
\ir ../../docs/reviews/shimon-audio149-20261128/audio-rollback.sql
select expect(md5(pg_get_functiondef('public.group_source_media_publishable_v1(uuid)'::regprocedure))='c49449c25053013ec72bca916ad716f7','exact predicate rollback');
select expect(md5(pg_get_functiondef('public.record_channel_update_group_media_proof_v1(uuid,uuid,text,text,text,boolean,text)'::regprocedure))='5e42571d754191fc022d6fedb5e90442','exact proof rollback');
select expect(md5(pg_get_functiondef('public.record_group_source_public_media_v1(uuid,text)'::regprocedure))='d99fd288966165d707eceeeb1e90c3aa','exact mapping rollback');
select 'PASS exact rollback';
