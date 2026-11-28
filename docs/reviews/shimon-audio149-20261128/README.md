# Draft 149 public audio connection — branch only

User declaration (2026-11-28): this recording is public research material. Prepare the existing public-media connection on a branch; merge and deployment need separate approval. This supersedes the earlier request for private playback, but does not publish the automatic transcript.

## Exact original and current gates

- Transcript: `video_transcripts.id=149`, `status=draft`, automatic `whisper-1` output.
- Source: `ec78f637-2250-465f-86de-9bfb06ee7faf`.
- Original Storage object: `0918a412-d77a-47a6-aa1d-39caf0151a83`.
- Private source reference: `storage-object:0918a412-d77a-47a6-aa1d-39caf0151a83`.
- MIME `audio/ogg`, 211479 bytes, SHA-256 `5b454ad93b4f6c7a6bec02f0e6a4f2d39963461c742fada7b468b90de69ccfd6` (server byte inspection receipt, not browser listening).
- First uncertain segment: **1.48–17.74 seconds**. No words newly deciphered.
- Current live readback: source `private`, contributor NULL, intake marker false, no group proof, no `group_source_public_media` row. There is no verified public playback URL for this source.

The declaration authorizes public use; it is not a provider sender/account proof. Do not invent a sender, attach the source by credit, or bypass `verified_phone_unique`. Exact provider-envelope recovery remains necessary for this existing group path. The requested page cannot yet pass anonymous mobile acceptance.

## Branch changes

1. Extend the existing verified, targeted recovery route to plain Ogg audio only when recovering an existing non-reply source. Ordinary ingestion still does not admit audio to the group publication path.
2. Require `verifyCopy=true`, valid Ogg bytes, and the existing server publication proof before uploading. Reuse deterministic public paths, `upsert:false`, SHA/size/MIME comparison, and the existing public mapping recorder. Keep the private original intact.
3. Project server-admitted audio through the existing `GroupSourceMedia` native audio player; keep private/signed URLs rejected. No new player/store, no transcript exposure, no hard-coded source admission list.
4. `audio-proposal.sql` extends the existing proof/mapping functions and checks to `audio/ogg`. It preserves identity, editorial, hold, text and publication gates. Exact live function/constraint guards are included. It is NOT a migration and has NOT been applied. The current public reader delegates admission to these existing functions and does not need a replacement reader.

## Release sequence and rollback

This is **not release-ready**. Before proposing an exact production action:

1. Resolve the exact sender/account envelope for this source through existing recovery; compare source time and message ID. If unavailable, keep the target blocked and present a separate editorial-publication proposal rather than counterfeit a group proof.
2. Recheck current ownership, main, function/constraint guards and source/transcript preimages. Rehearse the SQL proposal and rollback in isolated PostgreSQL; this rehearsal has not run yet.
3. Obtain separate approval for the exact SQL/Edge/frontend release and this one-source backfill. No blanket intake/status or identity updates.
4. Perform the existing verified recovery and compare the complete public copy against the original byte SHA above. Read back the proof, mapping and original; transcript 149 must remain draft with unchanged content.
5. As an anonymous mobile visitor, open the actual public source and verify audio MIME, metadata/duration, loading, play/pause, seeking to **1.48**, and playback through **17.74**. Verify the original recording (not a synthetic fixture), source/credit, absence of draft transcript, and no private URL. Only then return a working direct link. None of this live playback acceptance is claimed by this branch.

Rollback: stop the exact recovery, restore Edge/frontend revisions if released. Restore SQL with `audio-rollback.sql` only after its zero-audio-consumer guard passes; never delete raw sources or populated mappings to force rollback. Any publication rollback needs a separately reviewed exact receipt and consumer check. No live change currently needs rollback.

## Validation

Focused routing, copy-proof, private-URL rejection and existing source projection tests: 24 passed. Final `npm run build` including shell budget passed. These are implementation checks, not an audio listening receipt or public mobile acceptance. SQL proposal is unexecuted.

Base: `3d84f1fa97829c65c8bb425e7b6f1aa60811ecd8`.
