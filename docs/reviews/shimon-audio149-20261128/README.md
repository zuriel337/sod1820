# Audio 149 and subsequent public-group audio — PR #1593, branch only

Updated 2026-11-29 (Asia/Jerusalem). Public-material decision already given. Merge, live product SQL, publication backfill and deployment remain separately gated. No original, transcript or live product row was changed.

## Authority and attribution

- **writer_material_home_law v7 ACTIVE**, §§43,44(1–5),47: existing intake; exact provider ID/group/time; unique server sender/account proof; separate human publication gate; admission is not research verification. §§20,21,23,26 preserve raw sources and separate interpretation/coverage/publication.
- **publishing_conventions**, dated addendum **“זהות פרסום ושיחה מיובאת · 13.11.2026”, bullets 1–3** (no global version field): existing server-proven system publisher `sod1820` may publish edited/imported material with separately evidenced content credit, without binding an unproved sender to an account. The **system post protocol v1, 7.9.2026 §4** also separates source/writer/editor/approval. This is an editorial fallback, not permission to fabricate a group proof. It is unnecessary for 149 because the original sender was recovered.
- v7 §§45–46 concern automatic **Community threads**, starting 2026-11-24T18:52:39Z, not historical World backfill. Audio 149 predates that window; its one-source backfill is scoped by the user's explicit publication instruction. No Community backfill is proposed.
- **video_transcription_law v3 ACTIVE**, §§1–2: the automatic transcript remains a source witness/draft, not a verified finding. No new STT call or transcript publication.

## Exact recovered evidence

Transcript `video_transcripts.id=149`, automatic `whisper-1`, status `draft`.
Source `ec78f637-2250-465f-86de-9bfb06ee7faf`; provider message `AC7857CB29577B96C9AD12D79484CE51`; source group `torat-haremez`; timestamp `2026-11-17T06:34:38Z`.
Existing server `wa_admin/getMessage` returned HTTP 200. Exact message ID, configured group, timestamp, incoming direction and unchanged/not-deleted flags all matched. Sender/account matching returned exactly one existing contributor: `shimon-haimov`, `c0459430-6ba0-44a9-b1be-b5952344e74d`. Research credit remains a separate field: שמעון חיימוב. No attribution by credit/name.

The original was downloaded for local acceptance only. Private Storage original `0918a412-d77a-47a6-aa1d-39caf0151a83` is untouched. Ogg: **211479 bytes**, duration **97.6665s**, SHA-256 **5b454ad93b4f6c7a6bec02f0e6a4f2d39963461c742fada7b468b90de69ccfd6**, matching the original server receipt. No provider URL, group JID or sender phone is included here.

Fresh unchanged full-row hashes using `md5(row_to_json(row)::text)`: source `e078a15682d81ad5d4069dbf8fe9ed4d`; draft `dc3f66194c48824f04dfaca9ae3fdd03`. Live source still private, contributor NULL, intake marker false, no proof/mapping. No working live public URL is claimed.

## Implementation

Existing intake now routes **plain incoming Ogg audio**, including the next new eligible message, through the existing media proof, deterministic public copy and mapping recorder. Replies, outgoing messages, unknown sender, disabled editorial approval, held sources and other existing gates are retained. Audio requires verified copy comparison, matching Ogg signature/MIME/extension and `verifyCopy=true`. No new publisher, player, admission list or store.

The current World group reader projects audio to its existing native player. Private and signed URLs remain rejected. `audio-proposal.sql` extends current function/constraint types with drift guards. `audio-rollback.sql` restores exact live function definitions and refuses audio consumers. Neither was applied live. `source-backfill-proposal.sql` prepares only the exact source intake marker under source/draft guards; the existing server recovery must write any identity/proof/copy from current provider evidence.

## Acceptance actually performed

