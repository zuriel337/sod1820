-- Non-destructive rollback (needs its own approval). Nothing is deleted; history stays.
do $rb$ begin
  update public.gematria_words set is_published = false, visibility_reason = 'rejected_by_admin', visibility_changed_at = now() where phrase in ('הימין נגד השמאל','הימין נגד השמאל תשפז') and vip_source = 'יניב לוי';
  update public.relation_evidence set status = 'rejected', rejection_reason = 'rollback of yaniv-direct-entry-20261206', updated_at = now()
   where source = 'vip' and note like '%אושר ע״י בעל האתר 6.12.2026%' and a_phrase in ('הימין נגד השמאל','חשך ואור','יעקב ועשו','המשיח יתגלה');
  update public.word_review_queue set status = 'pending', decided_by = null, decided_at = null where id in ('f0a42947-1be7-42b1-baa8-6c92e2babf19','c0aa9c54-3ccd-4d5d-a440-85d4e185f237') and decided_by = 'zuriel-approved-sql-337-20261206';
end $rb$;
