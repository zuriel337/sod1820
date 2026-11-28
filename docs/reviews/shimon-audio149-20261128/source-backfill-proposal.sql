-- REVIEW ONLY. Separate production approval required. No direct identity/status/proof assignment.
-- Sender evidence must be rechecked by existing verified recovery, not copied from this file.
BEGIN;
DO $$
DECLARE n integer;
BEGIN
 IF (SELECT md5(row_to_json(c)::text) FROM public.channel_updates c WHERE id='ec78f637-2250-465f-86de-9bfb06ee7faf') IS DISTINCT FROM 'e078a15682d81ad5d4069dbf8fe9ed4d' THEN RAISE EXCEPTION 'source preimage drift'; END IF;
 IF (SELECT md5(row_to_json(v)::text) FROM public.video_transcripts v WHERE id=149) IS DISTINCT FROM 'dc3f66194c48824f04dfaca9ae3fdd03' THEN RAISE EXCEPTION 'draft preimage drift'; END IF;
 IF EXISTS (SELECT 1 FROM public.channel_update_group_proof WHERE update_id='ec78f637-2250-465f-86de-9bfb06ee7faf') OR EXISTS (SELECT 1 FROM public.group_source_public_media WHERE update_id='ec78f637-2250-465f-86de-9bfb06ee7faf') THEN RAISE EXCEPTION 'existing proof/mapping requires re-review'; END IF;
 UPDATE public.channel_updates c SET group_source_intake_public=true
 WHERE id='ec78f637-2250-465f-86de-9bfb06ee7faf'
 AND status='private' AND contributor_id IS NULL AND group_source_intake_public=false
 AND channel='torat-haremez' AND ext_msg_id='AC7857CB29577B96C9AD12D79484CE51'
 AND created_at='2026-11-17T06:34:38Z'::timestamptz AND expires_at IS NULL
 AND md5(row_to_json(c)::text)='e078a15682d81ad5d4069dbf8fe9ed4d';
 GET DIAGNOSTICS n=ROW_COUNT;
 IF n<>1 THEN RAISE EXCEPTION 'expected exactly one source, got %',n; END IF;
END $$;
SELECT id,group_source_intake_public,md5(row_to_json(c)::text) AS receipt_hash FROM public.channel_updates c WHERE id='ec78f637-2250-465f-86de-9bfb06ee7faf';
COMMIT;
-- Save the receipt. Before recovery, rollback is the inverse marker update guarded by that exact receipt hash.
-- After recovery, capture new preimage and use an exact-source hold/marker rollback under review;
-- retain proofs, mapping and original. Do not run schema rollback with audio consumers.