- 24 focused tests; 17 recovery/privacy regressions: passed.
- Production build and shell budget: passed (no budget increase).
- Disposable PostgreSQL 17, networking disabled: proof required; copy required; wrong-size copy rejected; correct copy reaches existing reader; replay idempotent; original preserved; hold and unknown sender denied; exact function-hash rollback passed. Run `bash scripts/run-group-audio-sql-test.sh`.
- Existing built World page, anonymous Chromium mobile emulation, real original bytes with all external traffic intercepted. Pixel 7 playback from 1.48 to 17.755791; 390px native play-button click and playback to 17.764838; duration 97.6665, no media error. This proves isolated UI/media playback, **not live CDN/RLS/deployment acceptance or human transcription**. A fixture supplies the proposed admitted row; no production requests are made. Browser script: `SHIMON149_ORIGINAL=<approved-local-original> python tests/browser/shimon-audio149-isolated.py` against local built-app fallback server on 4180.
- Original and draft hashes re-read unchanged. No live proof/mapping, Storage copy, publication, merge or deployment.

## Existing catalog coverage

Frozen catalog denominators reused: Tzvi **1304**, Shimon **416 source messages** (548 is research rows, not source count). Counts below query canonical reader/projection conditions, not visual acceptance of every card. “Either” is a distinct source with group-source or research projection; it does **not** prove original media playback. “Missing proof” is first failing source-reader gate, not proof that identity cannot be recovered. All 1714 `torat-haremez` catalog items are in the user-authorized public-material scope; current technical admission is narrower.

| Source group | Media | Catalog | Source-reader admitted | Research projection | Either | No projection | First source-reader gap |
|---|---|---:|---:|---:|---:|---:|---|
| torat-haremez | audio | 5 | 0 | 0 | 0 | 5 | 5 absent stored proofs/copies; 149 evidence recovered, not applied |
| torat-haremez | image | 394 | 151 | 313 | 379 | 15 | 240 absent stored proofs; 3 text gates |
| torat-haremez | video | 27 | 4 | 22 | 25 | 2 | 23 absent stored proofs |
| torat-haremez | text | 1288 | 270 | 1218 | 1288 | 0 | 1018 absent stored group proofs; many already appear through research |
| main | text | 4 | 0 | 0 | 0 | 4 | Outside current group-source route |
| or-geula | text | 1 | 0 | 0 | 0 | 1 | Outside current group-source route |
| reality-code | text | 1 | 0 | 0 | 0 | 1 | Outside current group-source route |
| **Total** | | **1720** | **425** | **1553** | **1692** | **28** | Paths overlap; do not add projections |

By corpus: Tzvi source-reader398 / either1296 / no projection8; Shimon27 /396 /20. Existing Tzvi unresolved cases were not changed. The 3 text-gate count is the first failing gate in this census, not a claim that the previously documented five cases were resolved. Six out-of-route sources are catalogued, not newly authorized for automatic group intake by this audit.

## Next separate release approval

Review this PR's exact final SHA, then separately authorize merge, guarded DB extension plus exact 149 marker backfill, and Edge/frontend deployment. Refresh main/ownership/preimages first. Deploy the reader/function support before allowing audio ingestion; recover exactly this message through the existing verified admin route. Compare public-copy SHA/MIME/size with the original, preserve draft hash, read back sender proof/mapping, then perform guest mobile acceptance on the actual live domain (including source/credit, native play/pause and 1.48–17.74). Only after that provide a live listening link.

Before any recovered publication, receipt-guarded marker reversal restores the source admission flag. After recovery, stop intake and close the exact source's admission/hold under a new guarded receipt; preserve original/proofs/mappings. Do not force schema rollback while audio consumers exist. Restoring original functions after populated audio requires a separate consumer-aware plan, not deletion to satisfy a guard.

Base/main: `3d84f1fa97829c65c8bb425e7b6f1aa60811ecd8`. Starting branch SHA: `16254810625e0014a743fcaf2c3e530ea791a08a`.
