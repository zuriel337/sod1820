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

## Release and rollback

After approval of the exact code revision, verify the schema fingerprints and capture the current deployment and database state. Apply only [the reviewed proposal](../../../supabase/proposed/els-public-auto-20261211/apply.sql) with separate authorization. Verify both RPC signatures after the schema cache reload. Keep the old client until the mixed-client checks pass. The current reader needs the new columns. Verify the new build with its worker before switching traffic. Use authorized test accounts to check private saves, the page-only path, explicit publication, library ordering, credit, withdrawal and admin hiding. Historical records require separate evidence of central-library consent and a separate decision.

For rollback restore the previous approved client first. Reconcile any automatic publications with their owners before the [database rollback](../../../supabase/proposed/els-public-auto-20261211/rollback.sql), which aborts if any remain. Check for intervening schema changes. Preserve hides, revoked consent and existing decisions on the suggestions queue.
