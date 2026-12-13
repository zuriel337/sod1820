# 337 · ELS public opt-in

This proposal extends G01 and G06 in the existing [lifecycle contract](../../../audits/els_lifecycle_reconciliation/ELS_LIFECYCLE_CONTRACT_DECISION_PACK.md).
The public change includes no data repair. No approval to merge, apply SQL, or deploy is implied.

- A signed-in owner explicitly chooses public sharing. Publication is conditional on the existing replay gate. A private save, an omitted flag, or a recommendation does not opt in.
- Library membership is distinct from research curation. Owner-approved publication does not trigger subscriber or ticker announcements.
- Existing public readers use publication time for newly admitted records and creation time for historical ones. The personal library retains save order.
- Owner withdrawal and administrator withholding both revoke public record access. Files already distributed through public URLs or external caches may persist.
- Tests use the existing public engine goldens and synthetic accounts. The SQL runner creates a disposable socket-only PostgreSQL instance. Its announcement triggers are local stand-ins.

## Compatibility and central-library consent

The proposal in this revision **replaces** the earlier unapplied SQL. Never apply the earlier version first. No historical promotion is included.

| Caller | Positive choice | Maximum effect |
| --- | --- | --- |
| Old form or Classic | Existing public flag | Page only, without a new library timestamp |
| Old owner action | Existing self-publication flag | Page only, preserving the review queue |
| Current form or owner action | Positive flag and top-level `p_library_consent={"central_library":"v1"}` | Central library after ownership, moderation, replay and duplicate checks |
| Existing owner review request | Explicit owner request for this record | Remains pending until reviewed |
| Either generation | Withdrawal | Revokes automatic publication |

An old tab cannot opt in through worker updates, cached positions, metadata or old flags. The current worker forwards exact request shapes and never adds consent. The RPC checks consent independently. An old worker may reject the new request until refreshed. A missing overload, incompatible response or rejected request must never cause a fallback write. Existing curated records are protected. An administrative recommendation alone cannot promote a member's page. An open owner request tied to that record and account is required for manual admission.

## Stage A · pinned SQL, 11 December 2026

The [Stage A archive](activation/apply.sql) is the exact SQL authorized for the database step of the 337 release. The archive is an audit copy. Check the migration history and work log before any action. Never replay the SQL on an upgraded database.

| Artifact | SHA-256 |
| --- | --- |
| Stage A · `activation/apply.sql` | `0976309db5c052b70be3e8d60d0eb2da6e696cab0dc5d675fbeaec08d9a7d309` |
| [Proposal at #1716](https://github.com/zuriel337/sod1820/blob/b8374bb5be96e0ba015fee884b5f5f1f0cd6d9ed/supabase/proposed/els-public-auto-20261211/apply.sql) · comparison only | `1d1a27f1f83b38a81edc9eac04787fb078f9bc2e84cfc3ecdba0e3d2f4e531b9` |
| [Rollback](../../../supabase/proposed/els-public-auto-20261211/rollback.sql) · separate approval | `88f66d859bff187a41e9744a9e996fed5ad3a4ac16c96417f7aeea004b700473` |

The only addition to the merged proposal is a 21-line block before the PostgREST cache notification. It grants column SELECT on `library_published_at` to `anon` and `authenticated`, and on `auto_published` to `authenticated`. The flag is readable on any row visible to that role under RLS. The guard checks RLS, both read paths, anonymous exclusion from the flag, denial of `visitor_id`, and the absence of table-wide reads and direct writes. Neither earlier proposal is a prerequisite.

The isolated PostgreSQL 17 rehearsal applied these exact bytes over column grants, refused rollback with an automatic publication present, then rolled back after owner withdrawal. Dropping both new columns removed their grants. The surviving column and table ACLs and policies matched the initial state. The application and rollback require separate decisions. No website cutover or historical promotion is covered.

### Application receipt · 2026-12-11 UTC

Supabase recorded one migration, `20261211232745` / `els_public_auto_337_stage_a_0976309d`, for this database step. Its single stored statement was 19,787 UTF-8 bytes and matched the Stage A SHA-256 above. The website remained on its existing deployment. No historic matrix was promoted.

| Evidence | Result |
| --- | --- |
| Database catalog before and after | Same RLS policies, table ACL, 28 existing column ACLs and existing function ACLs. The two new column ACLs matched the two grants. |
| Existing records | Aggregate counts and the digest over IDs, owners, credit, status, visibility, self-publication, home hiding and creation time matched. |
| Live anonymous REST, zero rows requested | Legacy fields and the library publication timestamp returned 200. Both the automatic flag and visitor identifier returned 401 with SQLSTATE 42501. |
| Client compatibility | Both legacy wrappers pass null consent. The two new overloads require an authenticated account and check the precise v1 choice. All six relevant live function bodies matched those rehearsed on PostgreSQL 17. |
| Isolated acceptance | PostgREST 16.8 verified old page-only saves, affirmative central-library consent, version rejection, repeated saves, withdrawal and credit. The client suite passed 68 checks plus three targeted browser scenarios. Test writes used synthetic accounts in isolation. |

The earlier intermittent contrast issue remains an open website acceptance check before any future traffic switch. Production client writes, deployment and routing are outside this receipt.

## Release and rollback

Check the approved digest, live schema fingerprints, RLS, column privileges, current deployment and recovery snapshot before Stage A. Verify both RPC signatures after the schema cache reload. Keep the old client until the mixed-client checks pass. The current reader needs the new columns. Verify the new build with its worker before switching traffic. Use authorized test accounts to check private saves, the page-only path, explicit publication, library ordering, credit, withdrawal and admin hiding. Historical records require separate evidence of central-library consent and a separate decision.

For rollback restore the previous approved client first. Reconcile any automatic publications with their owners before the [database rollback](../../../supabase/proposed/els-public-auto-20261211/rollback.sql), which aborts if any remain. Check for intervening schema changes. Preserve hides, revoked consent and existing decisions on the suggestions queue.
